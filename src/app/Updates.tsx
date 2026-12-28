"use client";

import Link from "next/link";
import { track } from "@/lib/analytics";
import { useLanguage } from "./Language";
import { releases } from "@/lib/releases";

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
