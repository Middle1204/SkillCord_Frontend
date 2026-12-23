<template>
  <section class="card callback-card">
    <template v-if="errorMsg">
      <h1>Discord 로그인 실패</h1>
      <p class="error-banner">{{ errorMsg }}</p>
      <RouterLink to="/login" class="btn btn-primary">로그인 화면으로 돌아가기</RouterLink>
    </template>
    <template v-else>
      <span class="spinner lg-spinner" aria-hidden="true" />
      <h1>Discord 계정 확인 중</h1>
      <p class="muted">로그인 정보와 관리 가능한 서버 목록을 불러오고 있습니다.</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { AxiosError } from 'axios'
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const uiStore = useUiStore()

const errorMsg = ref('')

onMounted(async () => {
  if (typeof route.query.error === 'string') {
    errorMsg.value = 'Discord 로그인이 취소되었습니다.'
    return
  }

  const code = typeof route.query.code === 'string' ? route.query.code : ''
  const state = typeof route.query.state === 'string' ? route.query.state : ''
  if (!code || !state) {
    errorMsg.value = '유효한 Discord 인증 정보를 받지 못했습니다.'
    return
  }

  try {
    const res = await authStore.loginWithDiscord(code, state)
    uiStore.toast(
      res.is_new_user
        ? 'Discord 계정으로 가입 및 로그인했습니다.'
        : 'Discord 계정으로 로그인했습니다.',
      'success',
    )
    const target =
      typeof res.redirect === 'string' && res.redirect.startsWith('/') && !res.redirect.startsWith('//')
        ? res.redirect
        : '/'
    router.replace(target)
  } catch (err) {
    const axiosErr = err as AxiosError<{ detail?: string }>
    errorMsg.value =
      axiosErr.response?.data?.detail || 'Discord 로그인 처리 중 오류가 발생했습니다.'
  }
})
</script>

<style scoped>
.callback-card {
  max-width: 440px;
  margin: 64px auto;
  padding: 36px 28px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.callback-card h1 {
  margin: 0;
  font-size: 1.3rem;
  letter-spacing: -0.02em;
}

.callback-card p {
  margin: 0;
  font-size: 0.9rem;
}

.lg-spinner {
  width: 24px;
  height: 24px;
  border-width: 2.5px;
  color: var(--accent);
}
</style>
