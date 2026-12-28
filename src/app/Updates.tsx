"use client";

import Link from "next/link";
import { useRef } from "react";
import { Dialog } from "@/components/ui";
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

export function Updates({ contact }: { contact: string }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  function follow(href: string) {
    close();
    if (href === "/guide#stations") document.getElementById("stations")?.click();
  }

  return <>
    <button type="button" className="updates-trigger" aria-haspopup="dialog"
      onClick={() => {
        if (!dialog.current || dialog.current.open) return;
        dialog.current.showModal();
        dialog.current.scrollTop = 0;
        track("updates_open", { release_version: releases[0].version });
      }}>
      {t("updates.title")} <span>{releases[0].version}</span>
    </button>
    <Dialog ref={dialog} className="feedback updates" barClassName="feedback-title"
      title={t("updates.title")} titleId="updates-title" aria-labelledby="updates-title"
      closeLabel={t("auth.close")} onCloseClick={close}>
      <ReleaseList latestOnly onFollow={follow}/>
      <Link className="updates-all" href="/updates" onNavigate={close}>{t("updates.all")} →</Link>
      <div className="updates-contact">
        <p>{t("updates.contact")}</p>
        <a href={`mailto:${contact}`} onClick={() => track("updates_contact_click", { release_version: releases[0].version })}>{contact}</a>
      </div>
    </Dialog>
  </>;
}

export function ReleaseList({ latestOnly = false, onFollow }: {
  latestOnly?: boolean;
  onFollow?: (href: string) => void;
}) {
  const { t } = useLanguage();
  return (latestOnly ? releases.slice(0,1) : releases).map(({ version, changes }) => (
    <section key={version}>
      <h3>{version}</h3>
      {changes.map(({ feature, href, title, detail }) => (
        <Link key={href} href={href} prefetch={false}
          onClick={() => track("updates_feature_click", { release_version: version, feature_name: feature })}
          onNavigate={() => onFollow?.(href)}>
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
