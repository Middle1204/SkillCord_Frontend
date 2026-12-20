<template>
  <section>
    <div class="page-header">
      <div>
        <h1>Skill 마켓 탐색</h1>
        <p class="muted">총 {{ totalCount }}개의 공개 및 AI 생성 Skill을 검색할 수 있습니다.</p>
      </div>
      <RouterLink to="/agent/create" class="btn btn-primary">+ AI로 새 Skill 만들기</RouterLink>
    </div>

    <div class="mode-tabs">
      <button
        type="button"
        class="mode-tab"
        :class="{ active: searchMode === 'catalog' }"
        @click="switchMode('catalog')"
      >
        카탈로그 · 태그 필터
      </button>
      <button
        type="button"
        class="mode-tab"
        :class="{ active: searchMode === 'hub' }"
        @click="switchMode('hub')"
      >
        ✨ AI 자연어 허브 검색
      </button>
    </div>

    <form class="card filter-panel" @submit.prevent="applyFilters">
      <div v-if="searchMode === 'catalog'" class="filter-row">
        <input
          v-model.trim="keyword"
          type="text"
          placeholder="Skill 이름, 설명, 한글 #태그 검색 (예: 강퇴, 환영, role)"
        />
        <select v-model="selectedCategory">
          <option value="">전체 카테고리</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.slug">
            {{ cat.name }}
          </option>
        </select>
        <select v-model="selectedRisk">
          <option value="">전체 위험도</option>
          <option value="low">안전 (low)</option>
          <option value="medium">중간 (medium)</option>
          <option value="high">고위험 (high)</option>
        </select>
        <select v-model="ordering">
          <option value="-created_at">최신순</option>
          <option value="-use_count">장착순</option>
          <option value="-avg_rating">평점순</option>
          <option value="-view_count">조회순</option>
        </select>
      </div>
      <div v-else class="hub-search-row">
        <input
          v-model.trim="keyword"
          type="text"
          placeholder="원하는 기능을 자연어로 입력해 보세요 (예: 신입 오래된 사람 정리하는 거)"
        />
        <button type="submit" class="btn btn-primary">자연어 검색</button>
      </div>
      <div v-if="searchMode === 'catalog'" class="filter-bottom">
        <label class="inline-check">
          <input v-model="executableOnly" type="checkbox" />
          Discord 즉시 실행 가능한 Skill만 보기
        </label>
        <div class="filter-actions">
          <button type="button" class="btn btn-outline" @click="resetFilters">초기화</button>
          <button type="submit" class="btn btn-primary">검색 적용</button>
        </div>
      </div>
      <div v-else class="hub-hint-row">
        <span class="muted">로그인 시 이미 내 봇에 장착된 Skill은 자동으로 제외됩니다.</span>
        <div class="hub-examples">
          <button
            v-for="sample in HUB_SAMPLES"
            :key="sample"
            type="button"
            class="sample-chip"
            @click="runSampleHubSearch(sample)"
          >
            {{ sample }}
          </button>
        </div>
      </div>
    </form>

    <div v-if="errorMsg" class="error-banner">{{ errorMsg }}</div>
    <p v-else-if="loading" class="muted">Skill 카탈로그를 불러오는 중...</p>
    <template v-else-if="searchMode === 'hub'">
      <div v-if="!hubSearched" class="empty-box">
        찾고 싶은 자동화 기능을 문장으로 입력해 보세요. (상위 10개 유사 Skill을 추천해 드립니다.)
      </div>
      <div v-else-if="!hubResults.length" class="empty-box">
        자연어 조건과 일치하는 미장착 Skill을 찾지 못했습니다. 키워드 필터도 이용해 보세요.
      </div>
      <div v-else class="skill-grid">
        <div v-for="item in hubResults" :key="item.skill.id" class="hub-item">
          <SkillCard :skill="item.skill" />
          <p class="hub-reason">{{ item.reason }} · 점수 {{ item.score }}</p>
        </div>
      </div>
    </template>
    <div v-else-if="!skills.length" class="empty-box">조건에 맞는 Skill이 없습니다.</div>
    <template v-else>
      <div class="skill-grid">
        <SkillCard v-for="skill in skills" :key="skill.id" :skill="skill" />
      </div>

      <div class="pagination">
        <button
          type="button"
          class="btn btn-outline"
          :disabled="!hasPrev"
          @click="goToPage(page - 1)"
        >
          ← 이전
        </button>
        <span class="page-info">Page {{ page }} / {{ totalPages }}</span>
        <button
          type="button"
          class="btn btn-outline"
          :disabled="!hasNext"
          @click="goToPage(page + 1)"
        >
          다음 →
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { recommendApi, skillApi } from '@/api/endpoints'
import SkillCard from '@/components/SkillCard.vue'
import type { Category, RecommendationItem, SkillSummary } from '@/types/api'

const PAGE_SIZE = 12
const HUB_SAMPLES = ['신입 환영 메시지', '오래 활동 안 한 멤버 강퇴', '역할 자동 부여']
const route = useRoute()

const searchMode = ref<'catalog' | 'hub'>('catalog')
const skills = ref<SkillSummary[]>([])
const hubResults = ref<RecommendationItem[]>([])
const hubSearched = ref(false)
const categories = ref<Category[]>([])
const totalCount = ref(0)
const hasNext = ref(false)
const hasPrev = ref(false)
const page = ref(1)
const loading = ref(false)
const errorMsg = ref('')

const keyword = ref('')
const selectedCategory = ref('')
const selectedRisk = ref('')
const ordering = ref('-created_at')
const executableOnly = ref(false)

const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))

async function fetchSkills(targetPage = 1) {
  loading.value = true
  errorMsg.value = ''
  page.value = targetPage
  try {
    const params: Record<string, string | number | boolean> = {
      ordering: ordering.value,
      page: targetPage,
    }
    if (keyword.value) params.q = keyword.value
    if (selectedCategory.value) params.category = selectedCategory.value
    if (selectedRisk.value) params.risk_level = selectedRisk.value
    if (executableOnly.value) params.is_executable = true

    const { data } = await skillApi.getSkills(params)
    skills.value = data.results
    totalCount.value = data.count
    hasNext.value = Boolean(data.next)
    hasPrev.value = Boolean(data.previous)
  } catch {
    errorMsg.value = 'Skill 목록을 불러오는 중 오류가 발생했습니다.'
  } finally {
    loading.value = false
  }
}

async function fetchHubSearch() {
  if (!keyword.value) {
    hubResults.value = []
    hubSearched.value = false
    return
  }
  loading.value = true
  errorMsg.value = ''
  hubSearched.value = true
  try {
    const { data } = await recommendApi.hubSearch(keyword.value)
    hubResults.value = data
  } catch {
    errorMsg.value = 'AI 자연어 허브 검색 중 오류가 발생했습니다.'
  } finally {
    loading.value = false
  }
}

function switchMode(mode: 'catalog' | 'hub') {
  searchMode.value = mode
  errorMsg.value = ''
  if (mode === 'hub') {
    if (keyword.value) fetchHubSearch()
  } else {
    fetchSkills(1)
  }
}

function runSampleHubSearch(sample: string) {
  keyword.value = sample
  fetchHubSearch()
}

function applyFilters() {
  if (searchMode.value === 'hub') {
    fetchHubSearch()
  } else {
    fetchSkills(1)
  }
}

function resetFilters() {
  keyword.value = ''
  selectedCategory.value = ''
  selectedRisk.value = ''
  ordering.value = '-created_at'
  executableOnly.value = false
  fetchSkills(1)
}

function goToPage(nextPage: number) {
  fetchSkills(nextPage)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(async () => {
  if (typeof route.query.category === 'string') {
    selectedCategory.value = route.query.category
  }
  if (route.query.is_executable === 'true') {
    executableOnly.value = true
  }

  try {
    const { data } = await skillApi.getCategories()
    categories.value = data
  } catch {
    categories.value = []
  }
  await fetchSkills(1)
})
</script>

<style scoped>
.mode-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.mode-tab {
  border: 1px solid var(--border-strong);
  background: var(--surface);
  padding: 8px 14px;
  border-radius: 8px;
  font-weight: 600;
  color: var(--text-muted);
}
.mode-tab.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.filter-panel {
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.hub-search-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}
.hub-hint-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 0.85rem;
}
.hub-examples {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.sample-chip {
  border: 1px solid var(--border-strong);
  background: var(--bg);
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--text-muted);
}
.sample-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.hub-reason {
  margin: 6px 4px 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--primary);
}
.filter-row {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 10px;
}
.filter-bottom {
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
.filter-actions {
  display: flex;
  gap: 8px;
}
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 28px;
}
.page-info {
  font-weight: 600;
  color: var(--text-muted);
}
@media (max-width: 820px) {
  .filter-row {
    grid-template-columns: 1fr;
  }
}
</style>
