<template>
  <section class="page">
    <h1>AI Skill 동적 생성기</h1>
    <p>원하는 Discord 자동화 작업을 자연어로 입력하면 허용된 Tool 조합으로 안전한 Skill을 생성합니다.</p>

    <form class="builder-form" @submit.prevent="handleGenerate">
      <textarea
        v-model="prompt"
        rows="4"
        placeholder="예: 2026년 이전에 가입한 초보자 역할 멤버를 조회해서 승인 후 강퇴하는 스킬 만들어줘"
        required
      />
      <label class="checkbox">
        <input v-model="saveToCommunity" type="checkbox" />
        검증 통과 시 커뮤니티 Skill 마켓에 바로 공개 저장
      </label>
      <button type="submit" :disabled="loading">
        {{ loading ? 'AI 생성 중...' : 'Skill 생성 및 보안 검증' }}
      </button>
    </form>

    <div v-if="result" class="result-card">
      <div class="result-head">
        <h2>{{ result.draft.name }}</h2>
        <RiskBadge :level="result.draft.risk_level" />
      </div>
      <p>{{ result.draft.description }}</p>
      <pre>{{ JSON.stringify(result.draft.steps, null, 2) }}</pre>
      <div v-if="result.saved_skill" class="saved-notice">
        커뮤니티에 저장되었습니다!
        <RouterLink :to="`/skills/${result.saved_skill.id}`">상세 페이지로 이동</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { agentApi } from '@/api/endpoints'
import RiskBadge from '@/components/RiskBadge.vue'
import type { GenerateSkillResponse } from '@/types/api'

const prompt = ref('')
const saveToCommunity = ref(true)
const loading = ref(false)
const result = ref<GenerateSkillResponse | null>(null)

async function handleGenerate() {
  loading.value = true
  try {
    const { data } = await agentApi.generateSkill({
      prompt: prompt.value,
      save_to_community: saveToCommunity.value,
    })
    result.value = data
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.builder-form,
.result-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 20px;
  margin-top: 16px;
}
.builder-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
textarea {
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}
.checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}
pre {
  background: #0f172a;
  color: #e2e8f0;
  padding: 14px;
  border-radius: 8px;
  overflow-x: auto;
}
</style>
