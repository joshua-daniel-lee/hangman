import {
  ANIMAL_AVATAR_IDS,
  isAnimalAvatarId,
  type AnimalAvatarId,
} from "./avatars";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function validatePlayerName(rawName: unknown): string {
  if (typeof rawName !== "string") {
    throw new ValidationError(
      "Please enter a Player name between 1 and 20 characters."
    );
  }
  const normalized = rawName.trim().replace(/\s+/g, " ");
  if (normalized.length < 1) {
    throw new ValidationError(
      "Please type a Player name (at least 1 letter or number)."
    );
  }
  if (normalized.length > 20) {
    throw new ValidationError("Player names must be 20 characters or fewer.");
  }
  if (!/^[A-Za-z0-9 ]+$/.test(normalized)) {
    throw new ValidationError(
      "Player names can only use letters, numbers, and spaces (no symbols or punctuation)."
    );
  }
  return normalized;
}

export function getPlayerNameError(rawName: string): string | null {
  try {
    validatePlayerName(rawName);
    return null;
  } catch (err) {
    return err instanceof ValidationError ? err.message : "Invalid Player name.";
  }
}

export function validateOptionalAvatar(
  rawAvatar: unknown
): AnimalAvatarId | undefined {
  if (rawAvatar === undefined || rawAvatar === null || rawAvatar === "") {
    return undefined;
  }
  if (!isAnimalAvatarId(rawAvatar)) {
    throw new ValidationError(
      `Please choose one of the ${ANIMAL_AVATAR_IDS.length} Animal Avatars (${ANIMAL_AVATAR_IDS.join(", ")}).`
    );
  }
  return rawAvatar;
}

export function validateCandidateWord(rawWord: unknown): string {
  if (typeof rawWord !== "string" || rawWord.trim().length === 0) {
    throw new ValidationError(
      "Please enter a Word between 5 and 10 letters long."
    );
  }

  const normalizedWord = rawWord.trim().toUpperCase();
  if (!/^[A-Z]+$/.test(normalizedWord)) {
    throw new ValidationError(
      "Words can only use letters A to Z — no spaces, numbers, hyphens, or apostrophes!"
    );
  }

  if (normalizedWord.length < 5 || normalizedWord.length > 10) {
    throw new ValidationError(
      `Words must be between 5 and 10 letters long (yours has ${normalizedWord.length} letters).`
    );
  }

  return normalizedWord;
}

export function getCandidateWordError(rawWord: string): string | null {
  try {
    validateCandidateWord(rawWord);
    return null;
  } catch (err) {
    return err instanceof ValidationError ? err.message : "Invalid Word.";
  }
}

export function validateCategoryName(rawCategory: unknown): string {
  if (typeof rawCategory !== "string" || rawCategory.trim().length === 0) {
    throw new ValidationError(
      "Please enter or choose a Category (like Animals, Space, or Food)."
    );
  }
  return rawCategory.trim().replace(/\s+/g, " ");
}

export function getCategoryNameError(rawCategory: string): string | null {
  try {
    validateCategoryName(rawCategory);
    return null;
  } catch (err) {
    return err instanceof ValidationError ? err.message : "Invalid Category.";
  }
}
