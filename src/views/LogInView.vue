<template>
  <section class="card auth-card">
    <h1>로그인</h1>
    <p class="muted">내 Discord 봇과 스킬을 이어서 관리하세요.</p>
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
      <button type="submit" class="btn btn-primary submit-btn" :disabled="submitting">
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
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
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

async function handleSubmit() {
  errorMsg.value = ''
  submitting.value = true
  try {
    await authStore.logIn({ username: username.value, password: password.value })
    uiStore.toast('로그인했습니다.', 'success')
    const rawRedirect = route.query.redirect
    const redirect =
      typeof rawRedirect === 'string' && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
        ? rawRedirect
        : '/'
    router.push(redirect)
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

form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 20px;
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
