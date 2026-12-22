import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../common/apiClient', () => ({ apiClient: { post: vi.fn() } }));

import { apiClient } from '../common/apiClient';
import { flightService, type FlightBookRequest, type FlightSearchResponse } from './flightService';

const bookingRequest: FlightBookRequest = {
  searchId: 'search-1',
  optionId: 'flight-1',
  passengers: [{
    firstName: 'Asha',
    lastName: 'Rao',
    dateOfBirth: '1990-01-01',
    gender: 'FEMALE',
    passengerType: 'ADULT',
  }],
};

describe('flightService', () => {
  beforeEach(() => vi.resetAllMocks());

  it('returns a real empty search result instead of inventing flights', async () => {
    const emptySearch: FlightSearchResponse = { searchId: 'search-1', flights: [], totalResults: 0, currency: 'INR' };
    vi.mocked(apiClient.post).mockResolvedValueOnce(emptySearch);

    await expect(flightService.search({ origin: 'BLR', destination: 'DEL', departureDate: '2027-01-01' }))
      .resolves.toEqual(emptySearch);
  });

  it('propagates a search outage instead of showing made-up inventory', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('offline'));

    await expect(flightService.search({ origin: 'BLR', destination: 'DEL', departureDate: '2027-01-01' }))
      .rejects.toThrow('offline');
  });

  it('does not provide a fallback fare when the airline quote cannot be verified', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('offline'));

    await expect(flightService.quoteFare('search-1', 'flight-1')).rejects.toThrow('offline');
  });

  it('does not turn a failed booking request into a confirmed reservation', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('offline'));

    await expect(flightService.book(bookingRequest)).rejects.toThrow('offline');
  });

  it('rejects an airline response that explicitly marks the booking failed', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      bookingId: 'booking-1',
      pnr: '',
      status: 'FAILED',
      totalAmount: 0,
      currency: 'INR',
      ticketNumbers: [],
    });

    await expect(flightService.book(bookingRequest)).rejects.toThrow('could not confirm');
  });
});
