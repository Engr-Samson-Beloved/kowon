"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/components/supabase-client";

const storefrontSetupPath = "/profile/edit?onboarding=1";

export default function CreateStorefrontButton({
  className,
  children = "Create your storefront",
}: {
  className?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);

  const openSetup = async () => {
    if (opening) return;
    setOpening(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        router.push(storefrontSetupPath);
      } else {
        router.push(`/auth/signup?redirect=${encodeURIComponent(storefrontSetupPath)}`);
      }
    } catch {
      router.push(`/auth/signup?redirect=${encodeURIComponent(storefrontSetupPath)}`);
    } finally {
      setOpening(false);
    }
  };

  return (
    <button type="button" className={className} onClick={openSetup} aria-busy={opening}>
      {children}
    </button>
  );
}
