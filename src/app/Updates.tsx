"use client";

import Link from "next/link";
import { track } from "@/lib/analytics";
import { useLanguage } from "./Language";

const releases = [
  {
    version: "v1.1.0",
    changes: [
      { feature: "quick_match", href: "/duel", title: "updates.quickMatch", detail: "updates.quickMatchDetail" },
      { feature: "bot_match", href: "/chat", title: "updates.botMatch", detail: "updates.botMatchDetail" },
      { feature: "languages", href: "/#language", title: "updates.languages", detail: "updates.languagesDetail" },
      { feature: "station_guide", href: "/guide#stations", title: "updates.stations", detail: "updates.stationsDetail" },
    ],
  },
  {
    version: "v1.0.0",
    changes: [
      { feature: "glossary", href: "/guide", title: "updates.glossary", detail: "updates.glossaryDetail" },
      { feature: "abbreviation_practice", href: "/practice#abbreviations", title: "updates.abbreviations", detail: "updates.abbreviationsDetail" },
      { feature: "morse_converter", href: "/lesson#converter", title: "converter.title", detail: "updates.converterDetail" },
    ],
  },
] as const;

export const latestVersion = releases[0].version;

export function ReleaseList() {
  const { t } = useLanguage();
  return releases.map(({ version, changes }) => (
    <section key={version}>
      <h3>{version}</h3>
      {changes.map(({ feature, href, title, detail }) => (
        <Link key={href} href={href} prefetch={false}
          onClick={() => track("updates_feature_click", { release_version: version, feature_name: feature })}>
          <span>
            <strong>{t(title)}</strong>
            <span>{t(detail)}</span>
          </span>
          <span aria-hidden="true">↗</span>
        </Link>
      ))}
    </section>
  ));
}
