"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  PSEUDOCODE_RECIPES,
  type PseudocodeRecipeId,
} from "@/learning/pseudocode-recipes";

interface PseudocodeDrawerProps {
  activeRecipeId: PseudocodeRecipeId;
}

export function PseudocodeDrawer({ activeRecipeId }: PseudocodeDrawerProps) {
  const [selectedId, setSelectedId] =
    useState<PseudocodeRecipeId>(activeRecipeId);
  const tabRefs = useRef<Map<PseudocodeRecipeId, HTMLButtonElement>>(new Map());
  const headingId = useId();

  useEffect(() => {
    setSelectedId(activeRecipeId);
    const btn = tabRefs.current.get(activeRecipeId);
    btn?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [activeRecipeId]);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % PSEUDOCODE_RECIPES.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + PSEUDOCODE_RECIPES.length) %
        PSEUDOCODE_RECIPES.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = PSEUDOCODE_RECIPES.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const targetRecipe = PSEUDOCODE_RECIPES[nextIndex];
      setSelectedId(targetRecipe.id);
      const btn = tabRefs.current.get(targetRecipe.id);
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  return (
    <aside className="code-mockup-card" aria-labelledby={headingId}>
      <div style={{ marginBlockEnd: "10px" }}>
        <p className="hero-eyebrow" style={{ marginBlockEnd: "2px" }}>
          Plain English vs. Real Code
        </p>
        <h2
          id={headingId}
          style={{ margin: 0, fontSize: "20px", fontWeight: 500 }}
        >
          Pseudocode Companion
        </h2>
      </div>

      <div
        role="tablist"
        aria-label="Pseudocode Recipes"
        className="tablist-scroller"
      >
        {PSEUDOCODE_RECIPES.map((recipe, idx) => {
          const isSelected = recipe.id === selectedId;
          const isLastTriggered = recipe.id === activeRecipeId;
          return (
            <button
              key={recipe.id}
              ref={(el) => {
                if (el) tabRefs.current.set(recipe.id, el);
              }}
              id={`pseudo-tab-${recipe.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              className="tab-btn"
              onClick={() => setSelectedId(recipe.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {isLastTriggered ? "● " : ""}
              {recipe.shortLabel}
            </button>
          );
        })}
      </div>

      {PSEUDOCODE_RECIPES.map((recipe) => {
        const isSelected = recipe.id === selectedId;
        const pseudoCaptionId = `pseudo-cap-${recipe.id}`;
        const realCaptionId = `real-cap-${recipe.id}`;
        return (
          <div
            key={recipe.id}
            role="tabpanel"
            aria-labelledby={`pseudo-tab-${recipe.id}`}
            hidden={!isSelected}
          >
            <div style={{ paddingBlockStart: "16px" }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  marginBlockEnd: "6px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 600 }}>
                  {recipe.title}
                </h3>
                {recipe.id === activeRecipeId ? (
                  <span className="badge-pill badge-pink-soft">Just Ran!</span>
                ) : null}
              </div>

              <p
                style={{
                  margin: "0 0 12px",
                  fontSize: "14px",
                  color: "var(--on-dark-muted)",
                }}
              >
                {recipe.kidSummary} (Companion doc:{" "}
                <code>{recipe.companionFilePath}</code>)
              </p>

              <div className="pseudocode-side-by-side">
                <figure style={{ margin: 0 }}>
                  <figcaption
                    id={pseudoCaptionId}
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.8px",
                      textTransform: "uppercase",
                      color: "var(--brand-pink)",
                      marginBlockEnd: "6px",
                    }}
                  >
                    Plain-English Pseudocode
                  </figcaption>
                  <pre
                    role="region"
                    aria-labelledby={pseudoCaptionId}
                    tabIndex={0}
                  >
                    <code>{recipe.pseudocode}</code>
                  </pre>
                </figure>

                <figure style={{ margin: 0 }}>
                  <figcaption
                    id={realCaptionId}
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.8px",
                      textTransform: "uppercase",
                      color: "var(--brand-teal-soft)",
                      marginBlockEnd: "6px",
                    }}
                  >
                    Real TypeScript &amp; SQL ({recipe.sourceModuleHint})
                  </figcaption>
                  <pre
                    role="region"
                    aria-labelledby={realCaptionId}
                    tabIndex={0}
                  >
                    <code>{recipe.realCode}</code>
                  </pre>
                </figure>
              </div>
            </div>
          </div>
        );
      })}
    </aside>
  );
}
