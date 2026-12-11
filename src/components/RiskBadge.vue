<template>
  <span class="risk-badge" :class="level">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RiskLevel } from '@/types/api'

const props = defineProps<{ level: RiskLevel }>()

const label = computed(() => {
  if (props.level === 'high') return '고위험(승인필요)'
  if (props.level === 'medium') return '중간위험'
  return '안전'
})
</script>

<style scoped>
.risk-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}
.low {
  background: #dcfce7;
  color: #166534;
}
.medium {
  background: #fef3c7;
  color: #92400e;
}
.high {
  background: #fee2e2;
  color: #991b1b;
}
</style>
