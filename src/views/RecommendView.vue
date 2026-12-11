<template>
  <section class="page">
    <h1>서버 맞춤 Skill 추천 (문답 기반)</h1>
    <form class="survey-form" @submit.prevent="handleSubmit">
      <label>
        서버 운영 목적 / 필요한 기능
        <input v-model="purpose" type="text" placeholder="예: 신규 멤버 환영, 장기 미활동 정리" />
      </label>
      <label>
        서버 규모
        <select v-model="serverSize">
          <option value="small">소규모 (~50명)</option>
          <option value="medium">중규모 (50~300명)</option>
          <option value="large">대규모 (300명+)</option>
        </select>
      </label>
      <label class="checkbox">
        <input v-model="excludeHighRisk" type="checkbox" />
        강퇴·차단 등 고위험 Skill 제외
      </label>
      <button type="submit">추천 받기</button>
    </form>

    <div v-if="items.length" class="grid">
      <div v-for="item in items" :key="item.skill.id">
        <SkillCard :skill="item.skill" />
        <p class="reason">추천 사유: {{ item.reason }} (점수 {{ item.score }})</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { recommendApi } from '@/api/endpoints'
import SkillCard from '@/components/SkillCard.vue'
import type { RecommendationItem } from '@/types/api'

const purpose = ref('')
const serverSize = ref<'small' | 'medium' | 'large'>('small')
const excludeHighRisk = ref(false)
const items = ref<RecommendationItem[]>([])

async function handleSubmit() {
  const { data } = await recommendApi.submitSurvey({
    purpose: purpose.value,
    server_size: serverSize.value,
    preferred_categories: [],
    exclude_high_risk: excludeHighRisk.value,
  })
  items.value = data
}
</script>

<style scoped>
.survey-form {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.reason {
  font-size: 12px;
  color: #4f46e5;
  margin-top: 6px;
}
</style>
