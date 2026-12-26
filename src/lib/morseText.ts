import { codes } from "./cw";

const alphabet = new Map<string, string>(Object.entries({
  ...codes,
  "!": "-.-.--", "'": ".----.", '"': ".-..-.", "-": "-....-", ":": "---...",
  "(": "-.--.", ")": "-.--.-", "@": ".--.-.", "&": ".-...", "+": ".-.-.",
}));
const signals = new Map([...alphabet].map(([letter, code]) => [code, letter]));

export function encode(value: string) {
  return value.trim().split(/\s+/).map(word =>
    Array.from(word, letter => alphabet.get(letter.toUpperCase()) ?? "□").join(" ")
  ).join(" / ");
}

export function decode(value: string) {
  return value.replace(/[·•∙]/g, ".").replace(/[−–—ㅡ]/g, "-")
    .split(/\/|\s{3,}|[\r\n]/).map(word => word.trim()).filter(Boolean)
    .map(word => word.split(/\s+/).map(code => signals.get(code) ?? "□").join(""))
    .join(" ");
}
