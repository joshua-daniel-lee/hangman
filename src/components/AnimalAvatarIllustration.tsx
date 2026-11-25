"use client";

import { useEffect, useState } from "react";
import { detectCustomAssets } from "@/game/assets/CustomAssetProbe";
import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";

interface AnimalAvatarIllustrationProps {
  avatar: AnimalAvatarId;
  size?: number;
}

export function AnimalAvatarIllustration({
  avatar,
  size = 48,
}: AnimalAvatarIllustrationProps) {
  const [hasCustomPng, setHasCustomPng] = useState(false);
  const meta = getAnimalAvatarMeta(avatar);

  useEffect(() => {
    let active = true;
    void detectCustomAssets().then((manifest) => {
      if (active) {
        setHasCustomPng(manifest.availableAvatars.has(avatar));
      }
    });
    return () => {
      active = false;
    };
  }, [avatar]);

  if (hasCustomPng) {
    return (
      <img
        src={`/assets/avatars/${avatar}.png`}
        alt=""
        width={size}
        height={size}
        style={{
          borderRadius: "9999px",
          border: `2px solid ${meta.ringHex}`,
          background: meta.bgHex,
          objectFit: "cover",
          display: "block",
        }}
      />
    );
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={{
        borderRadius: "9999px",
        background: meta.bgHex,
        border: `2px solid ${meta.ringHex}`,
        flexShrink: 0,
        display: "block",
      }}
    >
      {avatar === "panda" ? (
        <>
          <circle cx="17" cy="17" r="8" fill="#003B44" />
          <circle cx="47" cy="17" r="8" fill="#003B44" />
          <circle cx="32" cy="35" r="20" fill="#FFFFFF" stroke="#003B44" strokeWidth="2.5" />
          <ellipse cx="24" cy="33" rx="5.5" ry="6.5" fill="#003B44" />
          <ellipse cx="40" cy="33" rx="5.5" ry="6.5" fill="#003B44" />
          <circle cx="24" cy="32" r="2" fill="#FFFFFF" />
          <circle cx="40" cy="32" r="2" fill="#FFFFFF" />
          <ellipse cx="32" cy="40" rx="3.5" ry="2.5" fill="#FF4D8D" />
        </>
      ) : null}

      {avatar === "fox" ? (
        <>
          <polygon points="14,10 26,24 12,30" fill="#FF7A45" stroke="#003B44" strokeWidth="2.5" />
          <polygon points="50,10 38,24 52,30" fill="#FF7A45" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="19" fill="#FF7A45" stroke="#003B44" strokeWidth="2.5" />
          <ellipse cx="23" cy="41" rx="8" ry="7" fill="#FFFFFF" />
          <ellipse cx="41" cy="41" rx="8" ry="7" fill="#FFFFFF" />
          <circle cx="25" cy="33" r="2.6" fill="#003B44" />
          <circle cx="39" cy="33" r="2.6" fill="#003B44" />
          <circle cx="32" cy="40" r="3" fill="#003B44" />
        </>
      ) : null}

      {avatar === "penguin" ? (
        <>
          <circle cx="32" cy="34" r="20" fill="#005F6B" stroke="#003B44" strokeWidth="2.5" />
          <ellipse cx="32" cy="38" rx="13" ry="14" fill="#FFFFFF" />
          <circle cx="25" cy="30" r="2.6" fill="#003B44" />
          <circle cx="39" cy="30" r="2.6" fill="#003B44" />
          <polygon points="28,35 36,35 32,42" fill="#FFB703" />
          <circle cx="28" cy="50" r="3.5" fill="#FF4D8D" />
          <circle cx="36" cy="50" r="3.5" fill="#FF4D8D" />
        </>
      ) : null}

      {avatar === "lion" ? (
        <>
          <circle cx="32" cy="34" r="23" fill="#EA8C2F" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="32" cy="35" r="16" fill="#FFD166" stroke="#003B44" strokeWidth="2" />
          <circle cx="26" cy="32" r="2.5" fill="#003B44" />
          <circle cx="38" cy="32" r="2.5" fill="#003B44" />
          <polygon points="29,37 35,37 32,41" fill="#FF4D8D" />
        </>
      ) : null}

      {avatar === "koala" ? (
        <>
          <circle cx="14" cy="28" r="10" fill="#7FAAB5" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="50" cy="28" r="10" fill="#7FAAB5" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="14" cy="28" r="5" fill="#FFF0F6" />
          <circle cx="50" cy="28" r="5" fill="#FFF0F6" />
          <circle cx="32" cy="35" r="18" fill="#9BC1CA" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="25" cy="32" r="2.5" fill="#003B44" />
          <circle cx="39" cy="32" r="2.5" fill="#003B44" />
          <ellipse cx="32" cy="38" rx="4.5" ry="6" fill="#003B44" />
        </>
      ) : null}

      {avatar === "dolphin" ? (
        <>
          <polygon points="28,9 38,20 26,21" fill="#008B99" stroke="#003B44" strokeWidth="2" />
          <circle cx="32" cy="36" r="19" fill="#34C3D3" stroke="#003B44" strokeWidth="2.5" />
          <ellipse cx="32" cy="43" rx="13" ry="9" fill="#E8FCFF" />
          <circle cx="25" cy="32" r="2.6" fill="#003B44" />
          <circle cx="39" cy="32" r="2.6" fill="#003B44" />
          <path d="M 25 40 Q 32 46 39 40" fill="none" stroke="#003B44" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : null}

      {avatar === "bunny" ? (
        <>
          <ellipse cx="24" cy="16" rx="5.5" ry="13" fill="#FFFFFF" stroke="#003B44" strokeWidth="2.5" />
          <ellipse cx="40" cy="16" rx="5.5" ry="13" fill="#FFFFFF" stroke="#003B44" strokeWidth="2.5" />
          <ellipse cx="24" cy="16" rx="2.5" ry="8" fill="#FF85B3" />
          <ellipse cx="40" cy="16" rx="2.5" ry="8" fill="#FF85B3" />
          <circle cx="32" cy="39" r="17" fill="#FFFFFF" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="26" cy="36" r="2.5" fill="#003B44" />
          <circle cx="38" cy="36" r="2.5" fill="#003B44" />
          <circle cx="32" cy="41" r="3" fill="#FF4D8D" />
        </>
      ) : null}

      {avatar === "frog" ? (
        <>
          <circle cx="21" cy="20" r="8" fill="#52D681" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="43" cy="20" r="8" fill="#52D681" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="21" cy="20" r="3" fill="#003B44" />
          <circle cx="43" cy="20" r="3" fill="#003B44" />
          <ellipse cx="32" cy="38" rx="20" ry="16" fill="#52D681" stroke="#003B44" strokeWidth="2.5" />
          <circle cx="20" cy="38" r="4" fill="#FF4D8D" opacity="0.55" />
          <circle cx="44" cy="38" r="4" fill="#FF4D8D" opacity="0.55" />
          <path d="M 22 39 Q 32 47 42 39" fill="none" stroke="#003B44" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : null}
    </svg>
  );
}
