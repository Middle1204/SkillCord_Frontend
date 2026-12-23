<template>
  <section class="my-bot-page">
    <div class="page-header">
      <div>
        <h1>내 봇</h1>
        <p class="muted">Discord 봇 연결 상태와 장착된 스킬을 한곳에서 관리합니다.</p>
      </div>
      <div class="header-actions">
        <RouterLink to="/agent/create" class="btn btn-primary btn-sm">
          <AppIcon name="plus" :size="14" />
          AI 만들기
        </RouterLink>
        <RouterLink to="/skills" class="btn btn-outline btn-sm">
          마켓 보기
        </RouterLink>
      </div>
    </div>

    <div v-if="botStore.myBot" class="card runtime-card">
      <div class="runtime-head">
        <div class="runtime-identity">
          <span
            class="runtime-badge"
            :class="{ online: botStore.myBot.runtime?.is_running }"
          >
            <span
              class="status-dot"
              :class="{ online: botStore.myBot.runtime?.is_running }"
            />
            {{ botStore.myBot.runtime?.is_running ? '온라인' : '오프라인' }}
          </span>
          <strong class="runtime-name">{{ botStore.myBot.name }}</strong>
          <span v-if="botStore.myBot.runtime?.bot_user || botStore.myBot.discord_username" class="muted runtime-user">
            {{ botStore.myBot.runtime?.bot_user || botStore.myBot.discord_username }}
          </span>
        </div>

        <div class="runtime-actions">
          <button
            v-if="!botStore.myBot.runtime?.is_running"
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="runtimeAction !== null || !botStore.myBot.has_token"
            @click="handleStartBot"
          >
            <span v-if="runtimeAction === 'start'" class="spinner" />
            <AppIcon v-else name="play" :size="14" />
            {{ runtimeAction === 'start' ? '연결 중...' : '연결' }}
          </button>
          <template v-else>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="runtimeAction !== null"
              @click="handleSyncCommands"
            >
              <span v-if="runtimeAction === 'sync'" class="spinner" />
              <AppIcon v-else name="refresh" :size="14" />
              {{ runtimeAction === 'sync' ? '동기화 중...' : '명령어 동기화' }}
            </button>
            <button
              type="button"
              class="btn btn-danger btn-sm"
              :disabled="runtimeAction !== null"
              @click="handleStopBot"
            >
              <span v-if="runtimeAction === 'stop'" class="spinner" />
              <AppIcon v-else name="stop" :size="14" />
              {{ runtimeAction === 'stop' ? '중지 중...' : '중지' }}
            </button>
          </template>
        </div>
      </div>

      <div v-if="botStore.myBot.runtime?.guilds?.length || botStore.myBot.runtime?.synced_commands?.length" class="runtime-meta-grid">
        <p v-if="botStore.myBot.runtime?.guilds?.length" class="runtime-meta">
          <span class="meta-key">연결 서버</span>
          <span>{{ botStore.myBot.runtime.guilds.map((g) => g.name).join(', ') }}</span>
        </p>
        <p v-if="botStore.myBot.runtime?.synced_commands?.length" class="runtime-meta">
          <span class="meta-key">슬래시 명령</span>
          <span class="cmd-list">
            <code v-for="cmd in botStore.myBot.runtime.synced_commands" :key="cmd" class="cmd-chip">/{{ cmd }}</code>
          </span>
        </p>
      </div>

      <div
        v-if="botStore.myBot.last_error"
        class="last-error-box"
        :class="botStore.myBot.connection_status === 'error' ? 'err-box' : 'warn-box'"
      >
        <div class="last-error-head">
          <strong>{{ botStore.myBot.connection_status === 'error' ? '연결 오류' : '연결 안내' }}</strong>
          <span class="tabular">{{ formatDate(botStore.myBot.updated_at) }}</span>
        </div>
        <p>{{ botStore.myBot.last_error }}</p>
      </div>

      <details class="intent-details">
        <summary>
          <AppIcon name="info" :size="14" />
          기본 명령어 및 Discord 권한 안내
          <AppIcon name="chevron-down" :size="14" class="chev" />
        </summary>
        <div class="intent-body">
          <p>기본 명령: <code>/skills</code> (목록), <code>/run</code> (실행), <code>/create_skill</code> (계획·생성), <code>/rename_command</code> (명령어 변경)</p>
          <p>
            멘션·멤버 조회 기능을 쓰려면 Discord Developer Portal → <strong>Bot</strong> →
            <strong>Privileged Gateway Intents</strong>에서 <code>SERVER MEMBERS INTENT</code>,
            <code>MESSAGE CONTENT INTENT</code>를 켜고 저장해 주세요.
          </p>
          <p class="muted">백엔드 서버 프로세스가 종료되면 봇도 함께 오프라인으로 전환됩니다.</p>
        </div>
      </details>
    </div>

    <div v-if="execFeedback" class="card exec-result-card">
      <div class="card-head">
        <div class="exec-head-title">
          <AppIcon name="zap" :size="16" />
          <h3>실행 결과 · {{ execFeedback.skillName }}</h3>
          <span class="muted">({{ execFeedback.guild_name }})</span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="execFeedback = null">닫기</button>
      </div>
      <p :class="execFeedback.status === 'success' ? 'ok-banner' : 'warn-banner'">
        {{ execFeedback.summary }}
      </p>
      <ul v-if="execFeedback.step_results.length" class="step-log-list">
        <li v-for="(step, idx) in execFeedback.step_results" :key="idx">
          <code>{{ step.order }}. {{ step.tool }}</code>
          <span>{{ step.detail }}</span>
          <span class="muted">({{ step.status }})</span>
        </li>
      </ul>
    </div>

    <div class="card board-card">
      <div class="card-head">
        <h2 class="tabular">장착된 스킬 {{ botStore.installedSkills.length }}</h2>
      </div>
      <div v-if="botStore.loading" class="skeleton-list">
        <div v-for="n in 3" :key="n" class="skeleton-line" style="height: 60px; border-radius: 8px" />
      </div>
      <div v-else-if="!botStore.installedSkills.length" class="empty-box">
        장착된 스킬이 없습니다. 마켓이나 AI 만들기에서 추가해 보세요.
      </div>

      <div v-else class="installed-list">
        <article v-for="item in botStore.installedSkills" :key="item.id" class="installed-item">
          <div class="item-top">
            <div class="item-main">
              <div class="item-title-row">
                <RouterLink :to="`/skills/${item.skill.id}`" class="skill-link">
                  {{ item.skill.name }}
                </RouterLink>
                <RiskBadge :level="item.skill.risk_level" />
                <span class="status-pill" :class="{ enabled: item.is_enabled }">
                  {{ item.is_enabled ? '사용 중' : '꺼짐' }}
                </span>
                <code v-if="item.skill.is_executable" class="cmd-chip">
                  /{{ item.effective_command_name }}
                </code>
              </div>
              <p class="muted item-desc">
                {{ parseSkillDescription(item.skill.description, item.skill.tags).body }}
              </p>
            </div>

            <div class="item-actions">
              <button
                v-if="item.skill.is_executable"
                type="button"
                class="btn btn-primary btn-sm"
                :disabled="execLoadingId === item.id || !botStore.myBot?.runtime?.is_running"
                @click="handleWebExecute(item)"
              >
                <span v-if="execLoadingId === item.id" class="spinner" />
                <AppIcon v-else name="zap" :size="14" />
                {{ execLoadingId === item.id ? '실행 중...' : '실행' }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm"
                @click="toggleConfigEditor(item)"
              >
                <AppIcon name="settings" :size="14" />
                설정
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm"
                :disabled="dryRunLoadingId === item.skill.id"
                @click="openDryRun(item.skill.id, item.skill.name)"
              >
                <span v-if="dryRunLoadingId === item.skill.id" class="spinner" />
                미리보기
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                :disabled="togglingId === item.id"
                @click="handleToggleSkill(item)"
              >
                <span v-if="togglingId === item.id" class="spinner" />
                {{ item.is_enabled ? '끄기' : '켜기' }}
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                :disabled="removingId === item.id"
                @click="handleRemoveSkill(item)"
              >
                <span v-if="removingId === item.id" class="spinner" />
                제거
              </button>
            </div>
          </div>

          <form
            v-if="editingConfigId === item.id"
            class="config-panel"
            @submit.prevent="saveSkillConfig(item.id)"
          >
            <div class="form-grid-4">
              <label>
                명령어 이름 (한글·영문·숫자·_-)
                <input
                  v-model.trim="configDraft.command_name"
                  type="text"
                  maxlength="32"
                  placeholder="예: 역할패널, welcome_msg"
                />
              </label>
              <label>
                대상 채널 ID
                <input
                  v-model.trim="configDraft.channel_id"
                  type="text"
                  placeholder="비우면 현재 채널"
                />
              </label>
              <label>
                역할 이름
                <input
                  v-model.trim="configDraft.role_name"
                  type="text"
                  placeholder="예: 신입"
                />
              </label>
              <label>
                대상 멤버 ID
                <input
                  v-model.trim="configDraft.user_id"
                  type="text"
                  placeholder="특정 멤버 지정 시"
                />
              </label>
            </div>
            <div class="config-actions">
              <button type="submit" class="btn btn-primary btn-sm" :disabled="savingConfigId === item.id">
                <span v-if="savingConfigId === item.id" class="spinner" />
                {{ savingConfigId === item.id ? '저장 중...' : '저장 및 동기화' }}
              </button>
              <button type="button" class="btn btn-ghost btn-sm" @click="editingConfigId = null">
                닫기
              </button>
            </div>
          </form>
        </article>
      </div>
    </div>

    <div class="card bot-card">
      <div class="card-head">
        <h2>봇 연결 설정</h2>
        <button
          v-if="botStore.myBot"
          type="button"
          class="btn btn-danger btn-sm"
          :disabled="deletingBot"
          @click="handleDeleteBot"
        >
          <span v-if="deletingBot" class="spinner" />
          <AppIcon v-else name="trash" :size="14" />
          봇 삭제
        </button>
      </div>

      <form class="bot-form" @submit.prevent="handleSaveBot">
        <div class="form-grid-3">
          <label>
            봇 이름
            <input v-model.trim="botName" type="text" placeholder="예: MyServerHelper" required />
          </label>
          <label>
            Discord 서버 (소유·관리 권한)
            <div v-if="discordGuilds.length && !manualGuildInput" class="guild-select-wrap">
              <select v-model="guildId">
                <option value="">서버를 선택하세요 (선택)</option>
                <option v-for="g in discordGuilds" :key="g.id" :value="g.id">
                  {{ g.name }} ({{ g.owner ? '소유자' : '관리 권한' }})
                </option>
              </select>
              <button
                type="button"
                class="guild-mode-btn"
                @click="manualGuildInput = true"
              >
                직접 입력
              </button>
            </div>
            <div v-else class="guild-select-wrap">
              <input v-model.trim="guildId" type="text" placeholder="예: 123456789012345678" />
              <button
                v-if="discordGuilds.length"
                type="button"
                class="guild-mode-btn"
                @click="manualGuildInput = false"
              >
                목록 선택
              </button>
            </div>
          </label>
          <label>
            내 Discord 사용자 ID (선택)
            <input v-model.trim="ownerDiscordId" type="text" placeholder="승인 권한 확인용" />
          </label>
        </div>

        <div class="token-field">
          <div class="token-label-row">
            <span>Discord 봇 토큰</span>
            <span v-if="botStore.myBot?.has_token" class="token-saved tabular">
              저장됨 · <code>{{ botStore.myBot.token_preview }}</code>
            </span>
            <button
              type="button"
              class="help-link-btn"
              @click="showTokenHelp = !showTokenHelp"
            >
              <AppIcon name="info" :size="13" />
              발급 방법
            </button>
          </div>
          <input
            v-model.trim="botToken"
            type="password"
            placeholder="처음 등록하거나 교체할 때만 입력하세요"
          />
          <p class="field-hint">토큰은 서버에 암호화해 저장되며 저장 후 다시 노출되지 않습니다.</p>

          <div v-if="showTokenHelp" class="help-card">
            <strong>토큰 발급 순서</strong>
            <ol>
              <li>
                <a href="https://discord.com/developers/applications" target="_blank" rel="noopener noreferrer">
                  Discord Developer Portal
                </a>
                에서 애플리케이션 선택 (없으면 새로 생성)
              </li>
              <li>왼쪽 메뉴 <strong>Bot</strong> 클릭</li>
              <li><strong>Reset Token</strong> 후 복사해 위 입력칸에 붙여넣기</li>
            </ol>
            <p class="muted">Application ID·Public Key·Client Secret은 봇 토큰이 아닙니다.</p>
          </div>
        </div>

        <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>

        <div>
          <button type="submit" class="btn btn-primary" :disabled="savingBot">
            <span v-if="savingBot" class="spinner" />
            {{ savingBot ? '저장 중...' : '설정 저장' }}
          </button>
        </div>
      </form>
    </div>

    <div v-if="botStore.myBot" class="card logs-card">
      <div class="card-head">
        <h2 class="tabular">실행 이력 {{ botStore.logs.length }}</h2>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="logsLoading"
          @click="refreshLogs"
        >
          <span v-if="logsLoading" class="spinner" />
          <AppIcon v-else name="refresh" :size="14" />
          새로고침
        </button>
      </div>
      <div v-if="!botStore.logs.length" class="muted empty-log">아직 실행 기록이 없습니다.</div>
      <div v-else class="log-list">
        <div v-for="log in botStore.logs" :key="log.id" class="log-row">
          <div class="log-top">
            <strong>{{ log.skill_name }}</strong>
            <span class="status-pill" :class="{ enabled: log.status === 'success', err: log.status === 'failed' }">
              {{ log.status === 'success' ? '성공' : log.status === 'failed' ? '실패' : log.status }}
            </span>
            <span class="muted">{{ log.trigger_source }} · {{ log.actor_name || 'system' }}</span>
            <span class="muted tabular">{{ formatDate(log.created_at) }}</span>
          </div>
          <p class="muted log-summary">{{ log.summary }}</p>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="modal">
        <div v-if="dryRunSkill" class="modal-backdrop" @click.self="dryRunSkill = null">
          <div class="card modal-box" role="dialog" aria-modal="true">
            <div class="card-head">
              <h3>실행 미리보기 · {{ dryRunSkill.name }}</h3>
              <button type="button" class="btn btn-ghost btn-sm" @click="dryRunSkill = null">
                <AppIcon name="x" :size="16" />
              </button>
            </div>
            <p class="muted modal-lead">실제 서버를 건드리지 않고 실행 순서와 승인 단계를 확인합니다.</p>
            <StepPipeline :steps="dryRunSkill.steps" />
            <div class="dry-run-log">
              <p v-if="dryRunSkill.risk_level === 'high'" class="warn-banner">
                고위험 단계가 포함되어 있어 실행 시 Discord에서 관리자 승인을 받은 뒤 진행됩니다.
              </p>
              <p v-else class="ok-banner">별도 승인 없이 바로 실행할 수 있는 구성입니다.</p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import type { AxiosError } from 'axios'
import { onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { authApi, skillApi } from '@/api/endpoints'
import AppIcon from '@/components/AppIcon.vue'
import RiskBadge from '@/components/RiskBadge.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import { useAuthStore } from '@/stores/auth'
import { useBotStore } from '@/stores/bot'
import { useUiStore } from '@/stores/ui'
import type { BotInstalledSkill, DiscordGuild, SkillDetail } from '@/types/api'
import { formatDate, parseSkillDescription } from '@/utils/skillFormat'

const authStore = useAuthStore()
const botStore = useBotStore()
const uiStore = useUiStore()

const botName = ref('')
const guildId = ref('')
const ownerDiscordId = ref('')
const botToken = ref('')
const discordGuilds = ref<DiscordGuild[]>([])
const manualGuildInput = ref(false)
const errorMsg = ref('')
const showTokenHelp = ref(false)

const savingBot = ref(false)
const deletingBot = ref(false)
const runtimeAction = ref<'start' | 'stop' | 'sync' | null>(null)
const savingConfigId = ref<number | null>(null)
const togglingId = ref<number | null>(null)
const removingId = ref<number | null>(null)
const execLoadingId = ref<number | null>(null)
const dryRunLoadingId = ref<number | null>(null)
const logsLoading = ref(false)
const dryRunSkill = ref<SkillDetail | null>(null)

const editingConfigId = ref<number | null>(null)
const configDraft = reactive({
  command_name: '',
  channel_id: '',
  role_name: '',
  user_id: '',
})

const execFeedback = ref<{
  skillName: string
  guild_name: string
  status: string
  summary: string
  step_results: Array<{ order: number; tool: string; status: string; detail: string }>
} | null>(null)

onMounted(async () => {
  await Promise.allSettled([
    botStore.fetchMyBot(),
    authApi.getDiscordGuilds().then(({ data }) => {
      discordGuilds.value = data.guilds || []
      if (!ownerDiscordId.value && data.discord_id) {
        ownerDiscordId.value = data.discord_id
      }
    }),
  ])
  if (botStore.myBot) {
    botName.value = botStore.myBot.name
    guildId.value = botStore.myBot.guild_id ?? ''
    ownerDiscordId.value =
      botStore.myBot.owner_discord_id || authStore.user?.discord_id || ownerDiscordId.value
    if (
      guildId.value &&
      discordGuilds.value.length &&
      !discordGuilds.value.some((g) => g.id === guildId.value)
    ) {
      manualGuildInput.value = true
    }
    await botStore.fetchLogs()
  }
})

function extractErrDetail(err: unknown, fallback: string): string {
  const axiosErr = err as AxiosError<{ detail?: string; bot_token?: string[] }>
  if (axiosErr.response?.data?.bot_token?.length) {
    return axiosErr.response.data.bot_token[0]
  }
  return axiosErr.response?.data?.detail || fallback
}

async function handleSaveBot() {
  savingBot.value = true
  errorMsg.value = ''
  try {
    await botStore.saveBot({
      name: botName.value,
      guild_id: guildId.value || undefined,
      owner_discord_id: ownerDiscordId.value || undefined,
      bot_token: botToken.value || undefined,
    })
    botToken.value = ''
    uiStore.toast('봇 설정을 저장했습니다.', 'success')
  } catch (err) {
    errorMsg.value = extractErrDetail(err, '설정을 저장하지 못했습니다. 토큰 형식을 확인해 주세요.')
  } finally {
    savingBot.value = false
  }
}

async function handleStartBot() {
  runtimeAction.value = 'start'
  errorMsg.value = ''
  try {
    await botStore.startBot()
    uiStore.toast('봇이 연결되고 명령어가 동기화되었습니다.', 'success')
  } catch (err) {
    const msg = extractErrDetail(err, '봇 연결에 실패했습니다.')
    errorMsg.value = msg
    uiStore.toast(msg, 'error')
  } finally {
    runtimeAction.value = null
  }
}

async function handleStopBot() {
  runtimeAction.value = 'stop'
  errorMsg.value = ''
  try {
    await botStore.stopBot()
    uiStore.toast('봇 연결을 중지했습니다.', 'info')
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '봇 중지에 실패했습니다.'), 'error')
  } finally {
    runtimeAction.value = null
  }
}

async function handleSyncCommands() {
  runtimeAction.value = 'sync'
  errorMsg.value = ''
  try {
    const cmds = await botStore.syncCommands()
    uiStore.toast(`명령어 ${cmds.length}개를 동기화했습니다.`, 'success')
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '명령어 동기화에 실패했습니다.'), 'error')
  } finally {
    runtimeAction.value = null
  }
}

function toggleConfigEditor(item: BotInstalledSkill) {
  if (editingConfigId.value === item.id) {
    editingConfigId.value = null
    return
  }
  editingConfigId.value = item.id
  configDraft.command_name = item.command_name || item.effective_command_name
  configDraft.channel_id = String(item.custom_config?.channel_id ?? '')
  configDraft.role_name = String(item.custom_config?.role_name ?? '')
  configDraft.user_id = String(item.custom_config?.user_id ?? '')
}

async function saveSkillConfig(installationId: number) {
  const custom_config: Record<string, string> = {}
  if (configDraft.channel_id) custom_config.channel_id = configDraft.channel_id
  if (configDraft.role_name) custom_config.role_name = configDraft.role_name
  if (configDraft.user_id) custom_config.user_id = configDraft.user_id

  savingConfigId.value = installationId
  try {
    await botStore.updateSkillSettings(installationId, {
      command_name: configDraft.command_name,
      custom_config,
    })
    editingConfigId.value = null
    uiStore.toast('스킬 설정을 저장했습니다.', 'success')
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '스킬 설정 저장에 실패했습니다.'), 'error')
  } finally {
    savingConfigId.value = null
  }
}

async function handleToggleSkill(item: BotInstalledSkill) {
  togglingId.value = item.id
  try {
    await botStore.toggleSkill(item.id, !item.is_enabled)
    uiStore.toast(`${item.skill.name} 스킬을 ${item.is_enabled ? '껐습니다.' : '켰습니다.'}`, 'info')
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '상태 변경에 실패했습니다.'), 'error')
  } finally {
    togglingId.value = null
  }
}

async function handleRemoveSkill(item: BotInstalledSkill) {
  const ok = await uiStore.confirm({
    title: '스킬 제거',
    message: `"${item.skill.name}" 스킬을 내 봇에서 제거할까요?`,
    confirmText: '제거',
    danger: true,
  })
  if (!ok) return
  removingId.value = item.id
  try {
    await botStore.removeSkill(item.id)
    uiStore.toast(`${item.skill.name} 스킬을 제거했습니다.`, 'info')
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '스킬 제거에 실패했습니다.'), 'error')
  } finally {
    removingId.value = null
  }
}

async function handleWebExecute(item: BotInstalledSkill) {
  if (item.skill.risk_level === 'high') {
    const ok = await uiStore.confirm({
      title: '고위험 스킬 즉시 실행',
      message: `"${item.skill.name}" 스킬을 연결된 Discord 서버에서 바로 실행할까요?`,
      confirmText: '실행',
      danger: true,
    })
    if (!ok) return
  }
  execLoadingId.value = item.id
  try {
    const channelId = String(item.custom_config?.channel_id ?? '')
    const res = await botStore.executeSkill(item.id, {
      channel_id: channelId || undefined,
      confirmed: true,
    })
    execFeedback.value = {
      skillName: item.skill.name,
      guild_name: res.guild_name,
      status: res.status,
      summary: res.summary,
      step_results: res.step_results,
    }
    uiStore.toast(
      res.status === 'success' ? '실행이 완료되었습니다.' : '실행 결과를 확인해 주세요.',
      res.status === 'success' ? 'success' : 'warning',
    )
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '스킬 실행 중 오류가 발생했습니다.'), 'error')
  } finally {
    execLoadingId.value = null
  }
}

async function handleDeleteBot() {
  const ok = await uiStore.confirm({
    title: '봇 삭제',
    message: '등록된 봇과 장착된 스킬 목록을 모두 삭제할까요?',
    confirmText: '삭제',
    danger: true,
  })
  if (!ok) return
  deletingBot.value = true
  try {
    await botStore.deleteBot()
    botName.value = ''
    guildId.value = ''
    ownerDiscordId.value = ''
    uiStore.toast('봇 연결 정보를 삭제했습니다.', 'info')
  } catch (err) {
    uiStore.toast(extractErrDetail(err, '봇 삭제에 실패했습니다.'), 'error')
  } finally {
    deletingBot.value = false
  }
}

async function refreshLogs() {
  logsLoading.value = true
  try {
    await botStore.fetchLogs()
  } finally {
    logsLoading.value = false
  }
}

async function openDryRun(skillId: number, fallbackName: string) {
  dryRunLoadingId.value = skillId
  try {
    const { data } = await skillApi.getSkillDetail(skillId)
    dryRunSkill.value = data
  } catch {
    uiStore.toast(`${fallbackName} 상세 정보를 불러오지 못했습니다.`, 'error')
  } finally {
    dryRunLoadingId.value = null
  }
}
</script>

<style scoped>
.header-actions {
  display: flex;
  gap: 8px;
}

.runtime-card,
.bot-card,
.board-card,
.exec-result-card,
.logs-card {
  margin-bottom: 18px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.card-head h2,
.card-head h3 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.runtime-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.runtime-identity {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.runtime-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 600;
  background: var(--surface-muted);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.runtime-badge.online {
  background: var(--success-soft);
  color: var(--success-fg);
  border-color: var(--success-border);
}

.runtime-name {
  font-size: 1.02rem;
  letter-spacing: -0.015em;
}

.runtime-user {
  font-size: 0.86rem;
}

.runtime-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.runtime-meta-grid {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.runtime-meta {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.86rem;
}

.meta-key {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-subtle);
  min-width: 72px;
}

.cmd-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cmd-chip {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 5px;
  background: var(--accent-soft);
  color: var(--accent-fg);
  border: 1px solid var(--accent-border);
  font-size: 12px;
  font-weight: 600;
}

.intent-details {
  margin-top: 12px;
  border-top: 1px solid var(--border);
  padding-top: 10px;
}

.intent-details summary {
  list-style: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--text-muted);
  cursor: pointer;
  user-select: none;
}

.intent-details summary::-webkit-details-marker {
  display: none;
}

.intent-details summary:hover {
  color: var(--text);
}

.intent-details[open] .chev {
  transform: rotate(180deg);
}

.chev {
  transition: transform 0.15s ease;
}

.intent-body {
  margin-top: 8px;
  padding: 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  font-size: 0.84rem;
  color: var(--text-muted);
  line-height: 1.6;
}

.intent-body p {
  margin: 0 0 4px;
}

.intent-body p:last-child {
  margin-bottom: 0;
}

.last-error-box {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
}

.last-error-box p {
  margin: 4px 0 0;
}

.last-error-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.warn-box,
.warn-banner {
  background: var(--warning-soft);
  border: 1px solid var(--warning-border);
  color: var(--warning-fg);
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 0.88rem;
  font-weight: 500;
  margin: 0;
}

.err-box {
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger-fg);
}

.exec-head-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.step-log-list {
  margin: 10px 0 0;
  padding-left: 18px;
  font-size: 0.86rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-log-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.bot-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.form-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.guild-select-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.guild-mode-btn {
  align-self: flex-end;
  border: none;
  background: transparent;
  color: var(--accent-fg);
  font-size: 11.5px;
  font-weight: 600;
  padding: 0 2px;
}

.guild-mode-btn:hover {
  text-decoration: underline;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--text);
}

.token-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.token-label-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 0.86rem;
  font-weight: 600;
}

.token-saved {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-subtle);
}

.help-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  color: var(--accent-fg);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
}

.help-link-btn:hover {
  background: var(--accent-soft);
}

.field-hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-subtle);
}

.help-card {
  margin-top: 4px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  font-size: 0.84rem;
}

.help-card a {
  color: var(--accent-fg);
}

.help-card ol {
  margin: 6px 0;
  padding-left: 18px;
  line-height: 1.6;
}

.help-card p {
  margin: 4px 0 0;
}

.skeleton-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.installed-list {
  display: flex;
  flex-direction: column;
}

.installed-item {
  padding: 14px 0;
  border-top: 1px solid var(--border);
}

.item-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
}

.item-main {
  flex: 1;
  min-width: 240px;
}

.item-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.skill-link {
  font-weight: 650;
  text-decoration: none;
  transition: color 0.15s ease;
}

.skill-link:hover {
  color: var(--accent);
}

.item-desc {
  margin: 5px 0 0;
  font-size: 0.88rem;
}

.status-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 5px;
  background: var(--surface-muted);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.status-pill.enabled {
  background: var(--success-soft);
  color: var(--success-fg);
  border-color: var(--success-border);
}

.status-pill.err {
  background: var(--danger-soft);
  color: var(--danger-fg);
  border-color: var(--danger-border);
}

.item-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.config-panel {
  margin-top: 12px;
  padding: 14px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border);
}

.config-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.empty-log {
  margin: 0;
  font-size: 0.9rem;
}

.log-list {
  display: flex;
  flex-direction: column;
}

.log-row {
  padding: 11px 0;
  border-top: 1px solid var(--border);
}

.log-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.86rem;
}

.log-summary {
  margin: 4px 0 0;
  font-size: 0.84rem;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: var(--backdrop);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 110;
}

.modal-box {
  width: 100%;
  max-width: 600px;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: var(--shadow-md);
}

.modal-lead {
  margin: 0 0 14px;
  font-size: 0.88rem;
}

.dry-run-log {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}

@media (max-width: 900px) {
  .form-grid-3,
  .form-grid-4 {
    grid-template-columns: 1fr;
  }
}
</style>
