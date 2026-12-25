# Morse Coin

모스 부호 학습과 익명 채팅을 위한 Next.js App Router 프로젝트입니다.
현재 첫 화면에서 Web Audio API로 점과 선의 길이를 비교할 수 있습니다.

## 로컬 실행

Node.js 22와 pnpm 10.34.3을 사용합니다.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[로컬 첫 화면](http://localhost:3000)은 환경 변수 없이 실행됩니다.
검증은 `pnpm lint`, `pnpm type-check`, `pnpm build` 순으로 실행합니다.

## Supabase 연결 준비

채팅 개발 시 `.env.example`을 `.env.local`로 복사하고 프로젝트 URL과
publishable key를 입력한 뒤 개발 서버를 다시 시작합니다.
브라우저에서는 `src/lib/supabase.ts`의 `getSupabaseBrowserClient()`를 사용합니다.
Vercel에도 동일한 환경 변수 두 개를 등록합니다.

## 다음 작업

- React Three Fiber와 Drei로 3D 동전과 문자별 선택 영역 구현
- Zustand로 학습 진행 상태와 모스 키보드 입력 관리
- Supabase 익명 로그인, PostgreSQL 매칭 및 방별 접근 정책, Realtime 채팅 구현
