import { ANIMAL_AVATAR_IDS, type AnimalAvatarId } from "@/shared/avatars";

export interface CustomAssetManifest {
  zookeeperMode: "layers" | "single-sheet" | "vector";
  availableAvatars: Set<AnimalAvatarId>;
}

const FULL_SHEET_PATH = "/assets/zookeeper/zookeeper.png";
const LAYER_PATHS = [
  "/assets/zookeeper/part-1.png",
  "/assets/zookeeper/part-2.png",
  "/assets/zookeeper/part-3.png",
  "/assets/zookeeper/part-4.png",
  "/assets/zookeeper/part-5.png",
  "/assets/zookeeper/part-6.png",
];

let cachedManifestPromise: Promise<CustomAssetManifest> | null = null;

async function urlExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

export function detectCustomAssets(): Promise<CustomAssetManifest> {
  if (typeof window === "undefined") {
    return Promise.resolve({
      zookeeperMode: "vector",
      availableAvatars: new Set(),
    });
  }

  if (cachedManifestPromise) {
    return cachedManifestPromise;
  }

  cachedManifestPromise = (async () => {
    const [layerChecks, singleSheetExists, avatarChecks] = await Promise.all([
      Promise.all(LAYER_PATHS.map(urlExists)),
      urlExists(FULL_SHEET_PATH),
      Promise.all(
        ANIMAL_AVATAR_IDS.map(async (id) => ({
          id,
          ok: await urlExists(`/assets/avatars/${id}.png`),
        }))
      ),
    ]);

    const allLayersPresent = layerChecks.every(Boolean);
    const zookeeperMode: CustomAssetManifest["zookeeperMode"] = allLayersPresent
      ? "layers"
      : singleSheetExists
        ? "single-sheet"
        : "vector";

    const availableAvatars = new Set<AnimalAvatarId>(
      avatarChecks.filter((a) => a.ok).map((a) => a.id)
    );

    return { zookeeperMode, availableAvatars };
  })();

  return cachedManifestPromise;
}
