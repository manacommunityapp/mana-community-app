import { apiClient } from "../common/apiClient";

export interface ForumCommentDto {
  id: number;
  content: string;
  authorId: number;
  authorName: string;
  authorFlat?: string;
  likeCount: number;
  isLiked?: boolean;
  isOwn: boolean;
  createdAt?: string;
}

export interface ForumPostDto {
  id: number;
  title: string;
  category?: string;
  content?: string;
  preview?: string;
  authorId: number;
  authorName: string;
  authorFlat?: string;
  commentCount: number;
  likeCount: number;
  isLiked?: boolean;
  isPinned: boolean;
  isClosed: boolean;
  isOwn: boolean;
  createdAt?: string;
  updatedAt?: string;
  comments?: ForumCommentDto[];
}

export interface CreatePostRequest {
  title: string;
  content: string;
  category?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

export const FORUM_CATEGORIES = [
  { key: "ALL", label: "All Topics", emoji: "💬" },
  { key: "ANNOUNCEMENT", label: "Announcements", emoji: "📢" },
  { key: "MAINTENANCE", label: "Maintenance", emoji: "🔧" },
  { key: "EVENTS", label: "Events & Festivals", emoji: "🎉" },
  { key: "CLASSIFIEDS", label: "Buy & Sell", emoji: "🏷️" },
  { key: "COMPLAINT", label: "Complaints & Grievances", emoji: "⚠️" },
  { key: "DISCUSSION", label: "General Discussion", emoji: "☕" }
] as const;

export const forumService = {
  async getPosts(params?: { category?: string; search?: string; page?: number; size?: number }): Promise<PageResponse<ForumPostDto>> {
    const q = new URLSearchParams();
    if (params?.category && params.category !== "ALL") q.append("category", params.category);
    if (params?.search) q.append("search", params.search);
    if (params?.page !== undefined) q.append("page", String(params.page));
    if (params?.size !== undefined) q.append("size", String(params.size || 20));

    const queryStr = q.toString() ? `?${q.toString()}` : "";
    const res = await apiClient.get<PageResponse<ForumPostDto>>(`/forum/posts${queryStr}`);
    return res ?? { content: [], totalElements: 0, totalPages: 0, page: params?.page ?? 0, size: params?.size ?? 20 };
  },

  async getPostById(id: number): Promise<ForumPostDto> {
    return apiClient.get<ForumPostDto>(`/forum/posts/${id}`);
  },

  async createPost(req: CreatePostRequest): Promise<ForumPostDto> {
    return apiClient.post<ForumPostDto>("/forum/posts", req);
  },

  async addComment(postId: number, content: string): Promise<ForumCommentDto> {
    return apiClient.post<ForumCommentDto>(`/forum/posts/${postId}/comments`, { content });
  },

  async toggleLikePost(postId: number): Promise<{ liked: boolean; likeCount: number }> {
    return apiClient.post<{ liked: boolean; likeCount: number }>(`/forum/posts/${postId}/like`, {});
  },

  async toggleLikeComment(commentId: number): Promise<{ liked: boolean; likeCount: number }> {
    return apiClient.post<{ liked: boolean; likeCount: number }>(`/forum/comments/${commentId}/like`, {});
  },

  async deletePost(postId: number): Promise<void> {
    await apiClient.delete(`/forum/posts/${postId}`);
  }
};
