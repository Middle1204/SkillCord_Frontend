<template>
  <header class="navbar">
    <div class="nav-inner">
      <RouterLink to="/" class="brand">
        <span class="brand-mark" aria-hidden="true">S</span>
        <span>SkillCord</span>
      </RouterLink>

      <nav class="nav-links" aria-label="주요 메뉴">
        <RouterLink to="/skills">마켓</RouterLink>
        <RouterLink to="/recommend">맞춤 추천</RouterLink>
        <RouterLink to="/agent/create">AI 만들기</RouterLink>
        <RouterLink to="/my-bot">내 봇</RouterLink>
      </nav>

      <div class="nav-right">
        <button
          type="button"
          class="btn btn-ghost btn-icon theme-toggle"
          :title="uiStore.theme === 'light' ? '다크 테마로 전환' : '라이트 테마로 전환'"
          :aria-label="uiStore.theme === 'light' ? '다크 테마로 전환' : '라이트 테마로 전환'"
          @click="uiStore.toggleTheme"
        >
          <AppIcon :name="uiStore.theme === 'light' ? 'moon' : 'sun'" :size="17" />
        </button>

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
          <RouterLink to="/login" class="nav-text-link">로그인</RouterLink>
          <RouterLink to="/signup" class="btn btn-primary btn-sm">시작하기</RouterLink>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const authStore = useAuthStore()
const uiStore = useUiStore()
const router = useRouter()

async function handleLogout() {
  await authStore.logOut()
  uiStore.toast('로그아웃되었습니다.', 'info')
  router.push({ name: 'login' })
}
</script>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 30;
  background: var(--nav-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.nav-inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 0 20px;
  min-height: 58px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--text);
  text-decoration: none;
  letter-spacing: -0.025em;
}

.brand-mark {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--primary);
  color: var(--primary-fg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.82rem;
  font-weight: 800;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-links a {
  position: relative;
  padding: 6px 11px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 500;
  font-size: 0.9rem;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.nav-links a:hover {
  color: var(--text);
  background: var(--surface-muted);
}

.nav-links a.router-link-active {
  color: var(--text);
  font-weight: 600;
  background: var(--surface-muted);
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.theme-toggle {
  border-radius: var(--radius-sm);
}

.profile-link,
.nav-text-link {
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 500;
  font-size: 0.88rem;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  transition: color 0.15s ease, background-color 0.15s ease;
}

.profile-link:hover,
.nav-text-link:hover {
  color: var(--text);
  background: var(--surface-muted);
}

.profile-link.router-link-active {
  color: var(--text);
  font-weight: 600;
}

@media (max-width: 720px) {
  .nav-inner {
    padding: 8px 14px;
    gap: 8px;
  }
  .nav-links {
    order: 3;
    width: 100%;
    overflow-x: auto;
    padding-bottom: 2px;
  }
}
</style>
