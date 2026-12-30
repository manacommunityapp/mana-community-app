import { apiClient } from "../common/apiClient";

export type MovieLanguage = 'Hindi' | 'English' | 'Tamil' | 'Telugu' | 'Malayalam' | 'Kannada';
export type SeatType = 'CLASSIC' | 'PREMIUM' | 'RECLINER';

export interface Movie {
  id: string; title: string; language: MovieLanguage; genre: string[];
  rating: string; duration_mins: number; poster_emoji: string; backdrop_color: string;
  cast: string; director: string; release_date: string; certificate: 'U' | 'UA' | 'A';
  status: 'NOW_SHOWING' | 'COMING_SOON';
}

export interface Showtime {
  id: string; movie_id: string; theater: string; theater_screen: string;
  date: string; time: string; price_classic: number; price_premium: number;
  price_recliner: number; available_seats: number; total_seats: number;
  format: '2D' | '3D' | 'IMAX' | '4DX';
}

export interface SeatRow {
  row: string; seat_type: SeatType;
  seats: { number: number; status: 'AVAILABLE' | 'OCCUPIED' }[];
}

export interface BookingResult {
  booking_id: string; upi_intent_url: string | null; phone_pe_url: string | null;
  transaction_ref: string; amount: number; seats: string[]; qr_data: string;
}

function mapMovie(m: any): Movie {
  return {
    id: m.id,
    title: m.title,
    language: m.language,
    genre: Array.isArray(m.genre) ? m.genre : [],
    rating: m.rating,
    duration_mins: m.duration_mins ?? m.durationMins,
    poster_emoji: m.poster_emoji ?? m.posterEmoji,
    backdrop_color: m.backdrop_color ?? m.backdropColor,
    cast: m.cast,
    director: m.director,
    release_date: m.release_date ?? m.releaseDate,
    certificate: m.certificate,
    status: m.status,
  };
}

export const movieService = {
  async getMovies(): Promise<{ now_showing: Movie[]; coming_soon: Movie[] }> {
    const d = await apiClient.get<any>("/v1/movies");
    const nowShowing = d?.now_showing ?? d?.nowShowing;
    const comingSoon = d?.coming_soon ?? d?.comingSoon ?? [];
    if (!Array.isArray(nowShowing)) {
      throw new Error("Movie listings are currently unavailable.");
    }
    return {
      now_showing: nowShowing.map(mapMovie),
      coming_soon: Array.isArray(comingSoon) ? comingSoon.map(mapMovie) : [],
    };
  },
  async getShowtimes(movieId: string): Promise<Showtime[]> {
    const d = await apiClient.get<any[]>(`/v1/movies/${encodeURIComponent(movieId)}/showtimes`);
    if (!Array.isArray(d)) {
      throw new Error("Showtimes could not be loaded.");
    }
    return d.map((s: any) => ({
      id: s.id,
      movie_id: s.movie_id ?? s.movieId,
      theater: s.theater,
      theater_screen: s.theater_screen ?? s.theaterScreen,
      date: s.date,
      time: s.time,
      price_classic: s.price_classic ?? s.priceClassic,
      price_premium: s.price_premium ?? s.pricePremium,
      price_recliner: s.price_recliner ?? s.priceRecliner,
      available_seats: s.available_seats ?? s.availableSeats,
      total_seats: s.total_seats ?? s.totalSeats,
      format: s.format,
    }));
  },
  async getSeatLayout(showtimeId: string): Promise<SeatRow[]> {
    const d = await apiClient.get<any[]>(`/v1/movies/showtimes/${encodeURIComponent(showtimeId)}/seats`);
    if (!Array.isArray(d)) {
      throw new Error("Seat layout could not be loaded.");
    }
    return d.map((r: any) => ({
      row: r.row,
      seat_type: r.seat_type ?? r.seatType,
      seats: Array.isArray(r.seats) ? r.seats : [],
    }));
  },
  async bookTickets(payload: { showtime_id: string; movie_id: string; seats: string[]; seat_type: SeatType; amount: number }): Promise<BookingResult> {
    const d = await apiClient.post<any>("/v1/movies/book", {
      showtimeId: payload.showtime_id,
      movieId: payload.movie_id,
      seats: payload.seats,
      seatType: payload.seat_type,
      amount: payload.amount,
    });
    const bookingId = d?.booking_id ?? d?.bookingId;
    if (!bookingId) {
      throw new Error("Movie booking could not be initiated. No payment was made.");
    }
    return {
      booking_id: bookingId,
      upi_intent_url: d.upi_intent_url ?? d.upiIntentUrl ?? null,
      phone_pe_url: d.phone_pe_url ?? d.phonePeUrl ?? null,
      transaction_ref: d.transaction_ref ?? d.transactionRef,
      amount: d.amount ?? payload.amount,
      seats: d.seats ?? payload.seats,
      qr_data: d.qr_data ?? d.qrData ?? "",
    };
  },
};
