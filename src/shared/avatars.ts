export const ANIMAL_AVATAR_IDS = [
  "panda",
  "penguin",
  "tiger",
  "otter",
  "capybara",
  "sloth",
  "giraffe",
  "elephant",
  "owl",
] as const;

export type AnimalAvatarId = (typeof ANIMAL_AVATAR_IDS)[number];

export interface AnimalAvatarMeta {
  id: AnimalAvatarId;
  label: string;
  artPath: string;
  bgHex: string;
  ringHex: string;
}

export const OWL_FALLBACK_SVG_DATA_URI =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" fill="#ffffff"/>
      <ellipse cx="60" cy="68" rx="38" ry="40" fill="#f3d5a5" stroke="#003b44" stroke-width="4"/>
      <polygon points="28,38 22,18 44,32" fill="#008b99" stroke="#003b44" stroke-width="3.5"/>
      <polygon points="92,38 98,18 76,32" fill="#008b99" stroke="#003b44" stroke-width="3.5"/>
      <circle cx="45" cy="58" r="13" fill="#ffffff" stroke="#003b44" stroke-width="3.5"/>
      <circle cx="75" cy="58" r="13" fill="#ffffff" stroke="#003b44" stroke-width="3.5"/>
      <circle cx="45" cy="58" r="7" fill="#003b44"/>
      <circle cx="75" cy="58" r="7" fill="#003b44"/>
      <circle cx="43" cy="55" r="2.5" fill="#ffffff"/>
      <circle cx="73" cy="55" r="2.5" fill="#ffffff"/>
      <polygon points="55,66 65,66 60,76" fill="#ffb703" stroke="#003b44" stroke-width="3"/>
      <rect x="34" y="84" width="52" height="10" rx="5" fill="#ff4d8d" stroke="#003b44" stroke-width="3"/>
    </svg>`
  );

export const ANIMAL_AVATARS: readonly AnimalAvatarMeta[] = [
  {
    id: "panda",
    label: "Panda",
    artPath: "/art/Panda.jpeg",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
  },
  {
    id: "penguin",
    label: "Penguin",
    artPath: "/art/Penguin.jpeg",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
  },
  {
    id: "tiger",
    label: "Tiger",
    artPath: "/art/Tiger.jpeg",
    bgHex: "#FFF8DB",
    ringHex: "#008B99",
  },
  {
    id: "otter",
    label: "Otter",
    artPath: "/art/Otter.jpeg",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
  },
  {
    id: "capybara",
    label: "Capybara",
    artPath: "/art/Capybara.jpeg",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
  },
  {
    id: "sloth",
    label: "Sloth",
    artPath: "/art/Sloth.jpeg",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
  },
  {
    id: "giraffe",
    label: "Giraffe",
    artPath: "/art/Giraffe.jpeg",
    bgHex: "#FFF8DB",
    ringHex: "#008B99",
  },
  {
    id: "elephant",
    label: "Elephant",
    artPath: "/art/Elephant.jpeg",
    bgHex: "#D9F7FA",
    ringHex: "#00B4C5",
  },
  {
    id: "owl",
    label: "Owl",
    artPath: "/art/Owl.jpeg",
    bgHex: "#FFF0F6",
    ringHex: "#008B99",
  },
] as const;

export function isAnimalAvatarId(value: unknown): value is AnimalAvatarId {
  return (
    typeof value === "string" &&
    (ANIMAL_AVATAR_IDS as readonly string[]).includes(value)
  );
}

export function getAnimalAvatarMeta(id: AnimalAvatarId): AnimalAvatarMeta {
  return ANIMAL_AVATARS.find((a) => a.id === id) ?? ANIMAL_AVATARS[0];
}
