"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { Menu, X, MessageSquare, ArrowUpRight, LogOut, LayoutDashboard } from "lucide-react";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import { getDashboardPath } from "@/lib/auth-helpers";
import Logo from "@/components/logo";
import NotificationsBell from "@/components/notifications-bell";

function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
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
  const links = [{view:"Businesses",name:"Businesses"},{view:"Talent",name:"Talent"},{view:"Jobs",name:"Opportunities"}];
  const close = ()=>{setOpen(false);setAccountOpen(false);};
  return <header className="site-header"><div className="site-nav app-container">
    <Link href={pathname === "/" ? "/" : "/discover"} className="site-brand" aria-label="KÒ WÓN home" onClick={close}><Logo size={40}/><span>KÒ WÓN</span></Link>
    <nav className="desktop-nav" aria-label="Main navigation"><Link href="/discover" aria-current={discovery ? "page" : undefined}>Discover</Link>{links.map(({view,name})=><Link key={view} href={`/discover?view=${view}`} onClick={close} >{name}</Link>)}</nav>
    <div className="nav-actions">{user ? <>{discovery && <><NotificationsBell userId={user.id} /><Link href="/dashboard/inbox" className="nav-messages" aria-label="Your messages"><MessageSquare size={20}/></Link></>}<div className="account-menu" ref={account}><button className="account-button" onClick={()=>setAccountOpen(!accountOpen)} aria-expanded={accountOpen} aria-controls="account-links" aria-label="Your account">{(user.user_metadata?.full_name || user.user_metadata?.name || user.email || "Y").slice(0,1).toUpperCase()}</button>{accountOpen && <div id="account-links" className="account-links"><Link href={getDashboardPath(user.user_metadata?.role)} onClick={close}><LayoutDashboard size={17}/>My account</Link><Link href={`/profile/${user.id}`} onClick={close}>My public profile</Link><Link href="/profile/edit" onClick={close}>Edit my profile</Link><button onClick={async()=>{await supabase.auth.signOut();syncAuthCookie(false);close();router.push("/");router.refresh();}}><LogOut size={17}/>Sign out</button></div>}</div></> : <><Link href={pathname === "/" ? "/discover" : "/auth/login?redirect=/discover"} className="nav-signin" onClick={close}>Sign in</Link><Link href={pathname === "/" ? "/discover" : "/auth/signup?redirect=/discover"} className="button-primary nav-join" onClick={close}>Get started<ArrowUpRight size={16}/></Link></>}
    <button ref={menuButton} className="mobile-menu-button" onClick={()=>setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation">{open ? <X size={23}/> : <Menu size={23}/>}</button></div>
  </div>{open && <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation"><Link href="/discover" onClick={close}>Discover<ArrowUpRight size={17}/></Link>{links.map(({view,name})=><Link key={view} href={`/discover?view=${view}`} onClick={close}>{name}<ArrowUpRight size={17}/></Link>)}<Link href={user ? getDashboardPath(user.user_metadata?.role) : pathname === "/" ? "/discover" : "/auth/signup?redirect=/discover"} onClick={close}>{user ? "My account" : "Join KÒ WÓN"}<ArrowUpRight size={17}/></Link></nav>}</header>;
}
export default function Navbar() {return <Suspense fallback={<header className="site-header"><div className="app-container site-nav"><Link href="/" className="site-brand">KÒ WÓN</Link></div></header>}><Navigation/></Suspense>;}
