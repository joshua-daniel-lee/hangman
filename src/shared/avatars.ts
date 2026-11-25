export const ANIMAL_AVATAR_IDS = [
  "panda",
  "penguin",
  "tiger",
  "otter",
  "capybara",
  "sloth",
  "giraffe",
  "elephant",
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
