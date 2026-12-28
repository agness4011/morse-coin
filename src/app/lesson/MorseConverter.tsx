"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLanguage } from "@/app/Language";
import { Button, Row } from "@/components/ui";
import { encode, decode } from "@/lib/morseText";

function ConverterField({ label, value, example, onEdit }: {
  label: string;
  value: string;
  example: string;
  onEdit: (value: string) => void;
}) {
  const { t } = useLanguage();
  const input = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const [feedback, setFeedback] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(t("converter.copied"));
    } catch {
      input.current?.select();
      setFeedback(t("converter.manual"));
    }
  }

  return (
    <div>
      <Row className="line">
        <label htmlFor={id}>{label}</label>
        <Button disabled={!value} onClick={copy}
          onBlur={() => setFeedback("")} aria-live="polite">
          {feedback || t("converter.copy")}
        </Button>
      </Row>
      <textarea id={id} ref={input} rows={3} spellCheck={false}
        placeholder={example} value={value} onChange={event => onEdit(event.target.value)} />
    </div>
  );
}

export default function MorseConverter() {
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function reveal() {
      if (location.hash === "#converter" && panel.current) {
        panel.current.open = true;
        panel.current.scrollIntoView({ block: "start" });
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [morse, setMorse] = useState("");

  return (
    <details id="converter" ref={panel} className="converter group mt-8">
      <summary className="flex cursor-pointer items-center justify-between py-4 text-xl">
        {t("converter.title")}
        <span aria-hidden="true" className="group-open:hidden">+</span>
        <span aria-hidden="true" className="hidden group-open:inline">−</span>
      </summary>
      <p className="mb-4 text-sm leading-relaxed">
        {t("converter.instructions")}
      </p>
      <ConverterField label={t("converter.text")} example="SOS 1" value={text}
        onEdit={value => { setText(value); setMorse(encode(value)); }} />
      <ConverterField label={t("converter.signal")} example="... --- ... / .----" value={morse}
        onEdit={value => { setMorse(value); setText(decode(value)); }} />
      <Row className="line">
        <span role="status" className="text-sm">
          {(text.includes("□") || morse.includes("□")) && t("converter.unknown")}
        </span>
        <Button className="shrink-0" disabled={!text && !morse}
          onClick={() => { setText(""); setMorse(""); }}>{t("pad.clear")}</Button>
      </Row>
    </details>
  );
}
