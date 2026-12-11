const API_BASE = (import.meta as any).env?.VITE_API_URL ?? '/api';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ExperienceCategory = 'MOVIES' | 'LIVE_EVENTS' | 'SPORTS' | 'KIDS_FAMILY' | 'WORKSHOPS' | 'OUTINGS' | 'ONLINE';
export type BookingStatus = 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED' | 'ATTENDED';
export type PartnerCategory = 'RESTAURANT' | 'SPORTS_VENUE' | 'ACTIVITY_CENTER' | 'COACHING' | 'ENTERTAINMENT' | 'WELLNESS' | 'RETAIL';
export type InterestTag = 'CRICKET' | 'SWIMMING' | 'BADMINTON' | 'FOOTBALL' | 'TENNIS' | 'CYCLING' | 'YOGA' | 'FITNESS' | 'DANCE' | 'MEDITATION' | 'MOVIES' | 'MUSIC' | 'THEATRE' | 'COMEDY' | 'COOKING' | 'PHOTOGRAPHY' | 'ART_CRAFTS' | 'READING' | 'TREKKING' | 'TRAVEL' | 'GAMING' | 'KIDS_ACTIVITIES';

export interface Experience {
  id: string; title: string; category: ExperienceCategory; emoji: string; backdropColor: string;
  description: string; organizerName: string; organizerVerified: boolean;
  venue: string; venueArea: string; startDate: string; startTime: string;
  durationMins?: number; isFree: boolean; priceIndividual?: number; priceGroup?: number;
  groupMinSize?: number; groupCurrentSize?: number; visibility: string;
  capacity: number; registeredCount: number; status: string; isFeatured: boolean;
  tags: string[]; ageSuitability?: string; refundPolicy?: string;
}

export interface Booking {
  bookingId: string; experienceId: string; experienceTitle: string;
  category: ExperienceCategory; emoji: string; backdropColor: string;
  ticketType: string; attendeeCount: number; totalAmount: number;
  originalAmount: number; discountAmount: number; couponCode?: string;
  status: BookingStatus; bookedAt: string; qrData: string;
  refundStatus: string; familyMembers?: { name: string; age?: number }[];
}

export interface BookRequest {
  experienceId: string; name: string; phone: string; attendeeCount: number;
  ticketType: string; couponCode?: string;
  familyMembers?: { name: string; age?: number }[];
}

export interface CouponResult {
  valid: boolean; code: string; discountType: string; discountValue: number;
  discountAmount: number; finalAmount: number; message: string;
}

export interface Partner {
  id: string; name: string; category: PartnerCategory; emoji: string; backdropColor: string;
  tagline: string; area: string; rating: number; reviewCount: number;
  isVerified: boolean; isFeatured: boolean; discountForMembers?: string;
  contactPhone?: string; bookingUrl?: string; amenities: string[];
  openHours?: string; priceRange: string;
}

export interface CoachingSession {
  sessionId: string; partnerName: string; sport: string; emoji: string;
  coachName: string; coachBio: string; level: string;
  durationMins: number; pricePerSession: number; groupSizeMax: number;
  availableSlots: { date: string; time: string; spotsLeft: number }[];
  venue: string; area: string;
}

export interface Review {
  reviewId: string; experienceId: string; reviewerName: string; reviewerInitials: string;
  rating: number; title: string; body: string; attendedDate: string;
  createdAt: string; helpfulCount: number; verifiedAttendee: boolean;
  photosCount?: number;
}

export interface InterestMatch {
  residentName: string; residentInitials: string; flat: string;
  sharedInterests: InterestTag[]; matchScore: number; openToGroup: boolean;
}

export interface ItineraryItem {
  experienceId: string; experienceTitle: string; emoji: string; backdropColor: string;
  date: string; startTime: string; venue: string; venueArea: string;
  price?: number; isFree: boolean; notes?: string;
}

export interface BuddyRecommendation {
  experience: Experience; reason: string; matchScore: number;
}

// ── Category Meta ─────────────────────────────────────────────────────────────

export const CATEGORY_META: Record<ExperienceCategory | 'ALL', { label: string; emoji: string; color: string; bg: string }> = {
  ALL:         { label: 'All',           emoji: '✨', color: '#4F46E5', bg: '#EEF2FF' },
  MOVIES:      { label: 'Movies',        emoji: '🎬', color: '#1A1A2E', bg: '#E8E9F5' },
  LIVE_EVENTS: { label: 'Live Events',   emoji: '🎤', color: '#7C3AED', bg: '#F5F3FF' },
  SPORTS:      { label: 'Sports',        emoji: '🏆', color: '#059669', bg: '#ECFDF5' },
  KIDS_FAMILY: { label: 'Kids & Family', emoji: '👨‍👩‍👧', color: '#D97706', bg: '#FEF3C7' },
  WORKSHOPS:   { label: 'Workshops',     emoji: '🎓', color: '#0891B2', bg: '#ECFEFF' },
  OUTINGS:     { label: 'Outings',       emoji: '🌿', color: '#15803D', bg: '#DCFCE7' },
  ONLINE:      { label: 'Online',        emoji: '💻', color: '#2563EB', bg: '#DBEAFE' },
};

export const INTEREST_META: Record<InterestTag, { label: string; emoji: string; category: string }> = {
  CRICKET: { label: 'Cricket', emoji: '🏏', category: 'Sports' },
  SWIMMING: { label: 'Swimming', emoji: '🏊', category: 'Sports' },
  BADMINTON: { label: 'Badminton', emoji: '🏸', category: 'Sports' },
  FOOTBALL: { label: 'Football', emoji: '⚽', category: 'Sports' },
  TENNIS: { label: 'Tennis', emoji: '🎾', category: 'Sports' },
  CYCLING: { label: 'Cycling', emoji: '🚴', category: 'Sports' },
  YOGA: { label: 'Yoga', emoji: '🧘', category: 'Wellness' },
  FITNESS: { label: 'Fitness', emoji: '💪', category: 'Wellness' },
  DANCE: { label: 'Dance', emoji: '💃', category: 'Wellness' },
  MEDITATION: { label: 'Meditation', emoji: '🌿', category: 'Wellness' },
  MOVIES: { label: 'Movies', emoji: '🎬', category: 'Entertainment' },
  MUSIC: { label: 'Music', emoji: '🎵', category: 'Entertainment' },
  THEATRE: { label: 'Theatre', emoji: '🎭', category: 'Entertainment' },
  COMEDY: { label: 'Comedy', emoji: '😂', category: 'Entertainment' },
  COOKING: { label: 'Cooking', emoji: '👨‍🍳', category: 'Hobbies' },
  PHOTOGRAPHY: { label: 'Photography', emoji: '📸', category: 'Hobbies' },
  ART_CRAFTS: { label: 'Art & Crafts', emoji: '🎨', category: 'Hobbies' },
  READING: { label: 'Reading', emoji: '📚', category: 'Hobbies' },
  TREKKING: { label: 'Trekking', emoji: '🥾', category: 'Adventure' },
  TRAVEL: { label: 'Travel', emoji: '✈️', category: 'Adventure' },
  GAMING: { label: 'Gaming', emoji: '🎮', category: 'Adventure' },
  KIDS_ACTIVITIES: { label: 'Kids Activities', emoji: '🧒', category: 'Family' },
};

// ── Mock fallbacks (mirror backend) ──────────────────────────────────────────

// ── Service ───────────────────────────────────────────────────────────────────

/** Every answer comes from the server: no event, booking, discount or neighbour is made up in the browser. */
async function call<T>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  const r = await fetch(`${API_BASE}/v1/experiences${path}`, body === undefined
    ? undefined
    : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`Experiences are unavailable (${r.status}).`);
  const text = await r.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const list = async <T>(path: string, body?: unknown): Promise<T[]> => {
  const d = await call<T[]>(path, body);
  return Array.isArray(d) ? d : [];
};

export const experiencesService = {
  getExperiences(params?: { featured?: boolean; category?: string; query?: string }): Promise<Experience[]> {
    const qs = new URLSearchParams();
    if (params?.featured) qs.set('featured', 'true');
    if (params?.category) qs.set('category', params.category);
    if (params?.query) qs.set('query', params.query);
    return list<Experience>(`?${qs}`);
  },

  async getExperience(id: string): Promise<Experience | null> {
    const d = await call<{ experience?: Experience }>(`/${id}`);
    return d?.experience ?? null;
  },

  bookExperience(req: BookRequest) {
    return call<{ bookingId: string; upiIntentUrl: string; totalAmount: number; discountAmount: number; qrData: string }>('/book', req);
  },

  getMyBookings: (): Promise<Booking[]> => list<Booking>('/my-bookings'),

  validateCoupon: (code: string, experienceId: string, originalAmount: number) =>
    call<CouponResult>('/coupons/validate', { code, experienceId, originalAmount }),

  joinWaitlist: (experienceId: string, name: string, phone: string) =>
    call<any>('/waitlist', { experienceId, name, phone }),

  requestRefund: (bookingId: string, reason: string, amount: number) =>
    call<any>('/refund', { bookingId, reason, amount }),

  getPartners: (category?: string): Promise<Partner[]> => list<Partner>(`/partners${category ? `?category=${category}` : ''}`),

  getCoachingSessions: (sport?: string): Promise<CoachingSession[]> => list<CoachingSession>(`/coaching${sport ? `?sport=${sport}` : ''}`),

  getExperienceReviews: (experienceId: string): Promise<Review[]> => list<Review>(`/${experienceId}/reviews`),

  submitReview: (req: { experienceId: string; bookingId: string; rating: number; title: string; body: string; reviewerName: string }) =>
    call<Review>('/reviews', req),

  getUserInterests: (): Promise<InterestTag[]> => list<InterestTag>('/buddy/interests'),

  async saveUserInterests(interests: InterestTag[]): Promise<void> {
    await call('/buddy/interests', { interests }, 'PUT');
  },

  getBuddyRecommendations: (interests: InterestTag[]): Promise<BuddyRecommendation[]> =>
    list<BuddyRecommendation>('/buddy/recommendations', { interests }),

  buildItinerary: (interests: InterestTag[], weekend: 'THIS' | 'NEXT'): Promise<ItineraryItem[]> =>
    list<ItineraryItem>('/buddy/itinerary', { interests, weekend }),

  getInterestMatches: (): Promise<InterestMatch[]> => list<InterestMatch>('/buddy/matches'),

  sendBuddyMessage: (text: string) =>
    call<{ id: string; role: string; text: string; createdAt: string }>('/buddy/chat', { message: text }),
};
