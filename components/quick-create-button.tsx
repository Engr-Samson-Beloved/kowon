"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Briefcase, CirclePlus, Package, Store, Wrench, X } from "lucide-react";
import { supabase } from "@/components/supabase-client";
import styles from "./quick-create-button.module.css";

type CreateKind = "storefront" | "service" | "product" | "project";

const createActions = [
  { kind: "storefront", title: "Create a storefront", description: "Show your business and products on Kowon.", icon: Store },
  { kind: "service", title: "Add a service", description: "List the work people can book or request.", icon: Wrench },
  { kind: "product", title: "Add a product", description: "Add an item to your Kowon shop.", icon: Package },
  { kind: "project", title: "Post a project", description: "Describe the work you need help with.", icon: Briefcase },
] as const;

function targetFor(kind: CreateKind) {
  if (kind === "storefront") return "/profile/edit?onboarding=1";
  return kind === "project"
    ? "/dashboard/client?quickAction=create-project"
    : `/dashboard/artisan?quickAction=add-${kind}`;
}

export default function QuickCreateButton({ className, iconSize = 28 }: { className: string; iconSize?: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstActionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    firstActionRef.current?.focus();
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])")
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const selectAction = async (kind: CreateKind) => {
    setOpen(false);
    const target = targetFor(kind);
    let signedIn = false;
    try {
      const { data } = await supabase.auth.getSession();
      signedIn = Boolean(data.session);
    } catch {
      signedIn = false;
    }

    if (!signedIn) {
      router.push(`/auth/signup?redirect=${encodeURIComponent(target)}`);
      return;
    }

    const currentFormIsOpen =
      (pathname === "/dashboard/artisan" && kind !== "project") ||
      (pathname === "/dashboard/client" && kind === "project");
    if (currentFormIsOpen) {
      window.dispatchEvent(new CustomEvent("kowon:dashboard-create", { detail: { kind } }));
      return;
    }

    router.push(target);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`${className}${open ? ` ${styles.triggerOpen}` : ""}`}
        aria-label={open ? "Close create menu" : "Open create menu"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "kowon-quick-create-menu" : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <CirclePlus size={iconSize} />
      </button>
      {open && (
        <>
          <div className={styles.scrim} aria-hidden="true" onClick={close} />
          <div
            ref={dialogRef}
            className={styles.menu}
            id="kowon-quick-create-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="kowon-quick-create-title"
          >
            <div className={styles.header}>
              <div>
                <span className={styles.eyebrow}>Quick create</span>
                <h2 className={styles.title} id="kowon-quick-create-title">What would you like to do?</h2>
              </div>
              <button type="button" className={styles.close} onClick={close} aria-label="Close create menu">
                <X size={20} />
              </button>
            </div>
            <div className={styles.actions}>
              {createActions.map(({ kind, title, description, icon: Icon }, index) => (
                <button
                  ref={index === 0 ? firstActionRef : undefined}
                  className={styles.action}
                  key={kind}
                  type="button"
                  onClick={() => void selectAction(kind)}
                >
                  <span className={styles.actionIcon}><Icon size={21} /></span>
                  <span className={styles.actionCopy}>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                  <ArrowRight size={18} className={styles.actionArrow} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
