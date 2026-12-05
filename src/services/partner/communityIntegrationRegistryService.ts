import { apiClient } from "../common/apiClient";

export type CommunityIntegrationStatus =
  | "PLANNED"
  | "CONFIGURED"
  | "TESTING"
  | "ACTIVE"
  | "DEGRADED"
  | "DISABLED"
  | "BLOCKED";

export type CommunityIntegrationEnvironment = "SANDBOX" | "LIVE" | "LOCAL";

export interface CommunityIntegrationRegistryEntry {
  id: number;
  communityId: number;
  integrationCode: string;
  category: string;
  providerName: string;
  instanceName: string;
  integrationModel?: string | null;
  environment: CommunityIntegrationEnvironment;
  status: CommunityIntegrationStatus;
  supportOwner?: string | null;
  secretReference?: string | null;
  notes?: string | null;
  evidenceReference?: string | null;
  lastVerifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityIntegrationRegistryInput {
  integrationCode: string;
  category: string;
  providerName: string;
  instanceName: string;
  integrationModel?: string;
  environment: CommunityIntegrationEnvironment;
  status: CommunityIntegrationStatus;
  supportOwner?: string;
  /** Identifier/path in an approved secret manager; never the credential value. */
  secretReference?: string;
  notes?: string;
  /** Link to a deployment ticket, test report, or vendor sign-off. */
  evidenceReference?: string;
}

const collectionPath = (communityId: number) =>
  `/admin/communities/${communityId}/integration-registry`;

export const communityIntegrationRegistryService = {
  list(communityId: number): Promise<CommunityIntegrationRegistryEntry[]> {
    return apiClient.get<CommunityIntegrationRegistryEntry[]>(collectionPath(communityId), {
      bypassCache: true,
    });
  },

  create(
    communityId: number,
    input: CommunityIntegrationRegistryInput,
  ): Promise<CommunityIntegrationRegistryEntry> {
    return apiClient.post<CommunityIntegrationRegistryEntry>(collectionPath(communityId), input);
  },

  update(
    communityId: number,
    entryId: number,
    input: CommunityIntegrationRegistryInput,
  ): Promise<CommunityIntegrationRegistryEntry> {
    return apiClient.put<CommunityIntegrationRegistryEntry>(
      `${collectionPath(communityId)}/${entryId}`,
      input,
    );
  },
};
