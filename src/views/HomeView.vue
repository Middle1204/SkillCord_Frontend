<template>
  <section class="home-page">
    <div class="hero" :class="{ 'has-sidebar': authStore.isLogin }">
      <div class="hero-copy">
        <h1>Discord 봇에 필요한 기능을<br />바로 골라 쓰세요</h1>
        <p class="hero-desc">
          공개 스킬 820개를 검색해 장착하거나, 원하는 자동화를 문장으로 적어 바로 만들 수 있습니다.
        </p>
        <div class="hero-actions">
          <RouterLink to="/skills" class="btn btn-primary">
            <AppIcon name="search" :size="15" />
            마켓 둘러보기
          </RouterLink>
          <RouterLink to="/agent/create" class="btn btn-outline">
            <AppIcon name="sparkles" :size="15" />
            AI로 만들기
          </RouterLink>
          <RouterLink to="/recommend" class="btn btn-ghost">
            맞춤 추천
            <AppIcon name="arrow-right" :size="15" />
          </RouterLink>
        </div>
      </div>

      <aside v-if="authStore.isLogin" class="card bot-summary">
        <div class="bot-summary-head">
          <span class="bot-summary-label">내 봇</span>
          <span
            v-if="botStore.myBot"
            class="bot-state"
            :class="{ online: botStore.myBot.runtime?.is_running }"
          >
            <span
              class="status-dot"
              :class="{ online: botStore.myBot.runtime?.is_running }"
            />
            {{ botStore.myBot.runtime?.is_running ? '온라인' : '오프라인' }}
          </span>
        </div>

        <template v-if="botStore.myBot">
          <p class="bot-name">{{ botStore.myBot.name }}</p>
          <p class="bot-meta tabular">장착된 스킬 {{ botStore.installedSkills.length }}개</p>
          <RouterLink to="/my-bot" class="btn btn-outline btn-sm bot-cta">
            봇 관리 열기
          </RouterLink>
        </template>
        <template v-else>
          <p class="bot-meta">아직 연결된 Discord 봇이 없습니다.</p>
          <RouterLink to="/my-bot" class="btn btn-primary btn-sm bot-cta">
            봇 등록하기
          </RouterLink>
        </template>
      </aside>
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
        <h2>내 봇에 맞는 추천</h2>
        <RouterLink to="/recommend" class="more-link">
          더 보기
          <AppIcon name="arrow-right" :size="14" />
        </RouterLink>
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
        <h2>바로 실행할 수 있는 스킬</h2>
        <RouterLink :to="{ name: 'skills', query: { is_executable: 'true' } }" class="more-link">
          전체 보기
          <AppIcon name="arrow-right" :size="14" />
        </RouterLink>
      </div>
      <SkillCardSkeleton v-if="loading" :count="6" />
      <div v-else-if="executableSkills.length" class="skill-grid">
        <SkillCard v-for="skill in executableSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="empty-box">
        {{ loadError ? '목록을 불러오지 못했습니다.' : '표시할 실행 가능 스킬이 없습니다.' }}
      </div>
    </div>

    <div class="section">
      <div class="section-head">
        <h2>인기 스킬</h2>
        <RouterLink to="/skills" class="more-link">
          마켓 전체 보기
          <AppIcon name="arrow-right" :size="14" />
        </RouterLink>
      </div>
      <SkillCardSkeleton v-if="loading" :count="6" />
      <div v-else-if="popularSkills.length" class="skill-grid">
        <SkillCard v-for="skill in popularSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="empty-box retry-box">
        <span>목록을 불러오지 못했습니다.</span>
        <button type="button" class="btn btn-outline btn-sm" @click="loadHomeData">
          <AppIcon name="refresh" :size="14" />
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
import AppIcon from '@/components/AppIcon.vue'
import SkillCard from '@/components/SkillCard.vue'
import SkillCardSkeleton from '@/components/SkillCardSkeleton.vue'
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
  padding: 20px 0 28px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;
  align-items: center;
  border-bottom: 1px solid var(--border);
  margin-bottom: 22px;
}

.hero.has-sidebar {
  grid-template-columns: 1fr 270px;
}

.hero-copy h1 {
  margin: 0 0 12px;
  font-size: clamp(1.7rem, 3.2vw, 2.25rem);
  font-weight: 750;
  line-height: 1.2;
  letter-spacing: -0.03em;
}

.hero-desc {
  margin: 0;
  max-width: 520px;
  color: var(--text-muted);
  font-size: 0.98rem;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}

.bot-summary {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bot-summary-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.bot-summary-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-subtle);
}

.bot-state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-subtle);
}

.bot-state.online {
  color: var(--success-fg);
}

.bot-name {
  margin: 2px 0 0;
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.bot-meta {
  margin: 0 0 8px;
  font-size: 0.86rem;
  color: var(--text-muted);
}

.bot-cta {
  width: 100%;
}

.category-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 28px;
}

.cat-pill {
  padding: 6px 13px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--text-muted);
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease, transform 0.12s ease;
}

.cat-pill:hover {
  border-color: var(--border-strong);
  color: var(--text);
  background: var(--surface-hover);
}

.cat-pill:active {
  transform: scale(0.97);
}

.section {
  margin-top: 36px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.section-head h2 {
  margin: 0;
  font-size: 1.18rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.15s ease;
}

.more-link:hover {
  color: var(--text);
}

.reason {
  font-size: 12px;
  color: var(--accent-fg);
  margin: 6px 2px 0;
  font-weight: 500;
}

.retry-box {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

@media (max-width: 780px) {
  .hero.has-sidebar {
    grid-template-columns: 1fr;
  }
}
</style>
