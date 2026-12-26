"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLanguage } from "@/app/Language";
import { Button, Row } from "@/components/ui";
import { codes } from "@/lib/cw";

const alphabet = new Map<string, string>(Object.entries({
  ...codes,
  "!": "-.-.--", "'": ".----.", '"': ".-..-.", "-": "-....-", ":": "---...",
  "(": "-.--.", ")": "-.--.-", "@": ".--.-.", "&": ".-...", "+": ".-.-.",
}));
const signals = new Map([...alphabet].map(([letter, code]) => [code, letter]));

function encode(value: string) {
  return value.trim().split(/\s+/).map(word =>
    Array.from(word, letter => alphabet.get(letter.toUpperCase()) ?? "□").join(" ")
  ).join(" / ");
}

function decode(value: string) {
  return value.replace(/[·•∙]/g, ".").replace(/[−–—ㅡ]/g, "-")
    .split(/\/|\s{3,}|[\r\n]/).map(word => word.trim()).filter(Boolean)
    .map(word => word.split(/\s+/).map(code => signals.get(code) ?? "□").join(""))
    .join(" ");
}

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
      setFeedback(t("복사했어요"));
    } catch {
      input.current?.select();
      setFeedback(t("직접 복사해 주세요."));
    }
  }

  return (
    <div>
      <Row className="line">
        <label htmlFor={id}>{label}</label>
        <Button disabled={!value} onClick={copy}
          onBlur={() => setFeedback("")} aria-live="polite">
          {feedback || t("내용 복사")}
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
        {t("모스부호 변환기")}
        <span aria-hidden="true" className="group-open:hidden">+</span>
        <span aria-hidden="true" className="hidden group-open:inline">−</span>
      </summary>
      <p className="mb-4 text-sm leading-relaxed">
        {t("어느 칸에 입력해도 변환됩니다. 모스부호는 글자마다 공백, 단어마다 / 로 구분하세요.")}
      </p>
      <ConverterField label={t("영문·숫자")} example="SOS 1" value={text}
        onEdit={value => { setText(value); setMorse(encode(value)); }} />
      <ConverterField label={t("모스 신호")} example="... --- ... / .----" value={morse}
        onEdit={value => { setMorse(value); setText(decode(value)); }} />
      <Row className="line">
        <span role="status" className="text-sm">
          {(text.includes("□") || morse.includes("□")) && t("변환할 수 없는 부분은 □로 표시됩니다.")}
        </span>
        <Button className="shrink-0" disabled={!text && !morse}
          onClick={() => { setText(""); setMorse(""); }}>{t("지우기")}</Button>
      </Row>
    </details>
  );
}
