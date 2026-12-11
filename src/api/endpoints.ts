import { apiClient } from './client'
import type {
  BotInfo,
  BotInstalledSkill,
  Category,
  GenerateSkillResponse,
  PaginatedResponse,
  RecommendationItem,
  Review,
  ReviewComment,
  SkillDetail,
  SkillSummary,
  UserProfile,
} from '@/types/api'

export const authApi = {
  getMe: () => apiClient.get<UserProfile>('/api/auth/me/'),
  getUserProfile: (username: string) => apiClient.get<UserProfile>(`/api/users/${username}/`),
  toggleFollow: (username: string) =>
    apiClient.post<{ username: string; is_following: boolean; followers_count: number }>(
      `/api/users/${username}/follow/`,
    ),
}

export const skillApi = {
  getCategories: () => apiClient.get<Category[]>('/api/categories/'),
  getSkills: (params?: Record<string, string | number | boolean>) =>
    apiClient.get<PaginatedResponse<SkillSummary>>('/api/skills/', { params }),
  getSkillDetail: (id: number) => apiClient.get<SkillDetail>(`/api/skills/${id}/`),
  toggleLike: (id: number) =>
    apiClient.post<{ skill_id: number; is_liked: boolean }>(`/api/skills/${id}/like/`),
  toggleBookmark: (id: number) =>
    apiClient.post<{ skill_id: number; is_bookmarked: boolean }>(`/api/skills/${id}/bookmark/`),
  getSimilar: (id: number) => apiClient.get<RecommendationItem[]>(`/api/skills/${id}/similar/`),
}

export const botApi = {
  getMyBot: () => apiClient.get<BotInfo>('/api/bots/me/'),
  upsertMyBot: (payload: {
    name: string
    guild_id?: string
    bot_token?: string
    is_active?: boolean
  }) => apiClient.post<BotInfo>('/api/bots/me/', payload),
  installSkill: (skillId: number) =>
    apiClient.post<BotInstalledSkill>('/api/bots/me/skills/', { skill_id: skillId }),
  updateInstalledSkill: (installationId: number, payload: { is_enabled?: boolean }) =>
    apiClient.patch<BotInstalledSkill>(`/api/bots/me/skills/${installationId}/`, payload),
  removeInstalledSkill: (installationId: number) =>
    apiClient.delete(`/api/bots/me/skills/${installationId}/`),
}

export const communityApi = {
  getReviews: (skillId: number) =>
    apiClient.get<PaginatedResponse<Review>>(`/api/skills/${skillId}/reviews/`),
  createReview: (skillId: number, payload: { title: string; content: string; rating: number }) =>
    apiClient.post<Review>(`/api/skills/${skillId}/reviews/`, payload),
  getComments: (reviewId: number) =>
    apiClient.get<PaginatedResponse<ReviewComment>>(`/api/reviews/${reviewId}/comments/`),
  createComment: (reviewId: number, content: string) =>
    apiClient.post<ReviewComment>(`/api/reviews/${reviewId}/comments/`, { content }),
}

export const agentApi = {
  generateSkill: (payload: { prompt: string; save_to_community?: boolean }) =>
    apiClient.post<GenerateSkillResponse>('/api/agents/generate-skill/', payload),
}

export const recommendApi = {
  getPersonal: () => apiClient.get<RecommendationItem[]>('/api/recommendations/personal/'),
  submitSurvey: (payload: {
    purpose: string
    server_size: 'small' | 'medium' | 'large'
    preferred_categories: string[]
    exclude_high_risk: boolean
  }) => apiClient.post<RecommendationItem[]>('/api/recommendations/survey/', payload),
}
