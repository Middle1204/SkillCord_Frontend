<template>
  <section class="builder-page">
    <div class="page-header">
      <div>
        <h1>AI Skill 동적 생성기</h1>
        <p class="muted">
          자연어로 원하는 Discord 자동화를 설명하면 유사한 기존 Skill을 찾고, 허용 Tool 화이트리스트 기반의 안전한 Skill을 생성합니다.
        </p>
      </div>
    </div>

    <form class="card builder-form" @submit.prevent="handleGenerate">
      <div class="example-row">
        <span class="muted">예시 프롬프트:</span>
        <button
          v-for="sample in EXAMPLE_PROMPTS"
          :key="sample"
          type="button"
          class="example-chip"
          @click="prompt = sample"
        >
          {{ sample }}
        </button>
      </div>

      <textarea
        v-model.trim="prompt"
        rows="4"
        minlength="5"
        maxlength="500"
        placeholder="예: 2026년 이전에 가입한 초보자 역할 멤버를 조회해서 승인 후 강퇴하는 스킬 만들어줘"
        required
      />

      <div class="form-footer">
        <label class="inline-check">
          <input v-model="saveToCommunity" type="checkbox" />
          검증 통과 시 커뮤니티 Skill 마켓에 바로 저장 · 공개
        </label>
        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? 'AI 생성 · 보안 검증 중...' : 'Skill 생성 및 검증' }}
        </button>
      </div>
    </form>

    <div v-if="errorMsg" class="error-banner">{{ errorMsg }}</div>

    <div v-if="result" class="results-wrap">
      <div v-if="result.similar_skills?.length" class="card similar-card">
        <h3>이미 비슷한 Skill이 있어요</h3>
        <div class="similar-list">
          <div v-for="sim in result.similar_skills" :key="sim.id" class="similar-row">
            <div>
              <RouterLink :to="`/skills/${sim.id}`" class="sim-link">{{ sim.name }}</RouterLink>
              <span class="tag-chip">{{ sim.reason }}</span>
              <p class="muted sim-desc">
                {{ parseSkillDescription(sim.description).body }}
              </p>
            </div>
            <RouterLink :to="`/skills/${sim.id}`" class="btn btn-outline btn-sm">보기</RouterLink>
          </div>
        </div>
      </div>

      <div v-if="!result.saved_skill && result.pattern_suggestions?.length" class="card pattern-card">
        <div class="pattern-head">
          <div>
            <h3>반복 생성 패턴 감지</h3>
            <p class="pattern-msg">{{ result.pattern_suggestions[0].message }}</p>
            <div class="tag-row">
              <span class="tag-chip">
                최근 7일 {{ result.pattern_suggestions[0].count }}회 생성
              </span>
              <span
                v-for="tool in result.pattern_suggestions[0].tool_sequence"
                :key="tool"
                class="tool-pill"
              >
                {{ tool }}
              </span>
            </div>
          </div>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="publishLoading"
            @click="runPublishCheckAndSave"
          >
            {{ publishLoading ? '검증 · 저장 중...' : '공개 전 검증 후 저장' }}
          </button>
        </div>
      </div>

      <div class="card draft-card">
        <div class="draft-head">
          <div>
            <h2>{{ result.draft.name }}</h2>
            <p class="muted">{{ result.draft.description }}</p>
            <div v-if="result.draft.tags?.length" class="tag-row">
              <span v-for="tag in result.draft.tags" :key="tag" class="tag-chip">#{{ tag }}</span>
            </div>
          </div>
          <RiskBadge :level="result.draft.risk_level" />
        </div>

        <StepPipeline :steps="result.draft.steps" />

        <div class="draft-actions">
          <button type="button" class="btn btn-outline btn-sm" @click="showRawJson = !showRawJson">
            {{ showRawJson ? 'JSON 숨기기' : '원본 JSON 보기' }}
          </button>
          <button
            v-if="!result.saved_skill"
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="publishLoading"
            @click="runPublishCheck"
          >
            {{ publishLoading ? '검증 중...' : '공개 전 검증' }}
          </button>
          <button
            v-if="!result.saved_skill"
            type="button"
            class="btn btn-soft btn-sm"
            :disabled="publishLoading"
            @click="savePrivateDraft"
          >
            내 봇 전용 비공개 저장
          </button>
          <button
            v-if="!result.saved_skill"
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="publishLoading"
            @click="runPublishCheckAndSave"
          >
            검증 후 마켓에 공개 저장
          </button>
          <RouterLink
            v-if="result.saved_skill"
            :to="`/skills/${result.saved_skill.id}`"
            class="btn btn-soft btn-sm"
          >
            마켓 상세 보기
          </RouterLink>
          <button
            v-if="result.saved_skill"
            type="button"
            class="btn btn-primary btn-sm"
            @click="installSavedSkill"
          >
            + 내 봇에 바로 장착
          </button>
        </div>

        <div v-if="publishResult" class="publish-box" :class="publishResult.ok ? 'publish-ok' : 'publish-err'">
          <strong>
            {{ publishResult.ok ? '✅ 공개 전 보안·형식 검증 통과' : '❌ 공개 불가 — 아래 항목을 확인하세요' }}
          </strong>
          <ul v-if="publishResult.errors.length" class="issue-list">
            <li v-for="(errItem, idx) in publishResult.errors" :key="idx">
              [{{ errItem.code }}] {{ errItem.message }}
            </li>
          </ul>
          <ul v-if="publishResult.warnings.length" class="issue-list">
            <li v-for="(warn, idx) in publishResult.warnings" :key="idx">
              [{{ warn.code }}] {{ warn.message }}
              <span v-if="warn.items?.length" class="muted">
                ({{ warn.items.map((it) => `${it.order}단계 ${it.arg}:${it.kind}`).join(', ') }})
              </span>
            </li>
          </ul>
        </div>

        <pre v-if="showRawJson" class="json-box">{{ JSON.stringify(result.draft, null, 2) }}</pre>
      </div>

      <RecommendedNextPanel />
    </div>
  </section>
</template>

<script setup lang="ts">
import type { AxiosError } from 'axios'
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { agentApi, skillApi } from '@/api/endpoints'
import RecommendedNextPanel from '@/components/RecommendedNextPanel.vue'
import RiskBadge from '@/components/RiskBadge.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import type { GenerateSkillResponse, PublishCheckResponse } from '@/types/api'
import { installSkillToMyBot } from '@/utils/botInstall'
import { parseSkillDescription } from '@/utils/skillFormat'

const EXAMPLE_PROMPTS = [
  '2026년 이전에 가입한 초보자 역할 멤버를 조회해서 승인 후 강퇴하는 스킬 만들어줘',
  '서버 멤버 목록을 조회해서 채널에 요약 공지를 보내는 스킬 만들어줘',
  '특정 멤버에게 신규 회원 역할을 부여하는 웰컴 스킬 만들어줘',
]

const router = useRouter()
const prompt = ref('')
const saveToCommunity = ref(true)
const loading = ref(false)
const errorMsg = ref('')
const showRawJson = ref(false)
const publishLoading = ref(false)
const publishResult = ref<PublishCheckResponse | null>(null)
const result = ref<GenerateSkillResponse | null>(null)

async function handleGenerate() {
  loading.value = true
  errorMsg.value = ''
  publishResult.value = null
  try {
    const { data } = await agentApi.generateSkill({
      prompt: prompt.value,
      save_to_community: saveToCommunity.value,
    })
    result.value = data
  } catch (err) {
    const axiosErr = err as AxiosError<{ detail?: string; error_code?: string }>
    if (axiosErr.response?.status === 429) {
      errorMsg.value = 'AI 요청 한도(분당 5회)를 초과했습니다. 잠시 후 다시 시도해 주세요.'
    } else {
      const code = axiosErr.response?.data?.error_code
      const detail = axiosErr.response?.data?.detail || 'AI Skill 생성 중 오류가 발생했습니다.'
      errorMsg.value = code ? `[${code}] ${detail}` : detail
    }
  } finally {
    loading.value = false
  }
}

async function runPublishCheck(): Promise<PublishCheckResponse | null> {
  if (!result.value) return null
  publishLoading.value = true
  errorMsg.value = ''
  try {
    const { data } = await skillApi.publishCheck({
      steps: result.value.draft.steps,
      required_tools: result.value.draft.required_tools,
      risk_level: result.value.draft.risk_level,
    })
    publishResult.value = data
    return data
  } catch {
    errorMsg.value = '공개 전 검증 요청 중 오류가 발생했습니다.'
    return null
  } finally {
    publishLoading.value = false
  }
}

async function _saveGeneratedSkill(isPublic: boolean) {
  if (!result.value) return
  publishLoading.value = true
  try {
    const { data: categories } = await skillApi.getCategories()
    const matched =
      categories.find((cat) => cat.slug === result.value?.draft.category_slug) ?? categories[0]
    if (!matched) {
      errorMsg.value = '저장할 카테고리를 찾을 수 없습니다.'
      return
    }
    const targetDraft =
      isPublic && publishResult.value?.fixed_skill
        ? publishResult.value.fixed_skill
        : result.value.draft
    const { data: saved } = await skillApi.createSkill({
      category_id: matched.id,
      name: result.value.draft.name,
      description: result.value.draft.description,
      tags: result.value.draft.tags ?? [],
      steps: targetDraft.steps,
      source_type: 'ai_generated',
      is_public: isPublic,
    })
    result.value = {
      ...result.value,
      draft: {
        ...result.value.draft,
        steps: targetDraft.steps,
        required_tools: targetDraft.required_tools,
        risk_level: targetDraft.risk_level,
        requires_approval: targetDraft.requires_approval,
      },
      saved_skill: saved,
    }
  } catch {
    errorMsg.value = 'Skill 저장 중 오류가 발생했습니다.'
  } finally {
    publishLoading.value = false
  }
}

async function savePrivateDraft() {
  await _saveGeneratedSkill(false)
}

async function runPublishCheckAndSave() {
  if (!result.value) return
  const checked = await runPublishCheck()
  if (!checked || !checked.ok) return
  await _saveGeneratedSkill(true)
}

async function installSavedSkill() {
  const saved = result.value?.saved_skill
  if (!saved) return
  await installSkillToMyBot(saved.id, saved.risk_level, router, '/agent/create')
}
</script>

<style scoped>
.builder-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 20px;
}
.example-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
}
.example-chip {
  border: 1px solid var(--border-strong);
  background: var(--bg);
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--text-muted);
}
.example-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.form-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.inline-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  font-weight: 600;
}
.inline-check input {
  width: auto;
}
.results-wrap {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.similar-card h3 {
  margin: 0 0 12px;
}
.similar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.similar-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: var(--bg);
  border-radius: 8px;
}
.sim-link {
  font-weight: 700;
  color: var(--primary);
  text-decoration: none;
  margin-right: 8px;
}
.sim-desc {
  margin: 4px 0 0;
  font-size: 0.85rem;
}
.similar-row .btn {
  white-space: nowrap;
  flex-shrink: 0;
}
.draft-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}
.draft-head h2 {
  margin: 0 0 6px;
}
.draft-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.btn-sm {
  padding: 6px 12px;
  font-size: 0.85rem;
}
.json-box {
  margin-top: 14px;
  background: #0f172a;
  color: #e2e8f0;
  padding: 14px;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 12.5px;
}
.pattern-card {
  border-color: var(--primary);
}
.pattern-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.pattern-head h3 {
  margin: 0 0 4px;
  font-size: 1rem;
}
.pattern-msg {
  margin: 0 0 8px;
  font-weight: 600;
  color: var(--primary);
}
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.tool-pill {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bg);
  border: 1px solid var(--border-strong);
}
.publish-box {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 8px;
  font-size: 0.9rem;
}
.publish-ok {
  background: #ecfdf5;
  border: 1px solid #10b981;
  color: #065f46;
}
.publish-err {
  background: #fef2f2;
  border: 1px solid #ef4444;
  color: #991b1b;
}
.issue-list {
  margin: 8px 0 0;
  padding-left: 18px;
}
</style>
