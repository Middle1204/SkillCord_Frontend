<template>
  <header class="navbar">
    <div class="nav-inner">
      <RouterLink to="/" class="brand">SkillCord</RouterLink>
      <nav class="nav-links">
        <RouterLink to="/skills">Skill 마켓</RouterLink>
        <RouterLink to="/recommend">맞춤 추천</RouterLink>
        <RouterLink v-if="authStore.isLogin" to="/agent/create">AI 생성기</RouterLink>
        <RouterLink v-if="authStore.isLogin" to="/my-bot">내 봇</RouterLink>
      </nav>
      <div class="nav-auth">
        <template v-if="authStore.isLogin">
          <RouterLink v-if="authStore.user" :to="`/profile/${authStore.user.username}`">
            {{ authStore.user.nickname || authStore.user.username }}
          </RouterLink>
          <button type="button" class="btn-outline" @click="handleLogout">로그아웃</button>
        </template>
        <template v-else>
          <RouterLink to="/login">로그인</RouterLink>
          <RouterLink to="/signup" class="btn-primary">회원가입</RouterLink>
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
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}
.nav-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.brand {
  font-weight: 800;
  font-size: 1.2rem;
  color: #4f46e5;
  text-decoration: none;
}
.nav-links,
.nav-auth {
  display: flex;
  align-items: center;
  gap: 14px;
}
a {
  color: #334155;
  text-decoration: none;
  font-weight: 500;
}
a.router-link-active {
  color: #4f46e5;
}
.btn-primary {
  background: #4f46e5;
  color: #fff;
  padding: 6px 12px;
  border-radius: 6px;
}
.btn-outline {
  border: 1px solid #cbd5e1;
  background: #fff;
  padding: 5px 10px;
  border-radius: 6px;
  cursor: pointer;
}
</style>
