import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  addReview,
  buildCustomerInsights,
  claimFirstRunOrganiserPasscode,
  createPaymentIntent,
  dispatchAutomatedEmail,
  escapeHtml,
  finalizeBooking,
  getOrganiserAuthConfigStatus,
  getPerformanceById,
  getShowById,
  getStore,
  revokeOrganiserToken,
  toggleBookingCheckIn,
  updateEmailSettings,
  verifyOrganiserBearerToken,
  verifyOrganiserPasscode,
} from './server/store.ts';

const PORT = 3000;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'vespera-london-box-office' });
  });

  // Public aggregate metrics (no PII)
  app.get('/api/insights/public', (_req, res) => {
    const insights = buildCustomerInsights();
    const store = getStore();
    res.json({
      showsCount: store.shows.length,
      performancesCount: store.performances.length,
      totalSeatsBooked: insights.totalSeatsBooked,
      occupancyRate: insights.occupancyRate,
      avgRating: insights.avgRating,
      reviewsCount: store.reviews.length,
    });
  });

  // Productions catalog
  app.get('/api/shows', (_req, res) => {
    const store = getStore();
    const showsWithCounts = store.shows.map((show) => {
      const perfs = store.performances.filter((p) => p.showId === show.id);
      const totalAvailable = perfs.reduce(
        (sum, p) => sum + Math.max(0, show.seatTemplate.length - p.bookedSeatIds.length),
        0
      );
      const showReviews = store.reviews.filter((r) => r.showId === show.id);
      const avgRating =
        showReviews.length > 0
          ? Number(
              (showReviews.reduce((s, r) => s + r.rating, 0) / showReviews.length).toFixed(1)
            )
          : show.criticQuote.stars;

      return {
        ...show,
        upcomingCount: perfs.length,
        totalAvailableSeats: totalAvailable,
        avgRating,
        reviewCount: showReviews.length,
      };
    });
    res.json({ shows: showsWithCounts });
  });

  // Real-time performances calendar
  app.get('/api/performances', (req, res) => {
    const store = getStore();
    const showFilter = typeof req.query.showId === 'string' ? req.query.showId : undefined;
    const districtFilter = typeof req.query.district === 'string' ? req.query.district : undefined;

    const list = store.performances
      .map((perf) => {
        const show = store.shows.find((s) => s.id === perf.showId);
        if (!show) return null;
        const totalSeats = show.seatTemplate.length;
        const bookedCount = perf.bookedSeatIds.length;
        const availableSeats = Math.max(0, totalSeats - bookedCount);
        const availabilityStatus =
          availableSeats === 0 ? 'Sold Out' : availableSeats <= 8 ? 'Few Left' : 'Available';

        return {
          ...perf,
          showTitle: show.title,
          venueName: show.venueName,
          postcode: show.postcode,
          district: show.district,
          format: show.format,
          basePricePence: show.basePricePence,
          totalSeats,
          bookedCount,
          availableSeats,
          availabilityStatus,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter((item) => (!showFilter || showFilter === 'all' ? true : item.showId === showFilter))
      .filter((item) =>
        !districtFilter || districtFilter === 'All' ? true : item.district === districtFilter
      )
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));

    res.json({ performances: list, syncedAt: new Date().toISOString() });
  });

  // Live seating chart for a specific performance
  app.get('/api/performances/:id/seats', (req, res) => {
    const perf = getPerformanceById(req.params.id);
    if (!perf) {
      res.status(404).json({ error: 'Performance not found.' });
      return;
    }
    const show = getShowById(perf.showId);
    if (!show) {
      res.status(404).json({ error: 'Show not found.' });
      return;
    }

    const seats = show.seatTemplate.map((seat) => ({
      ...seat,
      status: perf.bookedSeatIds.includes(seat.id) ? ('booked' as const) : ('available' as const),
    }));

    res.json({
      performanceId: perf.id,
      showId: show.id,
      date: perf.date,
      time: perf.time,
      doorsOpen: perf.doorsOpen,
      castLead: perf.castLead,
      specialNote: perf.specialNote,
      venueName: show.venueName,
      postcode: show.postcode,
      seats,
    });
  });

  // Server-side PaymentIntent creation (authoritative pricing)
  app.post('/api/payments/create-intent', async (req, res) => {
    const { performanceId, seatIds, promoCode } = req.body ?? {};
    if (typeof performanceId !== 'string' || !Array.isArray(seatIds)) {
      res.status(400).json({ error: 'Invalid performanceId or seatIds.' });
      return;
    }
    const result = await createPaymentIntent({
      performanceId,
      seatIds: seatIds.filter((s): s is string => typeof s === 'string'),
      promoCode: typeof promoCode === 'string' ? promoCode : undefined,
    });
    if ('error' in result) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  // Atomic booking finalization + automated email confirmation
  app.post('/api/bookings', async (req, res) => {
    const {
      intentId,
      signature,
      performanceId,
      seatIds,
      attendeeName,
      attendeeEmail,
      postcode,
      channel,
      accessOrDietaryNotes,
      paymentBrand,
      paymentLast4,
    } = req.body ?? {};

    if (
      typeof intentId !== 'string' ||
      typeof signature !== 'string' ||
      typeof performanceId !== 'string' ||
      !Array.isArray(seatIds) ||
      typeof attendeeName !== 'string' ||
      attendeeName.trim().length < 2 ||
      typeof attendeeEmail !== 'string' ||
      !isValidEmail(attendeeEmail) ||
      typeof postcode !== 'string' ||
      postcode.trim().length < 2
    ) {
      res.status(400).json({
        error: 'Please provide a valid full name, email address, UK postcode, and seat selection.',
      });
      return;
    }

    const validChannels = [
      'Direct Box Office',
      'London Fringe Pass',
      'Group & Dining',
      'Member Priority',
    ] as const;
    const chosenChannel = validChannels.includes(channel) ? channel : 'Direct Box Office';

    const result = await finalizeBooking({
      intentId,
      signature,
      performanceId,
      seatIds: seatIds.filter((s): s is string => typeof s === 'string'),
      attendeeName,
      attendeeEmail,
      postcode,
      channel: chosenChannel,
      accessOrDietaryNotes: typeof accessOrDietaryNotes === 'string' ? accessOrDietaryNotes : undefined,
      paymentBrand: typeof paymentBrand === 'string' && paymentBrand ? paymentBrand : 'Card',
      paymentLast4:
        typeof paymentLast4 === 'string' && /^\d{4}$/.test(paymentLast4) ? paymentLast4 : '4242',
    });

    if ('error' in result) {
      res.status(409).json({ error: result.error });
      return;
    }

    res.status(201).json(result);
  });

  // Reviews GET & POST
  app.get('/api/reviews', (req, res) => {
    const store = getStore();
    const showId = typeof req.query.showId === 'string' ? req.query.showId : undefined;
    const reviews = store.reviews.filter((r) =>
      !showId || showId === 'all' ? true : r.showId === showId
    );
    res.json({ reviews });
  });

  app.post('/api/reviews', (req, res) => {
    const { showId, authorName, neighbourhood, rating, title, body, attendedDate } = req.body ?? {};
    if (
      typeof showId !== 'string' ||
      !getShowById(showId) ||
      typeof authorName !== 'string' ||
      authorName.trim().length < 2 ||
      typeof title !== 'string' ||
      title.trim().length < 3 ||
      typeof body !== 'string' ||
      body.trim().length < 10
    ) {
      res.status(400).json({ error: 'Please complete all review fields.' });
      return;
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }

    const created = addReview({
      showId,
      authorName: authorName.trim().slice(0, 80),
      neighbourhood:
        typeof neighbourhood === 'string' && neighbourhood.trim()
          ? neighbourhood.trim().slice(0, 60)
          : 'London Theatregoer',
      rating: numericRating,
      title: title.trim().slice(0, 120),
      body: body.trim().slice(0, 1200),
      attendedDate:
        typeof attendedDate === 'string' && attendedDate
          ? attendedDate
          : new Date().toISOString().slice(0, 10),
    });

    res.status(201).json({ review: created });
  });

  // --- Organiser Auth & Protected Attendee Management Dashboard ---
  app.get('/api/organiser/auth-status', (req, res) => {
    const status = getOrganiserAuthConfigStatus();
    const authenticated = verifyOrganiserBearerToken(req.headers.authorization);
    res.json({ ...status, authenticated });
  });

  app.post('/api/organiser/setup', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = claimFirstRunOrganiserPasscode(passcode);
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.post('/api/organiser/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = verifyOrganiserPasscode(passcode);
    if (result.error) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.post('/api/organiser/logout', (req, res) => {
    revokeOrganiserToken(req.headers.authorization);
    res.json({ ok: true });
  });

  function requireOrganiser(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    if (!verifyOrganiserBearerToken(req.headers.authorization)) {
      res.status(401).json({ error: 'Organiser authentication required.' });
      return;
    }
    next();
  }

  app.get('/api/organiser/dashboard', requireOrganiser, (_req, res) => {
    const store = getStore();
    const insights = buildCustomerInsights();

    const enrichedBookings = store.bookings.map((b) => {
      const show = store.shows.find((s) => s.id === b.showId);
      const perf = store.performances.find((p) => p.id === b.performanceId);
      return {
        ...b,
        showTitle: show?.title ?? 'Production',
        venueName: show?.venueName ?? '',
        performanceDate: perf?.date ?? '',
        performanceTime: perf?.time ?? '',
      };
    });

    res.json({
      insights,
      bookings: enrichedBookings,
      emailLogs: store.emailLogs,
      emailSettings: store.emailSettings,
    });
  });

  app.post('/api/organiser/attendees/:bookingId/checkin', requireOrganiser, (req, res) => {
    const updated = toggleBookingCheckIn(req.params.bookingId);
    if (!updated) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    res.json({ booking: updated });
  });

  app.post('/api/organiser/emails/send-reminder', requireOrganiser, async (req, res) => {
    const { performanceId, bookingId } = req.body ?? {};
    const store = getStore();

    const targets = bookingId
      ? store.bookings.filter((b) => b.id === bookingId)
      : store.bookings.filter((b) => b.performanceId === performanceId);

    if (targets.length === 0) {
      res.status(404).json({ error: 'No confirmed attendees found for this selection.' });
      return;
    }

    const sentLogs = [];
    for (const bk of targets) {
      const show = getShowById(bk.showId);
      const perf = getPerformanceById(bk.performanceId);
      if (!show || !perf) continue;

      const log = await dispatchAutomatedEmail({
        bookingId: bk.id,
        performanceId: perf.id,
        recipientEmail: bk.attendeeEmail,
        recipientName: bk.attendeeName,
        type: bookingId ? 'Booking Confirmation' : '24h Curtain Reminder',
        subject: bookingId
          ? `E-Ticket Re-Sent: ${show.title} · Ref ${bk.reference}`
          : `Curtain-Up Reminder & Secret Entry Cue: ${show.title} (${perf.date})`,
        previewText: `${bk.seatIds.join(', ')} at ${show.venueName} (${show.postcode}) · Doors ${perf.doorsOpen}`,
        htmlBody: `<p>Dear ${escapeHtml(bk.attendeeName)},</p><p>Reminder for <strong>${escapeHtml(show.title)}</strong> on <strong>${escapeHtml(perf.date)} at ${escapeHtml(perf.time)}</strong> (doors ${escapeHtml(perf.doorsOpen)}).</p><p><strong>Venue:</strong> ${escapeHtml(show.venueName)}, ${escapeHtml(show.venueAddress)}, ${escapeHtml(show.postcode)}<br/><strong>Arrival Cue:</strong> ${escapeHtml(show.secretEntryCue)}</p>`,
      });
      sentLogs.push(log);
    }

    res.json({ sentCount: sentLogs.length, logs: sentLogs });
  });

  app.post('/api/organiser/emails/broadcast', requireOrganiser, async (req, res) => {
    const { performanceId, subject, message } = req.body ?? {};
    if (
      typeof performanceId !== 'string' ||
      typeof subject !== 'string' ||
      subject.trim().length < 4 ||
      typeof message !== 'string' ||
      message.trim().length < 10
    ) {
      res.status(400).json({ error: 'Please specify performance, subject, and advisory message.' });
      return;
    }

    const store = getStore();
    const targets = store.bookings.filter((b) => b.performanceId === performanceId);
    if (targets.length === 0) {
      res.status(404).json({ error: 'No attendees booked on this performance yet.' });
      return;
    }

    const logs = [];
    for (const bk of targets) {
      const log = await dispatchAutomatedEmail({
        bookingId: bk.id,
        performanceId,
        recipientEmail: bk.attendeeEmail,
        recipientName: bk.attendeeName,
        type: 'Show Advisory',
        subject: subject.trim().slice(0, 140),
        previewText: message.trim().slice(0, 120),
        htmlBody: `<p>Dear ${escapeHtml(bk.attendeeName)},</p><p>${escapeHtml(message.trim())}</p><p>Ref: ${escapeHtml(bk.reference)}</p>`,
      });
      logs.push(log);
    }

    res.json({ sentCount: logs.length, logs });
  });

  app.patch('/api/organiser/emails/settings', requireOrganiser, (req, res) => {
    const body = req.body ?? {};
    const next = updateEmailSettings({
      ...(typeof body.autoConfirmOnBooking === 'boolean'
        ? { autoConfirmOnBooking: body.autoConfirmOnBooking }
        : {}),
      ...(typeof body.auto24hVaultReminder === 'boolean'
        ? { auto24hVaultReminder: body.auto24hVaultReminder }
        : {}),
      ...(typeof body.postShowReviewInvite === 'boolean'
        ? { postShowReviewInvite: body.postShowReviewInvite }
        : {}),
      ...(typeof body.includeSecretDoorCode === 'boolean'
        ? { includeSecretDoorCode: body.includeSecretDoorCode }
        : {}),
    });
    res.json({ emailSettings: next });
  });

  // Vite middleware (dev) vs dist static (production)
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vespera London Box Office server listening on http://localhost:${PORT}`);
  });
}

startServer();
