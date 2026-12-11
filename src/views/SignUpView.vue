<template>
  <section class="auth-card">
    <h1>회원가입</h1>
    <form @submit.prevent="handleSubmit">
      <label>
        아이디
        <input v-model.trim="username" type="text" required />
      </label>
      <label>
        닉네임
        <input v-model.trim="nickname" type="text" placeholder="선택 입력" />
      </label>
      <label>
        비밀번호
        <input v-model.trim="password" type="password" required />
      </label>
      <label>
        비밀번호 확인
        <input v-model.trim="password2" type="password" required />
      </label>
      <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
      <button type="submit">회원가입</button>
    </form>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const username = ref('')
const nickname = ref('')
const password = ref('')
const password2 = ref('')
const errorMsg = ref('')

async function handleSubmit() {
  errorMsg.value = ''
  try {
    await authStore.signUp({
      username: username.value,
      nickname: nickname.value,
      password: password.value,
      password2: password2.value,
    })
    router.push('/')
  } catch {
    errorMsg.value = '회원가입 입력값을 확인해 주세요.'
  }
}
</script>

<style scoped>
.auth-card {
  max-width: 420px;
  margin: 32px auto;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 24px;
}
form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
input {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}
button {
  background: #4f46e5;
  color: #fff;
  border: none;
  padding: 10px;
  border-radius: 6px;
  cursor: pointer;
}
.error {
  color: #dc2626;
  font-size: 13px;
}
</style>
