<template>
  <div v-if="steps.length" class="pipeline">
    <div
      v-for="(step, idx) in steps"
      :key="`${step.tool}-${idx}`"
      class="step-item"
      :class="{ approval: step.tool === 'request_user_approval' }"
    >
      <div class="step-num">{{ step.order ?? idx + 1 }}</div>
      <div class="step-body">
        <div class="step-head">
          <strong>{{ step.tool }}</strong>
          <span v-if="step.tool === 'request_user_approval'" class="approval-pill">
            사용자 승인 필수 단계
          </span>
        </div>
        <code v-if="step.args && Object.keys(step.args).length" class="step-args">
          {{ JSON.stringify(step.args) }}
        </code>
        <span v-else class="step-empty-args">인자 없음</span>
      </div>
    </div>
  </div>
  <p v-else class="muted">
    {{ emptyText }}
  </p>
</template>

<script setup lang="ts">
import type { SkillStep } from '@/types/api'

withDefaults(
  defineProps<{
    steps: SkillStep[]
    emptyText?: string
  }>(),
  {
    emptyText: '카탈로그 참고용 Skill입니다 (실행 단계 없음).',
  },
)
</script>

<style scoped>
.pipeline {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.step-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}
.step-item.approval {
  background: #fffbeb;
  border-color: #fde68a;
}
.step-num {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: var(--primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}
.step-item.approval .step-num {
  background: #d97706;
}
.step-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.step-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.approval-pill {
  font-size: 11px;
  font-weight: 700;
  background: #fef3c7;
  color: #92400e;
  padding: 2px 8px;
  border-radius: 999px;
}
.step-args {
  font-size: 12px;
  color: var(--text-muted);
  word-break: break-all;
}
.step-empty-args {
  font-size: 12px;
  color: var(--text-subtle);
}
</style>
