<template>
  <article class="card skill-card">
    <div class="card-top">
      <span class="category-tag">{{ skill.category.name }}</span>
      <RiskBadge :level="skill.risk_level" />
    </div>
    <h3 class="card-title">
      <RouterLink :to="`/skills/${skill.id}`">{{ skill.name }}</RouterLink>
    </h3>
    <p class="card-desc">{{ parsed.body }}</p>
    <div v-if="parsed.tags.length" class="tag-row">
      <span v-for="tag in parsed.tags.slice(0, 4)" :key="tag" class="tag-chip">#{{ tag }}</span>
    </div>
    <div class="card-meta">
      <span>★ {{ skill.avg_rating }}</span>
      <span>장착 {{ skill.use_count }}</span>
      <span>좋아요 {{ skill.likes_count }}</span>
      <span v-if="skill.is_executable" class="exec-badge">Discord 실행가능</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import RiskBadge from '@/components/RiskBadge.vue'
import type { SkillSummary } from '@/types/api'
import { parseSkillDescription } from '@/utils/skillFormat'

const props = defineProps<{ skill: SkillSummary }>()

const parsed = computed(() =>
  parseSkillDescription(props.skill.description, props.skill.tags ?? []),
)
</script>

<style scoped>
.skill-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px;
}
.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.category-tag {
  font-size: 12px;
  color: var(--primary);
  font-weight: 700;
}
.card-title {
  margin: 0;
  font-size: 1.05rem;
}
.card-title a {
  text-decoration: none;
}
.card-title a:hover {
  color: var(--primary);
}
.card-desc {
  margin: 0;
  font-size: 0.9rem;
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 12px;
  color: var(--text-subtle);
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px solid var(--surface-muted);
}
.exec-badge {
  color: var(--teal);
  font-weight: 700;
  margin-left: auto;
}
</style>
