<template>
  <section class="card auth-card">
    <h1>로그인</h1>
    <p class="muted">내 Discord 봇과 스킬을 이어서 관리하세요.</p>

    <button
      type="button"
      class="btn btn-discord"
      :disabled="submitting || discordLoading"
      @click="handleDiscordLogin"
    >
      <span v-if="discordLoading" class="spinner" />
      <svg
        v-else
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"
        />
      </svg>
      {{ discordLoading ? 'Discord로 이동 중...' : 'Discord로 계속하기' }}
    </button>
    <p class="discord-hint">연동된 계정이 없으면 자동으로 회원가입이 진행됩니다.</p>

    <div class="divider"><span>또는</span></div>

    <form @submit.prevent="handleSubmit">
      <label>
        아이디
        <input v-model.trim="username" type="text" autocomplete="username" required />
      </label>
      <label>
        비밀번호
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
      <button type="submit" class="btn btn-primary submit-btn" :disabled="submitting || discordLoading">
        <span v-if="submitting" class="spinner" />
        {{ submitting ? '로그인 중...' : '로그인' }}
      </button>
    </form>
    <p class="switch-link">
      계정이 없으신가요?
      <RouterLink to="/signup">회원가입</RouterLink>
    </p>
  </section>
</template>

<script setup lang="ts">
import type { AxiosError } from 'axios'
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { authApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const authStore = useAuthStore()
const uiStore = useUiStore()
const route = useRoute()
const router = useRouter()

const username = ref('')
const password = ref('')
const errorMsg = ref('')
const submitting = ref(false)
const discordLoading = ref(false)

function getSafeRedirect(): string {
  const rawRedirect = route.query.redirect
  return typeof rawRedirect === 'string' && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
    ? rawRedirect
    : '/'
}

async function handleDiscordLogin() {
  errorMsg.value = ''
  discordLoading.value = true
  try {
    const { data } = await authApi.getDiscordLoginUrl(getSafeRedirect())
    window.location.assign(data.authorize_url)
  } catch (err) {
    const axiosErr = err as AxiosError<{ detail?: string }>
    errorMsg.value =
      axiosErr.response?.data?.detail || 'Discord 로그인을 시작하지 못했습니다.'
    discordLoading.value = false
  }
}

async function handleSubmit() {
  errorMsg.value = ''
  submitting.value = true
  try {
    await authStore.logIn({ username: username.value, password: password.value })
    uiStore.toast('로그인했습니다.', 'success')
    router.push(getSafeRedirect())
  } catch {
    errorMsg.value = '아이디 또는 비밀번호를 확인해 주세요.'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.auth-card {
  max-width: 420px;
  margin: 44px auto;
  padding: 28px;
}

.auth-card h1 {
  margin: 0 0 4px;
  font-size: 1.45rem;
  letter-spacing: -0.025em;
}

.auth-card > p {
  margin: 0;
  font-size: 0.9rem;
}

.btn-discord {
  width: 100%;
  margin-top: 20px;
  background: #5865f2;
  color: #ffffff;
  border-color: transparent;
}

.btn-discord:hover:not(:disabled) {
  background: #4752c4;
}

.discord-hint {
  margin: 8px 0 0 !important;
  font-size: 12px !important;
  color: var(--text-subtle);
  text-align: center;
}

.divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 18px 0 4px;
  color: var(--text-subtle);
  font-size: 12px;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border);
}

form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 12px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86rem;
  font-weight: 600;
}

.submit-btn {
  width: 100%;
  margin-top: 4px;
}

.switch-link {
  margin: 18px 0 0;
  font-size: 0.86rem;
  text-align: center;
  color: var(--text-muted);
}

.switch-link a {
  color: var(--accent-fg);
  font-weight: 600;
  text-decoration: none;
}

.switch-link a:hover {
  text-decoration: underline;
}
</style>
