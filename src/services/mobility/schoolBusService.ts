import { apiClient } from "../common/apiClient";

export interface BusRoute {
  id: number;
  routeNumber: string;
  routeName: string;
  schoolName: string;
  driverName: string;
  driverPhone: string;
  attendantName: string;
  attendantPhone: string;
  busNumber: string;
  capacity: number;
  occupancy: number;
  status: "ON_TIME" | "DELAYED" | "AT_GATE" | "COMPLETED" | "IDLE";
  etaMinutes: number;
  speedKmph: number;
  currentStop: string;
  nextStop: string;
  morningPickupTime: string;
  afternoonDropTime: string;
  liveCoordinates: {
    lat: number;
    lng: number;
    progressPercent: number;
  };
}

export interface StudentPassenger {
  id: number;
  routeId: number;
  studentName: string;
  gradeClass: string;
  parentName: string;
  parentPhone: string;
  unitNumber: string;
  stopName: string;
  rfidCardNumber: string;
  boardingStatus: "BOARDED" | "DEBOARDED" | "ABSENT" | "EXPECTED";
  lastScanTimestamp?: string;
  temperature?: number;
}

export interface GeofenceAlertConfig {
  proximityMeters: number;
  notifyOnSchoolDeparture: boolean;
  notifyOnGateArrival: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
}

export interface BusStop {
  id: number;
  name: string;
  eta: string;
  reached: boolean;
}

export interface SchoolBus {
  id: number;
  busNumber: string;
  routeNumber: string;
  routeName?: string;
  schoolName: string;
  driverName: string;
  driverPhone: string;
  attendantName?: string;
  attendantPhone?: string;
  speedKmph?: number;
  currentSpeedKmph?: number;
  etaMinutes: number;
  capacity: number;
  currentOccupancy?: number;
  studentsOnboard?: number;
  status: string;
  currentLocation?: {
    lat: number;
    lng: number;
    speed?: number;
    updatedAt?: string;
  };
  currentAddress?: string;
  stops: BusStop[];
}

export interface RegisteredChild {
  id: number;
  name: string;
  grade: string;
  schoolName: string;
  stopName: string;
  busId?: number;
  assignedBusId?: number;
  busNumber?: string;
  rfidCardNumber?: string;
  status?: string;
}

export interface BusTripLog {
  id: number;
  childId: number;
  direction?: string;
  date?: string;
  tripDate?: string;
  tripType?: "MORNING_PICKUP" | "AFTERNOON_DROP";
  boardedAt?: string;
  deboardedAt?: string;
  pickedUpAt?: string;
  departureTime?: string;
  droppedOffAt?: string;
  arrivalTime?: string;
  status: "ON_BUS" | "REACHED_SCHOOL" | "REACHED_HOME" | "MISSED";
}

export interface RegisterChildRequest {
  name: string;
  grade: string;
  schoolName: string;
  stopName: string;
  busId?: number;
}

export const schoolBusService = {
  async listRoutes(): Promise<BusRoute[]> {
    const res = await apiClient.get<BusRoute[]>("/mobility/school-bus/routes");
    return res ?? [];
  },

  async getRoute(routeId: number): Promise<BusRoute> {
    return await apiClient.get<BusRoute>(`/mobility/school-bus/routes/${routeId}`);
  },

  async getPassengers(routeId: number): Promise<StudentPassenger[]> {
    const res = await apiClient.get<StudentPassenger[]>(`/mobility/school-bus/routes/${routeId}/passengers`);
    return res ?? [];
  },

  async updateGeofenceAlerts(routeId: number, config: GeofenceAlertConfig): Promise<GeofenceAlertConfig> {
    return await apiClient.put<GeofenceAlertConfig>(`/mobility/school-bus/routes/${routeId}/geofence`, config);
  },

  async getMyChildren(): Promise<RegisteredChild[]> {
    const res = await apiClient.get<RegisteredChild[]>("/mobility/school-bus/my-children");
    return res ?? [];
  },

  async getAvailableBuses(): Promise<SchoolBus[]> {
    const res = await apiClient.get<SchoolBus[]>("/mobility/school-bus/buses");
    return res ?? [];
  },

  async getTripHistory(childId: number): Promise<BusTripLog[]> {
    const res = await apiClient.get<BusTripLog[]>(`/mobility/school-bus/children/${childId}/trips`);
    return res ?? [];
  },

  async registerChild(req: RegisterChildRequest): Promise<RegisteredChild> {
    return await apiClient.post<RegisteredChild>("/mobility/school-bus/register-child", req);
  },
};
