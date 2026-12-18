import { apiClient } from "../common/apiClient";

export interface PaymentContactPersonDto {
  id: string;
  name: string;
  role: string;
  flatNo: string;
  phone: string;
}

export interface CorporatePackageDto {
  id: string;
  title: string;
  amount: string;
  badge: string;
  features: string[];
  color: string;
  totalSlots: string;
  claimedSlots: string;
}

export interface DonationSchemeDto {
  id: string;
  title: string;
  amount: string;
  desc: string;
  badge: string;
  category: string;
}

export interface EventProspectusDto {
  id?: number;
  eventId?: number;
  eventTitle?: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  qrCodeUrl: string;
  helplines: string[];
  contacts: PaymentContactPersonDto[];
  packages: CorporatePackageDto[];
  donations: DonationSchemeDto[];
  updatedAt?: string;
}

export const EMPTY_PROSPECTUS: EventProspectusDto = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  ifscCode: "",
  upiId: "",
  qrCodeUrl: "",
  helplines: [],
  contacts: [],
  packages: [],
  donations: [],
};

export const eventProspectusService = {
  /**
   * Loads the saved prospectus. A 404 means no prospectus has been configured yet and resolves
   * to an empty record; other failures propagate so the UI can show a real error state.
   */
  async getProspectus(eventId?: number): Promise<EventProspectusDto> {
    const url = eventId ? `/events/prospectus?eventId=${eventId}` : "/events/prospectus";
    try {
      const data = await apiClient.get<EventProspectusDto | null>(url);
      if (!data) return { ...EMPTY_PROSPECTUS };
      return {
        ...EMPTY_PROSPECTUS,
        ...data,
        helplines: Array.isArray(data.helplines) ? data.helplines : [],
        contacts: Array.isArray(data.contacts) ? data.contacts : [],
        packages: Array.isArray(data.packages) ? data.packages : [],
        donations: Array.isArray(data.donations) ? data.donations : [],
      };
    } catch (err: any) {
      if (err?.status === 404) return { ...EMPTY_PROSPECTUS };
      throw err;
    }
  },

  async saveProspectus(dto: EventProspectusDto): Promise<EventProspectusDto> {
    return apiClient.post<EventProspectusDto>("/events/prospectus", dto);
  },
};
