<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="uiStore.confirmDialog?.open"
        class="modal-backdrop"
        @click.self="uiStore.resolveConfirm(false)"
      >
        <div
          class="modal-panel"
          role="alertdialog"
          aria-modal="true"
          :aria-label="uiStore.confirmDialog.title"
        >
          <h3 class="modal-title">{{ uiStore.confirmDialog.title }}</h3>
          <p class="modal-desc">{{ uiStore.confirmDialog.message }}</p>
          <div class="modal-actions">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              @click="uiStore.resolveConfirm(false)"
            >
              {{ uiStore.confirmDialog.cancelText || '취소' }}
            </button>
            <button
              type="button"
              class="btn btn-sm"
              :class="uiStore.confirmDialog.danger ? 'btn-danger-solid' : 'btn-primary'"
              @click="uiStore.resolveConfirm(true)"
            >
              {{ uiStore.confirmDialog.confirmText || '확인' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useUiStore } from '@/stores/ui'

const uiStore = useUiStore()

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && uiStore.confirmDialog?.open) {
    uiStore.resolveConfirm(false)
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: var(--backdrop);
  backdrop-filter: blur(2px);
}

.modal-panel {
  width: 100%;
  max-width: 420px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 22px;
  box-shadow: var(--shadow-md);
}

.modal-title {
  margin: 0 0 8px;
  font-size: 1.08rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.modal-desc {
  margin: 0 0 20px;
  font-size: 0.92rem;
  color: var(--text-muted);
  line-height: 1.55;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn-danger-solid {
  background: var(--danger);
  color: #ffffff;
}
.btn-danger-solid:hover:not(:disabled) {
  filter: brightness(0.92);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.16s ease;
}
.modal-enter-active .modal-panel,
.modal-leave-active .modal-panel {
  transition: transform 0.18s cubic-bezier(0.2, 0, 0, 1);
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal-panel {
  transform: scale(0.96) translateY(6px);
}
</style>
