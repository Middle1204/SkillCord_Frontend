<template>
  <section class="recommend-page">
    <div class="page-header">
      <div>
        <h1>Skill 맞춤 추천</h1>
        <p class="muted">문답 기반 추천과 내 봇 장착·활동 이력 기반 개인화 추천을 제공합니다.</p>
      </div>
    </div>

    <div class="tabs">
      <button
        type="button"
        class="btn"
        :class="activeTab === 'survey' ? 'btn-primary' : 'btn-outline'"
        @click="activeTab = 'survey'"
      >
        문답 기반 추천
      </button>
      <button
        v-if="authStore.isLogin"
        type="button"
        class="btn"
        :class="activeTab === 'personal' ? 'btn-primary' : 'btn-outline'"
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
            강퇴·차단 등 고위험 Skill 제외
          </label>
        </div>

        <div v-if="categories.length">
          <p class="label-text">선호 카테고리 (복수 선택)</p>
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

        <div>
          <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '추천 계산 중...' : '맞춤 Skill 추천 받기' }}
          </button>
        </div>
      </form>
    </template>

    <div v-if="loading" class="muted">추천 목록을 불러오는 중...</div>
    <div v-else-if="items.length" class="skill-grid">
      <div v-for="item in items" :key="item.skill.id" class="rec-card-wrap">
        <SkillCard :skill="item.skill" />
        <div class="rec-footer">
          <span class="reason">{{ item.reason }} (점수 {{ item.score }})</span>
          <button
            type="button"
            class="btn btn-soft btn-xs"
            @click="installSkillToMyBot(item.skill.id, item.skill.risk_level, router, '/recommend')"
          >
            + 장착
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
import RecommendedNextPanel from '@/components/RecommendedNextPanel.vue'
import SkillCard from '@/components/SkillCard.vue'
import { useAuthStore } from '@/stores/auth'
import type { Category, RecommendationItem } from '@/types/api'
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
    errorMsg.value = '추천 결과를 불러오는 중 오류가 발생했습니다.'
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
    errorMsg.value = '개인화 추천을 불러오는 중 오류가 발생했습니다.'
  } finally {
    loading.value = false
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
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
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
  font-size: 0.9rem;
  font-weight: 600;
  margin: 0;
}
.inline-check {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}
.inline-check input {
  width: auto;
}
.chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.select-chip {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  font-size: 0.85rem;
  font-weight: 600;
}
.select-chip.active {
  background: var(--primary);
  color: #fff;
  border-color: var(--primary);
}
.rec-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 0 4px;
}
.reason {
  font-size: 12px;
  color: var(--primary);
  font-weight: 600;
}
.btn-xs {
  padding: 4px 10px;
  font-size: 12px;
}
@media (max-width: 700px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
