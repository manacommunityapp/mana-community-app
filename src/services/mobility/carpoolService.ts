import { apiClient } from "../common/apiClient";

export interface CarpoolRide {
  id: number;
  driverId: number;
  driverName: string;
  driverPhone: string;
  driverRating: number;
  unitNumber: string;
  vehicleModel: string;
  vehiclePlate: string;
  vehicleColor: string;
  origin: string;
  destination: string;
  waypoints: string[];
  departureDate: string;
  departureTime: string;
  totalSeats: number;
  availableSeats: number;
  costPerSeat: number;
  ladiesOnly: boolean;
  smokingAllowed: boolean;
  acAvailable: boolean;
  recurringWeekdays: string[];
  status: "OPEN" | "FULL" | "IN_TRANSIT" | "COMPLETED" | "CANCELLED";
  notes?: string;
  passengers?: RideBooking[];
}

export interface RideBooking {
  id: number;
  rideId: number;
  passengerId: number;
  passengerName: string;
  passengerPhone: string;
  passengerUnit: string;
  seatsBooked: number;
  totalCost: number;
  status: "CONFIRMED" | "CANCELLED";
  bookedAt: string;
}

export interface CreateRideRequest {
  origin: string;
  destination: string;
  waypoints?: string[];
  departureDate: string;
  departureTime: string;
  totalSeats: number;
  costPerSeat: number;
  vehicleModel: string;
  vehiclePlate: string;
  vehicleColor?: string;
  ladiesOnly?: boolean;
  recurringWeekdays?: string[];
  notes?: string;
}

export interface BookRideRequest {
  seats: number;
  pickupPoint?: string;
  notes?: string;
}

function toIsoDepartureTime(departureDate: string, departureTime: string): string {
  const cleanTime = (departureTime || "08:30").trim();
  const match12h = cleanTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hours = 8;
  let minutes = 30;
  if (match12h) {
    hours = Number(match12h[1]);
    minutes = Number(match12h[2]);
    const meridiem = match12h[3].toUpperCase();
    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
  } else {
    const match24h = cleanTime.match(/^(\d{1,2}):(\d{2})/);
    if (match24h) {
      hours = Number(match24h[1]);
      minutes = Number(match24h[2]);
    }
  }
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const baseDate = departureDate || new Date().toISOString().split("T")[0];
  const parsed = new Date(`${baseDate}T${hh}:${mm}:00`);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function mapOfferToRide(raw: any): CarpoolRide {
  const iso = typeof raw.departureTime === "string" ? raw.departureTime : new Date().toISOString();
  const d = new Date(iso);
  const departureDate = Number.isNaN(d.getTime())
    ? new Date().toISOString().split("T")[0]
    : d.toISOString().split("T")[0];
  const formattedTime = Number.isNaN(d.getTime())
    ? String(raw.departureTime || "08:30 AM")
    : d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  return {
    id: Number(raw.id),
    driverId: Number(raw.driverUserId ?? raw.driverId ?? 0),
    driverName: raw.driverName || "Resident Driver",
    driverPhone: raw.driverPhone || "",
    driverRating: Number(raw.rating ?? raw.driverRating ?? 4.8),
    unitNumber: raw.unitNumber || raw.communityName || "Resident",
    vehicleModel: raw.vehicleModel || "Vehicle",
    vehiclePlate: raw.vehicleNumber || raw.vehiclePlate || "",
    vehicleColor: raw.vehicleColor || "Silver",
    origin: raw.origin || "",
    destination: raw.destination || "",
    waypoints: Array.isArray(raw.waypoints) ? raw.waypoints : [],
    departureDate: raw.departureDate || departureDate,
    departureTime: formattedTime,
    totalSeats: Number(raw.totalSeats ?? 3),
    availableSeats: Number(raw.availableSeats ?? 1),
    costPerSeat: Number(raw.pricePerSeat ?? raw.costPerSeat ?? 0),
    ladiesOnly: Boolean(raw.ladiesOnly),
    smokingAllowed: Boolean(raw.smokingAllowed),
    acAvailable: raw.acAvailable !== false,
    recurringWeekdays: Array.isArray(raw.recurringWeekdays) ? raw.recurringWeekdays : [],
    status: (raw.status as CarpoolRide["status"]) || "OPEN",
    notes: raw.notes,
    passengers: Array.isArray(raw.passengers) ? raw.passengers : [],
  };
}

export const carpoolService = {
  async listRides(filter?: { destination?: string; date?: string; ladiesOnly?: boolean }): Promise<CarpoolRide[]> {
    const res = await apiClient.get<any>("/mobility/carpool/offers", {
      params: filter?.destination ? { destination: filter.destination } : undefined,
    });
    const rawList = Array.isArray(res) ? res : (Array.isArray(res?.content) ? res.content : []);
    const rides: CarpoolRide[] = rawList.map(mapOfferToRide);
    return filter?.ladiesOnly ? rides.filter((r) => r.ladiesOnly) : rides;
  },

  async getRide(id: number): Promise<CarpoolRide> {
    const offer = await apiClient.get<any>(`/mobility/carpool/offers/${id}`);
    return mapOfferToRide(offer);
  },

  async createRide(req: CreateRideRequest): Promise<CarpoolRide> {
    const created = await apiClient.post<any>("/mobility/carpool/offers", {
      origin: req.origin,
      destination: req.destination,
      departureTime: toIsoDepartureTime(req.departureDate, req.departureTime),
      totalSeats: req.totalSeats,
      pricePerSeat: req.costPerSeat,
      vehicleModel: req.vehicleModel,
      vehicleNumber: req.vehiclePlate,
    });
    return mapOfferToRide(created);
  },

  async bookSeat(rideId: number, req: BookRideRequest): Promise<RideBooking> {
    await apiClient.post<void>(`/mobility/carpool/offers/${rideId}/join`, { seats: req.seats });
    return {
      id: Date.now(),
      rideId,
      passengerId: 0,
      passengerName: "You (Resident)",
      passengerPhone: "",
      passengerUnit: req.pickupPoint || "",
      seatsBooked: req.seats,
      totalCost: 0,
      status: "CONFIRMED",
      bookedAt: new Date().toISOString(),
    };
  },

  async cancelBooking(rideId: number, _bookingId: number): Promise<{ success: boolean }> {
    await apiClient.post<void>(`/mobility/journeys/offers/${rideId}/leave`, {});
    return { success: true };
  },
};
