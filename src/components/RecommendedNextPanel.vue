<template>
  <div v-if="botStore.recommendedNext.length" class="card next-rec-panel">
    <div class="next-rec-head">
      <div>
        <h3>함께 쓰기 좋은 스킬</h3>
        <p class="muted">아직 장착하지 않은 유사 스킬 {{ botStore.recommendedNext.length }}개</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" @click="botStore.clearRecommendedNext">
        닫기
      </button>
    </div>
    <div class="skill-grid">
      <div v-for="item in botStore.recommendedNext" :key="item.skill.id" class="next-rec-item">
        <SkillCard :skill="item.skill" />
        <p class="reason">{{ item.reason }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import SkillCard from '@/components/SkillCard.vue'
import { useBotStore } from '@/stores/bot'

const botStore = useBotStore()

onUnmounted(() => {
  botStore.clearRecommendedNext()
})
</script>

<style scoped>
.next-rec-panel {
  margin-top: 20px;
  margin-bottom: 20px;
  border-color: var(--success-border);
  background: var(--surface);
}
.next-rec-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}
.next-rec-head h3 {
  margin: 0 0 2px;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.015em;
}
.next-rec-head p {
  margin: 0;
  font-size: 0.85rem;
}
.reason {
  margin: 6px 2px 0;
  font-size: 0.82rem;
  color: var(--success-fg);
  font-weight: 500;
}
</style>
