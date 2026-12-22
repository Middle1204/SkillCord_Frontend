<template>
  <Teleport to="body">
    <div class="toast-region" aria-live="polite" aria-atomic="true">
      <TransitionGroup name="toast">
        <div
          v-for="item in uiStore.toasts"
          :key="item.id"
          class="toast-item"
          :class="item.type"
          role="status"
        >
          <AppIcon :name="iconFor(item.type)" :size="16" class="toast-icon" />
          <span class="toast-msg">{{ item.message }}</span>
          <button
            type="button"
            class="toast-close"
            aria-label="알림 닫기"
            @click="uiStore.dismissToast(item.id)"
          >
            <AppIcon name="x" :size="14" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import { useUiStore, type ToastType } from '@/stores/ui'

const uiStore = useUiStore()

function iconFor(type: ToastType): IconName {
  if (type === 'success') return 'check'
  if (type === 'error') return 'alert'
  if (type === 'warning') return 'alert'
  return 'info'
}
</script>

<style scoped>
.toast-region {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: min(380px, calc(100vw - 32px));
  pointer-events: none;
}

.toast-item {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-md);
  font-size: 0.88rem;
  font-weight: 500;
}

.toast-item.success {
  border-color: var(--success-border);
}
.toast-item.success .toast-icon {
  color: var(--success);
}

.toast-item.error {
  border-color: var(--danger-border);
}
.toast-item.error .toast-icon {
  color: var(--danger);
}

.toast-item.warning {
  border-color: var(--warning-border);
}
.toast-item.warning .toast-icon {
  color: var(--warning);
}

.toast-item.info .toast-icon {
  color: var(--accent);
}

.toast-msg {
  flex: 1;
  line-height: 1.4;
}

.toast-close {
  background: transparent;
  border: none;
  color: var(--text-subtle);
  padding: 2px;
  border-radius: 4px;
  display: flex;
  align-items: center;
}

.toast-close:hover {
  color: var(--text);
  background: var(--surface-muted);
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.2, 0, 0, 1);
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(12px) scale(0.97);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
