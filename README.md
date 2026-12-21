# SkillCord Frontend (Vue 3 + TypeScript + Vite)

> **SkillCord v2** 프론트엔드 저장소입니다. (`backend/`와 별도의 Git Remote 저장소로 독립 관리됩니다.)  
> 사용자가 로그인해 내 Discord 봇을 연결·시각화하고, 500+ Skill 카탈로그 탐색, AI Skill 동적 생성, 커뮤니티 평가(리뷰/별점/댓글/좋아요/팔로우), 맞춤 추천을 이용할 수 있는 SPA입니다.

---

## 1. 기술 스택

- **Core**: Vue 3 (`<script setup lang="ts">`), TypeScript, Vite 6
- **Routing & State**: Vue Router 4 (Navigation Guard), Pinia + `pinia-plugin-persistedstate`
- **HTTP Client**: Axios (JWT 자동 첨부 + 401 응답 시 Refresh Token 자동 재발급 인터셉터)

---

## 2. 폴더 및 파일 구조

```text
frontend/
├── .env.example                 # VITE_API_URL 템플릿
├── .env.local                   # 로컬 개발용 API 주소 (커밋 금지)
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json                # TypeScript 프로젝트 참조 설정
├── tsconfig.app.json            # 앱 소스 TS 설정 (@/* 경로 별칭 포함)
├── tsconfig.node.json           # vite.config.ts용 TS 설정
├── vite.config.ts
└── src/
    ├── App.vue                  # 공통 레이아웃 쉘 (Navbar + RouterView)
    ├── main.ts                  # Vue, Pinia(persistedstate), Router 초기화
    ├── env.d.ts                 # Vite 환경변수 타입 선언
    │
    ├── api/
    │   ├── client.ts            # Axios 인스턴스, JWT 요청/응답(Refresh) 인터셉터
    │   └── endpoints.ts         # 도메인별 Typed API 함수 (authApi, skillApi, botApi, ...)
    │
    ├── types/
    │   └── api.ts               # 백엔드 DRF Serializer와 1:1 매핑되는 TS 인터페이스
    │
    ├── stores/
    │   ├── auth.ts              # JWT Access/Refresh, 로그인/회원가입/로그아웃, 내 정보
    │   └── bot.ts               # 내 봇 정보, 장착된 Skill 목록 CRUD/토글
    │
    ├── router/
    │   └── index.ts             # 9개 라우트 및 requiresAuth / guestOnly 가드
    │
    ├── components/
    │   ├── Navbar.vue               # 상단 네비게이션 바
    │   ├── SkillCard.vue            # Skill 목록 카드 컴포넌트
    │   ├── RiskBadge.vue            # 위험도(low/medium/high) 배지
    │   ├── StepPipeline.vue         # 선언형 steps 파이프라인 시각화
    │   └── RecommendedNextPanel.vue # 장착 직후 연관 Skill 추천 패널
    │
    └── views/
        ├── HomeView.vue         # / — 메인 & 개인화/인기 추천
        ├── SkillExploreView.vue # /skills — 500+ Skill 검색·카테고리·정렬 필터
        ├── SkillDetailView.vue  # /skills/:id — Steps 파이프라인, 내 봇 장착, 리뷰/댓글
        ├── MyBotView.vue        # /my-bot — 내 봇 토큰 관리 & 장착 Skill 시각화 보드
        ├── AgentBuilderView.vue # /agent/create — 자연어 AI Skill 생성기
        ├── RecommendView.vue    # /recommend — 문답 기반 Skill 추천
        ├── ProfileView.vue      # /profile/:username — 프로필 · 팔로우 토글
        ├── LogInView.vue        # /login — JWT 로그인
        └── SignUpView.vue       # /signup — 회원가입
```

---

## 3. 설치 및 실행 방법

### 1) 환경변수 설정
`.env.local`(또는 `.env`) 파일에 백엔드 서버 주소를 지정합니다.

```env
VITE_API_URL=http://127.0.0.1:8000
```

> ⚠️ **보안 주의**: `VITE_` 접두사 변수는 브라우저 빌드 번들에 포함되므로 `OPENAI_API_KEY`, `DISCORD_BOT_TOKEN` 등 비밀 키는 절대 프론트엔드에 넣지 마세요.

### 2) 패키지 설치 및 개발 서버 실행
*(Windows PowerShell 실행 정책 환경에서는 `npm.cmd` 사용을 권장합니다.)*

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

### 3) 타입 검사 및 프로덕션 빌드
```powershell
npm.cmd run type-check
npm.cmd run build
```

---

## 4. 페이지 라우팅 & 접근 권한

| 경로 | 뷰 | 접근 권한 | 주요 기능 |
|---|---|---|---|
| `/` | `HomeView.vue` | 전체 | 인기 Skill, 로그인 시 개인화 추천 Skill 노출 |
| `/skills` | `SkillExploreView.vue` | 전체 | 820건 카탈로그·한글 `#태그` 필터 및 **AI 자연어 허브 검색** |
| `/skills/:id` | `SkillDetailView.vue` | 전체 / 로그인 | `steps` 파이프라인, **AI/규칙 리뷰 요약**, 좋아요/북마크, **내 봇 장착**, 리뷰·댓글, 유사 추천 |
| `/my-bot` | `MyBotView.vue` | **로그인 필수** | 봇 등록(토큰 Write-Only·`ⓘ` 안내), **실시간 Discord 연결/중지·명령 동기화**, 설정/**Discord에서 실행**, Dry-Run, 실행 이력 |
| `/agent/create` | `AgentBuilderView.vue` | **로그인 필수** | 자연어 AI Skill 생성·1회 재생성, 유사 Skill 비교, **반복 패턴 제안**, **공개 전 검증** 및 저장 |
| `/recommend` | `RecommendView.vue` | 전체 | 서버 목적/규모/고위험 제외 조건 기반 문답 추천 |
| `/profile/:username` | `ProfileView.vue` | 전체 / 로그인 | 유저 프로필 조회 및 팔로우 토글 |
| `/login`, `/signup` | `LogInView.vue`, `SignUpView.vue` | **비로그인 전용** | JWT 로그인 및 회원가입 (로그인 상태에서 접근 시 `/` 이동) |

---

## 5. 프론트엔드 보안 & 개발 가이드

- **XSS 방어**: 사용자 입력(Skill 설명, 리뷰, 댓글)은 Vue 기본 보간(`{{ }}`)만 사용하며 `v-html` 사용을 금지합니다.
- **고위험 Skill 장착 경고**: `risk_level === 'high'`인 Skill을 내 봇에 추가할 때 사용자 확인 모달(`window.confirm` 또는 커스텀 모달)을 거칩니다.
- **API 타입 계약 유지**: 백엔드 Serializer 스키마가 변경되면 반드시 `src/types/api.ts`와 `src/api/endpoints.ts`를 함께 갱신한 뒤 `npm.cmd run type-check`로 검증합니다.

---

## 6. Git 협업 규칙 (브랜치 & 커밋 컨벤션)

### 브랜치 전략
- `master`: 안정/제출용 브랜치 (**직접 push 금지**)
- `dev`: 통합 개발 브랜치 (**직접 push 금지**, MR/PR로 병합)
- 작업 브랜치 네이밍: `<type>/<영역>-<작업내용>`
  - 예시: `feat/fe-skill-explore`, `feat/fe-my-bot-board`, `fix/fe-jwt-refresh`, `docs/frontend-readme`
- 병합 방식: 작업 브랜치 → `dev` (**Squash and merge**), `dev` → `master` (**Merge commit**)

### 커밋 컨벤션
`<type>: <한국어 한 줄 요약>` *(50자 이내, 마침표 생략)*
- `feat`: 새로운 화면/기능 (`feat: 내 봇 장착 Skill 시각화 보드 구현`)
- `fix`: 버그 수정 (`fix: 토큰 재발급 실패 시 로그인 페이지 이동 처리`)
- `style`: UI 스타일링/레이아웃 (`style: SkillCard 반응형 그리드 레이아웃 개선`)
- `refactor`: 코드 리팩토링 (`refactor: API 에러 처리 공통 유틸 분리`)
- `docs`: 문서 수정 (`docs: 프론트엔드 README 작성`)
- `chore`: 패키지·설정 (`chore: TypeScript 및 vue-tsc 빌드 스크립트 추가`)

### 충돌 방지 절대 규칙
1. **공통 파일(`package.json`, `tsconfig*.json`, `src/types/api.ts`, `src/router/index.ts`)** 수정 시 단독 PR/MR 또는 팀원과 사전 공유 후 반영합니다.
2. **`node_modules/`, `dist/`, `.env`, `.env.local`** 은 절대 커밋하지 않습니다.

---

## 7. 트러블슈팅 & 회고

- **추천 IDE**: VS Code + [Vue - Official (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.volar)
- **트러블슈팅 기록**:
  1. **Windows PowerShell `npm.ps1` 실행 정책 차단**: `npm.cmd` 호출 기준으로 개발/빌드 스크립트 가이드를 통일해 환경 차이를 해소했습니다.
  2. **820건 실데이터 태그 파싱**: `description` 본문과 `\n#태그` 라인을 분리하는 `parseSkillDescription` 유틸(`src/utils/skillFormat.ts`)을 분리해 카드/상세/유사 목록에서 일관되게 표시했습니다.
  3. **장착 후 즉시 연관 추천 연결**: 공용 Store(`useBotStore.recommendedNext`)와 `<RecommendedNextPanel />` 컴포넌트로 중복 없이 상세·추천·AI 생성 화면에 즉시 추천을 노출했습니다.
- **회고 요약**: 백엔드 DRF 시리얼라이저와 `src/types/api.ts`를 1:1로 먼저 맞춘 덕분에 `vue-tsc --noEmit` 단계에서 API 필드 불일치를 사전에 모두 잡을 수 있었습니다. *(최종 GitLab `12-pjt` 제출 시 팀원별 회고 문단과 커밋 캡처를 추가해 주세요.)*
