import { createTranslator } from "next-intl";
import ko from "@/messages/ko.json";
import en from "@/messages/en.json";
import languages from "./locales.json";

export { languages };
export type Locale = keyof typeof languages;
export const locales = Object.keys(languages) as Locale[];
type Messages = typeof ko;
export type MessageKey = {
  [Group in keyof Messages]: `${Group}.${keyof Messages[Group] & string}`
}[keyof Messages];

export function preferredLocale(saved: string | null, preferences: readonly string[]): Locale {
  if (saved && Object.hasOwn(languages, saved)) return saved as Locale;
  for (const tag of preferences) {
    const base = tag.split("-")[0].toLowerCase();
    const match = locales.find(l => l.toLowerCase() === tag.toLowerCase())
      ?? locales.find(l => l.split("-")[0] === base);
    if (match) return match;
  }
  return "en";
}

// Server errors and legacy quiz prompts still arrive as Korean text.
const responseKeys = new Map<string, MessageKey>();
for (const [group, entries] of Object.entries(ko)) {
  for (const [name, value] of Object.entries(entries)) {
    responseKeys.set(value, `${group}.${name}` as MessageKey);
  }
}

export function makeLanguage(locale: Locale, messages: Messages) {
  const translate = createTranslator({locale, messages});
  const t = (key: MessageKey, values?: Record<string, string | number>) => translate(key, values);
  function translateResponse(text: string, fallback?: string) {
    const key = responseKeys.get(text);
    return key ? t(key) : fallback ?? text;
  }
  return {locale, t, translateResponse};
}

export const initialLanguage = makeLanguage("ko", ko);

export async function loadLanguage(locale: Locale) {
  if (locale === "ko") return initialLanguage;
  if (locale === "en") return makeLanguage(locale, en);
  const selected: Record<string, Record<string, string>> = (await import(`../messages/${locale}.json`)).default;
  const messages = Object.fromEntries(Object.entries(en).map(([group, defaults]) =>
    [group, {...defaults, ...Object.fromEntries(Object.entries(selected[group] ?? {}).filter(([,text]) => text.trim()))}]
  )) as Messages;
  return makeLanguage(locale, messages);
}
