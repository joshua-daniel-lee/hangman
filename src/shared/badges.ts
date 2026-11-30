export const CHRISTMAS_BADGE_IDS = [
  "christmas-01-partridge",
  "christmas-02-turtle-doves",
  "christmas-03-french-hens",
  "christmas-04-calling-birds",
  "christmas-05-golden-rings",
  "christmas-06-geese-a-laying",
  "christmas-07-swans-a-swimming",
  "christmas-08-maids-a-milking",
  "christmas-09-ladies-dancing",
  "christmas-10-lords-a-leaping",
  "christmas-11-pipers-piping",
  "christmas-12-drummers-drumming",
] as const;

export const GREEK_GOD_BADGE_IDS = [
  "god-zeus",
  "god-hera",
  "god-poseidon",
  "god-demeter",
  "god-athena",
  "god-apollo",
  "god-artemis",
  "god-ares",
  "god-aphrodite",
  "god-hephaestus",
  "god-hermes",
  "god-dionysus",
] as const;

export const ALL_BADGE_IDS = [
  ...CHRISTMAS_BADGE_IDS,
  ...GREEK_GOD_BADGE_IDS,
] as const;

export type ChristmasBadgeId = (typeof CHRISTMAS_BADGE_IDS)[number];
export type GreekGodBadgeId = (typeof GREEK_GOD_BADGE_IDS)[number];
export type BadgeId = (typeof ALL_BADGE_IDS)[number];
export type BadgeCollection = "christmas" | "greek_gods";

export interface BadgeMeta {
  id: BadgeId;
  collection: BadgeCollection;
  order: number;
  title: string;
  shortLabel: string;
  unlockHint: string;
  artPath: string;
  fallbackSymbol: string;
  accentHex: string;
}

export const BADGE_CATALOG: readonly BadgeMeta[] = [
  // 12 Days of Christmas (Sequential Career Wins 1..12)
  {
    id: "christmas-01-partridge",
    collection: "christmas",
    order: 1,
    title: "Day 1: Partridge in a Pear Tree",
    shortLabel: "1st Day",
    unlockHint: "Win 1 career Round!",
    artPath: "/art/badges/christmas-01-partridge.webp",
    fallbackSymbol: "1",
    accentHex: "#008B99",
  },
  {
    id: "christmas-02-turtle-doves",
    collection: "christmas",
    order: 2,
    title: "Day 2: Two Turtle Doves",
    shortLabel: "2nd Day",
    unlockHint: "Win 2 career Rounds!",
    artPath: "/art/badges/christmas-02-turtle-doves.webp",
    fallbackSymbol: "2",
    accentHex: "#00B4C5",
  },
  {
    id: "christmas-03-french-hens",
    collection: "christmas",
    order: 3,
    title: "Day 3: Three French Hens",
    shortLabel: "3rd Day",
    unlockHint: "Win 3 career Rounds!",
    artPath: "/art/badges/christmas-03-french-hens.webp",
    fallbackSymbol: "3",
    accentHex: "#FF4D8D",
  },
  {
    id: "christmas-04-calling-birds",
    collection: "christmas",
    order: 4,
    title: "Day 4: Four Calling Birds",
    shortLabel: "4th Day",
    unlockHint: "Win 4 career Rounds!",
    artPath: "/art/badges/christmas-04-calling-birds.webp",
    fallbackSymbol: "4",
    accentHex: "#008B99",
  },
  {
    id: "christmas-05-golden-rings",
    collection: "christmas",
    order: 5,
    title: "Day 5: Five Golden Rings",
    shortLabel: "5th Day",
    unlockHint: "Win 5 career Rounds!",
    artPath: "/art/badges/christmas-05-golden-rings.webp",
    fallbackSymbol: "5",
    accentHex: "#FF4D8D",
  },
  {
    id: "christmas-06-geese-a-laying",
    collection: "christmas",
    order: 6,
    title: "Day 6: Six Geese a-Laying",
    shortLabel: "6th Day",
    unlockHint: "Win 6 career Rounds!",
    artPath: "/art/badges/christmas-06-geese-a-laying.webp",
    fallbackSymbol: "6",
    accentHex: "#00B4C5",
  },
  {
    id: "christmas-07-swans-a-swimming",
    collection: "christmas",
    order: 7,
    title: "Day 7: Seven Swans a-Swimming",
    shortLabel: "7th Day",
    unlockHint: "Win 7 career Rounds!",
    artPath: "/art/badges/christmas-07-swans-a-swimming.webp",
    fallbackSymbol: "7",
    accentHex: "#008B99",
  },
  {
    id: "christmas-08-maids-a-milking",
    collection: "christmas",
    order: 8,
    title: "Day 8: Eight Maids a-Milking",
    shortLabel: "8th Day",
    unlockHint: "Win 8 career Rounds!",
    artPath: "/art/badges/christmas-08-maids-a-milking.webp",
    fallbackSymbol: "8",
    accentHex: "#FF4D8D",
  },
  {
    id: "christmas-09-ladies-dancing",
    collection: "christmas",
    order: 9,
    title: "Day 9: Nine Ladies Dancing",
    shortLabel: "9th Day",
    unlockHint: "Win 9 career Rounds!",
    artPath: "/art/badges/christmas-09-ladies-dancing.webp",
    fallbackSymbol: "9",
    accentHex: "#008B99",
  },
  {
    id: "christmas-10-lords-a-leaping",
    collection: "christmas",
    order: 10,
    title: "Day 10: Ten Lords a-Leaping",
    shortLabel: "10th Day",
    unlockHint: "Win 10 career Rounds!",
    artPath: "/art/badges/christmas-10-lords-a-leaping.webp",
    fallbackSymbol: "10",
    accentHex: "#00B4C5",
  },
  {
    id: "christmas-11-pipers-piping",
    collection: "christmas",
    order: 11,
    title: "Day 11: Eleven Pipers Piping",
    shortLabel: "11th Day",
    unlockHint: "Win 11 career Rounds!",
    artPath: "/art/badges/christmas-11-pipers-piping.webp",
    fallbackSymbol: "11",
    accentHex: "#FF4D8D",
  },
  {
    id: "christmas-12-drummers-drumming",
    collection: "christmas",
    order: 12,
    title: "Day 12: Twelve Drummers Drumming",
    shortLabel: "12th Day",
    unlockHint: "Win 12 career Rounds!",
    artPath: "/art/badges/christmas-12-drummers-drumming.webp",
    fallbackSymbol: "12",
    accentHex: "#008B99",
  },

  // 12 Greek Gods (Skill & Category Achievements)
  {
    id: "god-zeus",
    collection: "greek_gods",
    order: 1,
    title: "Zeus · Sky King",
    shortLabel: "Zeus",
    unlockHint: "Win 3 Hard (9–10 letter) Rounds!",
    artPath: "/art/badges/god-zeus.webp",
    fallbackSymbol: "⚡",
    accentHex: "#008B99",
  },
  {
    id: "god-hera",
    collection: "greek_gods",
    order: 2,
    title: "Hera · Queen of Olympus",
    shortLabel: "Hera",
    unlockHint: "Win or tie for 1st in a Multiplayer Match!",
    artPath: "/art/badges/god-hera.webp",
    fallbackSymbol: "👑",
    accentHex: "#FF4D8D",
  },
  {
    id: "god-poseidon",
    collection: "greek_gods",
    order: 3,
    title: "Poseidon · Lord of the Sea",
    shortLabel: "Poseidon",
    unlockHint: "Win 3 Ocean Category Rounds!",
    artPath: "/art/badges/god-poseidon.webp",
    fallbackSymbol: "🔱",
    accentHex: "#008B99",
  },
  {
    id: "god-demeter",
    collection: "greek_gods",
    order: 4,
    title: "Demeter · Harvest Keeper",
    shortLabel: "Demeter",
    unlockHint: "Win 3 Nature or Food Category Rounds!",
    artPath: "/art/badges/god-demeter.webp",
    fallbackSymbol: "🌾",
    accentHex: "#00B4C5",
  },
  {
    id: "god-athena",
    collection: "greek_gods",
    order: 5,
    title: "Athena · Pure Wisdom",
    shortLabel: "Athena",
    unlockHint: "Win a Round with 0 wrong Guesses!",
    artPath: "/art/badges/god-athena.webp",
    fallbackSymbol: "🦉",
    accentHex: "#008B99",
  },
  {
    id: "god-apollo",
    collection: "greek_gods",
    order: 6,
    title: "Apollo · Sun Streak",
    shortLabel: "Apollo",
    unlockHint: "Win 3 Rounds in a row without losing!",
    artPath: "/art/badges/god-apollo.webp",
    fallbackSymbol: "☀️",
    accentHex: "#00B4C5",
  },
  {
    id: "god-artemis",
    collection: "greek_gods",
    order: 7,
    title: "Artemis · Wilderness Tracker",
    shortLabel: "Artemis",
    unlockHint: "Win 3 Animals Category Rounds!",
    artPath: "/art/badges/god-artemis.webp",
    fallbackSymbol: "🏹",
    accentHex: "#008B99",
  },
  {
    id: "god-ares",
    collection: "greek_gods",
    order: 8,
    title: "Ares · Clutch Courage",
    shortLabel: "Ares",
    unlockHint: "Win a Round with 5 wrong Guesses (1 chance left)!",
    artPath: "/art/badges/god-ares.webp",
    fallbackSymbol: "🛡️",
    accentHex: "#FF4D8D",
  },
  {
    id: "god-aphrodite",
    collection: "greek_gods",
    order: 9,
    title: "Aphrodite · Snowman's Friend",
    shortLabel: "Aphrodite",
    unlockHint: "Win a Round after getting a Snowman Auto-Hint!",
    artPath: "/art/badges/god-aphrodite.webp",
    fallbackSymbol: "💖",
    accentHex: "#FF4D8D",
  },
  {
    id: "god-hephaestus",
    collection: "greek_gods",
    order: 10,
    title: "Hephaestus · Master Wordsmith",
    shortLabel: "Hephaestus",
    unlockHint: "Add a custom Word to the Word Bank (+ Add Word)!",
    artPath: "/art/badges/god-hephaestus.webp",
    fallbackSymbol: "🔨",
    accentHex: "#D82B6C",
  },
  {
    id: "god-hermes",
    collection: "greek_gods",
    order: 11,
    title: "Hermes · Winged Speed",
    shortLabel: "Hermes",
    unlockHint: "Solve and win a Round in 30 seconds or less!",
    artPath: "/art/badges/god-hermes.webp",
    fallbackSymbol: "🪽",
    accentHex: "#00B4C5",
  },
  {
    id: "god-dionysus",
    collection: "greek_gods",
    order: 12,
    title: "Dionysus · Joyful Comeback",
    shortLabel: "Dionysus",
    unlockHint: "Win a Round right after losing your previous Round!",
    artPath: "/art/badges/god-dionysus.webp",
    fallbackSymbol: "🍇",
    accentHex: "#B81D58",
  },
] as const;

const BADGE_MAP = new Map<BadgeId, BadgeMeta>(
  BADGE_CATALOG.map((b) => [b.id, b])
);

export function isBadgeId(value: unknown): value is BadgeId {
  return typeof value === "string" && BADGE_MAP.has(value as BadgeId);
}

export function getBadgeMeta(id: BadgeId): BadgeMeta {
  return BADGE_MAP.get(id) ?? BADGE_CATALOG[0];
}

export function getBadgeFallbackSvgDataUri(id: BadgeId): string {
  const meta = getBadgeMeta(id);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect x="6" y="6" width="108" height="108" rx="28" fill="#ffffff" stroke="${meta.accentHex}" stroke-width="8"/>
    <rect x="14" y="14" width="92" height="92" rx="22" fill="#f2fbfb" stroke="#003b44" stroke-width="3"/>
    <text x="60" y="56" text-anchor="middle" dominant-baseline="central" font-family="Plus Jakarta Sans, sans-serif" font-size="34" font-weight="700" fill="#003b44">${meta.fallbackSymbol}</text>
    <text x="60" y="92" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700" fill="${meta.accentHex}">${meta.shortLabel}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
