<template>
  <section v-if="loading" class="card profile-skel" aria-busy="true">
    <div class="skeleton-line" style="width: 160px; height: 26px" />
    <div class="skeleton-line" style="width: 100px; height: 14px" />
    <div class="skeleton-line" style="width: 60%; height: 16px" />
  </section>
  <div v-else-if="errorMsg" class="error-banner">{{ errorMsg }}</div>
  <section v-else-if="profile" class="profile-page">
    <div class="card profile-card">
      <div class="profile-top">
        <div>
          <div class="name-row">
            <h1>{{ profile.nickname || profile.username }}</h1>
            <span v-if="profile.is_discord_linked" class="discord-linked-pill">
              Discord 연동됨
            </span>
          </div>
          <p class="muted handle">@{{ profile.username }}</p>
        </div>
        <div class="top-actions">
          <button
            v-if="isOwnProfile"
            type="button"
            class="btn btn-outline btn-sm"
            @click="editing = !editing"
          >
            {{ editing ? '닫기' : '프로필 수정' }}
          </button>
          <button
            v-else-if="authStore.isLogin"
            type="button"
            class="btn btn-sm"
            :class="profile.is_following ? 'btn-outline' : 'btn-primary'"
            :disabled="followPending"
            @click="handleFollow"
          >
            <span v-if="followPending" class="spinner" />
            {{ profile.is_following ? '팔로잉' : '팔로우' }}
          </button>
        </div>
      </div>

      <p class="bio-text">{{ profile.bio || '자기소개가 아직 없습니다.' }}</p>

      <div v-if="profile.preferred_tags?.length" class="tag-row">
        <span v-for="tag in profile.preferred_tags" :key="tag" class="tag-chip">#{{ tag }}</span>
      </div>

      <div class="stats tabular">
        <span>팔로워 <strong>{{ profile.followers_count }}</strong></span>
        <span>팔로잉 <strong>{{ profile.following_count }}</strong></span>
        <span>만든 스킬 <strong>{{ authoredSkills.length }}</strong></span>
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
          <p class="label-text">관심 분야</p>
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
          <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">
            <span v-if="saving" class="spinner" />
            {{ saving ? '저장 중...' : '저장' }}
          </button>
        </div>
      </form>
    </div>

    <div class="section">
      <h2 class="tabular">만든 스킬 {{ authoredSkills.length }}</h2>
      <div v-if="authoredSkills.length" class="skill-grid">
        <SkillCard v-for="skill in authoredSkills" :key="skill.id" :skill="skill" />
      </div>
      <div v-else class="empty-box">아직 공개한 스킬이 없습니다.</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { authApi, skillApi } from '@/api/endpoints'
import SkillCard from '@/components/SkillCard.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import type { Category, SkillSummary, UserProfile } from '@/types/api'

const route = useRoute()
const authStore = useAuthStore()
const uiStore = useUiStore()

const profile = ref<UserProfile | null>(null)
const authoredSkills = ref<SkillSummary[]>([])
const categories = ref<Category[]>([])
const loading = ref(false)
const saving = ref(false)
const followPending = ref(false)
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
  saving.value = true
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
    uiStore.toast('프로필을 저장했습니다.', 'success')
  } catch {
    actionError.value = '프로필 저장에 실패했습니다.'
  } finally {
    saving.value = false
  }
}

async function handleFollow() {
  if (!profile.value) return
  followPending.value = true
  actionError.value = ''
  try {
    const { data } = await authApi.toggleFollow(profile.value.username)
    profile.value = {
      ...profile.value,
      is_following: data.is_following,
      followers_count: data.followers_count,
    }
  } catch {
    actionError.value = '팔로우 처리에 실패했습니다.'
  } finally {
    followPending.value = false
  }
}

watch(() => route.params.username, loadProfile)
onMounted(loadProfile)
</script>

<style scoped>
.profile-skel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.profile-card {
  margin-bottom: 24px;
  padding: 24px;
}

.profile-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.profile-top h1 {
  margin: 0;
  font-size: 1.5rem;
  letter-spacing: -0.025em;
}

.name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.discord-linked-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 5px;
  background: var(--accent-soft);
  color: var(--accent-fg);
  border: 1px solid var(--accent-border);
}

.handle {
  margin: 2px 0 0;
  font-size: 0.88rem;
}

.bio-text {
  margin: 14px 0 12px;
  color: var(--text-muted);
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
  font-size: 0.9rem;
  color: var(--text-muted);
}

.stats strong {
  color: var(--text);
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

.section h2 {
  margin: 0 0 14px;
  font-size: 1.12rem;
  font-weight: 700;
}
</style>
