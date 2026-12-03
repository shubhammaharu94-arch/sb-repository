export type District = 'East London' | 'Central' | 'Southbank' | 'West London';

export type ImmersionFormat =
  | 'Promenade Labyrinth'
  | 'Candlelit Dining & Mystery'
  | 'In-the-Round Acoustic'
  | 'Site-Specific Nocturne';

export interface SeatTemplate {
  id: string;
  row: string;
  number: number;
  zone: 'Promenade Floor' | 'Gallery Banquet' | 'Mezzanine Box' | 'Step-Free Bay';
  pricePence: number;
  x: number;
  y: number;
  sightlineNote: string;
  accessible?: boolean;
}

export interface Show {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  venueName: string;
  venueAddress: string;
  postcode: string;
  district: District;
  format: ImmersionFormat;
  durationMinutes: number;
  ageGuidance: string;
  director: string;
  playwright: string;
  synopsis: string;
  immersionNotes: string;
  secretEntryCue: string;
  basePricePence: number;
  maxPricePence: number;
  imagePath: string;
  criticQuote: {
    text: string;
    source: string;
    stars: number;
  };
  seatTemplate: SeatTemplate[];
}

export interface Performance {
  id: string;
  showId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  doorsOpen: string; // HH:mm
  bookedSeatIds: string[];
  castLead: string;
  specialNote?: string;
}

export interface Booking {
  id: string;
  reference: string;
  performanceId: string;
  showId: string;
  attendeeName: string;
  attendeeEmail: string;
  postcode: string;
  channel: 'Direct Box Office' | 'London Fringe Pass' | 'Group & Dining' | 'Member Priority';
  seatIds: string[];
  seatLabels: string[];
  subtotalPence: number;
  feePence: number;
  discountPence: number;
  totalPence: number;
  promoCode?: string;
  accessOrDietaryNotes?: string;
  paymentIntentId: string;
  paymentBrand: string;
  paymentLast4: string;
  paymentStatus: 'Paid';
  checkedIn: boolean;
  checkedInAt?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  showId: string;
  authorName: string;
  neighbourhood: string;
  rating: number;
  title: string;
  body: string;
  attendedDate: string;
  isCritic: boolean;
  publication?: string;
  createdAt: string;
}

export interface EmailDispatchLog {
  id: string;
  bookingId?: string;
  performanceId?: string;
  recipientEmail: string;
  recipientName: string;
  type: 'Booking Confirmation' | '24h Curtain Reminder' | 'Show Advisory';
  subject: string;
  previewText: string;
  htmlBody: string;
  deliveryMode: 'Resend Live' | 'London Box Office Sandbox';
  status: 'Delivered';
  sentAt: string;
}

export interface EmailAutomationSettings {
  autoConfirmOnBooking: boolean;
  auto24hVaultReminder: boolean;
  postShowReviewInvite: boolean;
  includeSecretDoorCode: boolean;
}

export interface StoreData {
  shows: Show[];
  performances: Performance[];
  bookings: Booking[];
  reviews: Review[];
  emailLogs: EmailDispatchLog[];
  emailSettings: EmailAutomationSettings;
  organiserPasscodeHash?: string;
  organiserPasscodeSalt?: string;
}
