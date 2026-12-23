import { apiClient } from './client'
import type {
  BotExecutionLog,
  BotInfo,
  BotInstallResponse,
  BotInstalledSkill,
  Category,
  DiscordCallbackResponse,
  DiscordGuildsResponse,
  DiscordLoginUrlResponse,
  GenerateSkillResponse,
  PaginatedResponse,
  PlanSkillResponse,
  PublishCheckResponse,
  RecommendationItem,
  Review,
  ReviewComment,
  ReviewSummary,
  SkillDetail,
  SkillStep,
  SkillSummary,
  UserProfile,
} from '@/types/api'

export const authApi = {
  getMe: () => apiClient.get<UserProfile>('/api/auth/me/'),
  updateMe: (payload: { nickname?: string; bio?: string; preferred_tags?: string[] }) =>
    apiClient.patch<UserProfile>('/api/auth/me/', payload),
  getUserProfile: (username: string) => apiClient.get<UserProfile>(`/api/users/${username}/`),
  toggleFollow: (username: string) =>
    apiClient.post<{ username: string; is_following: boolean; followers_count: number }>(
      `/api/users/${username}/follow/`,
    ),
  getDiscordLoginUrl: (redirect = '/') =>
    apiClient.get<DiscordLoginUrlResponse>('/api/auth/discord/login/', {
      params: { redirect },
    }),
  discordCallback: (code: string, state: string) =>
    apiClient.post<DiscordCallbackResponse>('/api/auth/discord/callback/', {
      code,
      state,
    }),
  getDiscordGuilds: () => apiClient.get<DiscordGuildsResponse>('/api/auth/discord/guilds/'),
}

export interface SkillPayload {
  category_id: number
  name: string
  description: string
  tags?: string[]
  steps: SkillStep[]
  source_type?: 'collected' | 'ai_generated'
  source_url?: string | null
  is_public?: boolean
}

export const skillApi = {
  getCategories: () => apiClient.get<Category[]>('/api/categories/'),
  getSkills: (params?: Record<string, string | number | boolean>) =>
    apiClient.get<PaginatedResponse<SkillSummary>>('/api/skills/', { params }),
  getSkillDetail: (id: number) => apiClient.get<SkillDetail>(`/api/skills/${id}/`),
  createSkill: (payload: SkillPayload) => apiClient.post<SkillDetail>('/api/skills/', payload),
  updateSkill: (id: number, payload: Partial<SkillPayload>) =>
    apiClient.patch<SkillDetail>(`/api/skills/${id}/`, payload),
  deleteSkill: (id: number) => apiClient.delete(`/api/skills/${id}/`),
  toggleLike: (id: number) =>
    apiClient.post<{ skill_id: number; is_liked: boolean }>(`/api/skills/${id}/like/`),
  toggleBookmark: (id: number) =>
    apiClient.post<{ skill_id: number; is_bookmarked: boolean }>(`/api/skills/${id}/bookmark/`),
  getSimilar: (id: number) => apiClient.get<RecommendationItem[]>(`/api/skills/${id}/similar/`),
  getReviewSummary: (id: number) =>
    apiClient.get<ReviewSummary>(`/api/skills/${id}/review-summary/`),
  publishCheck: (payload: {
    steps: SkillStep[]
    required_tools?: string[]
    risk_level?: string
  }) => apiClient.post<PublishCheckResponse>('/api/skills/publish-check/', payload),
  publishSkill: (id: number) =>
    apiClient.post<{ skill: SkillDetail; warnings: PublishCheckResponse['warnings'] }>(
      `/api/skills/${id}/publish/`,
      {},
    ),
}

export const botApi = {
  getMyBot: () => apiClient.get<BotInfo>('/api/bots/me/'),
  upsertMyBot: (payload: {
    name: string
    guild_id?: string
    owner_discord_id?: string
    bot_token?: string
    is_active?: boolean
  }) => apiClient.post<BotInfo>('/api/bots/me/', payload),
  deleteMyBot: () => apiClient.delete('/api/bots/me/'),
  startMyBot: () => apiClient.post<BotInfo>('/api/bots/me/start/', {}),
  stopMyBot: () => apiClient.post<BotInfo>('/api/bots/me/stop/', {}),
  syncMyBotCommands: () =>
    apiClient.post<{ synced_commands: string[]; bot: BotInfo }>('/api/bots/me/sync-commands/', {}),
  getMyBotLogs: () => apiClient.get<BotExecutionLog[]>('/api/bots/me/logs/'),
  installSkill: (skillId: number, customConfig?: Record<string, unknown>) =>
    apiClient.post<BotInstallResponse>('/api/bots/me/skills/', {
      skill_id: skillId,
      ...(customConfig ? { custom_config: customConfig } : {}),
    }),
  updateInstalledSkill: (
    installationId: number,
    payload: { is_enabled?: boolean; command_name?: string; custom_config?: Record<string, unknown> },
  ) => apiClient.patch<BotInstalledSkill>(`/api/bots/me/skills/${installationId}/`, payload),
  executeInstalledSkill: (
    installationId: number,
    payload: { guild_id?: string; channel_id?: string; confirmed?: boolean },
  ) =>
    apiClient.post<{
      log_id: number
      guild_id: string
      guild_name: string
      status: 'success' | 'failed' | 'cancelled'
      requires_approval: boolean
      summary: string
      step_results: Array<{ order: number; tool: string; status: string; detail: string }>
    }>(`/api/bots/me/skills/${installationId}/execute/`, payload),
  removeInstalledSkill: (installationId: number) =>
    apiClient.delete(`/api/bots/me/skills/${installationId}/`),
}

export const communityApi = {
  getReviews: (skillId: number) =>
    apiClient.get<PaginatedResponse<Review>>(`/api/skills/${skillId}/reviews/`),
  createReview: (skillId: number, payload: { title: string; content: string; rating: number }) =>
    apiClient.post<Review>(`/api/skills/${skillId}/reviews/`, payload),
  updateReview: (
    reviewId: number,
    payload: { title?: string; content?: string; rating?: number },
  ) => apiClient.patch<Review>(`/api/reviews/${reviewId}/`, payload),
  deleteReview: (reviewId: number) => apiClient.delete(`/api/reviews/${reviewId}/`),
  toggleReviewLike: (reviewId: number) =>
    apiClient.post<{ review_id: number; is_liked: boolean; likes_count: number }>(
      `/api/reviews/${reviewId}/like/`,
    ),
  getComments: (reviewId: number) =>
    apiClient.get<PaginatedResponse<ReviewComment>>(`/api/reviews/${reviewId}/comments/`),
  createComment: (reviewId: number, content: string) =>
    apiClient.post<ReviewComment>(`/api/reviews/${reviewId}/comments/`, { content }),
  deleteComment: (commentId: number) => apiClient.delete(`/api/comments/${commentId}/`),
}

export const agentApi = {
  planSkill: (payload: { prompt: string }) =>
    apiClient.post<PlanSkillResponse>('/api/agents/plan-skill/', payload),
  generateSkill: (payload: {
    prompt: string
    save_to_community?: boolean
    approved_tools?: string[]
  }) => apiClient.post<GenerateSkillResponse>('/api/agents/generate-skill/', payload),
}

export const recommendApi = {
  getPersonal: () => apiClient.get<RecommendationItem[]>('/api/recommendations/personal/'),
  hubSearch: (q: string) =>
    apiClient.get<RecommendationItem[]>('/api/recommendations/hub-search/', { params: { q } }),
  submitSurvey: (payload: {
    purpose: string
    server_size: 'small' | 'medium' | 'large'
    preferred_categories: string[]
    exclude_high_risk: boolean
  }) => apiClient.post<RecommendationItem[]>('/api/recommendations/survey/', payload),
}
