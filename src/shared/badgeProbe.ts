import { getBadgeMeta, type BadgeId } from "./badges";

const badgeArtCache = new Map<BadgeId, Promise<boolean>>();

/**
 * Probes once per client session whether `/art/badges/<badge-id>.webp` exists
 * so missing optional badge art never triggers `<img>` or Phaser Loader 404 console errors.
 */
export function probeBadgeArt(badgeId: BadgeId): Promise<boolean> {
  if (typeof window === "undefined") {
    return Promise.resolve(true);
  }
  let cached = badgeArtCache.get(badgeId);
  if (!cached) {
    const { artPath } = getBadgeMeta(badgeId);
    cached = fetch(artPath, { method: "HEAD" })
      .then((res) => res.ok)
      .catch(() => false);
    badgeArtCache.set(badgeId, cached);
  }
  return cached;
}
