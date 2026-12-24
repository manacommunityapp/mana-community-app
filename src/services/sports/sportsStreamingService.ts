import { apiClient } from "../common/apiClient";
import { stompClient } from "../chat/stompClient";

export type StreamPlatform = "YOUTUBE" | "TWITCH" | "CUSTOM";
export type StreamStatus = "OFFLINE" | "LIVE" | "ENDED";

export interface StreamCamera {
  id: string;
  label: string;
  url: string;
  platform: StreamPlatform;
  embedUrl: string;
}

export interface StreamChatMessage {
  id: string;
  authorName: string;
  text: string;
  ts: number;
  isCommentary?: boolean;
}

export interface MatchStream {
  matchId: number;
  status: StreamStatus;
  cameras: StreamCamera[];
  activeCameraId: string | null;
  chatMessages: StreamChatMessage[];
  startedAt: number | null;
  endedAt: number | null;
  title: string;
}

// Backend DTO shapes (mirrors the Spring controller responses)
interface BackendCamera {
  id: number;
  label: string;
  url: string;
  embedUrl: string;
  platform: StreamPlatform;
  active: boolean;
}

interface BackendMessage {
  id: number;
  authorName: string;
  text: string;
  commentary: boolean;
  postedAt: string;
}

interface BackendStreamResponse {
  matchId: number;
  status: StreamStatus;
  title?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  cameras: BackendCamera[];
  /** Left out of live state updates, which carry everything but the chat. */
  messages: BackendMessage[] | null;
}

export type StreamUpdate =
  | { type: "STATE"; stream: BackendStreamResponse }
  | { type: "MESSAGE"; message: BackendMessage };

const MAX_MESSAGES = 100;

/** Twitch plays only when told which site frames it. */
export function playerUrl(embedUrl: string, siteHost: string): string {
  if (!embedUrl.startsWith("https://player.twitch.tv/")) return embedUrl;
  const url = new URL(embedUrl);
  url.searchParams.set("parent", siteHost);
  return url.toString();
}

const mapMessage = (m: BackendMessage): StreamChatMessage => ({
  id: String(m.id),
  authorName: m.authorName,
  text: m.text,
  ts: new Date(m.postedAt).getTime(),
  isCommentary: m.commentary,
});

export function applyStreamUpdate(current: MatchStream, update: StreamUpdate): MatchStream {
  if (update.type === "STATE") {
    return { ...mapToMatchStream(update.stream), chatMessages: current.chatMessages };
  }
  const message = mapMessage(update.message);
  if (current.chatMessages.some((m) => m.id === message.id)) return current;
  return { ...current, chatMessages: [...current.chatMessages, message].slice(-MAX_MESSAGES) };
}

function mapToMatchStream(r: BackendStreamResponse): MatchStream {
  const activeCam = r.cameras.find((c) => c.active);
  const startedMs = r.startedAt ? new Date(r.startedAt).getTime() : null;
  return {
    matchId: r.matchId,
    status: r.status,
    title: r.title ?? `Match #${r.matchId} Live Stream`,
    cameras: r.cameras.map((c) => ({
      id: String(c.id),
      label: c.label,
      url: c.url,
      platform: c.platform,
      embedUrl: playerUrl(c.embedUrl, window.location.hostname),
    })),
    activeCameraId: activeCam ? String(activeCam.id) : (r.cameras[0] ? String(r.cameras[0].id) : null),
    chatMessages: (r.messages ?? []).map(mapMessage),
    startedAt: startedMs,
    endedAt: r.endedAt ? new Date(r.endedAt).getTime() : null,
  };
}

export function makeDefaultStream(matchId: number): MatchStream {
  return {
    matchId,
    status: "OFFLINE",
    cameras: [],
    activeCameraId: null,
    chatMessages: [],
    startedAt: null,
    endedAt: null,
    title: `Match #${matchId} Live Stream`,
  };
}

class SportsStreamingService {
  async getStream(matchId: number): Promise<MatchStream> {
    return mapToMatchStream(await apiClient.get<BackendStreamResponse>(`/sports/matches/${matchId}/stream`));
  }

  async startStream(matchId: number, title?: string): Promise<MatchStream> {
    const r = await apiClient.post<BackendStreamResponse>(
      `/sports/matches/${matchId}/stream/start`,
      title ? { title } : undefined,
    );
    return mapToMatchStream(r);
  }

  async endStream(matchId: number): Promise<MatchStream> {
    const r = await apiClient.put<BackendStreamResponse>(`/sports/matches/${matchId}/stream/end`);
    return mapToMatchStream(r);
  }

  async addCamera(matchId: number, label: string, url: string): Promise<MatchStream> {
    const r = await apiClient.post<BackendStreamResponse>(`/sports/matches/${matchId}/stream/cameras`, { label, url });
    return mapToMatchStream(r);
  }

  async removeCamera(matchId: number, cameraId: string): Promise<MatchStream> {
    const r = await apiClient.delete<BackendStreamResponse>(`/sports/matches/${matchId}/stream/cameras/${cameraId}`);
    return mapToMatchStream(r);
  }

  async switchCamera(matchId: number, cameraId: string): Promise<MatchStream> {
    const r = await apiClient.put<BackendStreamResponse>(
      `/sports/matches/${matchId}/stream/cameras/${cameraId}/active`,
    );
    return mapToMatchStream(r);
  }

  async postMessage(matchId: number, text: string, isCommentary = false): Promise<MatchStream> {
    const r = await apiClient.post<BackendStreamResponse>(`/sports/matches/${matchId}/stream/chat`, {
      text,
      commentary: isCommentary,
    });
    return mapToMatchStream(r);
  }

  /** Calls back on every change while the live connection is up. Returns an unsubscribe function. */
  subscribe(matchId: number, onUpdate: (update: StreamUpdate) => void): () => void {
    return stompClient.subscribe(`/topic/match/${matchId}/stream`, (body) => onUpdate(body as StreamUpdate));
  }
}

export const sportsStreamingService = new SportsStreamingService();
