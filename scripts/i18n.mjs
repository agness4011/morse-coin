import {readFileSync, writeFileSync, readdirSync} from "node:fs";
import {createTranslator} from "next-intl";

const [action, tag, label, flag] = process.argv.slice(2);
const registry = "src/i18n/locales.json";
const file = locale => `src/messages/${locale}.json`;
const read = path => JSON.parse(readFileSync(path, "utf8"));
const write = (path, data, mode = "w") =>
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n", {flag: mode});
const locales = read(registry);
const source = read(file("ko"));
const keys = messages => Object.entries(messages).flatMap(([group, entries]) =>
  Object.keys(entries).map(name => `${group}.${name}`));
const expected = new Set(keys(source));
const params = text => [...new Set(Array.from(text.matchAll(/\{(\w+)[,}]/g), m => m[1]))].sort();

if (action === "add") {
  const locale = new Intl.Locale(tag);
  const id = locale.toString();
  if (Object.hasOwn(locales, id)) throw Error(`${id} already exists`);
  const name = label || new Intl.DisplayNames([id], {type:"language"}).of(id);
  const country = (flag || locale.maximize().region).toLowerCase();
  if (!/^[a-z]{2}$/.test(country)) throw Error("Expected a two-letter flag code");
  locales[id] = [name, country];
  write(file(id), {}, "wx");
  write(registry, locales);
  console.log(`Added ${id} (${name}). Translate the empty entries in ${file(id)}.`);
}

if (action === "sync" || action === "add") {
  for (const id of Object.keys(locales)) {
    if (id === "ko" || (action === "add" && id !== new Intl.Locale(tag).toString())) continue;
    const messages = read(file(id));
    let added = 0;
    for (const key of expected) {
      const [group, name] = key.split(".");
      const entries = messages[group] ??= {};
      if (!Object.hasOwn(entries, name)) {
        entries[name] = "";
        added++;
      }
    }
    if (added) write(file(id), messages);
    console.log(id, added, "keys added");
  }
} else if (action === "check") {
  const errors = [];
  for (const name of readdirSync("src/messages")) {
    if (name.endsWith(".json") && !Object.hasOwn(locales, name.slice(0,-5))) errors.push("Unregistered " + name);
  }
  for (const locale of Object.keys(locales)) {
    const messages = read(file(locale));
    const t = createTranslator({locale, messages, onError: error => {throw error;}});
    for (const key of keys(messages)) if (!expected.has(key)) errors.push(`${locale} extra ${key}`);
    for (const key of expected) {
      const [group, name] = key.split(".");
      const text = messages[group]?.[name];
      if (typeof text !== "string" || !text.trim()) {
        errors.push(`${locale} missing ${key}`);
        continue;
      }
      const variables = params(source[group][name]);
      if (String(variables) !== String(params(text))) errors.push(`${locale} parameters ${key}`);
      try { t(key, Object.fromEntries(variables.map(v => [v, 2]))); }
      catch (error) { errors.push(`${locale} ${key} ${error.message}`); }
    }
  }
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else console.log(`${Object.keys(locales).length} locales × ${expected.size} messages OK`);
} else throw Error("Expected add, sync or check");
