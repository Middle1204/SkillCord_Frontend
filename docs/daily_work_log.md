# SkillCord Frontend 작업 로그

> `SkillCord_Frontend` (Vue 3 + TypeScript + Vite) 저장소 작업 기록입니다.

---

## 2026-12-16 (수) — npm 환경 세팅 · 백엔드 API 계약 동기화 (`feat/fe-setup-api-integration`)

### 1. 개발 환경 & 브랜치 세팅
- `dev` 브랜치 기반 작업 브랜치 `feat/fe-setup-api-integration` 생성
- `npm.cmd install` (194 packages) 설치 및 `tsconfig.node.json` 독립 설정 수정 후 `vue-tsc --noEmit` · `vite build` 통과 확인
- `.env.local` (`VITE_API_URL=http://127.0.0.1:8000`) ↔ 백엔드 `CORS_ALLOWED_ORIGINS` 및 `.env`(`BOT_TOKEN_MASTER_KEY` 발급) 연동 환경 구성

### 2. API 타입 · 엔드포인트 동기화
- `src/types/api.ts`: `SkillSummary.tags`, `SimilarSkillSuggestion`, `GenerateSkillResponse.similar_skills` 반영
- `src/api/endpoints.ts`: `authApi.updateMe`, `botApi.deleteMyBot`, `skillApi.create/update/deleteSkill`, `communityApi.update/deleteReview`, `toggleReviewLike`, `deleteComment` 추가

---

## 2026-12-11 (금) — Vue 3 + TypeScript 스켈레톤 구축 (`master` 초기 Push `5596d67`)
- 기존 JS 샘플(`Article*`) 제거 후 TypeScript 전환 (`tsconfig*.json`, `vite.config.ts`)
- Axios JWT 자동 첨부/Refresh 인터셉터(`client.ts`), Pinia 스토어(`auth.ts`, `bot.ts`), 9개 뷰 스켈레톤 구성
