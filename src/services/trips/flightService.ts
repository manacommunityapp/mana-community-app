import { apiClient } from '../common/apiClient';

// ── Types ────────────────────────────────────────────────────────────────────

export interface FlightSearchRequest {
  origin: string;          // IATA code e.g. 'BLR'
  destination: string;     // IATA code e.g. 'DEL'
  departureDate: string;   // ISO date e.g. '2026-11-15'
  adults?: number;
  children?: number;
  infants?: number;
  cabinClass?: 'ECONOMY' | 'BUSINESS' | 'FIRST';
  directOnly?: boolean;
}

export interface FlightSegment {
  flightNumber: string;
  airlineCode: string;
  airlineName: string;
  aircraftType?: string;
  originCode: string;
  originCity: string;
  originTerminal?: string;
  originTime: string;        // ISO datetime
  destinationCode: string;
  destinationCity: string;
  destinationTerminal?: string;
  destinationTime: string;   // ISO datetime
  durationMinutes: number;
  stopCount: number;
  cabinBaggage?: number;     // kg
  checkInBaggage?: number;   // kg
  mealIncluded?: boolean;
}

export interface FareInfo {
  baseFare: number;
  taxesAndFees: number;
  totalFare: number;         // per adult
  totalFareAllPax: number;
  adults: number;
  children: number;
  infants: number;
}

export interface FlightOption {
  optionId: string;
  segments: FlightSegment[];
  fare: FareInfo;
  totalDurationMinutes: number;
  stops: number;
  refundable: boolean;
  fareIdentifier?: string;
}

export interface FlightSearchResponse {
  searchId: string;
  flights: FlightOption[];
  totalResults: number;
  currency: string;
}

export interface FlightFareQuoteResponse {
  optionId: string;
  priceChanged: boolean;
  previousTotalFare: number;
  currentTotalFare: number;
  baseFare: number;
  taxesAndFees: number;
  totalFareAllPax: number;
  seatsAvailable: number;
  available: boolean;
  fareIdentifier?: string;
  expiresAt?: string;
}

export interface PassengerInfo {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  passengerType: 'ADULT' | 'CHILD' | 'INFANT';
  passportNumber?: string;
  passportExpiry?: string;
  nationality?: string;
  seatPreference?: 'WINDOW' | 'AISLE' | 'MIDDLE';
  mealPreference?: 'VEG' | 'NON_VEG' | 'JAIN' | 'VEGAN';
  extraBaggageKg?: number;
}

export interface FlightBookRequest {
  searchId: string;
  optionId: string;
  passengers: PassengerInfo[];
  contactEmail?: string;
  contactPhone?: string;
}

export interface FlightBookResponse {
  bookingId: string;
  pnr: string;
  status: 'CONFIRMED' | 'HOLD' | 'FAILED';
  totalAmount: number;
  currency: string;
  ticketNumbers: string[];
  gatewayUrl?: string;
  easeMyTripUrl?: string;
  makeMyTripUrl?: string;
  affiliateCommissionEarned?: number;
}

export interface Airport {
  code: string;
  city: string;
  name: string;
}

export const POPULAR_AIRPORTS: Airport[] = [
  { code: 'BLR', city: 'Bengaluru', name: 'Kempegowda International Airport' },
  { code: 'DEL', city: 'New Delhi', name: 'Indira Gandhi International Airport' },
  { code: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj International Airport' },
  { code: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi International Airport' },
  { code: 'GOI', city: 'Goa', name: 'Dabolim / MOPA International Airport' },
  { code: 'MAA', city: 'Chennai', name: 'Chennai International Airport' },
  { code: 'CCU', city: 'Kolkata', name: 'Netaji Subhash Chandra Bose Airport' },
  { code: 'COK', city: 'Kochi', name: 'Cochin International Airport' },
];

// The UI never fabricates flight inventory or confirmed reservations. Live
// airline data must come from the backend or an explicitly configured affiliate.

// ── Service API ──────────────────────────────────────────────────────────────

export const flightService = {
  async search(req: FlightSearchRequest): Promise<FlightSearchResponse> {
    const data = await apiClient.post<FlightSearchResponse>('/flights/search', req);
    if (!data || typeof data.searchId !== 'string' || !Array.isArray(data.flights)) {
      throw new Error('Flight search is unavailable. Please try again later.');
    }
    return data;
  },

  async quoteFare(searchId: string, optionId: string): Promise<FlightFareQuoteResponse> {
    const data = await apiClient.post<FlightFareQuoteResponse>('/flights/fare-quote', { searchId, optionId });
    if (!data || data.optionId !== optionId || typeof data.available !== 'boolean') {
      throw new Error('The airline fare could not be verified. Please search again.');
    }
    return data;
  },

  async book(req: FlightBookRequest): Promise<FlightBookResponse> {
    const data = await apiClient.post<FlightBookResponse>('/flights/book', req);
    if (!data?.bookingId || !['CONFIRMED', 'HOLD', 'FAILED'].includes(data.status)) {
      throw new Error('The airline booking response could not be verified. Please check your booking before retrying.');
    }
    if (data.status === 'FAILED') throw new Error('The airline could not confirm this booking. Please try another flight.');
    return data;
  },

  getAffiliateUrl(platform: 'EMT' | 'MMT', origin: string, destination: string, date: string): string {
    if (platform === 'EMT') {
      return `https://www.easemytrip.com/flights.html?from=${origin}&to=${destination}&date=${date}&aff=MANA_COMMUNITY`;
    }
    return `https://www.makemytrip.com/flight/search?itinerary=${origin}-${destination}-${date}&tripType=O&paxType=A-1_C-0_I-0&intl=false&cabinClass=E&campaign=affiliate_mana`;
  },
};
