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

export const ANIMAL_AVATARS: readonly AnimalAvatarMeta[] = [
  {
    id: "panda",
    label: "Panda",
    artPath: "/art/avatars/panda.webp",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
  },
  {
    id: "penguin",
    label: "Penguin",
    artPath: "/art/avatars/penguin.webp",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
  },
  {
    id: "tiger",
    label: "Tiger",
    artPath: "/art/avatars/tiger.webp",
    bgHex: "#FFF8DB",
    ringHex: "#008B99",
  },
  {
    id: "otter",
    label: "Otter",
    artPath: "/art/avatars/otter.webp",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
  },
  {
    id: "capybara",
    label: "Capybara",
    artPath: "/art/avatars/capybara.webp",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
  },
  {
    id: "sloth",
    label: "Sloth",
    artPath: "/art/avatars/sloth.webp",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
  },
  {
    id: "giraffe",
    label: "Giraffe",
    artPath: "/art/avatars/giraffe.webp",
    bgHex: "#FFF8DB",
    ringHex: "#008B99",
  },
  {
    id: "elephant",
    label: "Elephant",
    artPath: "/art/avatars/elephant.webp",
    bgHex: "#D9F7FA",
    ringHex: "#00B4C5",
  },
  {
    id: "owl",
    label: "Owl",
    artPath: "/art/avatars/owl.webp",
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
