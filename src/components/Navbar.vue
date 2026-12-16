<template>
  <header class="navbar">
    <div class="nav-inner">
      <RouterLink to="/" class="brand">SkillCord</RouterLink>
      <nav class="nav-links">
        <RouterLink to="/skills">Skill 마켓</RouterLink>
        <RouterLink to="/recommend">맞춤 추천</RouterLink>
        <RouterLink to="/agent/create">AI 생성기</RouterLink>
        <RouterLink to="/my-bot">내 봇</RouterLink>
      </nav>
      <div class="nav-auth">
        <template v-if="authStore.isLogin">
          <RouterLink
            v-if="authStore.user"
            :to="`/profile/${authStore.user.username}`"
            class="profile-link"
          >
            {{ authStore.user.nickname || authStore.user.username }}
          </RouterLink>
          <button type="button" class="btn btn-outline btn-sm" @click="handleLogout">
            로그아웃
          </button>
        </template>
        <template v-else>
          <RouterLink to="/login">로그인</RouterLink>
          <RouterLink to="/signup" class="btn btn-primary btn-sm">회원가입</RouterLink>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

async function handleLogout() {
  await authStore.logOut()
  router.push({ name: 'login' })
}
</script>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 20;
  background: #ffffff;
  border-bottom: 1px solid var(--border);
}
.nav-inner {
  max-width: 1160px;
  margin: 0 auto;
  padding: 12px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.brand {
  font-weight: 800;
  font-size: 1.25rem;
  color: var(--primary);
  text-decoration: none;
  letter-spacing: -0.02em;
}
.nav-links,
.nav-auth {
  display: flex;
  align-items: center;
  gap: 16px;
}
.nav-links a,
.profile-link,
.nav-auth > a:not(.btn) {
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.95rem;
}
.nav-links a.router-link-active,
.profile-link.router-link-active {
  color: var(--primary);
}
.btn-sm {
  padding: 6px 12px;
  font-size: 0.88rem;
}
</style>
