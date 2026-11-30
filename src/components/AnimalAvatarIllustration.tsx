"use client";

import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";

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
          background: `radial-gradient(circle at 50% 35%, #ffffff 35%, ${meta.bgHex} 100%)`,
          border: `2.5px solid ${meta.ringHex}`,
          boxShadow: "0 2px 8px rgba(0, 59, 68, 0.12)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          padding: "2px",
        }}
      >
        <img
          src={meta.artPath}
          alt={label ? "" : meta.label}
          width={size}
          height={size}
          style={{
            inlineSize: "100%",
            blockSize: "100%",
            aspectRatio: "1 / 1",
            objectFit: "contain",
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
