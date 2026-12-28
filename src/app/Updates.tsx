"use client";

import Link from "next/link";
import { useRef } from "react";
import { Dialog } from "@/components/ui";
import { track } from "@/lib/analytics";
import { useLanguage } from "./Language";

const releases = [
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
  function follow(href: string, event: { preventDefault(): void }) {
    close();
    // Same-page Next.js navigation can update the hash without a hashchange event.
    if (href === "/practice#abbreviations") {
      const target = document.getElementById("abbreviations");
      if (target && !target.dispatchEvent(new Event("practice:abbreviations", { cancelable: true }))) {
        event.preventDefault();
      }
    }
    if (href === "/lesson#converter") {
      const converter = document.getElementById("converter");
      if (converter instanceof HTMLDetailsElement) converter.open = true;
    }
  }

  return <>
    <button type="button" className="updates-trigger" aria-haspopup="dialog"
      onClick={() => {
        if (!dialog.current || dialog.current.open) return;
        dialog.current.showModal();
        track("updates_open", { release_version: releases[0].version });
      }}>
      {t("updates.title")} <span>{releases[0].version}</span>
    </button>
    <Dialog ref={dialog} className="feedback updates" barClassName="feedback-title"
      title={t("updates.history")} titleId="updates-title" aria-labelledby="updates-title"
      closeLabel={t("auth.close")} onCloseClick={close}>
      {releases.map(({ version, changes }) => (
        <section key={version}>
          <h3>{version}</h3>
          {changes.map(({ feature, href, title, detail }) => (
            <Link key={href} href={href} prefetch={false}
              onClick={() => track("updates_feature_click", { release_version: version, feature_name: feature })}
              onNavigate={event => follow(href, event)}>
              <span>
                <strong>{t(title)}</strong>
                <span>{t(detail)}</span>
              </span>
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
        </section>
      ))}
      <div className="updates-contact">
        <p>{t("updates.contact")}</p>
        <a href={`mailto:${contact}`} onClick={() => track("updates_contact_click", { release_version: releases[0].version })}>{contact}</a>
      </div>
    </Dialog>
  </>;
}
