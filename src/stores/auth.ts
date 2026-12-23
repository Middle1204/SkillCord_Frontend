import axios from 'axios'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { API_BASE_URL, apiClient } from '@/api/client'
import { authApi } from '@/api/endpoints'
import type { UserProfile } from '@/types/api'

let refreshPromise: Promise<boolean> | null = null

interface LoginPayload {
  username: string
  password: string
}

interface SignUpPayload extends LoginPayload {
  password2: string
  nickname?: string
  preferred_tags?: string[]
}

export const useAuthStore = defineStore(
  'auth',
  () => {
    const accessToken = ref<string | null>(null)
    const refreshToken = ref<string | null>(null)
    const user = ref<UserProfile | null>(null)

    const isLogin = computed(() => Boolean(accessToken.value))

    function clearSession() {
      accessToken.value = null
      refreshToken.value = null
      user.value = null
    }

    async function fetchMe() {
      if (!accessToken.value) return
      const { data } = await authApi.getMe()
      user.value = data
    }

    async function logIn(payload: LoginPayload) {
      const { data } = await apiClient.post<{
        access: string
        refresh: string
        user?: UserProfile
      }>('/api/auth/login/', payload)
      accessToken.value = data.access
      refreshToken.value = data.refresh
      if (data.user) {
        user.value = data.user
      } else {
        await fetchMe()
      }
    }

    async function loginWithDiscord(code: string, state: string) {
      const { data } = await authApi.discordCallback(code, state)
      accessToken.value = data.access
      refreshToken.value = data.refresh
      user.value = data.user
      return {
        is_new_user: data.is_new_user,
        redirect: data.redirect,
      }
    }

    async function signUp(payload: SignUpPayload) {
      await apiClient.post('/api/auth/signup/', {
        username: payload.username,
        password1: payload.password,
        password2: payload.password2,
        nickname: payload.nickname ?? '',
        preferred_tags: payload.preferred_tags ?? [],
      })
      await logIn({ username: payload.username, password: payload.password })
    }

    async function logOut() {
      try {
        await apiClient.post('/api/auth/logout/')
      } finally {
        clearSession()
      }
    }

    async function refreshAccessToken(): Promise<boolean> {
      if (!refreshToken.value) return false
      if (refreshPromise) return refreshPromise

      refreshPromise = (async () => {
        try {
          const { data } = await axios.post<{ access: string }>(
            `${API_BASE_URL}/api/auth/token/refresh/`,
            { refresh: refreshToken.value },
          )
          accessToken.value = data.access
          return true
        } catch {
          clearSession()
          return false
        } finally {
          refreshPromise = null
        }
      })()

      return refreshPromise
    }

    return {
      accessToken,
      refreshToken,
      user,
      isLogin,
      clearSession,
      fetchMe,
      logIn,
      loginWithDiscord,
      signUp,
      logOut,
      refreshAccessToken,
    }
  },
  { persist: true },
)
