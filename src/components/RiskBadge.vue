<template>
  <span class="risk-badge" :class="level">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RiskLevel } from '@/types/api'

const props = defineProps<{ level: RiskLevel }>()

const label = computed(() => {
  if (props.level === 'high') return '고위험'
  if (props.level === 'medium') return '중위험'
  return '안전'
})
</script>

<style scoped>
.risk-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: -0.01em;
  border: 1px solid transparent;
  white-space: nowrap;
}
.low {
  background: var(--success-soft);
  color: var(--success-fg);
  border-color: var(--success-border);
}
.medium {
  background: var(--warning-soft);
  color: var(--warning-fg);
  border-color: var(--warning-border);
}
.high {
  background: var(--danger-soft);
  color: var(--danger-fg);
  border-color: var(--danger-border);
}
</style>
