import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ThemeMode = 'light' | 'dark'
export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: number
  type: ToastType
  message: string
}

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

const THEME_STORAGE_KEY = 'skillcord-theme'

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore storage failures
  }
  return 'light'
}

export const useUiStore = defineStore('ui', () => {
  const theme = ref<ThemeMode>(readInitialTheme())
  const toasts = ref<ToastItem[]>([])
  const confirmDialog = ref<(ConfirmOptions & { open: boolean }) | null>(null)

  let nextToastId = 1
  let confirmResolver: ((value: boolean) => void) | null = null

  function applyTheme(next: ThemeMode) {
    theme.value = next
    document.documentElement.setAttribute('data-theme', next)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // ignore storage failures
    }
  }

  function toggleTheme() {
    applyTheme(theme.value === 'light' ? 'dark' : 'light')
  }

  function dismissToast(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function toast(message: string, type: ToastType = 'info', durationMs = 3400) {
    const id = nextToastId++
    toasts.value = [...toasts.value.slice(-3), { id, type, message }]
    if (durationMs > 0) {
      window.setTimeout(() => dismissToast(id), durationMs)
    }
    return id
  }

  function confirm(options: ConfirmOptions): Promise<boolean> {
    if (confirmResolver) {
      confirmResolver(false)
      confirmResolver = null
    }
    confirmDialog.value = {
      open: true,
      confirmText: '확인',
      cancelText: '취소',
      danger: false,
      ...options,
    }
    return new Promise((resolve) => {
      confirmResolver = resolve
    })
  }

  function resolveConfirm(accepted: boolean) {
    const resolver = confirmResolver
    confirmResolver = null
    confirmDialog.value = null
    if (resolver) resolver(accepted)
  }

  // Ensure DOM attribute stays in sync when store initializes
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme.value)
  }

  return {
    theme,
    toasts,
    confirmDialog,
    applyTheme,
    toggleTheme,
    toast,
    dismissToast,
    confirm,
    resolveConfirm,
  }
})
