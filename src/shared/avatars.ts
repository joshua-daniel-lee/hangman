export const ANIMAL_AVATAR_IDS = [
  "panda",
  "fox",
  "penguin",
  "lion",
  "koala",
  "dolphin",
  "bunny",
  "frog",
] as const;

export type AnimalAvatarId = (typeof ANIMAL_AVATAR_IDS)[number];

export interface AnimalAvatarMeta {
  id: AnimalAvatarId;
  label: string;
  bgHex: string;
  ringHex: string;
  primaryColor: number;
  secondaryColor: number;
  earStyle: "round" | "pointed" | "flipper" | "mane" | "fluffy" | "fin" | "tall" | "eyes";
}

export const ANIMAL_AVATARS: readonly AnimalAvatarMeta[] = [
  {
    id: "panda",
    label: "Panda",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
    primaryColor: 0xffffff,
    secondaryColor: 0x003b44,
    earStyle: "round",
  },
  {
    id: "fox",
    label: "Fox",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
    primaryColor: 0xff7a45,
    secondaryColor: 0xfff5ee,
    earStyle: "pointed",
  },
  {
    id: "penguin",
    label: "Penguin",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
    primaryColor: 0x155263,
    secondaryColor: 0xffffff,
    earStyle: "flipper",
  },
  {
    id: "lion",
    label: "Lion",
    bgHex: "#FFF8DB",
    ringHex: "#FF4D8D",
    primaryColor: 0xffc857,
    secondaryColor: 0xe07a22,
    earStyle: "mane",
  },
  {
    id: "koala",
    label: "Koala",
    bgHex: "#D9F7FA",
    ringHex: "#008B99",
    primaryColor: 0x8fb8c2,
    secondaryColor: 0xffffff,
    earStyle: "fluffy",
  },
  {
    id: "dolphin",
    label: "Dolphin",
    bgHex: "#D9F7FA",
    ringHex: "#00B4C5",
    primaryColor: 0x3ec1d3,
    secondaryColor: 0xe8fcff,
    earStyle: "fin",
  },
  {
    id: "bunny",
    label: "Bunny",
    bgHex: "#FFF0F6",
    ringHex: "#FF4D8D",
    primaryColor: 0xffb3cf,
    secondaryColor: 0xffffff,
    earStyle: "tall",
  },
  {
    id: "frog",
    label: "Frog",
    bgHex: "#E3FAEC",
    ringHex: "#008B99",
    primaryColor: 0x4cd97b,
    secondaryColor: 0xd9f7fa,
    earStyle: "eyes",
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
