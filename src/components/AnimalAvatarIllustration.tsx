"use client";

import { useEffect, useState } from "react";
import {
  getAnimalAvatarMeta,
  OWL_FALLBACK_SVG_DATA_URI,
  type AnimalAvatarId,
} from "@/shared/avatars";
import { probeCustomOwlArt } from "@/shared/owlProbe";

interface AnimalAvatarIllustrationProps {
  avatar: AnimalAvatarId;
  size?: number;
  label?: boolean;
}

export function AnimalAvatarIllustration({
  avatar,
  size = 56,
  label = false,
}: AnimalAvatarIllustrationProps) {
  const meta = getAnimalAvatarMeta(avatar);
  const [hasCustomOwl, setHasCustomOwl] = useState<boolean | null>(
    avatar === "owl" ? null : true
  );

  useEffect(() => {
    if (avatar !== "owl") {
      setHasCustomOwl(true);
      return;
    }
    let active = true;
    void probeCustomOwlArt().then((ok) => {
      if (active) setHasCustomOwl(ok);
    });
    return () => {
      active = false;
    };
  }, [avatar]);

  const resolvedSrc =
    avatar === "owl"
      ? hasCustomOwl
        ? meta.artPath
        : OWL_FALLBACK_SVG_DATA_URI
      : meta.artPath;

  return (
    <span
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "4px",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          inlineSize: `${size}px`,
          blockSize: `${size}px`,
          aspectRatio: "1 / 1",
          borderRadius: "9999px",
          background: "#ffffff",
          border: `2.5px solid ${meta.ringHex}`,
          boxShadow: "0 2px 8px rgba(0, 59, 68, 0.12)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <img
          src={resolvedSrc}
          alt={label ? "" : meta.label}
          width={size}
          height={size}
          style={{
            inlineSize: "100%",
            blockSize: "100%",
            aspectRatio: "1 / 1",
            objectFit: "cover",
            display: "block",
          }}
        />
      </span>
      {label ? (
        <span
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "var(--ink)",
          }}
        >
          {meta.label}
        </span>
      ) : null}
    </span>
  );
}
