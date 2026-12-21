export interface OperationsParcel {
  id: number;
  communityId: number;
  flatNumber: string;
  residentUserId?: number | null;
  senderName?: string | null;
  courierName?: string | null;
  trackingNumber?: string | null;
  description?: string | null;
  status: string;
  receivedBy: number;
  receivedAt: string;
  notifiedAt?: string | null;
  pickedUpBy?: number | null;
  pickedUpAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface ReceiveOperationsParcelRequest {
  flatNumber: string;
  residentUserId?: number;
  senderName?: string;
  courierName?: string;
  trackingNumber?: string;
  description?: string;
  notes?: string;
}
