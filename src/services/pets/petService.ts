import { apiClient } from "../common/apiClient";

export type PetSpecies = "DOG" | "CAT" | "BIRD" | "RABBIT" | "FISH" | "OTHER";
export type PetServiceType = "VET" | "WALKER" | "GROOMER" | "TRAINER" | "SITTER" | "BOARDING";

export interface Pet {
  id: number;
  name: string;
  species: PetSpecies | string;
  breed?: string;
  gender?: string;
  ageMonths?: number;
  ageYears?: number;
  color?: string;
  photoUrl?: string;
  ownerId?: number;
  ownerName: string;
  ownerPhone?: string;
  ownerFlat?: string;
  tower?: string;
  flatNumber?: string;
  communityId?: number;
  isVaccinated?: boolean;
  vaccineExpiryDate?: string;
  microchipNumber?: string;
  specialNotes?: string;
  status?: "ACTIVE" | "INACTIVE" | "RELOCATED";
  createdAt?: string;
}

export interface PetRegistrationPayload {
  name: string;
  species: PetSpecies | string;
  breed?: string;
  ageMonths?: number;
  ageYears?: number;
  color?: string;
  imageUrl?: string;
  photoUrl?: string;
  isVaccinated: boolean;
  vaccineExpiryDate?: string;
  lastVaccinationDate?: string;
  microchipId?: string;
  microchipNumber?: string;
  // Legacy form-only fields. The API derives ownership and unit from the signed-in user.
  ownerName?: string;
  ownerPhone?: string;
  tower?: string;
  flatNumber?: string;
  gender?: string;
  isFriendlyWithKids?: boolean;
  isFriendlyWithPets?: boolean;
  specialNotes?: string;
  vetName?: string;
  vetContact?: string;
}

export interface PetServiceProvider {
  id: string | number;
  name: string;
  serviceType: PetServiceType | string;
  description: string;
  contactNumber: string;
  email?: string;
  clinicOrAddress?: string;
  priceRange: string;
  basePrice: number;
  rating: number;
  reviewCount: number;
  photoUrl?: string;
  isVerified: boolean;
  isAvailable: boolean;
  availableHours?: string;
}

export interface PetBookingPayload {
  petId: string | number;
  petName?: string;
  userName: string;
  userPhone?: string;
  tower: string;
  flatNumber: string;
  bookingDate: string;
  timeSlot: string;
  notes?: string;
}

export interface PetBooking {
  id: string | number;
  providerId: string | number;
  providerName: string;
  serviceType: string;
  petId: string | number;
  petName: string;
  userName: string;
  userPhone?: string;
  tower: string;
  flatNumber: string;
  bookingDate: string;
  timeSlot: string;
  notes?: string;
  status: "CONFIRMED" | "PENDING" | "COMPLETED" | "CANCELLED";
  amount?: number;
  createdAt?: string;
}

interface PetApiDto {
  id: number;
  name: string;
  species: string;
  breed?: string | null;
  gender?: string | null;
  color?: string | null;
  ageMonths?: number | null;
  microchipId?: string | null;
  isVaccinated?: boolean;
  vaccinated?: boolean;
  vaccineExpiryDate?: string | null;
  registrationDate?: string | null;
  status: string;
  imageUrl?: string | null;
  ownerName?: string | null;
  ownerFlat?: string | null;
  communityId?: number | null;
}

function fromApiPet(dto: PetApiDto): Pet {
  return {
    id: dto.id,
    name: dto.name,
    species: dto.species,
    breed: dto.breed || undefined,
    gender: dto.gender || undefined,
    color: dto.color || undefined,
    ageMonths: dto.ageMonths ?? undefined,
    ageYears: dto.ageMonths == null ? undefined : Math.floor(dto.ageMonths / 12),
    microchipNumber: dto.microchipId || undefined,
    isVaccinated: Boolean(dto.isVaccinated ?? dto.vaccinated),
    vaccineExpiryDate: dto.vaccineExpiryDate || undefined,
    createdAt: dto.registrationDate || undefined,
    status: dto.status as Pet["status"],
    photoUrl: dto.imageUrl || undefined,
    ownerName: dto.ownerName || "Community member",
    ownerFlat: dto.ownerFlat || undefined,
    flatNumber: dto.ownerFlat || undefined,
    communityId: dto.communityId ?? undefined,
  };
}

function filterPets(pets: Pet[], species?: string, search?: string): Pet[] {
  const normalizedSearch = search?.trim().toLocaleLowerCase();
  return pets.filter((pet) => {
    if (species && species !== "ALL" && pet.species.toUpperCase() !== species.toUpperCase()) return false;
    if (!normalizedSearch) return true;
    return [pet.name, pet.breed, pet.ownerName, pet.ownerFlat]
      .some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
  });
}

export const petService = {
  /** Community directory backed by the authenticated resident's community. */
  async getPets(species?: string, search?: string): Promise<Pet[]> {
    const response = await apiClient.get<PetApiDto[]>("/pets", { bypassCache: true });
    return filterPets(response.map(fromApiPet), species, search);
  },

  /** The backend derives owner and community from the authenticated session. */
  async registerPet(payload: PetRegistrationPayload): Promise<Pet> {
    const ageMonths = payload.ageMonths ?? (payload.ageYears == null ? undefined : Math.round(payload.ageYears * 12));
    const response = await apiClient.post<PetApiDto>("/pets", {
      name: payload.name.trim(),
      species: payload.species,
      breed: payload.breed?.trim() || undefined,
      gender: payload.gender || undefined,
      color: payload.color?.trim() || undefined,
      ageMonths,
      microchipId: (payload.microchipId || payload.microchipNumber)?.trim() || undefined,
      imageUrl: payload.imageUrl || payload.photoUrl || undefined,
      isVaccinated: payload.isVaccinated,
      vaccineExpiryDate: payload.vaccineExpiryDate || payload.lastVaccinationDate || undefined,
    });
    return fromApiPet(response);
  },

  async getPetServices(type?: string): Promise<PetServiceProvider[]> {
    const query = type && type !== "ALL" ? `?type=${encodeURIComponent(type)}` : "";
    return apiClient.get<PetServiceProvider[]>(`/pets/services${query}`, { bypassCache: true });
  },

  async bookPetService(providerId: string | number, payload: PetBookingPayload): Promise<PetBooking> {
    return apiClient.post<PetBooking>(`/pets/services/${encodeURIComponent(String(providerId))}/book`, payload);
  },

  async getMyPets(): Promise<Pet[]> {
    const response = await apiClient.get<PetApiDto[]>("/pets/mine", { bypassCache: true });
    return response.map(fromApiPet);
  },

  async getMyBookings(): Promise<PetBooking[]> {
    return apiClient.get<PetBooking[]>("/pets/bookings/mine", { bypassCache: true });
  },
};
