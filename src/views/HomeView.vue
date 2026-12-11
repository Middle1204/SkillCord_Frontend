<template>
  <section class="page">
    <div class="hero">
      <h1>내 Discord 봇에 AI Skill을 장착하세요</h1>
      <p>500+ 공개 Skill 카탈로그와 자연어 AI 생성 Skill을 탐색하고, 평가하고, 내 봇에 바로 적용합니다.</p>
      <div class="hero-actions">
        <RouterLink to="/skills" class="btn-primary">Skill 마켓 보기</RouterLink>
        <RouterLink to="/agent/create" class="btn-secondary">AI로 Skill 만들기</RouterLink>
      </div>
    </div>

    <div v-if="authStore.isLogin && personalRecs.length" class="section">
      <h2>내 봇 맞춤 추천 Skill</h2>
      <div class="grid">
        <div v-for="item in personalRecs" :key="item.skill.id">
          <SkillCard :skill="item.skill" />
          <p class="reason">{{ item.reason }}</p>
        </div>
      </div>
    </div>

    <div class="section">
      <h2>인기 Skill</h2>
      <div class="grid">
        <SkillCard v-for="skill in popularSkills" :key="skill.id" :skill="skill" />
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
import type { RecommendationItem, SkillSummary } from '@/types/api'

const authStore = useAuthStore()
const popularSkills = ref<SkillSummary[]>([])
const personalRecs = ref<RecommendationItem[]>([])

onMounted(async () => {
  try {
    const { data } = await skillApi.getSkills({ ordering: '-use_count' })
    popularSkills.value = data.results.slice(0, 6)
  } catch {
    popularSkills.value = []
  }

  if (authStore.isLogin) {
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
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 28px;
  margin-bottom: 28px;
}
.hero-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}
.btn-primary,
.btn-secondary {
  padding: 10px 16px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 600;
}
.btn-primary {
  background: #4f46e5;
  color: #fff;
}
.btn-secondary {
  background: #eef2ff;
  color: #3730a3;
}
.section {
  margin-top: 28px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.reason {
  font-size: 12px;
  color: #4f46e5;
  margin: 6px 2px 0;
}
</style>
