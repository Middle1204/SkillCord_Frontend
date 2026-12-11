<template>
  <section v-if="skill" class="page">
    <div class="detail-card">
      <div class="top-row">
        <span>{{ skill.category.name }}</span>
        <RiskBadge :level="skill.risk_level" />
      </div>
      <h1>{{ skill.name }}</h1>
      <p>{{ skill.description }}</p>

      <div class="actions">
        <button type="button" @click="handleLike">
          {{ skill.is_liked ? '좋아요 취소' : '좋아요' }} ({{ skill.likes_count }})
        </button>
        <button type="button" @click="handleBookmark">
          {{ skill.is_bookmarked ? '북마크 해제' : '북마크' }}
        </button>
        <button type="button" class="btn-install" @click="handleInstall">내 봇에 추가</button>
      </div>

      <h3>실행 단계 (Steps Pipeline)</h3>
      <ol class="steps-list">
        <li v-for="step in skill.steps" :key="step.order">
          <strong>{{ step.tool }}</strong> — <code>{{ JSON.stringify(step.args) }}</code>
        </li>
      </ol>
    </div>

    <div class="reviews-box">
      <h2>커뮤니티 리뷰 ({{ reviews.length }})</h2>
      <form v-if="authStore.isLogin" class="review-form" @submit.prevent="submitReview">
        <input v-model="reviewTitle" type="text" placeholder="리뷰 제목" required />
        <select v-model.number="reviewRating">
          <option :value="5">★★★★★ (5)</option>
          <option :value="4">★★★★ (4)</option>
          <option :value="3">★★★ (3)</option>
          <option :value="2">★★ (2)</option>
          <option :value="1">★ (1)</option>
        </select>
        <textarea v-model="reviewContent" placeholder="내 봇에 적용해 본 후기를 남겨주세요" required />
        <button type="submit">리뷰 등록</button>
      </form>

      <article v-for="review in reviews" :key="review.id" class="review-item">
        <strong>{{ review.title }}</strong> · ★ {{ review.rating }} · {{ review.author.username }}
        <p>{{ review.content }}</p>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { communityApi, skillApi } from '@/api/endpoints'
import RiskBadge from '@/components/RiskBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useBotStore } from '@/stores/bot'
import type { Review, SkillDetail } from '@/types/api'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const botStore = useBotStore()

const skill = ref<SkillDetail | null>(null)
const reviews = ref<Review[]>([])
const reviewTitle = ref('')
const reviewContent = ref('')
const reviewRating = ref(5)

const skillId = Number(route.params.id)

async function loadData() {
  const [skillRes, reviewRes] = await Promise.all([
    skillApi.getSkillDetail(skillId),
    communityApi.getReviews(skillId),
  ])
  skill.value = skillRes.data
  reviews.value = reviewRes.data.results
}

async function handleLike() {
  if (!authStore.isLogin) return router.push({ name: 'login' })
  await skillApi.toggleLike(skillId)
  await loadData()
}

async function handleBookmark() {
  if (!authStore.isLogin) return router.push({ name: 'login' })
  await skillApi.toggleBookmark(skillId)
  await loadData()
}

async function handleInstall() {
  if (!authStore.isLogin) return router.push({ name: 'login' })
  if (skill.value?.risk_level === 'high') {
    const ok = window.confirm('고위험(강퇴/차단/역할제거) 권한이 포함된 Skill입니다. 내 봇에 추가할까요?')
    if (!ok) return
  }
  await botStore.installSkill(skillId)
  window.alert('내 봇에 장착되었습니다.')
}

async function submitReview() {
  await communityApi.createReview(skillId, {
    title: reviewTitle.value,
    content: reviewContent.value,
    rating: reviewRating.value,
  })
  reviewTitle.value = ''
  reviewContent.value = ''
  await loadData()
}

onMounted(loadData)
</script>

<style scoped>
.detail-card,
.reviews-box {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 20px;
}
.top-row,
.actions {
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 12px 0;
}
.btn-install {
  background: #4f46e5;
  color: #fff;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
}
.review-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}
.review-item {
  border-top: 1px solid #f1f5f9;
  padding: 12px 0;
}
</style>
