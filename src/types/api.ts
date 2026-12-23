export type RiskLevel = 'low' | 'medium' | 'high'
export type SourceType = 'collected' | 'ai_generated'

export interface UserPublic {
  id: number
  username: string
  nickname: string
  bio: string
  role: 'user' | 'admin'
}

export interface UserProfile extends UserPublic {
  preferred_tags: string[]
  is_discord_linked?: boolean
  discord_id?: string
  followers_count: number
  following_count: number
  is_following: boolean
  date_joined: string
}

export interface DiscordGuild {
  id: string
  name: string
  icon: string
  owner: boolean
}

export interface DiscordGuildsResponse {
  is_linked: boolean
  discord_id: string
  guilds: DiscordGuild[]
}

export interface DiscordLoginUrlResponse {
  authorize_url: string
  state: string
}

export interface DiscordCallbackResponse {
  access: string
  refresh: string
  user: UserProfile
  is_new_user: boolean
  redirect: string
  guilds: DiscordGuild[]
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string
}

export interface SkillStep {
  order: number
  tool: string
  args: Record<string, unknown>
}

export interface SkillSummary {
  id: number
  name: string
  description: string
  tags: string[]
  category: Category
  author: UserPublic | null
  risk_level: RiskLevel
  source_type: SourceType
  is_executable: boolean
  avg_rating: string
  view_count: number
  use_count: number
  likes_count: number
  is_liked: boolean
  is_bookmarked: boolean
  is_public: boolean
  created_at: string
}

export interface SkillDetail extends SkillSummary {
  steps: SkillStep[]
  required_tools: string[]
  source_url: string | null
  status: 'active' | 'inactive'
  version: number
  updated_at: string
}

export interface BotInstalledSkill {
  id: number
  skill: SkillSummary
  is_enabled: boolean
  command_name: string
  effective_command_name: string
  custom_config: Record<string, unknown>
  installed_at: string
}

export interface BotRuntimeStatus {
  is_running: boolean
  bot_user: string
  discord_user_id: string
  guilds: Array<{ id: string; name: string }>
  synced_commands: string[]
  uses_privileged_intents: boolean
}

export interface BotExecutionLog {
  id: number
  skill: number | null
  skill_name: string
  trigger_source: 'web' | 'discord_slash' | 'discord_mention'
  guild_id: string
  channel_id: string
  actor_name: string
  status: 'success' | 'failed' | 'cancelled'
  requires_approval: boolean
  summary: string
  step_results: Array<{ order: number; tool: string; status: string; detail: string }>
  created_at: string
}

export interface BotInfo {
  id: number
  name: string
  guild_id: string | null
  discord_user_id: string
  discord_username: string
  owner_discord_id: string
  has_token: boolean
  token_preview: string
  is_active: boolean
  connection_status: 'disconnected' | 'connected' | 'error'
  last_error: string
  runtime: BotRuntimeStatus
  skill_installations: BotInstalledSkill[]
  created_at: string
  updated_at: string
}

export interface Review {
  id: number
  skill: number
  author: UserPublic
  title: string
  content: string
  rating: number
  likes_count: number
  comments_count: number
  is_liked: boolean
  created_at: string
  updated_at: string
}

export interface ReviewComment {
  id: number
  review: number
  author: UserPublic
  content: string
  created_at: string
}

export interface SkillDraft {
  name: string
  description: string
  category_slug: string
  tags?: string[]
  steps: SkillStep[]
  required_tools: string[]
  risk_level: RiskLevel
  requires_approval: boolean
  is_executable: boolean
  token_usage?: number
}

export interface PatternSuggestion {
  tool_sequence: string[]
  count: number
  message: string
}

export interface SimilarSkillSuggestion {
  id: number
  name: string
  description: string
  steps: SkillStep[]
  score: number
  reason: string
}

export interface PlannedTool {
  name: string
  risk: 'read' | 'write' | 'high'
  risk_label: string
  description: string
  reason: string
}

export interface PlanSkillResponse {
  prompt: string
  can_build: boolean
  role_summary: string
  matched_tools: PlannedTool[]
  missing_capabilities: string[]
  risk_level: RiskLevel
  requires_approval: boolean
  similar_skills: SimilarSkillSuggestion[]
}

export interface GenerateSkillResponse {
  similar_skills: SimilarSkillSuggestion[]
  draft: SkillDraft
  pattern_suggestions?: PatternSuggestion[]
  saved_skill: SkillDetail | null
}

export interface ReviewSummary {
  summary: string
  source: 'llm' | 'rule' | 'none'
  review_count: number
  token_usage: number
  error_code?: string
  warning?: string
}

export interface PublishCheckIssue {
  code: string
  message: string
  items?: Array<{
    order: number
    arg: string
    kind: string
    value: string
  }>
}

export interface PublishCheckResponse {
  ok: boolean
  errors: PublishCheckIssue[]
  warnings: PublishCheckIssue[]
  fixed_skill: SkillDraft | null
}

export interface BotInstallResponse extends BotInstalledSkill {
  recommended_next?: RecommendationItem[]
}

export interface RecommendationItem {
  skill: SkillSummary
  score: number
  reason: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
