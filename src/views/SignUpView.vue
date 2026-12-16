<template>
  <section class="card auth-card">
    <h1>회원가입</h1>
    <p class="muted">관심 카테고리를 선택하면 맞춤 Skill 추천 정확도가 올라갑니다.</p>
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
      <button type="submit" class="btn btn-primary" :disabled="submitting">
        {{ submitting ? '가입 중...' : '회원가입' }}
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
import type { Category } from '@/types/api'

const authStore = useAuthStore()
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
    router.push('/')
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    const firstErr = Object.values(axiosErr.response?.data || {})[0]?.[0]
    errorMsg.value = firstErr || '회원가입 입력값(비밀번호 규칙 등)을 확인해 주세요.'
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
  max-width: 460px;
  margin: 32px auto;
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
label,
.label-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  margin: 0;
}
.chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}
.select-chip {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  font-size: 0.85rem;
  font-weight: 600;
}
.select-chip.active {
  background: var(--primary);
  color: #fff;
  border-color: var(--primary);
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
