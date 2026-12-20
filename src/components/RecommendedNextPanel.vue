<template>
  <div v-if="botStore.recommendedNext.length" class="card next-rec-panel">
    <div class="next-rec-head">
      <div>
        <h3>방금 장착한 Skill과 같이 쓰기 좋은 추천</h3>
        <p class="muted">아직 내 봇에 장착하지 않은 유사 Skill {{ botStore.recommendedNext.length }}선</p>
      </div>
      <button type="button" class="btn btn-outline btn-sm" @click="botStore.clearRecommendedNext">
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
  border-color: var(--teal);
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
  margin: 0 0 4px;
  font-size: 1.05rem;
}
.next-rec-head p {
  margin: 0;
  font-size: 0.86rem;
}
.reason {
  margin: 6px 0 0;
  font-size: 0.82rem;
  color: var(--teal);
  font-weight: 600;
}
</style>
