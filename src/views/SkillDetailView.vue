<template>
  <section v-if="loading" class="muted">Skill 상세 정보를 불러오는 중...</section>
  <div v-else-if="errorMsg" class="error-banner">{{ errorMsg }}</div>
  <section v-else-if="skill" class="detail-page">
    <div class="card detail-card">
      <div class="top-row">
        <span class="cat-badge">{{ skill.category.name }}</span>
        <RiskBadge :level="skill.risk_level" />
        <span v-if="skill.is_executable" class="exec-pill">Discord 실행가능</span>
        <span v-if="!skill.is_public" class="private-pill">비공개 (내 봇 전용)</span>
      </div>

      <h1>{{ skill.name }}</h1>
      <p class="body-desc">{{ parsed.body }}</p>

      <div v-if="parsed.tags.length" class="tag-row">
        <span v-for="tag in parsed.tags" :key="tag" class="tag-chip">#{{ tag }}</span>
      </div>

      <div class="meta-bar">
        <span>평점 ★ {{ skill.avg_rating }}</span>
        <span>장착 {{ skill.use_count }}회</span>
        <span>조회 {{ skill.view_count }}회</span>
        <span v-if="skill.author">
          제작자:
          <RouterLink :to="`/profile/${skill.author.username}`" class="author-link">
            {{ skill.author.nickname || skill.author.username }}
          </RouterLink>
        </span>
        <a
          v-if="skill.source_url"
          :href="skill.source_url"
          target="_blank"
          rel="noopener noreferrer"
          class="source-link"
        >
          원본 출처 코드 보기 ↗
        </a>
      </div>

      <div class="actions">
        <button type="button" class="btn btn-outline" @click="handleLike">
          {{ skill.is_liked ? '❤️ 좋아요 취소' : '🤍 좋아요' }} ({{ skill.likes_count }})
        </button>
        <button type="button" class="btn btn-outline" @click="handleBookmark">
          {{ skill.is_bookmarked ? '🔖 북마크 해제' : '📑 북마크' }}
        </button>
        <button type="button" class="btn btn-primary" @click="handleInstall">
          + 내 봇에 추가
        </button>
        <button
          v-if="!skill.is_public && authStore.user?.id === skill.author?.id"
          type="button"
          class="btn btn-soft"
          @click="handlePublishSkill"
        >
          🌐 검증 후 마켓 공개
        </button>
      </div>

      <p v-if="actionError" class="error-banner action-error">{{ actionError }}</p>

      <div class="steps-section">
        <h3>실행 단계 (Steps Pipeline)</h3>
        <StepPipeline :steps="skill.steps" />
      </div>
    </div>

    <RecommendedNextPanel />

    <div class="card reviews-box">
      <h2>커뮤니티 리뷰 ({{ reviews.length }})</h2>

      <p v-if="reviewError" class="error-banner review-error">{{ reviewError }}</p>

      <div
        v-if="reviewSummary && reviewSummary.source !== 'none' && reviewSummary.summary"
        class="review-summary-card"
      >
        <div class="summary-head">
          <span class="summary-badge">
            {{ reviewSummary.source === 'llm' ? '✨ AI 리뷰 요약' : '📊 규칙 기반 리뷰 요약' }}
          </span>
          <span class="muted">최근 리뷰 {{ reviewSummary.review_count }}건 기준</span>
        </div>
        <p class="summary-text">{{ reviewSummary.summary }}</p>
        <p v-if="reviewSummary.warning" class="summary-warning">{{ reviewSummary.warning }}</p>
      </div>

      <form v-if="authStore.isLogin && !myExistingReview" class="review-form" @submit.prevent="submitReview">
        <div class="review-form-head">
          <input v-model.trim="reviewTitle" type="text" placeholder="리뷰 제목" required />
          <select v-model.number="reviewRating" class="rating-select">
            <option :value="5">★★★★★ (5점)</option>
            <option :value="4">★★★★ (4점)</option>
            <option :value="3">★★★ (3점)</option>
            <option :value="2">★★ (2점)</option>
            <option :value="1">★ (1점)</option>
          </select>
        </div>
        <textarea
          v-model.trim="reviewContent"
          rows="3"
          placeholder="내 봇에 적용해 본 후기를 남겨주세요 (1인 1리뷰)"
          required
        />
        <button type="submit" class="btn btn-primary">리뷰 등록</button>
      </form>

      <div v-if="!reviews.length" class="empty-box">아직 작성된 리뷰가 없습니다. 첫 리뷰를 남겨보세요!</div>

      <article v-for="review in reviews" :key="review.id" class="review-item">
        <template v-if="editingReviewId === review.id">
          <form class="review-form" @submit.prevent="saveReviewEdit(review.id)">
            <div class="review-form-head">
              <input v-model.trim="editTitle" type="text" required />
              <select v-model.number="editRating" class="rating-select">
                <option :value="5">5점</option>
                <option :value="4">4점</option>
                <option :value="3">3점</option>
                <option :value="2">2점</option>
                <option :value="1">1점</option>
              </select>
            </div>
            <textarea v-model.trim="editContent" rows="3" required />
            <div class="inline-actions">
              <button type="submit" class="btn btn-primary btn-sm">수정 저장</button>
              <button type="button" class="btn btn-outline btn-sm" @click="editingReviewId = null">
                취소
              </button>
            </div>
          </form>
        </template>

        <template v-else>
          <div class="review-head">
            <div>
              <strong>{{ review.title }}</strong>
              <span class="star-text"> ★ {{ review.rating }}</span>
              <span class="muted"> · {{ review.author.nickname || review.author.username }}</span>
              <span class="muted"> · {{ formatDate(review.created_at) }}</span>
            </div>
            <div class="inline-actions">
              <button type="button" class="btn btn-outline btn-sm" @click="handleReviewLike(review.id)">
                👍 {{ review.likes_count }}
              </button>
              <button type="button" class="btn btn-outline btn-sm" @click="toggleComments(review.id)">
                💬 댓글 ({{ review.comments_count }})
              </button>
              <template v-if="authStore.user?.id === review.author.id">
                <button type="button" class="btn btn-outline btn-sm" @click="startReviewEdit(review)">
                  수정
                </button>
                <button type="button" class="btn btn-danger btn-sm" @click="handleDeleteReview(review.id)">
                  삭제
                </button>
              </template>
            </div>
          </div>
          <p class="review-body">{{ review.content }}</p>

          <div v-if="openComments[review.id]" class="comments-box">
            <div v-for="comment in commentsByReview[review.id] || []" :key="comment.id" class="comment-row">
              <div>
                <strong>{{ comment.author.nickname || comment.author.username }}</strong>
                <span class="comment-text">{{ comment.content }}</span>
              </div>
              <button
                v-if="authStore.user?.id === comment.author.id"
                type="button"
                class="btn btn-danger btn-xs"
                @click="handleDeleteComment(review.id, comment.id)"
              >
                삭제
              </button>
            </div>

            <form
              v-if="authStore.isLogin"
              class="comment-form"
              @submit.prevent="submitComment(review.id)"
            >
              <input
                v-model.trim="commentDrafts[review.id]"
                type="text"
                placeholder="댓글을 입력하세요"
                required
              />
              <button type="submit" class="btn btn-soft btn-sm">등록</button>
            </form>
          </div>
        </template>
      </article>
    </div>

    <div v-if="similarSkills.length" class="section">
      <h2>비슷한 Skill 추천</h2>
      <div class="skill-grid">
        <div v-for="item in similarSkills" :key="item.skill.id">
          <SkillCard :skill="item.skill" />
          <p class="reason">{{ item.reason }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { communityApi, skillApi } from '@/api/endpoints'
import RiskBadge from '@/components/RiskBadge.vue'
import RecommendedNextPanel from '@/components/RecommendedNextPanel.vue'
import SkillCard from '@/components/SkillCard.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import { useAuthStore } from '@/stores/auth'
import type {
  RecommendationItem,
  Review,
  ReviewComment,
  ReviewSummary,
  SkillDetail,
} from '@/types/api'
import { installSkillToMyBot } from '@/utils/botInstall'
import { formatDate, parseSkillDescription } from '@/utils/skillFormat'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const skill = ref<SkillDetail | null>(null)
const reviews = ref<Review[]>([])
const reviewSummary = ref<ReviewSummary | null>(null)
const similarSkills = ref<RecommendationItem[]>([])
const loading = ref(false)
const errorMsg = ref('')
const actionError = ref('')
const reviewError = ref('')

const reviewTitle = ref('')
const reviewContent = ref('')
const reviewRating = ref(5)

const editingReviewId = ref<number | null>(null)
const editTitle = ref('')
const editContent = ref('')
const editRating = ref(5)

const openComments = reactive<Record<number, boolean>>({})
const commentsByReview = reactive<Record<number, ReviewComment[]>>({})
const commentDrafts = reactive<Record<number, string>>({})

const skillId = computed(() => Number(route.params.id))
const parsed = computed(() =>
  parseSkillDescription(skill.value?.description ?? '', skill.value?.tags ?? []),
)
const myExistingReview = computed(() =>
  reviews.value.find((r) => r.author.id === authStore.user?.id),
)

function resetDetailState() {
  skill.value = null
  reviews.value = []
  reviewSummary.value = null
  similarSkills.value = []
  editingReviewId.value = null
  actionError.value = ''
  reviewError.value = ''
  for (const key of Object.keys(openComments)) delete openComments[Number(key)]
  for (const key of Object.keys(commentsByReview)) delete commentsByReview[Number(key)]
  for (const key of Object.keys(commentDrafts)) delete commentDrafts[Number(key)]
}

async function refreshSkill() {
  const { data } = await skillApi.getSkillDetail(skillId.value)
  skill.value = data
}

async function refreshReviews() {
  const [reviewRes, skillRes] = await Promise.allSettled([
    communityApi.getReviews(skillId.value),
    skillApi.getSkillDetail(skillId.value),
  ])
  if (reviewRes.status === 'fulfilled') reviews.value = reviewRes.value.data.results
  if (skillRes.status === 'fulfilled') skill.value = skillRes.value.data
}

async function loadData() {
  loading.value = true
  errorMsg.value = ''
  actionError.value = ''
  reviewError.value = ''
  try {
    const [skillRes, reviewRes, summaryRes, similarRes] = await Promise.allSettled([
      skillApi.getSkillDetail(skillId.value),
      communityApi.getReviews(skillId.value),
      skillApi.getReviewSummary(skillId.value),
      skillApi.getSimilar(skillId.value),
    ])

    if (skillRes.status === 'rejected') {
      errorMsg.value = 'Skill 정보를 찾을 수 없습니다.'
      return
    }
    skill.value = skillRes.value.data
    if (reviewRes.status === 'fulfilled') reviews.value = reviewRes.value.data.results
    reviewSummary.value = summaryRes.status === 'fulfilled' ? summaryRes.value.data : null
    if (similarRes.status === 'fulfilled') similarSkills.value = similarRes.value.data
  } finally {
    loading.value = false
  }
}

async function handleLike() {
  if (!authStore.isLogin) return router.push({ name: 'login', query: { redirect: route.fullPath } })
  actionError.value = ''
  try {
    await skillApi.toggleLike(skillId.value)
    await refreshSkill()
  } catch {
    actionError.value = '좋아요 처리 중 오류가 발생했습니다.'
  }
}

async function handleBookmark() {
  if (!authStore.isLogin) return router.push({ name: 'login', query: { redirect: route.fullPath } })
  actionError.value = ''
  try {
    const { data } = await skillApi.toggleBookmark(skillId.value)
    if (skill.value) {
      skill.value = { ...skill.value, is_bookmarked: data.is_bookmarked }
    }
  } catch {
    actionError.value = '북마크 처리 중 오류가 발생했습니다.'
  }
}

async function handleInstall() {
  if (!skill.value) return
  await installSkillToMyBot(skill.value.id, skill.value.risk_level, router, route.fullPath)
}

async function handlePublishSkill() {
  if (!skill.value) return
  try {
    const { data } = await skillApi.publishSkill(skill.value.id)
    skill.value = data.skill
    window.alert('공개 전 보안·형식 검증을 통과해 마켓에 공개되었습니다!')
  } catch {
    window.alert('공개 전 검증을 통과하지 못했습니다. steps 형식을 확인해 주세요.')
  }
}

async function submitReview() {
  reviewError.value = ''
  try {
    await communityApi.createReview(skillId.value, {
      title: reviewTitle.value,
      content: reviewContent.value,
      rating: reviewRating.value,
    })
    reviewTitle.value = ''
    reviewContent.value = ''
    reviewRating.value = 5
    await refreshReviews()
  } catch {
    reviewError.value = '리뷰 등록 중 오류가 발생했습니다.'
  }
}

function startReviewEdit(review: Review) {
  editingReviewId.value = review.id
  editTitle.value = review.title
  editContent.value = review.content
  editRating.value = review.rating
}

async function saveReviewEdit(reviewId: number) {
  reviewError.value = ''
  try {
    await communityApi.updateReview(reviewId, {
      title: editTitle.value,
      content: editContent.value,
      rating: editRating.value,
    })
    editingReviewId.value = null
    await refreshReviews()
  } catch {
    reviewError.value = '리뷰 수정 중 오류가 발생했습니다.'
  }
}

async function handleDeleteReview(reviewId: number) {
  if (!window.confirm('이 리뷰를 삭제할까요?')) return
  reviewError.value = ''
  try {
    await communityApi.deleteReview(reviewId)
    await refreshReviews()
  } catch {
    reviewError.value = '리뷰 삭제 중 오류가 발생했습니다.'
  }
}

async function handleReviewLike(reviewId: number) {
  if (!authStore.isLogin) return router.push({ name: 'login', query: { redirect: route.fullPath } })
  reviewError.value = ''
  try {
    const { data } = await communityApi.toggleReviewLike(reviewId)
    const target = reviews.value.find((r) => r.id === reviewId)
    if (target) {
      target.likes_count = data.likes_count
      target.is_liked = data.is_liked
    }
  } catch {
    reviewError.value = '리뷰 좋아요 처리 중 오류가 발생했습니다.'
  }
}

async function fetchComments(reviewId: number) {
  const { data } = await communityApi.getComments(reviewId)
  commentsByReview[reviewId] = data.results
}

async function toggleComments(reviewId: number) {
  openComments[reviewId] = !openComments[reviewId]
  if (openComments[reviewId]) {
    reviewError.value = ''
    try {
      await fetchComments(reviewId)
    } catch {
      reviewError.value = '댓글을 불러오는 중 오류가 발생했습니다.'
    }
  }
}

async function submitComment(reviewId: number) {
  const content = (commentDrafts[reviewId] || '').trim()
  if (!content) return
  reviewError.value = ''
  try {
    await communityApi.createComment(reviewId, content)
    commentDrafts[reviewId] = ''
    await fetchComments(reviewId)
    const target = reviews.value.find((r) => r.id === reviewId)
    if (target) target.comments_count += 1
  } catch {
    reviewError.value = '댓글 등록 중 오류가 발생했습니다.'
  }
}

async function handleDeleteComment(reviewId: number, commentId: number) {
  reviewError.value = ''
  try {
    await communityApi.deleteComment(commentId)
    await fetchComments(reviewId)
    const target = reviews.value.find((r) => r.id === reviewId)
    if (target && target.comments_count > 0) target.comments_count -= 1
  } catch {
    reviewError.value = '댓글 삭제 중 오류가 발생했습니다.'
  }
}

watch(
  () => route.params.id,
  () => {
    resetDetailState()
    loadData()
  },
)
onMounted(loadData)
</script>

<style scoped>
.detail-card,
.reviews-box {
  margin-bottom: 24px;
}
.top-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.cat-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
  background: var(--primary-soft);
  padding: 3px 10px;
  border-radius: 999px;
}
.exec-pill {
  font-size: 12px;
  font-weight: 700;
  color: var(--teal);
  background: var(--teal-soft);
  padding: 3px 10px;
  border-radius: 999px;
}
.private-pill {
  font-size: 12px;
  font-weight: 700;
  color: #92400e;
  background: #fef3c7;
  padding: 3px 10px;
  border-radius: 999px;
}
.body-desc {
  font-size: 1rem;
  color: var(--text-muted);
  white-space: pre-line;
}
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}
.meta-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 0.9rem;
  color: var(--text-subtle);
  margin-bottom: 16px;
}
.author-link,
.source-link {
  color: var(--primary);
  font-weight: 600;
  text-decoration: none;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 24px;
}
.action-error,
.review-error {
  margin-bottom: 14px;
}
.steps-section h3 {
  margin: 0 0 12px;
}
.review-summary-card {
  padding: 12px 14px;
  margin-bottom: 16px;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--border-strong);
}
.summary-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 0.85rem;
}
.summary-badge {
  font-weight: 700;
  color: var(--primary);
  background: var(--primary-soft);
  padding: 2px 9px;
  border-radius: 999px;
}
.summary-text {
  margin: 0;
  font-size: 0.94rem;
}
.summary-warning {
  margin: 6px 0 0;
  font-size: 0.8rem;
  color: #b45309;
}
.review-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}
.review-form-head {
  display: grid;
  grid-template-columns: 1fr 160px;
  gap: 10px;
}
.review-item {
  border-top: 1px solid var(--border);
  padding: 16px 0;
}
.review-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.star-text {
  color: #d97706;
  font-weight: 700;
}
.review-body {
  margin: 8px 0;
}
.inline-actions {
  display: flex;
  gap: 6px;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 0.82rem;
}
.btn-xs {
  padding: 2px 8px;
  font-size: 0.78rem;
}
.comments-box {
  margin-top: 12px;
  padding: 12px;
  background: var(--bg);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.comment-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}
.comment-text {
  margin-left: 8px;
  color: var(--text-muted);
}
.comment-form {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}
.reason {
  font-size: 12px;
  color: var(--primary);
  margin: 6px 4px 0;
  font-weight: 600;
}
</style>
