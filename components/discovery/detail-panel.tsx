"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { DiscoveryDetailContext } from "./detail-context";
import styles from "./detail-panel.module.css";
export default function DetailPanel({ children }: { children: ReactNode }) {
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") router.back(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [router]);
  return <section className={styles.panel} role="dialog" aria-modal="true" aria-label="Listing details"><div className={styles.bar}><button ref={closeRef} onClick={() => router.back()} aria-label="Back to Discover"><ChevronLeft size={26}/></button></div><div className={styles.content}><DiscoveryDetailContext.Provider value>{children}</DiscoveryDetailContext.Provider></div></section>;
}
