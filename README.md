# Morse Coin

모스 부호 학습과 익명 채팅을 위한 Next.js App Router 프로젝트입니다.
3D 동전이나 문자표에서 A–Z를 누르면 Web Audio API로 모스 부호를 재생합니다.
점은 E, 선은 T로 들어볼 수 있습니다. 드래그하면 동전이 기울고 두 번 클릭하면 정면으로 돌아옵니다.

## 로컬 실행

Node.js 22와 pnpm 10.34.3을 사용합니다.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[로컬 첫 화면](http://localhost:3000)은 환경 변수 없이 실행됩니다.
검증은 `pnpm test`, `pnpm lint`, `pnpm type-check`, `pnpm build` 순으로 실행합니다.

## 모스 받아쓰기

[레슨](http://localhost:3000/lesson)에서 K와 M으로 시작해 40단계까지 한 문자씩 추가합니다.
문자를 눌러 소리를 익힌 뒤 연습을 시작하고 들리는 순서대로 입력합니다.
채점할 때 대소문자와 공백은 무시하며 누락, 추가, 치환을 각각 오류 한 개로 계산합니다.
정확도 90% 이상이면 다음 레슨을 추천합니다. 레슨은 자유롭게 선택할 수 있습니다.

CW 설정에서 문자 속도와 실효 속도, 음높이, 음량, 그룹 간격과 문제 분량을 조절합니다.
CW 설정은 기기에 저장됩니다. 현재 레슨과 최근 50회 기록은 비회원은 브라우저에, 회원은 계정에 저장됩니다. 화면에는 최근 5회가 표시됩니다.

## 회원가입과 동전 완성

로그인 메뉴에서 아이디, 비밀번호, 닉네임, 나라로 가입합니다. 아이디는 대소문자를 구분하지 않습니다.
Supabase Auth 내부 식별자에는 아이디와 예약 도메인 `morse-coin.invalid`를 사용합니다.
실제 이메일을 수집하지 않아 이메일을 통한 비밀번호 재설정은 지원하지 않습니다.
가입 시 현재 익명 계정의 대결 점수를 유지하고 이 브라우저의 레슨 기록과 동전 진도를 가져옵니다.
기존 계정으로 로그인하면 해당 계정의 기록을 사용합니다.

레슨 채점에서 정답률이 80% 이상일 때만 해당 레슨에서 맞힌 알파벳이 동전에 추가됩니다.
개인 학습 진도는 클라이언트에서 기록하며 대결 순위에는 영향을 주지 않습니다.

## 모스 부호 입력 연습

[입력 연습](http://localhost:3000/practice)에서는 무작위 알파벳 10개 또는 학습한 문자 중 최대 10개를 연습합니다.
힌트와 신호음으로 부호를 익히고, 채점 후 틀린 문자만 다시 연습할 수 있습니다.
점과 선은 화면 버튼 또는 키보드의 `.`와 `-`로 입력합니다.
`Backspace`로 지우고 `Enter`로 제출합니다. 대결에서도 같은 키를 쓸 수 있습니다.

## 랜덤 채팅

[랜덤 채팅](http://localhost:3000/chat)에서 대화 상대 찾기를 누릅니다. 대결과 별도로 매칭됩니다.
새 대화에 참여하는 회원은 가입 시 선택한 나라의 국기와 닉네임이 상대에게 표시됩니다. 비회원은 익명으로 표시됩니다.
대결과 누적 순위에도 회원의 닉네임 옆에 같은 국기를 표시하며 화면 언어와는 무관합니다.
점과 선으로 한 글자를 만든 뒤 `Space`로 확정합니다. 한 번 더 누르면 단어를 띄웁니다.
마지막 글자는 확정하지 않고 바로 전송할 수 있습니다. 메시지 옆 재생 버튼으로 다시 듣고 해독 표시를 켜거나 끌 수 있습니다.

한 메시지는 최대 40자이며 방에는 최근 30개 메시지만 남습니다. 대화 종료 시 방을 삭제합니다.
연결이 끊긴 지 30초가 지난 방은 다음 방 상태 조회나 신규 매칭 때 정리됩니다.

## 1:1 모스 대결

1. 일반 창과 시크릿 창에서 [대결 화면](http://localhost:3000/duel)을 엽니다.
2. 서로 다른 닉네임으로 같은 난이도를 선택해 매칭을 시작합니다. 같은 브라우저 프로필의 탭은 한 세션을 공유합니다.
3. 하에서는 알파벳 하나를, 중에서는 영어 단어를 한 글자씩 제출합니다. 중에서는 양쪽에 정오가 표시되고 틀린 글자부터 재시도합니다. 상에서는 상식 퀴즈의 영어 답을 글자마다 Space로 확정한 뒤 Enter로 제출합니다. 단어 문제는 전체 단어를 완성해야 득점합니다. 서버에서 먼저 처리된 정답에 1점이 주어지며 3점 선승입니다.

환경 변수 없이 `pnpm dev`를 실행하면 PGlite 메모리 DB에서 대결을 진행합니다.
서버를 재시작하면 기록이 사라집니다. 로컬 API는 개발 모드에서만 열립니다.
매칭과 채점 테스트는 같은 SQL을 별도의 메모리 DB에서 실행합니다.

## Supabase 연결과 배포

1. Supabase 프로젝트에서 익명 로그인과 Email 로그인을 켭니다. SQL Editor에서
   [대결](supabase/migrations/001_duel.sql), [회원](supabase/migrations/002_accounts.sql), [채팅](supabase/migrations/003_chat.sql), [국기 표시](supabase/migrations/004_player_flags.sql), [대결 난이도](supabase/migrations/005_duel_difficulty.sql), [사용자 의견](supabase/migrations/006_feedback.sql), [레슨 활동](supabase/migrations/007_lesson_activity.sql), [대결 채팅 차단](supabase/migrations/008_duel_answers_only.sql), [가이드 의견 접수](supabase/migrations/009_guide_feedback.sql) 순서로 미적용 파일만 한 번 실행합니다.
2. `.env.example`을 `.env.local`로 복사하고 프로젝트 URL과 publishable key를 입력합니다.
   가입용 서버 키는 `SUPABASE_SECRET_KEY`에만 설정합니다. 이 키에 `NEXT_PUBLIC_`을 붙이지 마세요.
3. 개발 서버를 다시 시작합니다. Vercel에서는 빌드 전에 같은 환경 변수를 설정합니다.

익명 세션 ID에 누적 점수가 연결됩니다. 닉네임은 표시용이며 세션을 삭제하면 닉네임으로 점수를 복구할 수 없습니다.
서버는 방 단위로 잠금을 걸어 중복 득점을 막습니다. Realtime은 변경만 알리고 실제 상태는 RPC로 조회합니다.
25초간 응답이 없는 참가자가 있으면 다음 상태 조회 때 대결이 종료됩니다.
공개 운영 전에는 익명 가입 남용 방지와 오래된 방 및 채팅 데이터의 정리 주기를 설정하세요.

## 문의와 사용자 의견

하단 문의 메일은 사용자의 메일 앱에서 morsecoin.contact@gmail.com으로 보내는 새 편지를 엽니다.
의견 남기기는 Supabase 연결과 익명 로그인이 필요합니다. 메일로 자동 발송되지는 않습니다.

Supabase Table Editor에서 `public.feedback`를 열고 `created_at` 내림차순으로 정렬합니다.
`issue`는 불편 사항, `suggestion`은 개선 제안입니다. 확인 후 `reviewed`를 체크하면 미확인 건만 필터링할 수 있습니다.
의견에는 계정이나 연락처를 저장하지 않습니다. 제출 간격 제한을 위해 계정별 마지막 접수 시각은 별도 테이블에 기록합니다.

## 레슨 활동

기기 현지 날짜를 기준으로 채점할 때마다 정답률과 무관하게 한 번씩 집계합니다.
최근 18주를 표시하며 1~10회, 11~30회, 31~50회, 51회 이상 순서로 색이 진해집니다.
날짜가 없는 기존 기록은 집계에서 제외합니다. 회원 기록을 위해 배포 전에 007을 적용하세요.

## 무선통신 가이드

`/guide`에서 교신 약어·Q 부호·무선 기술 용어를 검색하고 모스부호를 들을 수 있습니다.
국가별 개인 아마추어국 입문 절차와 역사 연표의 원문 링크는 `src/app/guide/data.ts`에서 관리합니다.

## 관리자 대시보드

`/admin`에서 관리자 키를 입력합니다. 키는 열려 있는 화면의 메모리에만 유지되며 잠금 버튼 또는 새로고침으로 지워집니다. 운영에서는 HTTPS를 사용하세요. 키를 교체하면 이전 키로는 다음 요청부터 접근할 수 없습니다.

1. 서버 환경 변수 `ADMIN_DASHBOARD_KEY`에 무작위 32바이트 이상의 키를 설정합니다. 로컬은 `.env.local`, 운영은 Vercel Production에 설정하고 재배포합니다. 관리자용 환경 변수에는 `NEXT_PUBLIC_` 접두사를 붙이지 마세요.
2. 기존 Supabase URL과 서버 키로 리소스 지표 및 피드백을 조회합니다. 방과 회원 집계는 010까지 적용한 뒤 Supabase SQL Editor에서 `supabase/migrations/011_admin_dashboard.sql`을 한 번 실행합니다. 서비스 역할만 집계 함수를 실행할 수 있습니다.
3. `UPTIMEROBOT_API_KEY`에는 가급적 읽기 전용 키를 사용합니다. 현재 운영 홈과 헬스 체크 모니터의 5분 검사 결과를 사용합니다.
4. Google Cloud에서 Google Analytics Data API를 활성화하고 GA4 속성에 서비스 계정 이메일을 뷰어로 추가합니다. `GA4_PROPERTY_ID`는 숫자로 된 속성 ID입니다. 스트림 ID와 측정 ID는 사용할 수 없습니다. `GA4_SERVICE_ACCOUNT_JSON`에 서비스 계정 JSON 전체를 한 줄로 설정합니다. 로컬 dotenv에서는 바깥쪽에 작은따옴표를 씁니다.
5. 개인 Sentry 프로젝트의 미해결 운영 오류를 보려면 해당 프로젝트에 접근 가능한 읽기 전용 `SENTRY_READ_TOKEN`을 설정합니다. DSN은 수집 전용입니다.

화면을 보고 있을 때 30초마다 새로 조회합니다. CPU와 DB 초당 트랜잭션은 연속 두 표본의 차이로 계산합니다. DB 그래프는 화면을 연 이후 최장 1시간만 보관합니다. 메모리는 전체에서 사용 가능 메모리를 뺀 비율입니다. GA4 활성 사용자는 최근 30분, 페이지 조회는 GA4 처리 지연이 있을 수 있습니다. 대기·진행 수는 최근 상태 갱신을 기준으로 집계합니다. 피드백 확인 상태 변경은 실제 운영 DB에 반영됩니다.

## 운영 모니터링과 요청 제한

1. 앱 배포 전에 Supabase SQL Editor에서 기존 001~009 적용 후 `supabase/migrations/010_request_limits.sql`을 한 번 실행합니다. 가입 요청을 검사하는 RPC가 없으면 가입 API가 503을 반환합니다.
2. Vercel Production에 `NEXT_PUBLIC_SENTRY_DSN`을 설정합니다. 소스맵을 업로드하려면 빌드 환경에만 `SENTRY_AUTH_TOKEN`을 설정합니다. 토큰은 저장소에 커밋하지 않습니다.
3. 배포 후 `/api/health`의 HTTP 200과 실제 가입, 매칭, 채팅을 확인합니다. 헬스 체크는 DB 연결만 확인하며 개별 RPC의 정상 동작까지 검증하지 않습니다.

가입은 인증된 익명 사용자별 10분에 5회, 대결과 채팅 매칭은 각각 1분에 10회, 메시지 전송은 1분에 60회까지 시도할 수 있습니다. 로그인은 Supabase Auth에서 처리합니다. 이 제한은 IP 단위가 아니며 여러 사용자에 걸친 트래픽은 별도로 모니터링해야 합니다.

탭이 숨겨지면 주기 조회를 멈추고 복귀할 때 상태를 다시 읽습니다. 기존 서버 만료 시간(대결 25초, 채팅 30초)을 넘기면 상대방의 상태 조회로 연결이 종료될 수 있습니다.

## GA4 운영 통계

Vercel Production에 `NEXT_PUBLIC_GA_ID`를 설정하고 재배포합니다. 시스템 변수 `VERCEL_ENV`가 production인 운영 빌드에서만 태그를 로드합니다. 개발 서버, 로컬호스트와 Preview는 제외합니다.

- 운영자 브라우저에서 배포 후 https://morse-coin.vercel.app/analytics-off 를 직접 여세요. 해당 출처의 로컬 저장소에 제외 설정이 남습니다. 기기, 브라우저 프로필, 도메인별로 설정합니다. 같은 주소에서 해제할 수 있습니다. 이미 수집된 기록은 유지됩니다.
- GA4 관리 → 데이터 스트림 → 웹 → 향상된 측정에서 페이지 조회와 방문 기록 변경 감지를 켜세요. 페이지 조회는 Google 태그가 담당합니다. GTM 등에서 같은 측정 ID로 페이지 조회를 한 번 더 전송하지 마세요.
- 보고서 → 페이지 및 화면에서 페이지 경로별 조회수, 활성 사용자, 참여 시간을 확인합니다. 탐색에서 페이지 경로와 이벤트 이름을 행에 넣고 이벤트 수와 총 사용자 수를 비교합니다. DAU·WAU·MAU는 각각 최근 1·7·30일 활성 사용자이며 유지율은 첫 방문 코호트별로 확인합니다.

| 기능 | 이벤트 |
| --- | --- |
| 홈 및 기록 | coin_click, coin_download |
| 레슨 | lesson_start, lesson_replay, lesson_submit, cw_settings_open |
| 입력 연습 | practice_start, practice_hint, practice_complete |
| 대결 | duel_start, duel_match, duel_cancel, duel_complete |
| 채팅 | chat_start, chat_match, chat_cancel, chat_preview, chat_send, chat_play |
| 가이드 | guide_section, guide_country, guide_search, guide_listen |
| 계정 및 문의 | sign_up, login, contact_click, feedback_submit |

GA4 관리 → 맞춤 정의에서 아래 매개변수를 이벤트 범위로 등록하면 탐색에 사용할 수 있습니다.

- 측정기준은 page_group, control, letter, lesson_level, wpm, practice_mode, difficulty, outcome, guide_section, guide_region, feedback_type 입니다.
- 측정항목은 accuracy (표준 단위, 0~100) 입니다. 평균 정답률은 해당 이벤트만 필터링하고 accuracy 합계를 이벤트 수로 나눕니다.
- 매칭 성공률은 같은 기간의 duel_match 수 / duel_start 수, chat_match 수 / chat_start 수입니다. 시작은 서버가 수락한 요청이며 즉시 매칭도 포함합니다. 성공은 참가자별로 집계합니다. 새로고침으로 복원한 진행 중인 방은 다시 세지 않습니다. 기간 경계나 페이지 이탈에 따라 비율에 차이가 생길 수 있습니다.
- 사용자당 채점 횟수는 lesson_submit 이벤트 수를 해당 이벤트의 총 사용자 수로 나눈 값입니다. 맞춤 이벤트에는 닉네임, 계정 ID, 채팅 내용, 입력한 답안, 검색어, 의견 본문을 넣지 않습니다.
