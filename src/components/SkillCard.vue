<template>
  <article class="skill-card">
    <div class="card-top">
      <span class="category-tag">{{ skill.category.name }}</span>
      <RiskBadge :level="skill.risk_level" />
    </div>
    <h3 class="card-title">
      <RouterLink :to="`/skills/${skill.id}`">{{ skill.name }}</RouterLink>
    </h3>
    <p class="card-desc">{{ skill.description }}</p>
    <div class="card-meta">
      <span>★ {{ skill.avg_rating }}</span>
      <span>장착 {{ skill.use_count }}</span>
      <span>좋아요 {{ skill.likes_count }}</span>
      <span v-if="skill.is_executable" class="exec-badge">Discord 실행가능</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import RiskBadge from '@/components/RiskBadge.vue'
import type { SkillSummary } from '@/types/api'

defineProps<{ skill: SkillSummary }>()
</script>

<style scoped>
.skill-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.category-tag {
  font-size: 12px;
  color: #4f46e5;
  font-weight: 600;
}
.card-title {
  margin: 0;
  font-size: 1.05rem;
}
.card-title a {
  color: #0f172a;
  text-decoration: none;
}
.card-desc {
  margin: 0;
  font-size: 0.9rem;
  color: #475569;
}
.card-meta {
  display: flex;
  gap: 10px;
  font-size: 12px;
  color: #64748b;
  margin-top: auto;
}
.exec-badge {
  color: #0d9488;
  font-weight: 700;
}
</style>
