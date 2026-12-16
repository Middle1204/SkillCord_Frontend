<template>
  <section class="my-bot-page">
    <div class="page-header">
      <div>
        <h1>내 봇 스튜디오 & 장착 Skill 보드</h1>
        <p class="muted">봇 토큰은 서버에 Fernet으로 암호화 저장되며 응답으로 재노출되지 않습니다.</p>
      </div>
      <RouterLink to="/skills" class="btn btn-soft">+ 마켓에서 Skill 찾기</RouterLink>
    </div>

    <div class="card bot-card">
      <div class="card-head">
        <h2>내 Discord 봇 설정</h2>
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
        <div class="form-grid">
          <label>
            봇 이름
            <input v-model.trim="botName" type="text" placeholder="예: MyServerHelper" required />
          </label>
          <label>
            Discord 서버(Guild) ID
            <input v-model.trim="guildId" type="text" placeholder="선택 입력 (예: 123456789012345678)" />
          </label>
        </div>
        <label>
          Discord Bot Token (Write-Only 암호화 저장)
          <input
            v-model.trim="botToken"
            type="password"
            placeholder="새 토큰 등록 또는 변경 시에만 입력하세요"
          />
        </label>
        <p v-if="botStore.myBot?.has_token" class="token-status">
          등록된 토큰: <code>{{ botStore.myBot.token_preview }}</code> · 상태: {{ botStore.myBot.connection_status }}
        </p>
        <p v-if="statusMsg" class="ok-msg">{{ statusMsg }}</p>
        <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
        <div>
          <button type="submit" class="btn btn-primary">봇 정보 저장</button>
        </div>
      </form>
    </div>

    <div class="card board-card">
      <h2>장착된 Skill 목록 ({{ botStore.installedSkills.length }})</h2>
      <div v-if="botStore.loading" class="muted">불러오는 중...</div>
      <div v-else-if="!botStore.installedSkills.length" class="empty-box">
        아직 장착된 Skill이 없습니다. Skill 마켓이나 AI 생성기에서 Skill을 추가해 보세요.
      </div>

      <div v-else class="installed-list">
        <article v-for="item in botStore.installedSkills" :key="item.id" class="installed-item">
          <div class="item-main">
            <div class="item-title-row">
              <RouterLink :to="`/skills/${item.skill.id}`" class="skill-link">
                {{ item.skill.name }}
              </RouterLink>
              <RiskBadge :level="item.skill.risk_level" />
              <span class="status-pill" :class="{ enabled: item.is_enabled }">
                {{ item.is_enabled ? '활성화' : '중지됨' }}
              </span>
            </div>
            <p class="muted item-desc">
              {{ parseSkillDescription(item.skill.description, item.skill.tags).body }}
            </p>
          </div>

          <div class="item-actions">
            <button type="button" class="btn btn-soft btn-sm" @click="openDryRun(item.skill.id, item.skill.name)">
              시뮬레이션
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              @click="botStore.toggleSkill(item.id, !item.is_enabled)"
            >
              {{ item.is_enabled ? '끄기' : '켜기' }}
            </button>
            <button type="button" class="btn btn-danger btn-sm" @click="botStore.removeSkill(item.id)">
              제거
            </button>
          </div>
        </article>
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
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { skillApi } from '@/api/endpoints'
import RiskBadge from '@/components/RiskBadge.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import { useBotStore } from '@/stores/bot'
import type { SkillDetail } from '@/types/api'
import { parseSkillDescription } from '@/utils/skillFormat'

const botStore = useBotStore()
const botName = ref('')
const guildId = ref('')
const botToken = ref('')
const statusMsg = ref('')
const errorMsg = ref('')
const dryRunSkill = ref<SkillDetail | null>(null)

onMounted(async () => {
  await botStore.fetchMyBot()
  if (botStore.myBot) {
    botName.value = botStore.myBot.name
    guildId.value = botStore.myBot.guild_id ?? ''
  }
})

async function handleSaveBot() {
  statusMsg.value = ''
  errorMsg.value = ''
  try {
    await botStore.saveBot({
      name: botName.value,
      guild_id: guildId.value || undefined,
      bot_token: botToken.value || undefined,
    })
    botToken.value = ''
    statusMsg.value = '봇 정보가 안전하게 암호화 저장되었습니다.'
  } catch {
    errorMsg.value = '봇 정보 저장에 실패했습니다. 서버 환경변수를 확인해 주세요.'
  }
}

async function handleDeleteBot() {
  if (!window.confirm('등록된 봇과 장착 목록을 모두 삭제할까요?')) return
  await botStore.deleteBot()
  botName.value = ''
  guildId.value = ''
  statusMsg.value = '봇 연결이 삭제되었습니다.'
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
.bot-card,
.board-card {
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
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.9rem;
  font-weight: 600;
}
.token-status,
.ok-msg {
  margin: 0;
  font-size: 0.9rem;
  color: var(--teal);
  font-weight: 600;
}
.warn-text {
  margin: 4px 0 0;
  color: #b45309;
  font-weight: 600;
}
.installed-list {
  display: flex;
  flex-direction: column;
}
.installed-item {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
  border-top: 1px solid var(--border);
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
  gap: 8px;
}
.btn-sm {
  padding: 6px 11px;
  font-size: 0.85rem;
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
@media (max-width: 700px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
