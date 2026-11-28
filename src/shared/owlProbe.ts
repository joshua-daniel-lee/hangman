let cachedOwlExists: Promise<boolean> | null = null;

/**
 * Probes once per client session whether `/art/Owl.jpeg` is present in `public/art/`
 * so missing optional artwork never triggers `<img>` or Phaser Loader console errors.
 */
export function probeCustomOwlArt(): Promise<boolean> {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (!cachedOwlExists) {
    cachedOwlExists = fetch("/art/Owl.jpeg", { method: "HEAD" })
      .then((res) => res.ok)
      .catch(() => false);
  }
  return cachedOwlExists;
}
