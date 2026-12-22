<template>
  <section>
    <div class="page-header">
      <div>
        <h1>스킬 마켓</h1>
        <p class="muted tabular">공개·AI 생성 스킬 {{ totalCount }}개</p>
      </div>
      <RouterLink to="/agent/create" class="btn btn-primary">
        <AppIcon name="plus" :size="15" />
        AI로 만들기
      </RouterLink>
    </div>

    <div class="mode-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="mode-tab"
        :class="{ active: searchMode === 'catalog' }"
        :aria-selected="searchMode === 'catalog'"
        @click="switchMode('catalog')"
      >
        <AppIcon name="search" :size="14" />
        필터 검색
      </button>
      <button
        type="button"
        role="tab"
        class="mode-tab"
        :class="{ active: searchMode === 'hub' }"
        :aria-selected="searchMode === 'hub'"
        @click="switchMode('hub')"
      >
        <AppIcon name="sparkles" :size="14" />
        문장으로 찾기
      </button>
    </div>

    <form class="card filter-panel" @submit.prevent="applyFilters">
      <div v-if="searchMode === 'catalog'" class="filter-row">
        <input
          v-model.trim="keyword"
          type="text"
          placeholder="이름, 설명, 태그 검색 (예: 강퇴, 환영, role)"
        />
        <select v-model="selectedCategory" aria-label="카테고리 필터">
          <option value="">전체 카테고리</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.slug">
            {{ cat.name }}
          </option>
        </select>
        <select v-model="selectedRisk" aria-label="위험도 필터">
          <option value="">전체 위험도</option>
          <option value="low">안전</option>
          <option value="medium">중위험</option>
          <option value="high">고위험</option>
        </select>
        <select v-model="ordering" aria-label="정렬 기준">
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
          placeholder="원하는 기능을 문장으로 적어보세요 (예: 오래된 신입 멤버 정리)"
        />
        <button type="submit" class="btn btn-primary" :disabled="loading">
          <span v-if="loading" class="spinner" />
          <AppIcon v-else name="search" :size="15" />
          찾기
        </button>
      </div>

      <div v-if="searchMode === 'catalog'" class="filter-bottom">
        <label class="inline-check">
          <input v-model="executableOnly" type="checkbox" />
          <span>바로 실행 가능한 스킬만 보기</span>
        </label>
        <div class="filter-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="resetFilters">초기화</button>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="loading">
            <span v-if="loading" class="spinner" />
            적용
          </button>
        </div>
      </div>

      <div v-else class="hub-hint-row">
        <span class="muted">로그인하면 내 봇에 이미 있는 스킬은 빼고 보여줍니다.</span>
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
    <SkillCardSkeleton v-else-if="loading" :count="12" />
    <template v-else-if="searchMode === 'hub'">
      <div v-if="!hubSearched" class="empty-box">
        찾고 싶은 자동화를 문장으로 입력하면 비슷한 스킬 최대 10개를 골라줍니다.
      </div>
      <div v-else-if="!hubResults.length" class="empty-box">
        조건과 맞는 미장착 스킬을 찾지 못했습니다. 필터 검색도 이용해 보세요.
      </div>
      <div v-else class="skill-grid">
        <div v-for="item in hubResults" :key="item.skill.id" class="hub-item">
          <SkillCard :skill="item.skill" />
          <p class="hub-reason tabular">{{ item.reason }} · 점수 {{ item.score }}</p>
        </div>
      </div>
    </template>
    <div v-else-if="!skills.length" class="empty-box">조건에 맞는 스킬이 없습니다.</div>
    <template v-else>
      <div class="skill-grid">
        <SkillCard v-for="skill in skills" :key="skill.id" :skill="skill" />
      </div>

      <div class="pagination">
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!hasPrev"
          @click="goToPage(page - 1)"
        >
          <AppIcon name="arrow-left" :size="14" />
          이전
        </button>
        <span class="page-info tabular">{{ page }} / {{ totalPages }}</span>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!hasNext"
          @click="goToPage(page + 1)"
        >
          다음
          <AppIcon name="arrow-right" :size="14" />
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { recommendApi, skillApi } from '@/api/endpoints'
import AppIcon from '@/components/AppIcon.vue'
import SkillCard from '@/components/SkillCard.vue'
import SkillCardSkeleton from '@/components/SkillCardSkeleton.vue'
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
    errorMsg.value = '스킬 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'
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
    errorMsg.value = '문장 검색 중 오류가 발생했습니다.'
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
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  margin-bottom: 12px;
}

.mode-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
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

.filter-panel {
  margin-bottom: 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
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
  font-size: 0.84rem;
}

.hub-examples {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sample-chip {
  border: 1px solid var(--border);
  background: var(--surface-subtle);
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--text-muted);
  transition: border-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
}

.sample-chip:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.sample-chip:active {
  transform: scale(0.97);
}

.hub-reason {
  margin: 6px 2px 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--accent-fg);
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
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--text-muted);
  cursor: pointer;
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
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-muted);
}

@media (max-width: 820px) {
  .filter-row {
    grid-template-columns: 1fr;
  }
}
</style>
