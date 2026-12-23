import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
    },
    {
      path: '/skills',
      name: 'skills',
      component: () => import('@/views/SkillExploreView.vue'),
    },
    {
      path: '/skills/:id',
      name: 'skill-detail',
      component: () => import('@/views/SkillDetailView.vue'),
    },
    {
      path: '/my-bot',
      name: 'my-bot',
      meta: { requiresAuth: true },
      component: () => import('@/views/MyBotView.vue'),
    },
    {
      path: '/agent/create',
      name: 'agent-create',
      meta: { requiresAuth: true },
      component: () => import('@/views/AgentBuilderView.vue'),
    },
    {
      path: '/recommend',
      name: 'recommend',
      component: () => import('@/views/RecommendView.vue'),
    },
    {
      path: '/profile/:username',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      meta: { guestOnly: true },
      component: () => import('@/views/LogInView.vue'),
    },
    {
      path: '/auth/discord/callback',
      name: 'discord-callback',
      component: () => import('@/views/DiscordCallbackView.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      meta: { guestOnly: true },
      component: () => import('@/views/SignUpView.vue'),
    },
  ],
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isLogin) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && authStore.isLogin) {
    return { name: 'home' }
  }
  return true
})

export default router
