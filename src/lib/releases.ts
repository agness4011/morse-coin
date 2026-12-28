export const releases = [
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
