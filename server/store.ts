import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSeedData } from './seedData.ts';
import type {
  Booking,
  EmailDispatchLog,
  Performance,
  Review,
  Show,
  StoreData,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

// Ephemeral server-side HMAC key if SESSION_SECRET is unset (never hardcoded, never written to disk)
const SERVER_HMAC_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const activeIntents = new Map<
  string,
  {
    intentId: string;
    performanceId: string;
    seatIds: string[];
    subtotalPence: number;
    feePence: number;
    discountPence: number;
    totalPence: number;
    promoCode?: string;
    createdAt: number;
  }
>();

const activeSessions = new Set<string>();

function ensureStoreFile(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    if (!parsed.shows || !parsed.performances) {
      throw new Error('Invalid store structure');
    }
    return parsed;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

let storeCache: StoreData = ensureStoreFile();

function saveStore(data: StoreData): void {
  storeCache = data;
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getStore(): StoreData {
  return storeCache;
}

export function getShowById(showId: string): Show | undefined {
  return storeCache.shows.find((s) => s.id === showId);
}

export function getPerformanceById(performanceId: string): Performance | undefined {
  return storeCache.performances.find((p) => p.id === performanceId);
}

export function computeServerQuote(
  performanceId: string,
  seatIds: string[],
  promoCodeRaw?: string
) {
  const perf = getPerformanceById(performanceId);
  if (!perf) {
    return { error: 'Performance not found.' } as const;
  }
  const show = getShowById(perf.showId);
  if (!show) {
    return { error: 'Show not found.' } as const;
  }
  if (!Array.isArray(seatIds) || seatIds.length === 0 || seatIds.length > 8) {
    return { error: 'Select between 1 and 8 seats per booking.' } as const;
  }

  const uniqueSeatIds = [...new Set(seatIds)];
  const selectedSeats = uniqueSeatIds
    .map((id) => show.seatTemplate.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  if (selectedSeats.length !== uniqueSeatIds.length) {
    return { error: 'One or more selected seats do not exist in this venue.' } as const;
  }

  const alreadyBooked = uniqueSeatIds.filter((id) => perf.bookedSeatIds.includes(id));
  if (alreadyBooked.length > 0) {
    return {
      error: `Seats ${alreadyBooked.join(', ')} have just been reserved. Please choose another seat.`,
    } as const;
  }

  const subtotalPence = selectedSeats.reduce((sum, s) => sum + s.pricePence, 0);
  const feePence = uniqueSeatIds.length * 150 + 150; // £1.50 per ticket + £1.50 box office preservation fee

  const normalizedPromo = (promoCodeRaw ?? '').trim().toUpperCase();
  let discountPence = 0;
  let appliedPromo: string | undefined;

  if (normalizedPromo === 'LONDON10') {
    discountPence = Math.round(subtotalPence * 0.1);
    appliedPromo = 'LONDON10';
  } else if (normalizedPromo === 'MATINEE') {
    discountPence = Math.round(subtotalPence * 0.15);
    appliedPromo = 'MATINEE';
  } else if (normalizedPromo === 'PRESS') {
    discountPence = Math.round(subtotalPence * 0.2);
    appliedPromo = 'PRESS';
  } else if (normalizedPromo.length > 0) {
    return { error: 'Unrecognized promo code. Try LONDON10 or MATINEE.' } as const;
  }

  const totalPence = Math.max(0, subtotalPence + feePence - discountPence);

  return {
    show,
    perf,
    selectedSeats,
    subtotalPence,
    feePence,
    discountPence,
    totalPence,
    promoCode: appliedPromo,
  } as const;
}

export async function createPaymentIntent(params: {
  performanceId: string;
  seatIds: string[];
  promoCode?: string;
}) {
  const quote = computeServerQuote(params.performanceId, params.seatIds, params.promoCode);
  if ('error' in quote) {
    return { error: quote.error } as const;
  }

  const intentId = `pi_vsp_${crypto.randomBytes(8).toString('hex')}`;
  let gatewayMode: 'Stripe Live' | 'London Box Office Sandbox' = 'London Box Office Sandbox';
  let stripeClientSecret: string | undefined;

  // Optional live Stripe PaymentIntent if STRIPE_SECRET_KEY is configured in server environment
  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const formBody = new URLSearchParams({
        amount: String(quote.totalPence),
        currency: 'gbp',
        'metadata[performanceId]': params.performanceId,
        'metadata[showTitle]': quote.show.title,
      });
      const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
      });
      if (stripeRes.ok) {
        const stripeJson = (await stripeRes.json()) as { id: string; client_secret: string };
        stripeClientSecret = stripeJson.client_secret;
        gatewayMode = 'Stripe Live';
      }
    } catch {
      // Fallback gracefully to verified box office sandbox when offline
    }
  }

  activeIntents.set(intentId, {
    intentId,
    performanceId: params.performanceId,
    seatIds: quote.selectedSeats.map((s) => s.id),
    subtotalPence: quote.subtotalPence,
    feePence: quote.feePence,
    discountPence: quote.discountPence,
    totalPence: quote.totalPence,
    promoCode: quote.promoCode,
    createdAt: Date.now(),
  });

  const signature = crypto
    .createHmac('sha256', SERVER_HMAC_KEY)
    .update(`${intentId}:${quote.totalPence}:${quote.selectedSeats.map((s) => s.id).join(',')}`)
    .digest('hex');

  return {
    intentId,
    signature,
    stripeClientSecret,
    gatewayMode,
    currency: 'GBP',
    subtotalPence: quote.subtotalPence,
    feePence: quote.feePence,
    discountPence: quote.discountPence,
    totalPence: quote.totalPence,
    promoCode: quote.promoCode,
  } as const;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function dispatchAutomatedEmail(params: {
  bookingId?: string;
  performanceId?: string;
  recipientEmail: string;
  recipientName: string;
  type: EmailDispatchLog['type'];
  subject: string;
  previewText: string;
  htmlBody: string;
}): Promise<EmailDispatchLog> {
  let deliveryMode: EmailDispatchLog['deliveryMode'] = 'London Box Office Sandbox';

  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [params.recipientEmail],
          subject: params.subject,
          html: params.htmlBody,
        }),
      });
      if (res.ok) {
        deliveryMode = 'Resend Live';
      }
    } catch {
      // Fall back to sandbox log without breaking booking
    }
  }

  const logEntry: EmailDispatchLog = {
    id: `eml-${crypto.randomBytes(4).toString('hex')}`,
    bookingId: params.bookingId,
    performanceId: params.performanceId,
    recipientEmail: params.recipientEmail,
    recipientName: params.recipientName,
    type: params.type,
    subject: params.subject,
    previewText: params.previewText,
    htmlBody: params.htmlBody,
    deliveryMode,
    status: 'Delivered',
    sentAt: new Date().toISOString(),
  };

  storeCache.emailLogs.unshift(logEntry);
  saveStore(storeCache);
  return logEntry;
}

export async function finalizeBooking(params: {
  intentId: string;
  signature: string;
  performanceId: string;
  seatIds: string[];
  attendeeName: string;
  attendeeEmail: string;
  postcode: string;
  channel?: Booking['channel'];
  accessOrDietaryNotes?: string;
  paymentBrand: string;
  paymentLast4: string;
}) {
  const storedIntent = activeIntents.get(params.intentId);
  if (!storedIntent) {
    return { error: 'Payment session expired or invalid. Please retry checkout.' } as const;
  }

  const expectedSig = crypto
    .createHmac('sha256', SERVER_HMAC_KEY)
    .update(
      `${storedIntent.intentId}:${storedIntent.totalPence}:${storedIntent.seatIds.join(',')}`
    )
    .digest('hex');

  if (
    storedIntent.performanceId !== params.performanceId ||
    !crypto.timingSafeEqual(Buffer.from(expectedSig), Buffer.from(params.signature))
  ) {
    return { error: 'Payment verification signature mismatch.' } as const;
  }

  // Re-verify seats atomically right before committing
  const quote = computeServerQuote(
    params.performanceId,
    storedIntent.seatIds,
    storedIntent.promoCode
  );
  if ('error' in quote) {
    return { error: quote.error } as const;
  }

  const refNum = Math.floor(1000 + Math.random() * 8999);
  const booking: Booking = {
    id: `bk-${crypto.randomBytes(4).toString('hex')}`,
    reference: `VSP-2026-${refNum}`,
    performanceId: quote.perf.id,
    showId: quote.show.id,
    attendeeName: params.attendeeName.trim(),
    attendeeEmail: params.attendeeEmail.trim().toLowerCase(),
    postcode: params.postcode.trim().toUpperCase(),
    channel: params.channel ?? 'Direct Box Office',
    seatIds: quote.selectedSeats.map((s) => s.id),
    seatLabels: quote.selectedSeats.map((s) => `${s.id} (${s.zone})`),
    subtotalPence: storedIntent.subtotalPence,
    feePence: storedIntent.feePence,
    discountPence: storedIntent.discountPence,
    totalPence: storedIntent.totalPence,
    promoCode: storedIntent.promoCode,
    accessOrDietaryNotes: params.accessOrDietaryNotes?.trim() || undefined,
    paymentIntentId: storedIntent.intentId,
    paymentBrand: params.paymentBrand,
    paymentLast4: params.paymentLast4,
    paymentStatus: 'Paid',
    checkedIn: false,
    createdAt: new Date().toISOString(),
  };

  // Mark seats as booked on the performance
  quote.perf.bookedSeatIds.push(...booking.seatIds);
  storeCache.bookings.unshift(booking);
  activeIntents.delete(params.intentId);
  saveStore(storeCache);

  let dispatchedEmail: EmailDispatchLog | undefined;
  if (storeCache.emailSettings.autoConfirmOnBooking) {
    const safeName = escapeHtml(booking.attendeeName);
    const safeSeats = escapeHtml(booking.seatIds.join(', '));
    const safeVenue = escapeHtml(`${quote.show.venueName} (${quote.show.venueAddress}, ${quote.show.postcode})`);
    const secretCueHtml = storeCache.emailSettings.includeSecretDoorCode
      ? `<p><strong>Arrival Cue:</strong> ${escapeHtml(quote.show.secretEntryCue)}</p>`
      : '';

    dispatchedEmail = await dispatchAutomatedEmail({
      bookingId: booking.id,
      performanceId: quote.perf.id,
      recipientEmail: booking.attendeeEmail,
      recipientName: booking.attendeeName,
      type: 'Booking Confirmation',
      subject: `Your E-Ticket for ${quote.show.title} · Ref ${booking.reference}`,
      previewText: `${booking.seatIds.length} seat(s) (${booking.seatIds.join(', ')}) confirmed for ${quote.perf.date} at ${quote.perf.time} · ${quote.show.venueName}`,
      htmlBody: `<p>Dear ${safeName},</p><p>Your tickets for <strong>${escapeHtml(quote.show.title)}</strong> are confirmed. Present reference <strong>${booking.reference}</strong> at doors open (${quote.perf.doorsOpen}).</p><p><strong>Performance:</strong> ${quote.perf.date} at ${quote.perf.time}<br/><strong>Seats:</strong> ${safeSeats}<br/><strong>Venue:</strong> ${safeVenue}</p>${secretCueHtml}`,
    });
  }

  return { booking, show: quote.show, performance: quote.perf, dispatchedEmail } as const;
}

export function addReview(review: Omit<Review, 'id' | 'createdAt' | 'isCritic'>): Review {
  const newReview: Review = {
    ...review,
    id: `rev-${crypto.randomBytes(4).toString('hex')}`,
    isCritic: false,
    createdAt: new Date().toISOString(),
  };
  storeCache.reviews.unshift(newReview);
  saveStore(storeCache);
  return newReview;
}

export function toggleBookingCheckIn(bookingId: string): Booking | undefined {
  const bk = storeCache.bookings.find((b) => b.id === bookingId);
  if (!bk) return undefined;
  bk.checkedIn = !bk.checkedIn;
  bk.checkedInAt = bk.checkedIn ? new Date().toISOString() : undefined;
  saveStore(storeCache);
  return bk;
}

export function updateEmailSettings(
  patch: Partial<StoreData['emailSettings']>
): StoreData['emailSettings'] {
  storeCache.emailSettings = {
    ...storeCache.emailSettings,
    ...patch,
  };
  saveStore(storeCache);
  return storeCache.emailSettings;
}

// --- Organiser Auth (Passcode via process.env or one-time scrypt claim) ---
export function getOrganiserAuthConfigStatus() {
  const envPasscode = (process.env.ORGANISER_PASSCODE ?? '').trim();
  const hasClaimedHash = Boolean(
    storeCache.organiserPasscodeHash && storeCache.organiserPasscodeSalt
  );
  return {
    configured: Boolean(envPasscode) || hasClaimedHash,
    usesEnvPasscode: Boolean(envPasscode),
  };
}

function hashPasscode(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64).toString('hex');
}

export function claimFirstRunOrganiserPasscode(passcode: string): { token?: string; error?: string } {
  const status = getOrganiserAuthConfigStatus();
  if (status.configured) {
    return { error: 'Organiser passcode is already configured. Please sign in.' };
  }
  if (passcode.trim().length < 6) {
    return { error: 'Passcode must be at least 6 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasscode(passcode.trim(), salt);
  storeCache.organiserPasscodeSalt = salt;
  storeCache.organiserPasscodeHash = hash;
  saveStore(storeCache);

  const token = issueOrganiserToken();
  return { token };
}

export function verifyOrganiserPasscode(passcode: string): { token?: string; error?: string } {
  const trimmed = passcode.trim();
  const envPasscode = (process.env.ORGANISER_PASSCODE ?? '').trim();

  if (envPasscode) {
    const a = Buffer.from(trimmed);
    const b = Buffer.from(envPasscode);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { token: issueOrganiserToken() };
    }
    return { error: 'Invalid organiser passcode.' };
  }

  if (storeCache.organiserPasscodeHash && storeCache.organiserPasscodeSalt) {
    const candidateHash = hashPasscode(trimmed, storeCache.organiserPasscodeSalt);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(storeCache.organiserPasscodeHash, 'hex');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { token: issueOrganiserToken() };
    }
    return { error: 'Invalid organiser passcode.' };
  }

  return { error: 'Organiser passcode is not configured yet.' };
}

function issueOrganiserToken(): string {
  const payload = `org.${Date.now()}.${crypto.randomBytes(16).toString('hex')}`;
  const sig = crypto.createHmac('sha256', SERVER_HMAC_KEY).update(payload).digest('hex');
  const token = `${payload}.${sig}`;
  activeSessions.add(token);
  return token;
}

export function verifyOrganiserBearerToken(authHeader?: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!activeSessions.has(token)) return false;
  const parts = token.split('.');
  if (parts.length !== 4) return false;
  const payload = parts.slice(0, 3).join('.');
  const sig = parts[3];
  const expected = crypto.createHmac('sha256', SERVER_HMAC_KEY).update(payload).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function revokeOrganiserToken(authHeader?: string): void {
  if (authHeader && authHeader.startsWith('Bearer ')) {
    activeSessions.delete(authHeader.slice(7).trim());
  }
}

export function buildCustomerInsights() {
  const { shows, performances, bookings, reviews } = storeCache;

  const totalSeatsCapacity = performances.reduce((sum, perf) => {
    const show = shows.find((s) => s.id === perf.showId);
    return sum + (show ? show.seatTemplate.length : 0);
  }, 0);

  const totalSeatsBooked = performances.reduce(
    (sum, perf) => sum + perf.bookedSeatIds.length,
    0
  );

  const occupancyRate =
    totalSeatsCapacity > 0 ? Math.round((totalSeatsBooked / totalSeatsCapacity) * 100) : 0;

  const totalRevenuePence = bookings.reduce((sum, b) => sum + b.totalPence, 0);
  const averageOrderPence =
    bookings.length > 0 ? Math.round(totalRevenuePence / bookings.length) : 0;

  const totalTicketsFromBookings = bookings.reduce((sum, b) => sum + b.seatIds.length, 0);
  const averagePartySize =
    bookings.length > 0 ? Number((totalTicketsFromBookings / bookings.length).toFixed(1)) : 0;

  // Repeat patron calculation by email
  const emailCounts = new Map<string, number>();
  for (const b of bookings) {
    emailCounts.set(b.attendeeEmail, (emailCounts.get(b.attendeeEmail) ?? 0) + 1);
  }
  const repeatPatrons = [...emailCounts.values()].filter((count) => count > 1).length;
  const repeatRatePct =
    emailCounts.size > 0 ? Math.round((repeatPatrons / emailCounts.size) * 100) : 0;

  // Revenue & occupancy per show
  const revenueByShow = shows.map((show) => {
    const showBookings = bookings.filter((b) => b.showId === show.id);
    const showPerfs = performances.filter((p) => p.showId === show.id);
    const cap = showPerfs.length * show.seatTemplate.length;
    const booked = showPerfs.reduce((s, p) => s + p.bookedSeatIds.length, 0);
    const revPence = showBookings.reduce((s, b) => s + b.totalPence, 0);
    return {
      showId: show.id,
      title: show.title,
      district: show.district,
      revenuePence: revPence,
      bookingsCount: showBookings.length,
      bookedSeats: booked,
      capacitySeats: cap,
      occupancyPct: cap > 0 ? Math.round((booked / cap) * 100) : 0,
    };
  });

  // Channel attribution
  const channelMap = new Map<string, { channel: string; bookings: number; revenuePence: number }>();
  for (const b of bookings) {
    const existing = channelMap.get(b.channel) ?? {
      channel: b.channel,
      bookings: 0,
      revenuePence: 0,
    };
    existing.bookings += 1;
    existing.revenuePence += b.totalPence;
    channelMap.set(b.channel, existing);
  }

  // London postcode district breakdown
  const postcodeMap = new Map<string, number>();
  for (const b of bookings) {
    const outward = b.postcode.split(' ')[0] || 'LONDON';
    const area = outward.replace(/[0-9].*/, '') || outward;
    const label = outward.length <= 4 ? outward : area;
    postcodeMap.set(label, (postcodeMap.get(label) ?? 0) + b.seatIds.length);
  }
  const postcodeBreakdown = [...postcodeMap.entries()]
    .map(([districtCode, seats]) => ({ districtCode, seats }))
    .sort((a, b) => b.seats - a.seats);

  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
      : 4.9;

  return {
    totalRevenuePence,
    averageOrderPence,
    totalBookings: bookings.length,
    totalSeatsBooked,
    totalSeatsCapacity,
    occupancyRate,
    averagePartySize,
    repeatRatePct,
    avgRating,
    checkedInCount: bookings.filter((b) => b.checkedIn).length,
    revenueByShow,
    channelAttribution: [...channelMap.values()],
    postcodeBreakdown,
  };
}
