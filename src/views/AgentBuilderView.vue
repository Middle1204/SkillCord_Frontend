<template>
  <section class="builder-page">
    <div class="page-header">
      <div>
        <h1>AI 스킬 만들기</h1>
        <p class="muted">원하는 Discord 자동화를 문장으로 적으면 안전한 실행 단계로 만들어 줍니다.</p>
      </div>
    </div>

    <form class="card builder-form" @submit.prevent="handleGenerate">
      <div class="example-row">
        <span class="muted">예시</span>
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
          <span>생성 후 바로 마켓에 공개</span>
        </label>
        <button type="submit" class="btn btn-primary" :disabled="loading">
          <span v-if="loading" class="spinner" />
          <AppIcon v-else name="sparkles" :size="15" />
          {{ loading ? '만드는 중...' : '스킬 만들기' }}
        </button>
      </div>
    </form>

    <div v-if="errorMsg" class="error-banner">{{ errorMsg }}</div>

    <div v-if="result" class="results-wrap">
      <div v-if="result.similar_skills?.length" class="card similar-card">
        <h3>이미 비슷한 스킬이 있어요</h3>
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
            <h3>자주 만드는 흐름을 찾았습니다</h3>
            <p class="pattern-msg">{{ result.pattern_suggestions[0].message }}</p>
            <div class="tag-row">
              <span class="tag-chip tabular">
                최근 7일 {{ result.pattern_suggestions[0].count }}회
              </span>
              <code v-for="tool in result.pattern_suggestions[0].tool_sequence" :key="tool">
                {{ tool }}
              </code>
            </div>
          </div>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="publishLoading"
            @click="runPublishCheckAndSave"
          >
            <span v-if="publishLoading" class="spinner" />
            검증 후 저장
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
          <button type="button" class="btn btn-ghost btn-sm" @click="showRawJson = !showRawJson">
            {{ showRawJson ? 'JSON 숨기기' : 'JSON 보기' }}
          </button>
          <button
            v-if="!result.saved_skill"
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="publishLoading"
            @click="runPublishCheck"
          >
            <span v-if="publishLoading" class="spinner" />
            공개 전 검증
          </button>
          <button
            v-if="!result.saved_skill"
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="publishLoading"
            @click="savePrivateDraft"
          >
            <AppIcon name="lock" :size="14" />
            비공개 저장
          </button>
          <button
            v-if="!result.saved_skill"
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="publishLoading"
            @click="runPublishCheckAndSave"
          >
            <AppIcon name="globe" :size="14" />
            검증 후 공개 저장
          </button>
          <RouterLink
            v-if="result.saved_skill"
            :to="`/skills/${result.saved_skill.id}`"
            class="btn btn-outline btn-sm"
          >
            상세 보기
          </RouterLink>
          <button
            v-if="result.saved_skill"
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="installing"
            @click="installSavedSkill"
          >
            <span v-if="installing" class="spinner" />
            <AppIcon v-else name="plus" :size="14" />
            내 봇에 장착
          </button>
        </div>

        <div v-if="publishResult" class="publish-box" :class="publishResult.ok ? 'publish-ok' : 'publish-err'">
          <strong>
            {{ publishResult.ok ? '공개 전 검증을 통과했습니다.' : '아래 항목을 확인한 뒤 다시 시도해 주세요.' }}
          </strong>
          <ul v-if="publishResult.errors.length" class="issue-list">
            <li v-for="(errItem, idx) in publishResult.errors" :key="idx">
              <code>{{ errItem.code }}</code> {{ errItem.message }}
            </li>
          </ul>
          <ul v-if="publishResult.warnings.length" class="issue-list">
            <li v-for="(warn, idx) in publishResult.warnings" :key="idx">
              <code>{{ warn.code }}</code> {{ warn.message }}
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
import AppIcon from '@/components/AppIcon.vue'
import RecommendedNextPanel from '@/components/RecommendedNextPanel.vue'
import RiskBadge from '@/components/RiskBadge.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import { useUiStore } from '@/stores/ui'
import type { GenerateSkillResponse, PublishCheckResponse } from '@/types/api'
import { installSkillToMyBot } from '@/utils/botInstall'
import { parseSkillDescription } from '@/utils/skillFormat'

const EXAMPLE_PROMPTS = [
  '2026년 이전에 가입한 초보자 역할 멤버를 조회해서 승인 후 강퇴하는 스킬 만들어줘',
  '서버 멤버 목록을 조회해서 채널에 요약 공지를 보내는 스킬 만들어줘',
  '특정 멤버에게 신규 회원 역할을 부여하는 웰컴 스킬 만들어줘',
]

const router = useRouter()
const uiStore = useUiStore()

const prompt = ref('')
const saveToCommunity = ref(true)
const loading = ref(false)
const installing = ref(false)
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
    uiStore.toast(
      data.saved_skill ? '스킬을 만들어 마켓에 저장했습니다.' : '스킬 초안을 만들었습니다.',
      'success',
    )
  } catch (err) {
    const axiosErr = err as AxiosError<{ detail?: string; error_code?: string }>
    if (axiosErr.response?.status === 429) {
      errorMsg.value = '분당 5회 생성 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.'
    } else {
      const code = axiosErr.response?.data?.error_code
      const detail = axiosErr.response?.data?.detail || '스킬 생성에 실패했습니다.'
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
    uiStore.toast(
      data.ok ? '공개 전 검증을 통과했습니다.' : '수정할 항목이 있습니다.',
      data.ok ? 'success' : 'warning',
    )
    return data
  } catch {
    errorMsg.value = '공개 검증 요청에 실패했습니다.'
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
    uiStore.toast(isPublic ? '마켓에 공개 저장했습니다.' : '비공개로 저장했습니다.', 'success')
  } catch {
    errorMsg.value = '스킬 저장에 실패했습니다.'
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
  installing.value = true
  try {
    await installSkillToMyBot(saved.id, saved.risk_level, router, '/agent/create')
  } finally {
    installing.value = false
  }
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
  gap: 6px;
  font-size: 0.84rem;
}

.example-chip {
  border: 1px solid var(--border);
  background: var(--surface-subtle);
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--text-muted);
  transition: border-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
}

.example-chip:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.example-chip:active {
  transform: scale(0.97);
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
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--text-muted);
  cursor: pointer;
}

.results-wrap {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.similar-card h3 {
  margin: 0 0 12px;
  font-size: 0.98rem;
}

.similar-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.similar-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.sim-link {
  font-weight: 650;
  color: var(--accent-fg);
  text-decoration: none;
  margin-right: 8px;
}

.sim-link:hover {
  text-decoration: underline;
}

.sim-desc {
  margin: 4px 0 0;
  font-size: 0.84rem;
}

.draft-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.draft-head h2 {
  margin: 0 0 4px;
  font-size: 1.25rem;
}

.draft-head p {
  margin: 0;
}

.draft-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.json-box {
  margin-top: 14px;
  background: #0d0d10;
  color: #e4e4e7;
  border: 1px solid var(--border);
  padding: 14px;
  border-radius: var(--radius-sm);
  overflow-x: auto;
  font-size: 12.5px;
  line-height: 1.5;
}

.pattern-card {
  border-color: var(--accent-border);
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
  font-size: 0.98rem;
}

.pattern-msg {
  margin: 0 0 6px;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--accent-fg);
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.publish-box {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  font-size: 0.88rem;
}

.publish-ok {
  background: var(--success-soft);
  border: 1px solid var(--success-border);
  color: var(--success-fg);
}

.publish-err {
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger-fg);
}

.issue-list {
  margin: 8px 0 0;
  padding-left: 18px;
}
</style>
