<template>
  <section v-if="loading" class="muted">프로필을 불러오는 중...</section>
  <div v-else-if="errorMsg" class="error-banner">{{ errorMsg }}</div>
  <section v-else-if="profile" class="profile-page">
    <div class="card profile-card">
      <div class="profile-top">
        <div>
          <h1>{{ profile.nickname || profile.username }}</h1>
          <p class="muted">@{{ profile.username }}</p>
        </div>
        <div class="top-actions">
          <button
            v-if="isOwnProfile"
            type="button"
            class="btn btn-outline"
            @click="editing = !editing"
          >
            {{ editing ? '수정 닫기' : '내 프로필 수정' }}
          </button>
          <button
            v-else-if="authStore.isLogin"
            type="button"
            class="btn"
            :class="profile.is_following ? 'btn-outline' : 'btn-primary'"
            @click="handleFollow"
          >
            {{ profile.is_following ? '언팔로우' : '팔로우' }}
          </button>
        </div>
      </div>

      <p>{{ profile.bio || '자기소개가 아직 없습니다.' }}</p>

      <div v-if="profile.preferred_tags?.length" class="tag-row">
        <span v-for="tag in profile.preferred_tags" :key="tag" class="tag-chip">#{{ tag }}</span>
      </div>

      <div class="stats">
        <span>팔로워 <strong>{{ profile.followers_count }}</strong></span>
        <span>팔로잉 <strong>{{ profile.following_count }}</strong></span>
        <span>제작한 Skill <strong>{{ authoredSkills.length }}</strong></span>
      </div>

      <p v-if="actionError" class="error-banner action-error">{{ actionError }}</p>

      <form v-if="editing && isOwnProfile" class="edit-form" @submit.prevent="saveProfile">
        <label>
          닉네임
          <input v-model.trim="editNickname" type="text" maxlength="50" />
        </label>
        <label>
          자기소개
          <textarea v-model.trim="editBio" rows="3" />
        </label>
        <div v-if="categories.length">
          <p class="label-text">관심 카테고리</p>
          <div class="chip-group">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              class="select-chip"
              :class="{ active: editTags.includes(cat.slug) }"
              @click="toggleEditTag(cat.slug)"
            >
              {{ cat.name }}
            </button>
          </div>
        </div>
        <div>
          <button type="submit" class="btn btn-primary">프로필 저장</button>
        </div>
      </form>
    </div>

    <div class="section">
      <h2>제작한 Skill ({{ authoredSkills.length }})</h2>
      <div v-if="authoredSkills.length" class="skill-grid">
        <SkillCard v-for="skill in authoredSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="empty-box">아직 공개 제작한 Skill이 없습니다.</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { authApi, skillApi } from '@/api/endpoints'
import SkillCard from '@/components/SkillCard.vue'
import { useAuthStore } from '@/stores/auth'
import type { Category, SkillSummary, UserProfile } from '@/types/api'

const route = useRoute()
const authStore = useAuthStore()

const profile = ref<UserProfile | null>(null)
const authoredSkills = ref<SkillSummary[]>([])
const categories = ref<Category[]>([])
const loading = ref(false)
const errorMsg = ref('')
const actionError = ref('')

const editing = ref(false)
const editNickname = ref('')
const editBio = ref('')
const editTags = ref<string[]>([])

const username = computed(() => String(route.params.username))
const isOwnProfile = computed(() => authStore.user?.username === username.value)

async function loadProfile() {
  loading.value = true
  errorMsg.value = ''
  actionError.value = ''
  try {
    const [profileRes, skillsRes, catRes] = await Promise.allSettled([
      authApi.getUserProfile(username.value),
      skillApi.getSkills({ author: username.value }),
      skillApi.getCategories(),
    ])

    if (profileRes.status === 'rejected') {
      errorMsg.value = '사용자를 찾을 수 없습니다.'
      return
    }
    profile.value = profileRes.value.data
    editNickname.value = profile.value.nickname
    editBio.value = profile.value.bio
    editTags.value = [...(profile.value.preferred_tags || [])]

    if (skillsRes.status === 'fulfilled') authoredSkills.value = skillsRes.value.data.results
    if (catRes.status === 'fulfilled') categories.value = catRes.value.data
  } finally {
    loading.value = false
  }
}

function toggleEditTag(slug: string) {
  if (editTags.value.includes(slug)) {
    editTags.value = editTags.value.filter((t) => t !== slug)
  } else {
    editTags.value = [...editTags.value, slug]
  }
}

async function saveProfile() {
  actionError.value = ''
  try {
    const { data } = await authApi.updateMe({
      nickname: editNickname.value,
      bio: editBio.value,
      preferred_tags: editTags.value,
    })
    profile.value = data
    authStore.user = data
    editing.value = false
  } catch {
    actionError.value = '프로필 저장 중 오류가 발생했습니다.'
  }
}

async function handleFollow() {
  if (!profile.value) return
  actionError.value = ''
  try {
    const { data } = await authApi.toggleFollow(profile.value.username)
    profile.value = {
      ...profile.value,
      is_following: data.is_following,
      followers_count: data.followers_count,
    }
  } catch {
    actionError.value = '팔로우 처리 중 오류가 발생했습니다.'
  }
}

watch(() => route.params.username, loadProfile)
onMounted(loadProfile)
</script>

<style scoped>
.profile-card {
  margin-bottom: 28px;
}
.profile-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}
.profile-top h1 {
  margin: 0;
}
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 12px;
  font-size: 0.95rem;
}
.action-error {
  margin-top: 12px;
}
.edit-form {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  margin-top: 8px;
}
.select-chip {
  padding: 6px 12px;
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
</style>
