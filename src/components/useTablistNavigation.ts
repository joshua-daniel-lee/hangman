"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";

export function useTablistNavigation<T extends string>(
  tabs: ReadonlyArray<{ id: T }>,
  onSelectTab: (tabId: T) => void
) {
  const tabRefs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<T, HTMLDivElement | null>>>({});

  // Sync hidden="until-found" Find-in-Page reveals to active tab state
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    for (const tab of tabs) {
      const panel = panelRefs.current[tab.id];
      if (!panel) continue;
      const onBeforeMatch = () => onSelectTab(tab.id);
      panel.addEventListener("beforematch", onBeforeMatch);
      cleanups.push(() =>
        panel.removeEventListener("beforematch", onBeforeMatch)
      );
    }
    return () => {
      for (const fn of cleanups) fn();
    };
  }, [tabs, onSelectTab]);

  const selectTabWithFocus = (nextTab: T) => {
    onSelectTab(nextTab);
    const btn = tabRefs.current[nextTab];
    btn?.focus();
    btn?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      container: "nearest",
    } as ScrollIntoViewOptions);
  };

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      selectTabWithFocus(tabs[(idx + 1) % tabs.length].id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      selectTabWithFocus(tabs[(idx - 1 + tabs.length) % tabs.length].id);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectTabWithFocus(tabs[0].id);
    } else if (e.key === "End") {
      e.preventDefault();
      selectTabWithFocus(tabs[tabs.length - 1].id);
    }
  };

  return { tabRefs, panelRefs, handleTabKeyDown };
}
