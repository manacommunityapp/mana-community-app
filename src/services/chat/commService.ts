import { apiClient, buildTenantAndTraceHeaders } from "../common/apiClient";
import type { MediaResponse, PresignedUrlResponse } from "../files/mediaService";

export type CommConversationScope = "SINGLE_COMMUNITY" | "INTER_COMMUNITY";
export type CommConversationType =
  | "DIRECT"
  | "GROUP"
  | "COMMUNITY"
  | "SCHOOL_GROUP"
  | "SPORTS_GROUP"
  | "EVENT_GROUP"
  | "VENDOR_CUSTOMER"
  | "ADMIN_BROADCAST"
  | "INTER_COMMUNITY"
  | "CONTEXTUAL"
  | "SAVED_NOTES";

export type CommMessageType =
  | "TEXT"
  | "IMAGE"
  | "VIDEO"
  | "DOCUMENT"
  | "VOICE"
  | "POLL"
  | "LOCATION"
  | "SYSTEM";

export type CommContextType =
  | "COMMUNITY"
  | "EVENT"
  | "SPORTS"
  | "SPORTS_BOOKING"
  | "MANA_FRESH"
  | "INTERIORS"
  | "EDUCATION"
  | "VENDOR"
  | "HRM"
  | "MANA_BUDDY";

export type CommReportStatus = "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "DISMISSED";

export interface CommMemberView {
  userId: number;
  fullName: string;
  role: string;
  flatNo?: string | null;
  isOnline: boolean;
  lastSeenAt?: string | null;
  lastDeliveredSeq: number;
  lastReadSeq: number;
  joinedAt?: string | null;
}

export interface CommConversationView {
  id: string;
  legacyId?: number | null;
  communityId?: number | null;
  scope: CommConversationScope;
  type: CommConversationType;
  title?: string | null;
  description?: string | null;
  avatarMediaId?: number | null;
  contextType?: string | null;
  contextId?: string | null;
  broadcastOnly: boolean;
  isEncrypted: boolean;
  isGroup: boolean;
  isMuted: boolean;
  mutedUntil?: string | null;
  isArchived: boolean;
  isPinned: boolean;
  myRole?: string | null;
  lastMessageSeq: number;
  lastMessagePreview?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  memberCount: number;
  directPeer?: CommMemberView | null;
  members: CommMemberView[];
  createdAt: string;
}

export interface CommAttachmentInput {
  mediaObjectId?: number;
  storageKey?: string;
  thumbnailKey?: string;
  compressedKey?: string;
  fileName?: string;
  mimeType: string;
  sizeBytes?: number;
  durationMs?: number;
  width?: number;
  height?: number;
  waveformJson?: string;
}

export interface CommAttachmentView {
  id: string;
  mediaObjectId?: number | null;
  storageKey?: string | null;
  url?: string | null;
  thumbnailUrl?: string | null;
  fileName?: string | null;
  mimeType: string;
  sizeBytes: number;
  durationMs?: number | null;
  width?: number | null;
  height?: number | null;
  waveformJson?: string | null;
  scanStatus: string;
}

export interface CommReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  userIds: number[];
}

export interface CommMentionView {
  mentionedUserId?: number | null;
  mentionType: string;
  offsetStart?: number | null;
  offsetLength?: number | null;
}

export interface CommMessageView {
  id: string;
  conversationId: string;
  seqNo: number;
  senderId: number;
  senderName: string;
  clientMessageId?: string | null;
  messageType: CommMessageType;
  content?: string | null;
  metadata?: Record<string, any> | null;
  replyToMessageId?: string | null;
  replyToPreview?: {
    id: string;
    senderId: number;
    senderName: string;
    messageType: CommMessageType;
    contentPreview?: string | null;
  } | null;
  forwardedFromMessageId?: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  isPinned: boolean;
  isStarredByMe: boolean;
  attachments: CommAttachmentView[];
  reactions: CommReactionSummary[];
  mentions: CommMentionView[];
  deliveredCount: number;
  readCount: number;
  createdAt: string;
  editedAt?: string | null;
}

export interface CommMessagePageView {
  messages: CommMessageView[];
  nextBeforeSeq?: number | null;
  latestSeq: number;
  hasMore: boolean;
}

export interface CommEditHistoryView {
  id: string;
  previousContent: string;
  editedBy: number;
  editedAt: string;
}

export interface CommGroupInviteView {
  id: string;
  conversationId: string;
  inviteCode: string;
  status: string;
  maxUses?: number | null;
  useCount: number;
  expiresAt?: string | null;
  createdAt: string;
}

export interface CommBlockedUserView {
  id: string;
  blockedUserId: number;
  fullName: string;
  reason?: string | null;
  createdAt: string;
}

export interface CommMessageReportView {
  id: string;
  messageId: string;
  conversationId: string;
  communityId?: number | null;
  reporterUserId: number;
  reporterName: string;
  messageContent?: string | null;
  senderId?: number | null;
  reasonCode: string;
  details?: string | null;
  status: CommReportStatus;
  reviewedBy?: number | null;
  reviewedAt?: string | null;
  resolutionNotes?: string | null;
  createdAt: string;
}

export interface CommUserPreferenceDto {
  showOnlineStatus: boolean;
  showLastSeen: boolean;
  sendReadReceipts: boolean;
  mediaAutoDownload: boolean;
  enterToSend: boolean;
  quietHoursEnabled: boolean;
  quietStart?: string | null;
  quietEnd?: string | null;
  allowNonContactDm: boolean;
}

export interface CommDailyActivityPoint {
  day: string;
  date: string;
  messageCount: number;
}

export interface CommAdminGroupView {
  id: string;
  communityId?: number | null;
  title?: string | null;
  description?: string | null;
  type: string;
  scope: string;
  visibility: string;
  approvalStatus: string;
  broadcastOnly: boolean;
  requiresApproval: boolean;
  isActive: boolean;
  memberCount: number;
  lastMessageAt?: string | null;
  createdAt: string;
}

export interface CommPendingJoinRequestView {
  memberId: string;
  conversationId: string;
  groupTitle: string;
  userId: number;
  userName: string;
  flatNo?: string | null;
  requestedAt: string;
}

export interface CommAdminDeviceView {
  id: string;
  userId: number;
  userName: string;
  platform: string;
  pushProvider: string;
  appVersion?: string | null;
  isActive: boolean;
  lastSeenAt?: string | null;
}

export interface CommAdminAuditLogView {
  id: number;
  userId?: number | null;
  action: string;
  module: string;
  entityName?: string | null;
  entityId?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  createdAt: string;
}

export interface CommAdminOverview {
  totalConversations: number;
  activeBroadcastChannels: number;
  openReports: number;
  activeWsConnections: number;
  activeDevices: number;
  recentReports: CommMessageReportView[];
  messagesToday?: number;
  activeGroupsCount?: number;
  totalMembersCount?: number;
  pendingApprovalsCount?: number;
  dailyActivity?: CommDailyActivityPoint[];
  pendingJoinRequests?: CommPendingJoinRequestView[];
}

export interface CreateConversationPayload {
  type: CommConversationType;
  scope?: CommConversationScope;
  title?: string;
  description?: string;
  communityId?: number;
  contextType?: string;
  contextId?: string;
  broadcastOnly?: boolean;
  isEncrypted?: boolean;
  memberUserIds?: number[];
}

export interface SendMessagePayload {
  clientMessageId?: string;
  messageType: CommMessageType;
  content?: string;
  metadata?: Record<string, any>;
  replyToMessageId?: string | null;
  attachments?: CommAttachmentInput[];
}

export function generateClientUuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const commService = {
  listConversations(filter = "ALL"): Promise<CommConversationView[]> {
    return apiClient.get<CommConversationView[]>(`/comm/conversations?filter=${encodeURIComponent(filter)}`);
  },

  createConversation(payload: CreateConversationPayload): Promise<CommConversationView> {
    return apiClient.post<CommConversationView>("/comm/conversations", payload);
  },

  startDirect(targetUserId: number): Promise<CommConversationView> {
    return apiClient.post<CommConversationView>("/comm/conversations/direct", { targetUserId });
  },

  getSavedNotes(): Promise<CommConversationView> {
    return apiClient.post<CommConversationView>("/comm/conversations/saved-notes");
  },

  getConversation(id: string): Promise<CommConversationView> {
    return apiClient.get<CommConversationView>(`/comm/conversations/${id}`);
  },

  updateConversation(id: string, payload: { title?: string; description?: string; broadcastOnly?: boolean }): Promise<CommConversationView> {
    return apiClient.patch<CommConversationView>(`/comm/conversations/${id}`, payload);
  },

  updateMemberSettings(
    id: string,
    payload: { isMuted?: boolean; mutedUntil?: string | null; isArchived?: boolean; isPinned?: boolean }
  ): Promise<CommConversationView> {
    return apiClient.patch<CommConversationView>(`/comm/conversations/${id}/settings`, payload);
  },

  addMembers(id: string, userIds: number[], role: "MEMBER" | "MODERATOR" | "ADMIN" = "MEMBER"): Promise<CommConversationView> {
    return apiClient.post<CommConversationView>(`/comm/conversations/${id}/members`, { userIds, role });
  },

  removeMember(id: string, targetUserId: number): Promise<void> {
    return apiClient.delete<void>(`/comm/conversations/${id}/members/${targetUserId}`);
  },

  createInvite(id: string, maxUses = 50, expiresInHours = 72): Promise<CommGroupInviteView> {
    return apiClient.post<CommGroupInviteView>(`/comm/conversations/${id}/invites`, { maxUses, expiresInHours });
  },

  joinByInvite(inviteCode: string): Promise<CommConversationView> {
    return apiClient.post<CommConversationView>("/comm/invites/join", { inviteCode });
  },

  getMessages(id: string, opts?: { beforeSeq?: number; afterSeq?: number; limit?: number }): Promise<CommMessagePageView> {
    const params = new URLSearchParams();
    if (opts?.beforeSeq != null) params.set("beforeSeq", String(opts.beforeSeq));
    if (opts?.afterSeq != null) params.set("afterSeq", String(opts.afterSeq));
    params.set("limit", String(opts?.limit ?? 40));
    return apiClient.get<CommMessagePageView>(`/comm/conversations/${id}/messages?${params.toString()}`, { bypassCache: true });
  },

  sendMessage(id: string, payload: SendMessagePayload): Promise<CommMessageView> {
    return apiClient.post<CommMessageView>(`/comm/conversations/${id}/messages`, {
      ...payload,
      clientMessageId: payload.clientMessageId || generateClientUuid(),
    });
  },

  editMessage(id: string, messageId: string, content: string): Promise<CommMessageView> {
    return apiClient.patch<CommMessageView>(`/comm/conversations/${id}/messages/${messageId}`, { content });
  },

  getEditHistory(id: string, messageId: string): Promise<CommEditHistoryView[]> {
    return apiClient.get<CommEditHistoryView[]>(`/comm/conversations/${id}/messages/${messageId}/history`);
  },

  deleteMessage(id: string, messageId: string, scope: "EVERYONE" | "FOR_ME" = "EVERYONE"): Promise<void> {
    return apiClient.delete<void>(`/comm/conversations/${id}/messages/${messageId}?scope=${scope}`);
  },

  togglePin(id: string, messageId: string): Promise<CommMessageView> {
    return apiClient.post<CommMessageView>(`/comm/conversations/${id}/messages/${messageId}/pin`);
  },

  listPinned(id: string): Promise<CommMessageView[]> {
    return apiClient.get<CommMessageView[]>(`/comm/conversations/${id}/pinned`);
  },

  toggleStar(messageId: string): Promise<{ starred: boolean }> {
    return apiClient.post<{ starred: boolean }>(`/comm/messages/${messageId}/star`);
  },

  listStarred(): Promise<CommMessageView[]> {
    return apiClient.get<CommMessageView[]>("/comm/messages/starred");
  },

  forwardMessage(messageId: string, targetConversationIds: string[]): Promise<CommMessageView[]> {
    return apiClient.post<CommMessageView[]>(`/comm/messages/${messageId}/forward`, { targetConversationIds });
  },

  react(id: string, messageId: string, emoji: string): Promise<CommMessageView> {
    return apiClient.post<CommMessageView>(`/comm/conversations/${id}/messages/${messageId}/reactions`, { emoji });
  },

  votePoll(id: string, messageId: string, optionId: string): Promise<CommMessageView> {
    return apiClient.post<CommMessageView>(`/comm/conversations/${id}/messages/${messageId}/poll/vote`, { optionId });
  },

  markRead(id: string, lastReadSeq?: number, messageIds?: string[]): Promise<void> {
    return apiClient.post<void>(`/comm/conversations/${id}/read`, { lastReadSeq, messageIds });
  },

  searchMessages(q: string, conversationId?: string, limit = 30): Promise<CommMessageView[]> {
    const params = new URLSearchParams({ q, limit: String(limit) });
    if (conversationId) params.set("conversationId", conversationId);
    return apiClient.get<CommMessageView[]>(`/comm/messages/search?${params.toString()}`);
  },

  getMediaGallery(id: string): Promise<CommAttachmentView[]> {
    return apiClient.get<CommAttachmentView[]>(`/comm/conversations/${id}/media`);
  },

  getSharedDocuments(id: string): Promise<CommAttachmentView[]> {
    return apiClient.get<CommAttachmentView[]>(`/comm/conversations/${id}/documents`);
  },

  searchContacts(q?: string, communityId?: number): Promise<CommMemberView[]> {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (communityId != null) params.set("communityId", String(communityId));
    return apiClient.get<CommMemberView[]>(`/comm/contacts?${params.toString()}`);
  },

  presignAttachment(
    conversationId: string,
    file: File,
    mediaType: "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT"
  ): Promise<PresignedUrlResponse> {
    return apiClient.post<PresignedUrlResponse>("/comm/attachments/presign", {
      conversationId,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      fileSize: file.size,
      mediaType,
    });
  },

  uploadAttachmentWithProgress(
    conversationId: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<MediaResponse> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `/api/comm/conversations/${encodeURIComponent(conversationId)}/attachments/upload`, true);
      xhr.withCredentials = true;

      const traceHeaders = buildTenantAndTraceHeaders("POST");
      Object.entries(traceHeaders).forEach(([k, v]) => {
        if (k.toLowerCase() !== "content-type") {
          xhr.setRequestHeader(k, v);
        }
      });

      const csrfMatch = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
      if (csrfMatch) {
        xhr.setRequestHeader("X-XSRF-TOKEN", decodeURIComponent(csrfMatch[1]));
      }

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText);
            resolve((parsed.data ?? parsed) as MediaResponse);
          } catch {
            reject(new Error("Invalid upload response"));
          }
        } else {
          reject(new Error(`Upload failed with HTTP ${xhr.status}`));
        }
      };
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(formData);
    });
  },

  getAuthorizedDownloadUrl(attachmentId: string): Promise<{ url: string }> {
    return apiClient.get<{ url: string }>(`/comm/attachments/${attachmentId}/download-url`, { bypassCache: true });
  },

  openContextThread(
    contextType: CommContextType,
    contextId: string,
    title: string,
    participantUserIds: number[] = [],
    communityId?: number
  ): Promise<CommConversationView> {
    return apiClient.post<CommConversationView>("/comm/context/open", {
      contextType,
      contextId,
      title,
      communityId,
      participantUserIds,
    });
  },

  getContextThread(contextType: CommContextType, contextId: string): Promise<CommConversationView | null> {
    return apiClient.get<CommConversationView | null>(`/comm/context/${contextType}/${encodeURIComponent(contextId)}`);
  },

  blockUser(targetUserId: number, reason?: string): Promise<CommBlockedUserView> {
    return apiClient.post<CommBlockedUserView>("/comm/blocks", { targetUserId, reason });
  },

  unblockUser(targetUserId: number): Promise<void> {
    return apiClient.delete<void>(`/comm/blocks/${targetUserId}`);
  },

  listBlockedUsers(): Promise<CommBlockedUserView[]> {
    return apiClient.get<CommBlockedUserView[]>("/comm/blocks");
  },

  reportMessage(messageId: string, reasonCode: string, details?: string): Promise<CommMessageReportView> {
    return apiClient.post<CommMessageReportView>("/comm/reports", { messageId, reasonCode, details });
  },

  getPreferences(): Promise<CommUserPreferenceDto> {
    return apiClient.get<CommUserPreferenceDto>("/comm/preferences");
  },

  updatePreferences(prefs: CommUserPreferenceDto): Promise<CommUserPreferenceDto> {
    return apiClient.put<CommUserPreferenceDto>("/comm/preferences", prefs);
  },

  discoverGroups(communityId?: number): Promise<CommConversationView[]> {
    const q = communityId != null ? `?communityId=${communityId}` : "";
    return apiClient.get<CommConversationView[]>(`/comm/discover${q}`);
  },

  joinDiscoverableGroup(id: string): Promise<{ status: "JOINED" | "PENDING_APPROVAL"; conversation?: CommConversationView }> {
    return apiClient.post(`/comm/conversations/${id}/join`);
  },

  acknowledgeAnnouncement(id: string): Promise<{ acknowledged: boolean; ackCount: number }> {
    return apiClient.post(`/comm/conversations/${id}/acknowledge`);
  },

  listAnnouncementAcks(): Promise<string[]> {
    return apiClient.get<string[]>("/comm/announcements/acks");
  },

  // Admin communication controls
  getAdminOverview(communityId?: number, allCommunities = false): Promise<CommAdminOverview> {
    const params = new URLSearchParams();
    if (communityId != null) params.set("communityId", String(communityId));
    if (allCommunities) params.set("allCommunities", "true");
    const qs = params.toString();
    return apiClient.get<CommAdminOverview>(`/admin/communication/overview${qs ? `?${qs}` : ""}`);
  },

  listAdminReports(communityId?: number, status?: CommReportStatus, allCommunities = false): Promise<CommMessageReportView[]> {
    const params = new URLSearchParams();
    if (communityId != null) params.set("communityId", String(communityId));
    if (status) params.set("status", status);
    if (allCommunities) params.set("allCommunities", "true");
    const qs = params.toString();
    return apiClient.get<CommMessageReportView[]>(`/admin/communication/reports${qs ? `?${qs}` : ""}`);
  },

  reviewAdminReport(
    reportId: string,
    payload: { status: CommReportStatus; resolutionNotes?: string; deleteMessage?: boolean }
  ): Promise<CommMessageReportView> {
    return apiClient.patch<CommMessageReportView>(`/admin/communication/reports/${reportId}`, payload);
  },

  listAdminConversations(communityId?: number, type?: string, allCommunities = false): Promise<CommAdminGroupView[]> {
    const params = new URLSearchParams();
    if (communityId != null) params.set("communityId", String(communityId));
    if (type) params.set("type", type);
    if (allCommunities) params.set("allCommunities", "true");
    const qs = params.toString();
    return apiClient.get<CommAdminGroupView[]>(`/admin/communication/conversations${qs ? `?${qs}` : ""}`);
  },

  updateAdminConversationGovernance(
    id: string,
    payload: {
      broadcastOnly?: boolean;
      isActive?: boolean;
      requiresApproval?: boolean;
      approvalStatus?: "APPROVED" | "PENDING" | "REJECTED";
      visibility?: "COMMUNITY_PUBLIC" | "PRIVATE" | "INVITE_ONLY";
    }
  ): Promise<CommAdminGroupView> {
    return apiClient.patch<CommAdminGroupView>(`/admin/communication/conversations/${id}`, payload);
  },

  reviewAdminJoinRequest(memberId: string, approve: boolean): Promise<{ approved: boolean }> {
    return apiClient.post(`/admin/communication/join-requests/${memberId}`, { approve });
  },

  listAdminDevices(communityId?: number, allCommunities = false): Promise<CommAdminDeviceView[]> {
    const params = new URLSearchParams();
    if (communityId != null) params.set("communityId", String(communityId));
    if (allCommunities) params.set("allCommunities", "true");
    const qs = params.toString();
    return apiClient.get<CommAdminDeviceView[]>(`/admin/communication/devices${qs ? `?${qs}` : ""}`);
  },

  listAdminAuditLogs(limit = 40): Promise<CommAdminAuditLogView[]> {
    return apiClient.get<CommAdminAuditLogView[]>(`/admin/communication/audit?limit=${limit}`);
  },

  sendAdminBroadcast(payload: {
    communityId?: number;
    channelTitle: string;
    content: string;
    interCommunity?: boolean;
  }): Promise<CommMessageView> {
    return apiClient.post<CommMessageView>("/admin/communication/broadcast", payload);
  },
};
