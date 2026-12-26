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
      { feature: "glossary", href: "/guide", title: "무선통신 용어집 확장", detail: "약어와 Q 부호 등 40개를 추가해 총 72개 용어를 검색할 수 있어요." },
      { feature: "abbreviation_practice", href: "/practice#abbreviations", title: "약어 랜덤 연습", detail: "무작위로 뽑은 약어 10개를 모스부호로 입력하고 오답을 다시 풀어보세요." },
      { feature: "morse_converter", href: "/lesson#converter", title: "모스부호 변환기", detail: "영문과 숫자를 모스부호로 바꾸거나 신호를 해독할 수 있어요." },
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
      {t("업데이트")} <span>{releases[0].version}</span>
    </button>
    <Dialog ref={dialog} className="feedback updates" barClassName="feedback-title"
      title={t("업데이트 내역")} titleId="updates-title" aria-labelledby="updates-title"
      closeLabel={t("닫기")} onCloseClick={close}>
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
        <p>{t("원하는 기능이나 개선할 점을 이메일로 알려주세요. 보내주신 의견을 앞으로의 업데이트에 적극 반영하겠습니다.")}</p>
        <a href={`mailto:${contact}`} onClick={() => track("updates_contact_click", { release_version: releases[0].version })}>{contact}</a>
      </div>
    </Dialog>
  </>;
}
