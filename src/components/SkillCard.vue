<template>
  <article class="card skill-card">
    <div class="card-top">
      <span class="category-label">{{ skill.category.name }}</span>
      <RiskBadge :level="skill.risk_level" />
    </div>

    <h3 class="card-title">
      <RouterLink :to="`/skills/${skill.id}`" class="stretched-link">
        {{ skill.name }}
      </RouterLink>
    </h3>

    <p class="card-desc">{{ parsed.body }}</p>

    <div v-if="parsed.tags.length" class="tag-row">
      <span v-for="tag in parsed.tags.slice(0, 3)" :key="tag" class="tag-chip">
        #{{ tag }}
      </span>
    </div>

    <div class="card-meta tabular">
      <span>평점 {{ skill.avg_rating }}</span>
      <span>장착 {{ skill.use_count }}</span>
      <span>좋아요 {{ skill.likes_count }}</span>
      <span v-if="skill.is_executable" class="exec-label">
        <span class="status-dot online" />
        실행 가능
      </span>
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
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 18px;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.14s cubic-bezier(0.2, 0, 0, 1),
    background-color 0.2s ease;
}

.skill-card:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}

.skill-card:active {
  transform: translateY(0) scale(0.992);
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.category-label {
  font-size: 12px;
  color: var(--text-subtle);
  font-weight: 600;
}

.card-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.35;
}

.stretched-link {
  text-decoration: none;
  color: var(--text);
  transition: color 0.15s ease;
}

.stretched-link::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
}

.skill-card:hover .stretched-link {
  color: var(--accent);
}

.card-desc {
  margin: 0;
  font-size: 0.88rem;
  color: var(--text-muted);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--text-subtle);
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

.exec-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--success-fg);
  font-weight: 600;
  margin-left: auto;
}
</style>
