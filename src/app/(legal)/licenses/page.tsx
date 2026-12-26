import { Legal, type Section } from "../Legal";

export const metadata = { title: "라이선스 | Morse Coin" };

const sections:Section[] = [
  [
    ["글꼴","Fonts","フォント","字体"],
    ["Paperlogy © 2024 PT& · Space Grotesk · IBM Plex Mono — SIL Open Font License 1.1","Paperlogy © 2024 PT& · Space Grotesk · IBM Plex Mono — SIL Open Font License 1.1","Paperlogy © 2024 PT& · Space Grotesk · IBM Plex Mono — SIL Open Font License 1.1","Paperlogy © 2024 PT& · Space Grotesk · IBM Plex Mono — SIL Open Font License 1.1"],
  ],
  [
    ["소프트웨어","Software","ソフトウェア","软件"],
    ["Next.js · React · React DOM · Three.js · React Three Fiber · Drei · Zustand · Supabase JS · Sentry · Flag Icons · Zod — MIT","Next.js · React · React DOM · Three.js · React Three Fiber · Drei · Zustand · Supabase JS · Sentry · Flag Icons · Zod — MIT","Next.js · React · React DOM · Three.js · React Three Fiber · Drei · Zustand · Supabase JS · Sentry · Flag Icons · Zod — MIT","Next.js · React · React DOM · Three.js · React Three Fiber · Drei · Zustand · Supabase JS · Sentry · Flag Icons · Zod — MIT"],
  ],
  [
    ["추가 라이브러리","Additional libraries","その他のライブラリ","其他依赖库"],
    ["AI SDK · Google Auth Library — Apache 2.0","AI SDK · Google Auth Library — Apache 2.0","AI SDK · Google Auth Library — Apache 2.0","AI SDK · Google Auth Library — Apache 2.0"],
  ],
];

export default function Page() {
  return <Legal title="라이선스" sections={sections}/>;
}
