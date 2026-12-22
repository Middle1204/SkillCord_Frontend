<template>
  <section class="recommend-page">
    <div class="page-header">
      <div>
        <h1>맞춤 추천</h1>
        <p class="muted">간단한 선택이나 내 봇 사용 이력으로 어울리는 스킬을 찾아드립니다.</p>
      </div>
    </div>

    <div class="mode-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="mode-tab"
        :class="{ active: activeTab === 'survey' }"
        :aria-selected="activeTab === 'survey'"
        @click="activeTab = 'survey'"
      >
        조건으로 찾기
      </button>
      <button
        v-if="authStore.isLogin"
        type="button"
        role="tab"
        class="mode-tab"
        :class="{ active: activeTab === 'personal' }"
        :aria-selected="activeTab === 'personal'"
        @click="switchToPersonal"
      >
        내 봇 맞춤 추천
      </button>
    </div>

    <template v-if="activeTab === 'survey'">
      <form class="card survey-form" @submit.prevent="handleSurvey">
        <label>
          서버 운영 목적 / 필요한 기능
          <input v-model.trim="purpose" type="text" placeholder="예: 신규 멤버 환영, 장기 미활동 정리, 공지 알림" />
        </label>

        <div class="form-row">
          <label>
            서버 규모
            <select v-model="serverSize">
              <option value="small">소규모 (~50명)</option>
              <option value="medium">중규모 (50~300명)</option>
              <option value="large">대규모 (300명+)</option>
            </select>
          </label>
          <label class="inline-check">
            <input v-model="excludeHighRisk" type="checkbox" />
            <span>고위험 스킬 제외</span>
          </label>
        </div>

        <div v-if="categories.length">
          <p class="label-text">관심 분야 (복수 선택)</p>
          <div class="chip-group">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              class="select-chip"
              :class="{ active: selectedCategories.includes(cat.slug) }"
              @click="toggleCategory(cat.slug)"
            >
              {{ cat.name }}
            </button>
          </div>
        </div>

        <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
        <div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            <span v-if="loading" class="spinner" />
            {{ loading ? '찾는 중...' : '추천 받기' }}
          </button>
        </div>
      </form>
    </template>

    <SkillCardSkeleton v-if="loading" :count="6" />
    <div v-else-if="items.length" class="skill-grid">
      <div v-for="item in items" :key="item.skill.id" class="rec-card-wrap">
        <SkillCard :skill="item.skill" />
        <div class="rec-footer">
          <span class="reason tabular">{{ item.reason }}</span>
          <button
            type="button"
            class="btn btn-outline btn-xs"
            :disabled="installingId === item.skill.id"
            @click="quickInstall(item.skill.id, item.skill.risk_level)"
          >
            <span v-if="installingId === item.skill.id" class="spinner" />
            <AppIcon v-else name="plus" :size="12" />
            장착
          </button>
        </div>
      </div>
    </div>
    <div v-else-if="hasSearched" class="empty-box">조건에 맞는 추천 결과가 없습니다.</div>

    <RecommendedNextPanel />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { recommendApi, skillApi } from '@/api/endpoints'
import AppIcon from '@/components/AppIcon.vue'
import RecommendedNextPanel from '@/components/RecommendedNextPanel.vue'
import SkillCard from '@/components/SkillCard.vue'
import SkillCardSkeleton from '@/components/SkillCardSkeleton.vue'
import { useAuthStore } from '@/stores/auth'
import type { Category, RecommendationItem, RiskLevel } from '@/types/api'
import { installSkillToMyBot } from '@/utils/botInstall'

const authStore = useAuthStore()
const router = useRouter()

const activeTab = ref<'survey' | 'personal'>('survey')
const categories = ref<Category[]>([])
const selectedCategories = ref<string[]>([])
const purpose = ref('')
const serverSize = ref<'small' | 'medium' | 'large'>('small')
const excludeHighRisk = ref(false)
const items = ref<RecommendationItem[]>([])
const loading = ref(false)
const installingId = ref<number | null>(null)
const hasSearched = ref(false)
const errorMsg = ref('')

function toggleCategory(slug: string) {
  if (selectedCategories.value.includes(slug)) {
    selectedCategories.value = selectedCategories.value.filter((s) => s !== slug)
  } else {
    selectedCategories.value = [...selectedCategories.value, slug]
  }
}

async function handleSurvey() {
  loading.value = true
  hasSearched.value = true
  errorMsg.value = ''
  try {
    const { data } = await recommendApi.submitSurvey({
      purpose: purpose.value,
      server_size: serverSize.value,
      preferred_categories: selectedCategories.value,
      exclude_high_risk: excludeHighRisk.value,
    })
    items.value = data
  } catch {
    items.value = []
    errorMsg.value = '추천 결과를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function switchToPersonal() {
  activeTab.value = 'personal'
  loading.value = true
  hasSearched.value = true
  errorMsg.value = ''
  try {
    const { data } = await recommendApi.getPersonal()
    items.value = data
  } catch {
    items.value = []
    errorMsg.value = '개인화 추천을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function quickInstall(skillId: number, riskLevel: RiskLevel) {
  installingId.value = skillId
  try {
    await installSkillToMyBot(skillId, riskLevel, router, '/recommend')
  } finally {
    installingId.value = null
  }
}

onMounted(async () => {
  try {
    const { data } = await skillApi.getCategories()
    categories.value = data
  } catch {
    categories.value = []
  }
})
</script>

<style scoped>
.mode-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  margin-bottom: 14px;
}

.mode-tab {
  border: none;
  background: transparent;
  padding: 7px 13px;
  border-radius: 5px;
  font-weight: 600;
  font-size: 0.86rem;
  color: var(--text-muted);
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.mode-tab:hover {
  color: var(--text);
}

.mode-tab.active {
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-xs);
}

.survey-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 24px;
}

.form-row {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 16px;
  align-items: end;
}

label,
.label-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86rem;
  font-weight: 600;
  margin: 0;
}

.inline-check {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding-bottom: 8px;
  font-weight: 500;
  color: var(--text-muted);
  cursor: pointer;
}

.chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 6px;
}

.select-chip {
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-subtle);
  color: var(--text-muted);
  font-size: 0.84rem;
  font-weight: 500;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease, transform 0.12s ease;
}

.select-chip:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.select-chip:active {
  transform: scale(0.97);
}

.select-chip.active {
  background: var(--primary);
  color: var(--primary-fg);
  border-color: var(--primary);
}

.rec-card-wrap {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.rec-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 0 2px;
}

.reason {
  font-size: 12px;
  color: var(--accent-fg);
  font-weight: 500;
}

@media (max-width: 700px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
