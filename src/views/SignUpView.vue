<template>
  <section class="card auth-card">
    <h1>회원가입</h1>
    <p class="muted">관심 분야를 고르면 첫 화면 추천이 바로 맞춰집니다.</p>
    <form @submit.prevent="handleSubmit">
      <label>
        아이디
        <input v-model.trim="username" type="text" autocomplete="username" required />
      </label>
      <label>
        닉네임
        <input v-model.trim="nickname" type="text" placeholder="선택 입력" />
      </label>
      <label>
        비밀번호
        <input v-model="password" type="password" autocomplete="new-password" required />
      </label>
      <label>
        비밀번호 확인
        <input v-model="password2" type="password" autocomplete="new-password" required />
      </label>

      <div v-if="categories.length">
        <p class="label-text">관심 분야 (선택)</p>
        <div class="chip-group">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            class="select-chip"
            :class="{ active: preferredTags.includes(cat.slug) }"
            @click="toggleTag(cat.slug)"
          >
            {{ cat.name }}
          </button>
        </div>
      </div>

      <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>
      <button type="submit" class="btn btn-primary submit-btn" :disabled="submitting">
        <span v-if="submitting" class="spinner" />
        {{ submitting ? '가입 중...' : '가입하기' }}
      </button>
    </form>
    <p class="switch-link">
      이미 계정이 있으신가요?
      <RouterLink to="/login">로그인</RouterLink>
    </p>
  </section>
</template>

<script setup lang="ts">
import type { AxiosError } from 'axios'
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { skillApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import type { Category } from '@/types/api'

const authStore = useAuthStore()
const uiStore = useUiStore()
const router = useRouter()

const username = ref('')
const nickname = ref('')
const password = ref('')
const password2 = ref('')
const categories = ref<Category[]>([])
const preferredTags = ref<string[]>([])
const errorMsg = ref('')
const submitting = ref(false)

function toggleTag(slug: string) {
  if (preferredTags.value.includes(slug)) {
    preferredTags.value = preferredTags.value.filter((t) => t !== slug)
  } else {
    preferredTags.value = [...preferredTags.value, slug]
  }
}

async function handleSubmit() {
  errorMsg.value = ''
  submitting.value = true
  try {
    await authStore.signUp({
      username: username.value,
      nickname: nickname.value,
      password: password.value,
      password2: password2.value,
      preferred_tags: preferredTags.value,
    })
    uiStore.toast('가입이 완료되었습니다.', 'success')
    router.push('/')
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    const firstErr = Object.values(axiosErr.response?.data || {})[0]?.[0]
    errorMsg.value = firstErr || '입력값(비밀번호 규칙 등)을 확인해 주세요.'
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    const { data } = await skillApi.getCategories()
    categories.value = data
  } catch {
    categories.value = []
  }
})
</script>

<style scoped>
.auth-card {
  max-width: 440px;
  margin: 36px auto;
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

label,
.label-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86rem;
  font-weight: 600;
  margin: 0;
}

.chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 6px;
}

.select-chip {
  padding: 5px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-subtle);
  color: var(--text-muted);
  font-size: 0.84rem;
  font-weight: 500;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease, transform 0.12s ease;
}

.select-chip:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.select-chip:active {
  transform: scale(0.97);
}

.select-chip.active {
  background: var(--primary);
  color: var(--primary-fg);
  border-color: var(--primary);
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
