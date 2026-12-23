# SkillCord Frontend 작업 로그

> `SkillCord_Frontend` (Vue 3 + TypeScript + Vite) 저장소 작업 기록입니다.

---

## 2026-12-21 (월) — 실테스트 UX 개선 · 오타 수정 · `is_public` 공개 전환 UI (`dev`)

- `MyBotView.vue`: `Discord Bot Token ⓘ` 토큰 발급 안내 카드, `봇 설정 저장 (연결 안 함)` vs `▶ 봇 연결(실행)` 구분, `last_error` 발생 시각 표시, 서버 종료 시 오프라인 안내, `⚡ Discord에서 실행` 오타 수정
- `AgentBuilderView.vue` · `SkillDetailView.vue`: AI 초안 **비공개(내 봇 전용) 저장** / **검증 후 마켓 공개** 분리 및 비공개 Skill 상세 페이지 **마켓 공개 전환** 버튼 추가
- **검증**: `npm.cmd --prefix frontend run build` (`vue-tsc --noEmit && vite build`, 139 modules, `1.41s`) 통과

---

## 2026-12-20 (일) — 백엔드 신규 AI API 5종 연동 · 실시간 Discord 봇 제어 패널 구축 (`dev`)

### 3. 실시간 Discord 봇 제어 · 명령어 설정 · 웹 실실행 패널 (`MyBotView.vue`)
- `src/types/api.ts` · `src/api/endpoints.ts` · `src/stores/bot.ts`: `BotRuntimeStatus`, `BotExecutionLog`, `effective_command_name`, `startBot`/`stopBot`/`syncCommands`/`executeSkill`/`fetchLogs` 추가
- `MyBotView.vue`:
  - `▶ 봇 연결(실행)`, `■ 봇 중지`, `↻ 명령어 동기화` 및 온라인 상태·연결된 서버·동기화된 `/명령어` 목록 표시
  - 장착 Skill별 명령어 별칭(`command_name`) 및 `custom_config`(`channel_id`, `role_name`, `user_id`) 인라인 편집
  - `⚡ Discord 실실행` 버튼(고위험 사전 확인 포함) + 단계별 실행 결과 및 최근 Discord/웹 실행 이력(`BotExecutionLog`) 표시
- **검증**: `npm.cmd --prefix frontend run build` (`vue-tsc --noEmit && vite build`, 139 modules, `3.73s`) 통과

### 1. API 계약 · Store 확장
- `src/types/api.ts` · `src/api/endpoints.ts`: `ReviewSummary`, `PublishCheckResponse`, `PatternSuggestion`, `BotInstallResponse`, `hubSearch`, `getReviewSummary`, `publishCheck` 추가 및 `installSkill`/`updateInstalledSkill` `custom_config` 지원 확장
- `src/stores/bot.ts` · `src/components/RecommendedNextPanel.vue`: Skill 장착 응답의 `recommended_next` 상태를 저장하고 상세/생성/추천 뷰에서 즉시 연관 Skill 3개를 추천하는 공용 패널 구현

### 2. 화면 연동 & UX 마감
- `SkillExploreView.vue`: **카탈로그·태그 필터** ↔ **AI 자연어 허브 검색**(`/api/recommendations/hub-search/`) 전환 탭 및 예시 칩 구현
- `SkillDetailView.vue`: 리뷰 목록 상단 **AI/규칙 기반 리뷰 요약 카드**(`/api/skills/<id>/review-summary/`) 및 장착 후 `<RecommendedNextPanel />` 연동
- `AgentBuilderView.vue`: 생성 `tags` 칩 표시, 반복 패턴 저장 제안(`pattern_suggestions`) 배너, **공개 전 검증**(`/api/skills/publish-check/`, `HARDCODED_ID` 안내 포함) 및 미저장 초안 마켓 저장 기능 추가
- `HomeView.vue` · `RecommendView.vue`: 홈 초기 로딩/실패 시 재시도 UX 추가, 추천 페이지 `<RecommendedNextPanel />` 연결
- **검증**: `npm.cmd --prefix frontend run build` (`vue-tsc --noEmit && vite build`, 139 modules) 통과 및 로컬 백엔드·프론트 프리뷰 서버 실연동 확인

---

## 2026-12-17 (목) — 프론트엔드 9개 뷰 전체 구현 · 공통 UI · 빌드 검증 (`feat/fe-pages-implementation`)

### 1. 구현 계획 문서화 & 공통 모듈
- `docs/frontend_implementation_plan.md` 작성 (구현 순서, API 매핑, 보안 UX 원칙)
- `src/utils/skillFormat.ts`: 820건 데이터의 `\n#태그` 분리 파서 및 날짜 포맷터 구현
- `src/utils/botInstall.ts`: 공용 내 봇 Skill 장착 헬퍼 (미로그인 리다이렉트, `high` 위험도 확인, 봇 미등록 안내)
- `src/assets/main.css` & `src/components/StepPipeline.vue`, `SkillCard.vue`, `Navbar.vue` 고도화

### 2. 9개 페이지 구현 완료
- `HomeView.vue`: 히어로, 로그인 시 내 봇 요약 · 개인화 추천, 카테고리 칩, 실행가능/인기 TOP 6
- `SkillExploreView.vue`: 키워드·한글 `#태그` 검색, 카테고리·위험도·실행가능 필터, 정렬, 페이지네이션
- `SkillDetailView.vue`: 원문/태그/출처/작성자 링크, `StepPipeline`, 좋아요/북마크/장착, **리뷰 수정·삭제·좋아요**, **댓글 CRUD**, **유사 Skill 추천**
- `MyBotView.vue`: 내 봇 설정(Write-Only 토큰 마스킹)/삭제, 장착 Skill 보드, **Dry-Run 시뮬레이션 모달**
- `AgentBuilderView.vue`: 예시 프롬프트, `similar_skills`("비슷한 Skill이 이미 있어요"), 파이프라인 시각화 + JSON 토글, 즉시 장착, `429`/`error_code` 안내
- `RecommendView.vue`: 문답 기반 추천(카테고리 다중 선택 칩) + 개인화 추천 2탭, 원클릭 장착
- `ProfileView.vue`: 팔로우 토글, 본인 프로필 수정(`nickname`, `bio`, `preferred_tags`), 제작 Skill 목록
- `LogInView.vue` · `SignUpView.vue`: 관심 분야(`preferred_tags`) 선택 가입, 상호 전환 링크, `redirect` 복귀
- 검증: `npm.cmd run build` (`vue-tsc --noEmit && vite build`) **136 modules 통과**

### 3. `dev` 머지 후 실제 서버 · 브라우저 통합 E2E 테스트
- `backend` (`d9ad17e`) · `frontend` (`182bd25`) `dev` 브랜치 머지 및 `origin/dev` Push
- 백엔드 통합 테스트 `manage.py test` (13/13) + `pytest` (38/38) 재검증 통과
- **실제 Django + Vite 서버 연동 브라우저 테스트 통과** (HTTP 4xx/5xx 에러 0건):
  - `/` 홈(카테고리 5종, 실행가능/인기 Skill), `/skills` 820건 탐색 및 `"강퇴"` 검색(6건), `/skills/134` 상세/단계/리뷰 확인
  - `/recommend` 문답 추천(고위험 제외 6건), `/signup` 회원가입(`preferred_tags` 연동) 및 개인화 추천 확인
  - `/my-bot` `Fernet` 토큰 등록 및 마스킹(`MTIz...****EN99`) 확인
  - `/agent/create` AI 생성 및 `similar_skills` 표시 → 고위험 확인 모달 후 내 봇 장착 → `/my-bot` Dry-Run 시뮬레이션 모달 확인
- UI 미세 보완: `AgentBuilderView.vue` 유사 Skill 행 `"보기"` 버튼 줄바꿈 방지(`white-space: nowrap; flex-shrink: 0`) 적용 후 재빌드 통과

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
