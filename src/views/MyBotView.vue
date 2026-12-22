<template>
  <section class="my-bot-page">
    <div class="page-header">
      <div>
        <h1>내 봇 스튜디오 & 실시간 Discord 제어</h1>
        <p class="muted">
          봇 토큰은 Fernet으로 암호화 저장되며, 웹 패널에서 바로 Discord 봇을 실행·명령어 동기화·Skill 실행할 수 있습니다.
        </p>
      </div>
      <div class="header-actions">
        <RouterLink to="/agent/create" class="btn btn-primary">+ AI Skill 생성</RouterLink>
        <RouterLink to="/skills" class="btn btn-soft">+ 마켓 탐색</RouterLink>
      </div>
    </div>

    <div class="card bot-card">
      <div class="card-head">
        <h2>내 Discord 봇 설정 & 연결 제어</h2>
        <button
          v-if="botStore.myBot"
          type="button"
          class="btn btn-danger btn-sm"
          @click="handleDeleteBot"
        >
          봇 연결 삭제
        </button>
      </div>

      <form class="bot-form" @submit.prevent="handleSaveBot">
        <div class="form-grid-3">
          <label>
            봇 이름
            <input v-model.trim="botName" type="text" placeholder="예: MyServerHelper" required />
          </label>
          <label>
            Discord 서버(Guild) ID
            <input v-model.trim="guildId" type="text" placeholder="예: 123456789012345678 (권장)" />
          </label>
          <label>
            내 Discord 사용자 ID (선택)
            <input v-model.trim="ownerDiscordId" type="text" placeholder="승인/생성 권한용 본인 Discord ID" />
          </label>
        </div>
        <div class="token-field">
          <div class="token-label-row">
            <span>Discord Bot Token (Write-Only 암호화 저장)</span>
            <button
              type="button"
              class="info-icon-btn"
              title="봇 토큰 받는 방법 보기"
              @click="showTokenHelp = !showTokenHelp"
            >
              ⓘ 토큰 받는 방법
            </button>
          </div>
          <input
            v-model.trim="botToken"
            type="password"
            placeholder="새 토큰 등록 또는 변경 시에만 입력하세요 (점 . 으로 나뉜 3부분 토큰)"
          />
          <div v-if="showTokenHelp" class="help-card">
            <strong>봇 토큰 받는 방법</strong>
            <ol>
              <li>
                <a href="https://discord.com/developers/applications" target="_blank" rel="noopener noreferrer">
                  Discord Developer Portal
                </a>
                접속 → 내 애플리케이션 선택 (없으면 「신규 애플리케이션」으로 생성)
              </li>
              <li>왼쪽 메뉴 <strong>봇(Bot)</strong> 클릭</li>
              <li><strong>토큰 초기화(Reset Token)</strong> → <strong>복사(Copy)</strong> 버튼으로 복사해 위 입력칸에 붙여넣기</li>
            </ol>
            <p class="warn-text">⚠️ General Information의 Application ID·Public Key, OAuth2의 Client Secret은 봇 토큰이 아닙니다.</p>
            <p class="muted">⚠️ 토큰은 초기화 직후 한 번만 보이며, 다시 초기화하면 이전 토큰은 사용할 수 없습니다.</p>
          </div>
        </div>

        <div v-if="botStore.myBot" class="runtime-box">
          <div class="runtime-head">
            <div>
              <span class="runtime-badge" :class="{ online: botStore.myBot.runtime?.is_running }">
                {{ botStore.myBot.runtime?.is_running ? '🟢 Discord 온라인' : '⚪ 오프라인' }}
              </span>
              <span v-if="botStore.myBot.has_token" class="muted token-inline">
                토큰: <code>{{ botStore.myBot.token_preview }}</code>
              </span>
              <span v-if="botStore.myBot.runtime?.bot_user || botStore.myBot.discord_username" class="muted token-inline">
                · 계정: <strong>{{ botStore.myBot.runtime?.bot_user || botStore.myBot.discord_username }}</strong>
              </span>
            </div>
            <div class="runtime-actions">
              <button
                v-if="!botStore.myBot.runtime?.is_running"
                type="button"
                class="btn btn-primary btn-sm"
                :disabled="runtimeLoading || !botStore.myBot.has_token"
                @click="handleStartBot"
              >
                {{ runtimeLoading ? '연결 중...' : '▶ 봇 연결(실행)' }}
              </button>
              <template v-else>
                <button
                  type="button"
                  class="btn btn-soft btn-sm"
                  :disabled="runtimeLoading"
                  @click="handleSyncCommands"
                >
                  ↻ 명령어 동기화
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  :disabled="runtimeLoading"
                  @click="handleStopBot"
                >
                  ■ 봇 중지
                </button>
              </template>
            </div>
          </div>

          <p v-if="botStore.myBot.runtime?.guilds?.length" class="runtime-meta">
            연결된 서버: {{ botStore.myBot.runtime.guilds.map((g) => `${g.name} (${g.id})`).join(', ') }}
          </p>
          <p v-if="botStore.myBot.runtime?.synced_commands?.length" class="runtime-meta">
            사용 가능한 Discord 명령:
            <code v-for="cmd in botStore.myBot.runtime.synced_commands" :key="cmd" class="cmd-chip">/{{ cmd }}</code>
          </p>
          <p class="muted runtime-hint">
            기본 제공 명령: <code>/skills</code> (목록), <code>/run</code> (실행), <code>/create_skill</code> (AI 생성)<br />
            • <strong>Privileged Intent 설정 경로</strong>: Discord Developer Portal → 내 애플리케이션 → 왼쪽 <strong>봇(Bot)</strong> → 아래쪽
            <strong>Privileged Gateway Intents</strong>에서 <code>SERVER MEMBERS INTENT</code>(멤버 조회·역할·강퇴)와
            <code>MESSAGE CONTENT INTENT</code>(<code>@봇</code> 멘션·<code>!명령</code>)를 켜고 <strong>변경 사항 저장</strong> 클릭<br />
            • ⚠️ 봇은 백엔드 서버(<code>runserver</code>) 프로세스 안에서 동작하므로 서버 터미널을 끄면 Discord 봇도 오프라인이 됩니다.
          </p>
          <div v-if="botStore.myBot.last_error" class="last-error-box" :class="botStore.myBot.connection_status === 'error' ? 'err-box' : 'warn-box'">
            <div class="last-error-head">
              <strong>{{ botStore.myBot.connection_status === 'error' ? '연결 오류 안내' : '연결 모드 안내' }}</strong>
              <span class="muted">{{ formatDate(botStore.myBot.updated_at) }}</span>
            </div>
            <p>{{ botStore.myBot.last_error }}</p>
          </div>
        </div>

        <p v-if="statusMsg" class="ok-msg">{{ statusMsg }}</p>
        <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
        <div>
          <button type="submit" class="btn btn-primary">봇 설정 저장 (연결 안 함)</button>
        </div>
      </form>
    </div>

    <div v-if="execFeedback" class="card exec-result-card">
      <div class="card-head">
        <h3>⚡ 실행 결과 ({{ execFeedback.skillName }} · {{ execFeedback.guild_name }})</h3>
        <button type="button" class="btn btn-outline btn-sm" @click="execFeedback = null">닫기</button>
      </div>
      <p :class="execFeedback.status === 'success' ? 'ok-msg' : 'warn-text'">
        [{{ execFeedback.status }}] {{ execFeedback.summary }}
      </p>
      <ul v-if="execFeedback.step_results.length" class="step-log-list">
        <li v-for="(step, idx) in execFeedback.step_results" :key="idx">
          <code>{{ step.order }}. {{ step.tool }}</code> — {{ step.detail }} ({{ step.status }})
        </li>
      </ul>
    </div>

    <div class="card board-card">
      <h2>장착된 Skill 목록 ({{ botStore.installedSkills.length }})</h2>
      <div v-if="botStore.loading" class="muted">불러오는 중...</div>
      <div v-else-if="!botStore.installedSkills.length" class="empty-box">
        아직 장착된 Skill이 없습니다. Skill 마켓이나 AI 생성기에서 Skill을 추가해 보세요.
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
                  {{ item.is_enabled ? '활성화' : '중지됨' }}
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
              <button type="button" class="btn btn-outline btn-sm" @click="toggleConfigEditor(item)">
                ⚙ 명령·설정
              </button>
              <button
                v-if="item.skill.is_executable"
                type="button"
                class="btn btn-primary btn-sm"
                :disabled="execLoadingId === item.id || !botStore.myBot?.runtime?.is_running"
                @click="handleWebExecute(item)"
              >
                {{ execLoadingId === item.id ? '실행 중...' : '⚡ Discord에서 실행' }}
              </button>
              <button type="button" class="btn btn-soft btn-sm" @click="openDryRun(item.skill.id, item.skill.name)">
                시뮬레이션
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm"
                @click="handleToggleSkill(item)"
              >
                {{ item.is_enabled ? '끄기' : '켜기' }}
              </button>
              <button type="button" class="btn btn-danger btn-sm" @click="handleRemoveSkill(item)">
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
                명령어 별칭 (영문/숫자/_)
                <input
                  v-model.trim="configDraft.command_name"
                  type="text"
                  maxlength="32"
                  placeholder="예: welcome_msg"
                />
              </label>
              <label>
                대상 채널 ID (선택)
                <input
                  v-model.trim="configDraft.channel_id"
                  type="text"
                  placeholder="비우면 현재/기본 채널"
                />
              </label>
              <label>
                역할 이름 (role_name)
                <input
                  v-model.trim="configDraft.role_name"
                  type="text"
                  placeholder="예: 신입, 정회원"
                />
              </label>
              <label>
                대상 멤버 ID (user_id)
                <input
                  v-model.trim="configDraft.user_id"
                  type="text"
                  placeholder="특정 멤버 지정 시 입력"
                />
              </label>
            </div>
            <div class="config-actions">
              <button type="submit" class="btn btn-primary btn-sm">설정 저장 및 명령어 동기화</button>
              <button type="button" class="btn btn-outline btn-sm" @click="editingConfigId = null">닫기</button>
            </div>
          </form>
        </article>
      </div>
    </div>

    <div v-if="botStore.myBot" class="card logs-card">
      <div class="card-head">
        <h2>최근 Discord · 웹 실행 이력 ({{ botStore.logs.length }})</h2>
        <button type="button" class="btn btn-outline btn-sm" @click="botStore.fetchLogs()">새로고침</button>
      </div>
      <div v-if="!botStore.logs.length" class="muted">아직 실제 실행 이력이 없습니다.</div>
      <div v-else class="log-list">
        <div v-for="log in botStore.logs" :key="log.id" class="log-row">
          <div class="log-top">
            <strong>{{ log.skill_name }}</strong>
            <span class="status-pill" :class="{ enabled: log.status === 'success' }">{{ log.status }}</span>
            <span class="muted">· {{ log.trigger_source }} · {{ log.actor_name || 'system' }}</span>
            <span class="muted">· {{ formatDate(log.created_at) }}</span>
          </div>
          <p class="muted log-summary">{{ log.summary }}</p>
        </div>
      </div>
    </div>

    <div v-if="dryRunSkill" class="modal-backdrop" @click.self="dryRunSkill = null">
      <div class="card modal-box">
        <div class="card-head">
          <h3>Dry-Run 시뮬레이션: {{ dryRunSkill.name }}</h3>
          <button type="button" class="btn btn-outline btn-sm" @click="dryRunSkill = null">닫기</button>
        </div>
        <p class="muted">실제 Discord 서버를 변경하지 않고 실행 순서와 승인 지점을 미리 검증합니다.</p>
        <StepPipeline :steps="dryRunSkill.steps" />
        <div class="dry-run-log">
          <strong>예상 실행 결과</strong>
          <p v-if="dryRunSkill.risk_level === 'high'" class="warn-text">
            ⚠️ 고위험 작업 포함: 실행 시 Discord 내 관리자 승인 단계에서 멈춘 뒤 승인 후 진행됩니다.
          </p>
          <p v-else class="ok-msg">✅ 안전하게 자동 실행 가능한 파이프라인입니다.</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { AxiosError } from 'axios'
import { onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { skillApi } from '@/api/endpoints'
import RiskBadge from '@/components/RiskBadge.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import { useBotStore } from '@/stores/bot'
import type { BotInstalledSkill, SkillDetail } from '@/types/api'
import { formatDate, parseSkillDescription } from '@/utils/skillFormat'

const botStore = useBotStore()
const botName = ref('')
const guildId = ref('')
const ownerDiscordId = ref('')
const botToken = ref('')
const statusMsg = ref('')
const errorMsg = ref('')
const showTokenHelp = ref(false)
const runtimeLoading = ref(false)
const execLoadingId = ref<number | null>(null)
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
  await botStore.fetchMyBot()
  if (botStore.myBot) {
    botName.value = botStore.myBot.name
    guildId.value = botStore.myBot.guild_id ?? ''
    ownerDiscordId.value = botStore.myBot.owner_discord_id ?? ''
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
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.saveBot({
      name: botName.value,
      guild_id: guildId.value || undefined,
      owner_discord_id: ownerDiscordId.value || undefined,
      bot_token: botToken.value || undefined,
    })
    botToken.value = ''
    statusMsg.value = '봇 정보가 안전하게 암호화 저장되었습니다.'
  } catch (err) {
    errorMsg.value = extractErrDetail(err, '봇 정보 저장에 실패했습니다. 서버 환경변수를 확인해 주세요.')
  }
}

async function handleStartBot() {
  runtimeLoading.value = true
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.startBot()
    statusMsg.value = 'Discord 봇이 온라인으로 연결되고 명령어가 동기화되었습니다!'
  } catch (err) {
    errorMsg.value = extractErrDetail(err, 'Discord 봇 연결에 실패했습니다.')
  } finally {
    runtimeLoading.value = false
  }
}

async function handleStopBot() {
  runtimeLoading.value = true
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.stopBot()
    statusMsg.value = 'Discord 봇 연결이 중지되었습니다.'
  } catch (err) {
    errorMsg.value = extractErrDetail(err, 'Discord 봇 중지에 실패했습니다.')
  } finally {
    runtimeLoading.value = false
  }
}

async function handleSyncCommands() {
  runtimeLoading.value = true
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    const cmds = await botStore.syncCommands()
    statusMsg.value = `Discord 명령어 ${cmds.length}개 동기화 완료`
  } catch (err) {
    errorMsg.value = extractErrDetail(err, '명령어 동기화에 실패했습니다.')
  } finally {
    runtimeLoading.value = false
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

  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.updateSkillSettings(installationId, {
      command_name: configDraft.command_name,
      custom_config,
    })
    editingConfigId.value = null
    statusMsg.value = 'Skill 명령어 및 설정이 저장되었습니다.'
  } catch (err) {
    errorMsg.value = extractErrDetail(err, 'Skill 설정 저장에 실패했습니다.')
  }
}

async function handleToggleSkill(item: BotInstalledSkill) {
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.toggleSkill(item.id, !item.is_enabled)
    statusMsg.value = `"${item.skill.name}" Skill이 ${item.is_enabled ? '중지' : '활성화'}되었습니다.`
  } catch (err) {
    errorMsg.value = extractErrDetail(err, 'Skill 상태 변경에 실패했습니다.')
  }
}

async function handleRemoveSkill(item: BotInstalledSkill) {
  if (!window.confirm(`"${item.skill.name}" Skill을 내 봇에서 제거할까요?`)) return
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.removeSkill(item.id)
    statusMsg.value = `"${item.skill.name}" Skill이 제거되었습니다.`
  } catch (err) {
    errorMsg.value = extractErrDetail(err, 'Skill 제거에 실패했습니다.')
  }
}

async function handleWebExecute(item: BotInstalledSkill) {
  if (item.skill.risk_level === 'high') {
    const ok = window.confirm(
      `[고위험] "${item.skill.name}" Skill을 실제 연결된 Discord 서버에서 즉시 실행할까요?`,
    )
    if (!ok) return
  }
  execLoadingId.value = item.id
  errorMsg.value = ''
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
  } catch (err) {
    errorMsg.value = extractErrDetail(err, 'Discord Skill 실행 중 오류가 발생했습니다.')
  } finally {
    execLoadingId.value = null
  }
}

async function handleDeleteBot() {
  if (!window.confirm('등록된 봇과 장착 목록을 모두 삭제할까요?')) return
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.deleteBot()
    botName.value = ''
    guildId.value = ''
    ownerDiscordId.value = ''
    statusMsg.value = '봇 연결이 삭제되었습니다.'
  } catch (err) {
    errorMsg.value = extractErrDetail(err, '봇 삭제에 실패했습니다.')
  }
}

async function openDryRun(skillId: number, fallbackName: string) {
  try {
    const { data } = await skillApi.getSkillDetail(skillId)
    dryRunSkill.value = data
  } catch {
    window.alert(`${fallbackName} 상세 정보를 불러오지 못했습니다.`)
  }
}
</script>

<style scoped>
.header-actions {
  display: flex;
  gap: 8px;
}
.bot-card,
.board-card,
.exec-result-card,
.logs-card {
  margin-bottom: 24px;
}
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.card-head h2,
.card-head h3 {
  margin: 0;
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
label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.88rem;
  font-weight: 600;
}
.runtime-box {
  padding: 14px;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--border-strong);
}
.runtime-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.runtime-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 700;
  background: var(--surface-muted);
  color: var(--text-muted);
  margin-right: 8px;
}
.runtime-badge.online {
  background: #dcfce7;
  color: #166534;
}
.runtime-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.token-inline {
  font-size: 0.86rem;
}
.runtime-meta {
  margin: 8px 0 0;
  font-size: 0.85rem;
}
.runtime-hint {
  margin: 8px 0 0;
  font-size: 0.8rem;
  line-height: 1.5;
}
.token-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.token-label-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.88rem;
  font-weight: 600;
}
.info-icon-btn {
  border: 1px solid var(--border-strong);
  background: var(--bg);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  cursor: pointer;
}
.help-card {
  margin-top: 4px;
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border-strong);
  font-size: 0.85rem;
}
.help-card ol {
  margin: 6px 0;
  padding-left: 18px;
}
.help-card p {
  margin: 4px 0 0;
}
.last-error-box {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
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
.warn-box {
  background: #fffbeb;
  border: 1px solid #f59e0b;
  color: #92400e;
}
.err-box {
  background: #fef2f2;
  border: 1px solid #ef4444;
  color: #991b1b;
}
.cmd-chip {
  display: inline-block;
  margin-right: 6px;
  padding: 1px 7px;
  border-radius: 6px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
}
.ok-msg {
  margin: 0;
  font-size: 0.9rem;
  color: var(--teal);
  font-weight: 600;
}
.warn-text {
  margin: 6px 0 0;
  color: #b45309;
  font-weight: 600;
  font-size: 0.88rem;
}
.step-log-list {
  margin: 8px 0 0;
  padding-left: 18px;
  font-size: 0.88rem;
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
  font-weight: 700;
  text-decoration: none;
}
.skill-link:hover {
  color: var(--primary);
}
.item-desc {
  margin: 6px 0 0;
  font-size: 0.9rem;
}
.status-pill {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.status-pill.enabled {
  background: var(--teal-soft);
  color: var(--teal);
}
.item-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.config-panel {
  margin-top: 12px;
  padding: 12px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
}
.config-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.log-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.log-row {
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
.log-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}
.log-summary {
  margin: 4px 0 0;
  font-size: 0.85rem;
}
.btn-sm {
  padding: 6px 11px;
  font-size: 0.84rem;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 50;
}
.modal-box {
  width: 100%;
  max-width: 620px;
  max-height: 85vh;
  overflow-y: auto;
}
.dry-run-log {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
@media (max-width: 900px) {
  .form-grid-3,
  .form-grid-4 {
    grid-template-columns: 1fr;
  }
}
</style>
