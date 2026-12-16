# SkillCord Frontend 구현 계획서

> 대상 저장소: `SkillCord_Frontend` (`Vue 3 + TypeScript + Vite`)  
> 작성일: 2026-12-17 | 브랜치: `feat/fe-pages-implementation`

---

## 1. 구현 목표 및 원칙

1. **12회차 명세서 필수요건 충족**: 5개 이상 페이지(총 9개 뷰 구현), 820건 실데이터 탐색·검색, 커뮤니티(리뷰·별점·댓글·좋아요·팔로우), 하이브리드 추천, 보안 UX 적용
2. **백엔드 API 계약 100% 일치**: `src/types/api.ts` · `src/api/endpoints.ts`와 Django DRF 응답 구조를 정확히 매핑
3. **보안 및 방어적 UX**:
   - `v-html` 사용 금지 (`{{ }}` 텍스트 바인딩만 사용)
   - `risk_level === 'high'` Skill 장착 시 확인 모달 강제
   - 봇 미등록 상태에서 장착 시도 시 `/my-bot` 안내
   - `429 Too Many Requests`(AI 생성 분당 5회 제한) 및 `401` 토큰 갱신 오류 친절한 안내

---

## 2. 단계별 구현 순서

### Step 1. 공통 기반 · 유틸리티 · 컴포넌트
- `src/utils/skillFormat.ts`: 820건 데이터의 `description` 마지막 줄 `\n#태그` 분리 파서(`parseSkillDescription`) 및 날짜/위험도 메타 포맷터
- `src/assets/main.css` + `src/App.vue`: 공통 디자인 토큰, 버튼/배지/카드/폼/모달 스타일
- `src/components/StepPipeline.vue`: 선언형 `steps` 파이프라인 시각화 공용 컴포넌트 (`SkillDetailView`, `AgentBuilderView`, `MyBotView` 재사용)
- `src/components/SkillCard.vue`, `src/components/Navbar.vue` 고도화

### Step 2. 핵심 마켓 & 커뮤니티 뷰 (3종)
1. **`HomeView.vue` (`/`)**: 히어로 배너, 로그인 시 내 봇 요약 + 개인화 추천(`GET /api/recommendations/personal/`), 카테고리 빠른 필터, 인기 TOP 6, 최신 AI 생성 Skill
2. **`SkillExploreView.vue` (`/skills`)**: 검색(`q`: 이름·설명·한글 태그), 카테고리·위험도·`is_executable` 필터, 정렬, **페이지네이션(`next`/`previous`/`count`)**, `#태그` 칩 표시
3. **`SkillDetailView.vue` (`/skills/:id`)**: 상세/출처 링크/작성자 링크, `StepPipeline`, 좋아요·북마크·내 봇 장착, **리뷰 작성·수정·삭제·좋아요**, **댓글 조회·작성·삭제**, **유사 Skill 추천(`GET /api/skills/{id}/similar/`)**

### Step 3. 봇 스튜디오 · AI 생성기 (2종)
4. **`MyBotView.vue` (`/my-bot`)**: 내 봇 등록/수정(Write-Only 토큰 마스킹)·삭제, 장착 Skill `ON/OFF` 토글 및 제거, **Dry-Run 시뮬레이션 모달**
5. **`AgentBuilderView.vue` (`/agent/create`)**: 자연어 프롬프트 + 예시 칩, 응답 `similar_skills`("비슷한 Skill이 이미 있어요") 카드, 생성된 `draft` 파이프라인 시각화(+ JSON 토글), 즉시 내 봇 장착, `429`/`error_code` 처리

### Step 4. 추천 · 프로필 · 인증 (4종)
6. **`RecommendView.vue` (`/recommend`)**: 문답 기반 추천(카테고리 선호 칩·목적·규모·고위험 제외) + 로그인 시 개인화 추천 탭 + 원클릭 장착
7. **`ProfileView.vue` (`/profile/:username`)**: 팔로워/팔로잉 + 팔로우 토글, 본인 프로필 수정(`nickname`, `bio`, `preferred_tags`), 제작한 Skill 목록(`author` 필터)
8. **`LogInView.vue` (`/login`) & `SignUpView.vue` (`/signup`)**: JWT 로그인/회원가입, 가입 시 `preferred_tags` 관심 카테고리 선택, `redirect` 복귀

### Step 5. 검증 및 문서화
- `npm.cmd run build` (`vue-tsc --noEmit && vite build`) 통과 확인
- Django 백엔드 API 실연동 점검 및 `docs/daily_work_log.md` / Notion 체크리스트 동기화
