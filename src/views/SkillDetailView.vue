<template>
  <section v-if="loading" class="card detail-skeleton" aria-busy="true">
    <div class="skeleton-line" style="width: 140px; height: 22px" />
    <div class="skeleton-line" style="width: 50%; height: 30px" />
    <div class="skeleton-line" style="width: 85%; height: 16px" />
    <div class="skeleton-line" style="width: 100%; height: 42px; margin-top: 10px" />
  </section>
  <div v-else-if="errorMsg" class="error-banner">{{ errorMsg }}</div>
  <section v-else-if="skill" class="detail-page">
    <div class="card detail-card">
      <div class="top-row">
        <span class="cat-label">{{ skill.category.name }}</span>
        <RiskBadge :level="skill.risk_level" />
        <span v-if="skill.is_executable" class="exec-pill">
          <span class="status-dot online" />
          실행 가능
        </span>
        <span v-if="!skill.is_public" class="private-pill">
          <AppIcon name="lock" :size="12" />
          비공개
        </span>
      </div>

      <h1>{{ skill.name }}</h1>
      <p class="body-desc">{{ parsed.body }}</p>

      <div v-if="parsed.tags.length" class="tag-row">
        <span v-for="tag in parsed.tags" :key="tag" class="tag-chip">#{{ tag }}</span>
      </div>

      <div class="meta-bar tabular">
        <span>평점 {{ skill.avg_rating }}</span>
        <span>장착 {{ skill.use_count }}</span>
        <span>조회 {{ skill.view_count }}</span>
        <span v-if="skill.author">
          제작자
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
          원본 코드 보기
        </a>
      </div>

      <div class="actions">
        <button
          type="button"
          class="btn btn-primary"
          :disabled="installing"
          @click="handleInstall"
        >
          <span v-if="installing" class="spinner" />
          <AppIcon v-else name="plus" :size="15" />
          {{ installing ? '장착 중...' : '내 봇에 추가' }}
        </button>
        <button
          type="button"
          class="btn"
          :class="skill.is_liked ? 'btn-soft' : 'btn-outline'"
          :disabled="likePending"
          @click="handleLike"
        >
          <span v-if="likePending" class="spinner" />
          {{ skill.is_liked ? '좋아요 취소' : '좋아요' }}
          <span class="tabular">{{ skill.likes_count }}</span>
        </button>
        <button
          type="button"
          class="btn"
          :class="skill.is_bookmarked ? 'btn-soft' : 'btn-outline'"
          :disabled="bookmarkPending"
          @click="handleBookmark"
        >
          <span v-if="bookmarkPending" class="spinner" />
          {{ skill.is_bookmarked ? '저장됨' : '북마크' }}
        </button>
        <button
          v-if="!skill.is_public && authStore.user?.id === skill.author?.id"
          type="button"
          class="btn btn-soft"
          :disabled="publishing"
          @click="handlePublishSkill"
        >
          <span v-if="publishing" class="spinner" />
          <AppIcon v-else name="globe" :size="15" />
          {{ publishing ? '검증 중...' : '마켓에 공개' }}
        </button>
      </div>

      <p v-if="actionError" class="error-banner action-error">{{ actionError }}</p>

      <div class="steps-section">
        <h3>실행 단계</h3>
        <StepPipeline :steps="skill.steps" />
      </div>
    </div>

    <RecommendedNextPanel />

    <div class="card reviews-box">
      <h2 class="tabular">리뷰 {{ reviews.length }}</h2>

      <p v-if="reviewError" class="error-banner review-error">{{ reviewError }}</p>

      <div
        v-if="reviewSummary && reviewSummary.source !== 'none' && reviewSummary.summary"
        class="review-summary-card"
      >
        <div class="summary-head">
          <span class="summary-badge">
            <AppIcon :name="reviewSummary.source === 'llm' ? 'sparkles' : 'info'" :size="13" />
            {{ reviewSummary.source === 'llm' ? 'AI 요약' : '리뷰 요약' }}
          </span>
          <span class="muted tabular">최근 {{ reviewSummary.review_count }}건 기준</span>
        </div>
        <p class="summary-text">{{ reviewSummary.summary }}</p>
        <p v-if="reviewSummary.warning" class="summary-warning">{{ reviewSummary.warning }}</p>
      </div>

      <form v-if="authStore.isLogin && !myExistingReview" class="review-form" @submit.prevent="submitReview">
        <div class="review-form-head">
          <input v-model.trim="reviewTitle" type="text" placeholder="한 줄 제목" required />
          <select v-model.number="reviewRating" class="rating-select" aria-label="별점">
            <option :value="5">5점</option>
            <option :value="4">4점</option>
            <option :value="3">3점</option>
            <option :value="2">2점</option>
            <option :value="1">1점</option>
          </select>
        </div>
        <textarea
          v-model.trim="reviewContent"
          rows="3"
          placeholder="직접 써 본 후기를 남겨주세요 (1인 1리뷰)"
          required
        />
        <div>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="submittingReview">
            <span v-if="submittingReview" class="spinner" />
            {{ submittingReview ? '등록 중...' : '리뷰 등록' }}
          </button>
        </div>
      </form>

      <div v-if="!reviews.length" class="empty-box">아직 리뷰가 없습니다.</div>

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
              <button type="submit" class="btn btn-primary btn-sm">저장</button>
              <button type="button" class="btn btn-outline btn-sm" @click="editingReviewId = null">
                취소
              </button>
            </div>
          </form>
        </template>

        <template v-else>
          <div class="review-head">
            <div class="review-meta-line">
              <strong>{{ review.title }}</strong>
              <span class="rating-chip tabular">{{ review.rating }}점</span>
              <span class="muted">{{ review.author.nickname || review.author.username }}</span>
              <span class="muted tabular">{{ formatDate(review.created_at) }}</span>
            </div>
            <div class="inline-actions">
              <button
                type="button"
                class="btn btn-xs"
                :class="review.is_liked ? 'btn-soft' : 'btn-outline'"
                @click="handleReviewLike(review.id)"
              >
                도움됨 <span class="tabular">{{ review.likes_count }}</span>
              </button>
              <button type="button" class="btn btn-outline btn-xs" @click="toggleComments(review.id)">
                댓글 <span class="tabular">{{ review.comments_count }}</span>
              </button>
              <template v-if="authStore.user?.id === review.author.id">
                <button type="button" class="btn btn-ghost btn-xs" @click="startReviewEdit(review)">
                  수정
                </button>
                <button type="button" class="btn btn-danger btn-xs" @click="handleDeleteReview(review.id)">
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
                class="btn btn-ghost btn-xs"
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
      <h2>비슷한 스킬</h2>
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
import AppIcon from '@/components/AppIcon.vue'
import RecommendedNextPanel from '@/components/RecommendedNextPanel.vue'
import RiskBadge from '@/components/RiskBadge.vue'
import SkillCard from '@/components/SkillCard.vue'
import StepPipeline from '@/components/StepPipeline.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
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
const uiStore = useUiStore()

const skill = ref<SkillDetail | null>(null)
const reviews = ref<Review[]>([])
const reviewSummary = ref<ReviewSummary | null>(null)
const similarSkills = ref<RecommendationItem[]>([])
const loading = ref(false)
const errorMsg = ref('')
const actionError = ref('')
const reviewError = ref('')

const installing = ref(false)
const likePending = ref(false)
const bookmarkPending = ref(false)
const publishing = ref(false)
const submittingReview = ref(false)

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
      errorMsg.value = '스킬 정보를 찾을 수 없습니다.'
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
  likePending.value = true
  actionError.value = ''
  try {
    await skillApi.toggleLike(skillId.value)
    await refreshSkill()
  } catch {
    actionError.value = '좋아요 처리에 실패했습니다.'
  } finally {
    likePending.value = false
  }
}

async function handleBookmark() {
  if (!authStore.isLogin) return router.push({ name: 'login', query: { redirect: route.fullPath } })
  bookmarkPending.value = true
  actionError.value = ''
  try {
    const { data } = await skillApi.toggleBookmark(skillId.value)
    if (skill.value) {
      skill.value = { ...skill.value, is_bookmarked: data.is_bookmarked }
    }
    uiStore.toast(data.is_bookmarked ? '북마크에 저장했습니다.' : '북마크를 해제했습니다.', 'info')
  } catch {
    actionError.value = '북마크 처리에 실패했습니다.'
  } finally {
    bookmarkPending.value = false
  }
}

async function handleInstall() {
  if (!skill.value) return
  installing.value = true
  try {
    await installSkillToMyBot(skill.value.id, skill.value.risk_level, router, route.fullPath)
  } finally {
    installing.value = false
  }
}

async function handlePublishSkill() {
  if (!skill.value) return
  publishing.value = true
  try {
    const { data } = await skillApi.publishSkill(skill.value.id)
    skill.value = data.skill
    uiStore.toast('검증을 통과해 마켓에 공개되었습니다.', 'success')
  } catch {
    uiStore.toast('공개 검증을 통과하지 못했습니다. 단계 구성을 확인해 주세요.', 'error')
  } finally {
    publishing.value = false
  }
}

async function submitReview() {
  submittingReview.value = true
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
    uiStore.toast('리뷰를 등록했습니다.', 'success')
  } catch {
    reviewError.value = '리뷰 등록에 실패했습니다.'
  } finally {
    submittingReview.value = false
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
    uiStore.toast('리뷰를 수정했습니다.', 'success')
  } catch {
    reviewError.value = '리뷰 수정에 실패했습니다.'
  }
}

async function handleDeleteReview(reviewId: number) {
  const ok = await uiStore.confirm({
    title: '리뷰 삭제',
    message: '작성한 리뷰를 삭제할까요? 삭제 후에는 되돌릴 수 없습니다.',
    confirmText: '삭제',
    danger: true,
  })
  if (!ok) return
  reviewError.value = ''
  try {
    await communityApi.deleteReview(reviewId)
    await refreshReviews()
    uiStore.toast('리뷰를 삭제했습니다.', 'info')
  } catch {
    reviewError.value = '리뷰 삭제에 실패했습니다.'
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
    reviewError.value = '처리 중 오류가 발생했습니다.'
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
      reviewError.value = '댓글을 불러오지 못했습니다.'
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
    reviewError.value = '댓글 등록에 실패했습니다.'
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
    reviewError.value = '댓글 삭제에 실패했습니다.'
  }
}

onMounted(loadData)
watch(
  () => route.params.id,
  (nextId, prevId) => {
    if (nextId !== prevId && nextId) {
      resetDetailState()
      loadData()
    }
  },
)
</script>

<style scoped>
.detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 28px;
}

.detail-card {
  padding: 26px;
}

.top-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.cat-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-subtle);
}

.exec-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--success-fg);
  background: var(--success-soft);
  border: 1px solid var(--success-border);
  padding: 2px 8px;
  border-radius: 5px;
}

.private-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--warning-fg);
  background: var(--warning-soft);
  border: 1px solid var(--warning-border);
  padding: 2px 8px;
  border-radius: 5px;
}

.detail-card h1 {
  margin: 0 0 10px;
  font-size: 1.6rem;
  font-weight: 750;
  letter-spacing: -0.025em;
}

.body-desc {
  margin: 0 0 14px;
  color: var(--text-muted);
  white-space: pre-line;
  line-height: 1.6;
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
  gap: 16px;
  font-size: 0.86rem;
  color: var(--text-subtle);
  padding: 12px 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.author-link,
.source-link {
  color: var(--accent-fg);
  font-weight: 500;
  text-decoration: none;
}

.author-link:hover,
.source-link:hover {
  text-decoration: underline;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 18px 0 6px;
}

.action-error {
  margin: 10px 0 0;
}

.steps-section {
  margin-top: 24px;
}

.steps-section h3 {
  margin: 0 0 10px;
  font-size: 0.96rem;
  font-weight: 700;
}

.reviews-box {
  margin-top: 20px;
  padding: 24px;
}

.reviews-box h2 {
  margin: 0 0 16px;
  font-size: 1.15rem;
  font-weight: 700;
}

.review-error {
  margin: 0 0 12px;
}

.review-summary-card {
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  margin-bottom: 16px;
}

.summary-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 0.82rem;
}

.summary-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 650;
  color: var(--accent-fg);
}

.summary-text {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.55;
}

.summary-warning {
  margin: 6px 0 0;
  font-size: 0.8rem;
  color: var(--warning-fg);
}

.review-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.review-form-head {
  display: grid;
  grid-template-columns: 1fr 120px;
  gap: 10px;
}

.review-item {
  padding: 16px 0;
  border-top: 1px solid var(--border);
}

.review-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.review-meta-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}

.rating-chip {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--warning-soft);
  color: var(--warning-fg);
}

.inline-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.review-body {
  margin: 8px 0 0;
  color: var(--text-muted);
  font-size: 0.92rem;
  white-space: pre-line;
}

.comments-box {
  margin-top: 12px;
  padding: 12px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.88rem;
}

.comment-text {
  margin-left: 8px;
  color: var(--text-muted);
}

.comment-form {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  margin-top: 4px;
}

.section {
  margin-top: 28px;
}

.section h2 {
  margin: 0 0 14px;
  font-size: 1.12rem;
  font-weight: 700;
}

.reason {
  margin: 6px 2px 0;
  font-size: 12px;
  color: var(--accent-fg);
  font-weight: 500;
}
</style>
