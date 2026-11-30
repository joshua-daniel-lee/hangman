"use client";

import { useEffect, useState } from "react";
import { probeBadgeArt } from "@/shared/badgeProbe";
import {
  getBadgeFallbackSvgDataUri,
  getBadgeMeta,
  type BadgeId,
} from "@/shared/badges";

interface BadgeMedallionProps {
  badgeId: BadgeId;
  size?: number;
  locked?: boolean;
  decorative?: boolean;
}

export function BadgeMedallion({
  badgeId,
  size = 64,
  locked = false,
  decorative = false,
}: BadgeMedallionProps) {
  const meta = getBadgeMeta(badgeId);
  const [hasCustomArt, setHasCustomArt] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    setHasCustomArt(null);
    void probeBadgeArt(badgeId).then((ok) => {
      if (active) setHasCustomArt(ok);
    });
    return () => {
      active = false;
    };
  }, [badgeId]);

  const src =
    hasCustomArt === true ? meta.artPath : getBadgeFallbackSvgDataUri(badgeId);

  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        inlineSize: `${size}px`,
        blockSize: `${size}px`,
        flexShrink: 0,
      }}
    >
      <img
        src={src}
        alt={decorative ? "" : meta.title}
        width={size}
        height={size}
        onError={() => setHasCustomArt(false)}
        style={{
          inlineSize: "100%",
          blockSize: "100%",
          objectFit: "contain",
          display: "block",
          filter: locked
            ? "grayscale(1) brightness(0.88) opacity(0.38)"
            : undefined,
        }}
      />
      {locked ? (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            insetBlockEnd: "2px",
            insetInlineEnd: "2px",
            fontSize: `${Math.max(12, Math.round(size * 0.24))}px`,
            lineHeight: 1,
          }}
        >
          🔒
        </span>
      ) : null}
    </span>
  );
}
