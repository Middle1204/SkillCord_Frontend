<template>
  <section class="card auth-card">
    <h1>로그인</h1>
    <p class="muted">내 Discord 봇을 등록하고 맞춤 Skill을 관리하세요.</p>
    <form @submit.prevent="handleSubmit">
      <label>
        아이디
        <input v-model.trim="username" type="text" required />
      </label>
      <label>
        비밀번호
        <input v-model="password" type="password" required />
      </label>
      <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
      <button type="submit" class="btn btn-primary" :disabled="submitting">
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

const authStore = useAuthStore()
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
  max-width: 440px;
  margin: 36px auto;
}
.auth-card h1 {
  margin: 0 0 6px;
}
form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 16px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.9rem;
  font-weight: 600;
}
.switch-link {
  margin: 16px 0 0;
  font-size: 0.9rem;
  text-align: center;
  color: var(--text-muted);
}
.switch-link a {
  color: var(--primary);
  font-weight: 700;
}
</style>
