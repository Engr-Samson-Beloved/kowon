"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const DISCOVERY_BOOKMARKS_KEY = "kowon-discovery-bookmarks-v1";
const BOOKMARKS_CHANGE_EVENT = "kowon:discovery-bookmarks-change";

type BookmarkChange = { ids: string[]; added: boolean };

function readBookmarks() {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(DISCOVERY_BOOKMARKS_KEY) || "[]");
    return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string"))] : [];
  } catch {
    return [];
  }
}

export function useDiscoveryBookmarks() {
  const [saved, setSaved] = useState<string[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const savedRef = useRef<string[]>([]);
  const pulseTimerRef = useRef<number | null>(null);
  const pulseFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const initial = readBookmarks();
    savedRef.current = initial;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setSaved(savedRef.current);
    });

    const pulse = () => {
      setJustSaved(false);
      if (pulseFrameRef.current !== null) window.cancelAnimationFrame(pulseFrameRef.current);
      pulseFrameRef.current = window.requestAnimationFrame(() => {
        pulseFrameRef.current = null;
        setJustSaved(true);
      });
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => {
        pulseTimerRef.current = null;
        setJustSaved(false);
      }, 560);
    };

    const sync = (event?: Event) => {
      const detail = event instanceof CustomEvent ? event.detail as BookmarkChange | undefined : undefined;
      const next = detail?.ids ?? readBookmarks();
      const added = detail?.added ?? next.length > savedRef.current.length;
      savedRef.current = next;
      setSaved(next);
      if (added) pulse();
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === DISCOVERY_BOOKMARKS_KEY || event.key === null) sync();
    };

    window.addEventListener(BOOKMARKS_CHANGE_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener(BOOKMARKS_CHANGE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (pulseFrameRef.current !== null) window.cancelAnimationFrame(pulseFrameRef.current);
    };
  }, []);

  const toggleSave = useCallback((id: string) => {
    const current = savedRef.current;
    const added = !current.includes(id);
    const next = added ? [...current, id] : current.filter((savedId) => savedId !== id);
    savedRef.current = next;
    setSaved(next);

    let storageUnavailable = false;
    try {
      window.localStorage.setItem(DISCOVERY_BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      storageUnavailable = true;
    }

    window.dispatchEvent(new CustomEvent<BookmarkChange>(BOOKMARKS_CHANGE_EVENT, { detail: { ids: next, added } }));
    return storageUnavailable;
  }, []);

  return { saved, toggleSave, justSaved };
}
