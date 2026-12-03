export type District = 'East London' | 'Central' | 'Southbank' | 'West London';

export type ImmersionFormat =
  | 'Promenade Labyrinth'
  | 'Candlelit Dining & Mystery'
  | 'In-the-Round Acoustic'
  | 'Site-Specific Nocturne';

export interface SeatWithStatus {
  id: string;
  row: string;
  number: number;
  zone: 'Promenade Floor' | 'Gallery Banquet' | 'Mezzanine Box' | 'Step-Free Bay';
  pricePence: number;
  x: number;
  y: number;
  sightlineNote: string;
  accessible?: boolean;
  status: 'available' | 'booked';
}

export interface ShowSummary {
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
  upcomingCount: number;
  totalAvailableSeats: number;
  avgRating: number;
  reviewCount: number;
}

export interface PerformanceItem {
  id: string;
  showId: string;
  showTitle: string;
  venueName: string;
  postcode: string;
  district: District;
  format: ImmersionFormat;
  date: string;
  time: string;
  doorsOpen: string;
  bookedSeatIds: string[];
  castLead: string;
  specialNote?: string;
  basePricePence: number;
  totalSeats: number;
  bookedCount: number;
  availableSeats: number;
  availabilityStatus: 'Available' | 'Few Left' | 'Sold Out';
}

export interface BookingRecord {
  id: string;
  reference: string;
  performanceId: string;
  showId: string;
  showTitle?: string;
  venueName?: string;
  performanceDate?: string;
  performanceTime?: string;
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

export interface ReviewItem {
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

export interface EmailLogItem {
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

export interface CustomerInsights {
  totalRevenuePence: number;
  averageOrderPence: number;
  totalBookings: number;
  totalSeatsBooked: number;
  totalSeatsCapacity: number;
  occupancyRate: number;
  averagePartySize: number;
  repeatRatePct: number;
  avgRating: number;
  checkedInCount: number;
  revenueByShow: {
    showId: string;
    title: string;
    district: District;
    revenuePence: number;
    bookingsCount: number;
    bookedSeats: number;
    capacitySeats: number;
    occupancyPct: number;
  }[];
  channelAttribution: {
    channel: string;
    bookings: number;
    revenuePence: number;
  }[];
  postcodeBreakdown: {
    districtCode: string;
    seats: number;
  }[];
}

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  targetKeywords: string[];
  category: 'London Guides' | 'Behind the Scenes' | 'Criticism & Craft';
  author: string;
  authorRole: string;
  publishedAt: string;
  readTimeMinutes: number;
  londonDistrict: string;
  relatedShowId: string;
  imagePath?: string;
  excerpt: string;
  pullQuote: string;
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
}

export type AppSection = 'shows' | 'calendar' | 'reviews' | 'journal' | 'dashboard';
