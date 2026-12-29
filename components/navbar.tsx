"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ResponsiveImage from "@/components/responsive-image";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { Menu, X, ArrowUpRight, LogOut, LayoutDashboard, ChevronDown, ChartNoAxesCombined } from "lucide-react";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import SavedBookmarkIcon from "@/components/discovery/saved-bookmark-icon";
import { useDiscoveryBookmarks } from "@/components/discovery/use-discovery-bookmarks";
import { getDashboardPath } from "@/lib/auth-helpers";
import { appHref } from "@/lib/app-links";
import Logo from "@/components/logo";
import NotificationsBell from "@/components/notifications-bell";

function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [dashboardIdentity, setDashboardIdentity] = useState<{ userId: string; fullName: string | null; avatarUrl: string | null; role: string | null } | null>(null);
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { saved, justSaved } = useDiscoveryBookmarks();
  const account = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    let mounted = true;
    void supabase.auth.getSession().then(({data})=>{if(mounted) setUser(data.session?.user ?? null);});
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, session)=>setUser(session?.user ?? null));
    return ()=>{mounted=false;subscription.unsubscribe();};
  },[]);
  useEffect(()=>{
    const close = (event: KeyboardEvent) => {if(event.key === "Escape") {setOpen(false);setAccountOpen(false);menuButton.current?.focus();}};
    const outside = (event: MouseEvent) => {if(account.current && !account.current.contains(event.target as Node))setAccountOpen(false);};
    document.addEventListener("keydown",close);document.addEventListener("click",outside);
    return ()=>{document.removeEventListener("keydown",close);document.removeEventListener("click",outside);};
  },[]);
  const discovery = pathname === "/discover";
  const dashboard = pathname.startsWith("/dashboard");
  const personalizedHeader = dashboard || (discovery && Boolean(user));
  useEffect(() => {
    if (!personalizedHeader || !user) return;
    let active = true;
    void supabase.from("profiles").select("full_name, avatar_url, role").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (active) setDashboardIdentity(data ? { userId: user.id, fullName: data.full_name, avatarUrl: data.avatar_url, role: data.role } : null);
    });
    return () => { active = false; };
  }, [personalizedHeader, user]);
  const profileIdentity = dashboardIdentity?.userId === user?.id ? dashboardIdentity : null;
  const displayName = profileIdentity?.fullName || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "there";
  const firstName = displayName.trim().split(/\s+/)[0] || "there";
  const rawAvatar = profileIdentity?.avatarUrl || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const avatarUrl = typeof rawAvatar === "string" ? rawAvatar : "";
  const dashboardHref = pathname.startsWith("/dashboard/artisan") ? "/dashboard/artisan" : getDashboardPath(profileIdentity?.role || user?.user_metadata?.role);
  const close = ()=>{setOpen(false);setAccountOpen(false);};
  return <header className={`site-header${dashboard ? " dashboard-header" : ""}${discovery && user ? " discovery-header" : ""}`}><div className="site-nav app-container">
    {personalizedHeader ? <div className="dashboard-greeting"><span className="dashboard-greeting-avatar">{avatarUrl ? <ResponsiveImage src={avatarUrl} alt="" width={88} height={88} sizes="44px"/> : firstName.slice(0,1).toUpperCase()}</span><span>Hi, <strong>{firstName}</strong></span></div> : <Link href={pathname === "/" ? "/" : "/discover"} className="site-brand" aria-label="KÒ WÓN home" onClick={close}><Logo size={40}/><span>KÒ WÓN</span></Link>}
    {!dashboard && <nav className="desktop-nav" aria-label="Main navigation"><Link href={appHref("/discover")} aria-current={discovery ? "page" : undefined}>Discover</Link><Link href={appHref("/discover?view=Jobs")} onClick={close}>Earn</Link>{discovery ? <Link href={appHref("/discover?saved=1")} aria-label={`Saved items${saved.length ? `, ${saved.length}` : ""}`}><SavedBookmarkIcon count={saved.length} pulse={justSaved} size={16}/><span>Saved</span></Link> : <Link href={appHref("/dashboard/inbox")} onClick={close}>Messages</Link>}</nav>}
    <div className="nav-actions">{user ? personalizedHeader ? <><NotificationsBell userId={user.id} /><Link className="dashboard-analytics-link" href={appHref(dashboardHref)} aria-label="Open your dashboard" title="Dashboard"><ChartNoAxesCombined size={23}/></Link></> : <><NotificationsBell userId={user.id} /><div className="account-menu" ref={account}><button className="account-button" onClick={()=>setAccountOpen(!accountOpen)} aria-expanded={accountOpen} aria-controls="account-links" aria-label="Your account"><span>{avatarUrl ? <ResponsiveImage src={avatarUrl} alt="" width={62} height={62} sizes="31px"/> : (user.user_metadata?.full_name || user.user_metadata?.name || user.email || "Y").slice(0,1).toUpperCase()}</span><ChevronDown size={14}/></button>{accountOpen && <div id="account-links" className="account-links"><Link href={appHref(getDashboardPath(user.user_metadata?.role))} onClick={close}><LayoutDashboard size={17}/>My account</Link><Link href={appHref(`/profile/${user.id}`)} onClick={close}>My public profile</Link><Link href={appHref("/profile/edit")} onClick={close}>Edit my profile</Link><button onClick={async()=>{await supabase.auth.signOut();syncAuthCookie(false);close();router.push(appHref("/discover"));router.refresh();}}><LogOut size={17}/>Sign out</button></div>}</div></> : <><Link href={appHref("/auth/login?redirect=%2Fdiscover")} className="nav-signin" onClick={close}>Sign in</Link><Link href={appHref("/discover")} className="button-primary nav-join" onClick={close}>Get started<ArrowUpRight size={16}/></Link></>}
    {!dashboard && !discovery && <button ref={menuButton} className="mobile-menu-button" onClick={()=>setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation">{open ? <X size={23}/> : <Menu size={23}/>}</button>}</div>
  </div>{open && <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation"><Link href={appHref("/discover")} onClick={close}>Discover<ArrowUpRight size={17}/></Link><Link href={appHref("/discover?view=Jobs")} onClick={close}>Earn<ArrowUpRight size={17}/></Link>{discovery ? <Link href={appHref("/discover?saved=1")} aria-label={`Saved items${saved.length ? `, ${saved.length}` : ""}`} onClick={close}><span className="inline-flex items-center gap-2"><SavedBookmarkIcon count={saved.length} pulse={justSaved} size={16}/>Saved</span><ArrowUpRight size={17}/></Link> : <Link href={appHref("/dashboard/inbox")} onClick={close}>Messages<ArrowUpRight size={17}/></Link>}<Link href={appHref(user ? getDashboardPath(user.user_metadata?.role) : "/auth/signup?redirect=%2Fprofile%2Fedit%3Fonboarding%3D1")} onClick={close}>{user ? "My account" : "Join KÒ WÓN"}<ArrowUpRight size={17}/></Link></nav>}</header>;
}
export default function Navbar() {return <Suspense fallback={<header className="site-header"><div className="app-container site-nav" aria-hidden="true"/></header>}><Navigation/></Suspense>;}
