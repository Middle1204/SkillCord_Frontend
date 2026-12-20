<template>
  <section class="home-page">
    <div class="card hero">
      <div class="hero-copy">
        <span class="hero-badge">AI Discord Skill Hub</span>
        <h1>내 Discord 봇에 AI Skill을 장착하세요</h1>
        <p class="muted">
          820건+ 공개 Skill 카탈로그와 자연어 AI 에이전트가 만든 선언형 Skill을 탐색하고,
          리뷰와 맞춤 추천으로 내 봇에 가장 어울리는 기능을 조합해 보세요.
        </p>
        <div class="hero-actions">
          <RouterLink to="/skills" class="btn btn-primary">Skill 마켓 탐색</RouterLink>
          <RouterLink to="/agent/create" class="btn btn-soft">AI로 Skill 만들기</RouterLink>
          <RouterLink to="/recommend" class="btn btn-outline">문답 맞춤 추천</RouterLink>
        </div>
      </div>

      <div v-if="authStore.isLogin" class="bot-summary">
        <h3>내 봇 현황</h3>
        <template v-if="botStore.myBot">
          <p class="bot-name">{{ botStore.myBot.name }}</p>
          <p class="muted">장착된 Skill {{ botStore.installedSkills.length }}개</p>
          <RouterLink to="/my-bot" class="btn btn-outline btn-sm">내 봇 보드 열기</RouterLink>
        </template>
        <template v-else>
          <p class="muted">아직 등록된 봇이 없습니다.</p>
          <RouterLink to="/my-bot" class="btn btn-primary btn-sm">내 봇 등록하기</RouterLink>
        </template>
      </div>
    </div>

    <div v-if="categories.length" class="category-strip">
      <RouterLink
        v-for="cat in categories"
        :key="cat.id"
        :to="{ name: 'skills', query: { category: cat.slug } }"
        class="cat-pill"
      >
        {{ cat.name }}
      </RouterLink>
    </div>

    <div v-if="authStore.isLogin && personalRecs.length" class="section">
      <div class="section-head">
        <h2>내 봇 맞춤 추천 Skill</h2>
        <RouterLink to="/recommend" class="more-link">추천 더 보기 →</RouterLink>
      </div>
      <div class="skill-grid">
        <div v-for="item in personalRecs" :key="item.skill.id" class="rec-wrap">
          <SkillCard :skill="item.skill" />
          <p class="reason">{{ item.reason }}</p>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-head">
        <h2>실행 가능한 검증 Skill</h2>
        <RouterLink :to="{ name: 'skills', query: { is_executable: 'true' } }" class="more-link">
          전체 보기 →
        </RouterLink>
      </div>
      <div v-if="loading" class="empty-box">실행 가능한 Skill 목록을 불러오는 중입니다...</div>
      <div v-else-if="executableSkills.length" class="skill-grid">
        <SkillCard v-for="skill in executableSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="empty-box">
        {{ loadError ? 'Skill 목록을 불러오지 못했습니다.' : '표시할 실행 가능 Skill이 아직 없습니다.' }}
      </div>
    </div>

    <div class="section">
      <div class="section-head">
        <h2>인기 Skill TOP 6</h2>
        <RouterLink to="/skills" class="more-link">마켓 전체 보기 →</RouterLink>
      </div>
      <div v-if="loading" class="empty-box">인기 Skill 목록을 불러오는 중입니다...</div>
      <div v-else-if="popularSkills.length" class="skill-grid">
        <SkillCard v-for="skill in popularSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="empty-box retry-box">
        <span>Skill 목록을 불러오지 못했습니다.</span>
        <button type="button" class="btn btn-outline btn-sm" @click="loadHomeData">
          다시 시도
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { recommendApi, skillApi } from '@/api/endpoints'
import SkillCard from '@/components/SkillCard.vue'
import { useAuthStore } from '@/stores/auth'
import { useBotStore } from '@/stores/bot'
import type { Category, RecommendationItem, SkillSummary } from '@/types/api'

const authStore = useAuthStore()
const botStore = useBotStore()

const categories = ref<Category[]>([])
const popularSkills = ref<SkillSummary[]>([])
const executableSkills = ref<SkillSummary[]>([])
const personalRecs = ref<RecommendationItem[]>([])
const loading = ref(false)
const loadError = ref(false)

async function loadHomeData() {
  loading.value = true
  loadError.value = false
  try {
    const [catRes, popRes, execRes] = await Promise.allSettled([
      skillApi.getCategories(),
      skillApi.getSkills({ ordering: '-use_count' }),
      skillApi.getSkills({ is_executable: true, ordering: '-avg_rating' }),
    ])

    if (catRes.status === 'fulfilled') categories.value = catRes.value.data
    if (popRes.status === 'fulfilled') {
      popularSkills.value = popRes.value.data.results.slice(0, 6)
    } else {
      loadError.value = true
    }
    if (execRes.status === 'fulfilled') {
      executableSkills.value = execRes.value.data.results.slice(0, 6)
    } else {
      loadError.value = true
    }
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadHomeData()
  if (authStore.isLogin) {
    botStore.fetchMyBot()
    try {
      const { data } = await recommendApi.getPersonal()
      personalRecs.value = data
    } catch {
      personalRecs.value = []
    }
  }
})
</script>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 24px;
  align-items: center;
  margin-bottom: 20px;
}
.hero-badge {
  display: inline-block;
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
  background: var(--primary-soft);
  padding: 4px 10px;
  border-radius: 999px;
}
.hero h1 {
  margin: 10px 0 8px;
  font-size: 1.85rem;
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}
.bot-summary {
  min-width: 220px;
  padding: 16px;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--border);
}
.bot-summary h3 {
  margin: 0 0 8px;
  font-size: 0.95rem;
}
.bot-name {
  margin: 0 0 4px;
  font-weight: 700;
  color: var(--primary);
}
.btn-sm {
  padding: 7px 12px;
  font-size: 0.85rem;
  margin-top: 8px;
}
.category-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 24px;
}
.cat-pill {
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  text-decoration: none;
  font-size: 0.88rem;
  font-weight: 600;
}
.cat-pill:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.section {
  margin-top: 30px;
}
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 14px;
}
.section-head h2 {
  margin: 0;
  font-size: 1.25rem;
}
.more-link {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--primary);
  text-decoration: none;
}
.reason {
  font-size: 12px;
  color: var(--primary);
  margin: 6px 4px 0;
  font-weight: 600;
}
.retry-box {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}
@media (max-width: 760px) {
  .hero {
    grid-template-columns: 1fr;
  }
}
</style>
