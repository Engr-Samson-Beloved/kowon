"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, MessageCircle, UserRound } from "lucide-react";
import Navbar from "@/components/navbar";
import QuickCreateButton from "@/components/quick-create-button";
import dashboardStyles from "@/components/business-dashboard.module.css";
import { supabase } from "@/components/supabase-client";
import { getDashboardPath } from "@/lib/auth-helpers";

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (mounted) setRole(data.session?.user.user_metadata?.role ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setRole(session?.user.user_metadata?.role ?? null);
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const homeHref = pathname === "/dashboard/artisan" ? "/dashboard/artisan" : getDashboardPath(role);
  const isInbox = pathname === "/dashboard/inbox";

  return (
    <>
      <Navbar />
      {children}
      <nav className={dashboardStyles.mobileNav} aria-label="Workspace navigation">
        <Link href={homeHref} prefetch aria-current={pathname === homeHref ? "page" : undefined}>
          <Home size={20} /><span>Home</span>
        </Link>
        <Link href="/discover" prefetch aria-current={pathname === "/discover" ? "page" : undefined}>
          <Compass size={20} /><span>Discover</span>
        </Link>
        <QuickCreateButton className={dashboardStyles.mobileNavAdd} iconSize={30} />
        <Link href="/dashboard/inbox" prefetch aria-current={isInbox ? "page" : undefined}>
          <MessageCircle size={20} /><span>Messages</span>
        </Link>
        <Link href="/profile/edit" prefetch aria-current={pathname === "/profile/edit" ? "page" : undefined}>
          <UserRound size={20} /><span>Profile</span>
        </Link>
      </nav>
    </>
  );
}
