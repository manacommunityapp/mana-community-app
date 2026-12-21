export type VisitorPassStatus = "PENDING" | "APPROVED" | "CHECKED_IN" | "CHECKED_OUT" | "REJECTED" | "DENIED" | "EXPIRED" | string;

export interface VisitorPass {
  id: number;
  passCode: string;
  visitorName: string;
  visitorPhone?: string | null;
  vehicleNumber?: string | null;
  purpose?: string | null;
  passType?: string | null;
  status: VisitorPassStatus;
  expectedAt?: string | null;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  flatNumber?: string | null;
  residentName?: string | null;
  communityId?: number | null;
  createdAt?: string | null;
}

export interface VisitorPassRequest {
  visitorName: string;
  visitorPhone?: string;
  vehicleNumber?: string;
  purpose?: string;
  passType?: string;
  expectedAt?: string;
  flatNumber?: string;
  residentId?: number;
  gate?: string;
  guard?: string;
}

export interface VisitorQrScanResponse {
  result: string;
  message: string;
  pass?: VisitorPass | null;
  firstCheckedInAt?: string | null;
}
