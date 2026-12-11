<template>
  <section v-if="profile" class="page">
    <div class="profile-card">
      <h1>{{ profile.nickname || profile.username }}</h1>
      <p>@{{ profile.username }}</p>
      <p>{{ profile.bio || '자기소개가 없습니다.' }}</p>
      <div class="stats">
        <span>팔로워 {{ profile.followers_count }}</span>
        <span>팔로잉 {{ profile.following_count }}</span>
      </div>
      <button
        v-if="authStore.isLogin && authStore.user?.username !== profile.username"
        type="button"
        @click="handleFollow"
      >
        {{ profile.is_following ? '언팔로우' : '팔로우' }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { authApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import type { UserProfile } from '@/types/api'

const route = useRoute()
const authStore = useAuthStore()
const profile = ref<UserProfile | null>(null)

async function loadProfile() {
  const { data } = await authApi.getUserProfile(String(route.params.username))
  profile.value = data
}

async function handleFollow() {
  if (!profile.value) return
  await authApi.toggleFollow(profile.value.username)
  await loadProfile()
}

onMounted(loadProfile)
</script>

<style scoped>
.profile-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 24px;
}
.stats {
  display: flex;
  gap: 16px;
  margin: 12px 0;
  font-weight: 600;
}
</style>
