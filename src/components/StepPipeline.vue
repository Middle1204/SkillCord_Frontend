<template>
  <ol v-if="steps.length" class="pipeline">
    <li
      v-for="(step, idx) in steps"
      :key="`${step.tool}-${idx}`"
      class="step-item"
      :class="{ approval: step.tool === 'request_user_approval' }"
    >
      <div class="step-num tabular">{{ step.order ?? idx + 1 }}</div>
      <div class="step-body">
        <div class="step-head">
          <strong class="step-tool">{{ step.tool }}</strong>
          <span v-if="step.tool === 'request_user_approval'" class="approval-pill">
            실행 전 승인 필요
          </span>
        </div>
        <code v-if="step.args && Object.keys(step.args).length" class="step-args">
          {{ JSON.stringify(step.args) }}
        </code>
        <span v-else class="step-empty-args">인자 없음</span>
      </div>
    </li>
  </ol>
  <p v-else class="muted empty-steps">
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
    emptyText: '실행 단계가 없는 참고용 스킬입니다.',
  },
)
</script>

<style scoped>
.pipeline {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.step-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
}

.step-item.approval {
  background: var(--warning-soft);
  border-color: var(--warning-border);
}

.step-num {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--primary);
  color: var(--primary-fg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 1px;
}

.step-item.approval .step-num {
  background: var(--warning);
  color: #ffffff;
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

.step-tool {
  font-family: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
  font-size: 0.88rem;
  font-weight: 600;
}

.approval-pill {
  font-size: 11px;
  font-weight: 600;
  background: var(--surface);
  color: var(--warning-fg);
  border: 1px solid var(--warning-border);
  padding: 1px 7px;
  border-radius: 5px;
}

.step-args {
  font-size: 12px;
  word-break: break-all;
}

.step-empty-args {
  font-size: 12px;
  color: var(--text-subtle);
}

.empty-steps {
  margin: 0;
  font-size: 0.9rem;
}
</style>
