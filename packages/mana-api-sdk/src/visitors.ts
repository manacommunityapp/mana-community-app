import type { VisitorPass, VisitorPassRequest, VisitorQrScanResponse } from "@manacommunityapp/types";
import type { OperationsParcel, ReceiveOperationsParcelRequest } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface VisitorOperationsApi {
  getActivePasses(): Promise<VisitorPass[]>;
  getTodayPasses(): Promise<VisitorPass[]>;
  createWalkIn(request: VisitorPassRequest, idempotencyKey: string): Promise<VisitorPass>;
  checkIn(passId: number, gate?: string, guard?: string): Promise<VisitorPass>;
  checkOut(passId: number, gate?: string, guard?: string): Promise<VisitorPass>;
  scanQr(token: string, gateId?: string, guardName?: string): Promise<VisitorQrScanResponse>;
}

export interface OperationsParcelApi {
  getPendingParcels(): Promise<OperationsParcel[]>;
  receiveParcel(request: ReceiveOperationsParcelRequest): Promise<OperationsParcel>;
  acknowledgeParcel(parcelId: number, otp: string): Promise<OperationsParcel>;
}

export function createVisitorOperationsApi(client: ApiClient): VisitorOperationsApi {
  return {
    getActivePasses: () => client.get<VisitorPass[]>("/visitors/active"),
    getTodayPasses: () => client.get<VisitorPass[]>("/visitors/today"),
    createWalkIn: (request, idempotencyKey) => client.post<VisitorPass>("/visitors/walk-in", request, { idempotencyKey }),
    checkIn: (passId, gate, guard) => client.put<VisitorPass>(`/visitors/${passId}/check-in`, undefined, { params: { gate, guard } }),
    checkOut: (passId, gate, guard) => client.put<VisitorPass>(`/visitors/${passId}/check-out`, undefined, { params: { gate, guard } }),
    scanQr: (token, gateId, guardName) => client.post<VisitorQrScanResponse>("/visitors/scan", { token, gateId, guardName }),
  };
}

export function createOperationsParcelApi(client: ApiClient): OperationsParcelApi {
  return {
    getPendingParcels: () => client.get<OperationsParcel[]>("/parcels/pending"),
    receiveParcel: (request) => client.post<OperationsParcel>("/parcels/receive", request),
    acknowledgeParcel: (parcelId, otp) => client.post<OperationsParcel>(`/parcels/${parcelId}/acknowledge`, { otp }),
  };
}
