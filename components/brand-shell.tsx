import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Logo from "@/components/logo";
import cameraPhoto from "@/public/FrontPage/videographer.jpeg";
import heritagePhoto from "@/public/FrontPage/african-heritage.jpeg";
import fashionPhoto from "@/public/FrontPage/_.jpeg";
import beautyPhoto from "@/public/FrontPage/Makeup.jpeg";
import styles from "./brand.module.css";

export function BrandStar({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M50 3v94M3 50h94M17 17l66 66M17 83l66-66" stroke="currentColor" strokeWidth="13" /></svg>;
}

export default function BrandShell({ mode, children }: { mode: "login" | "signup"; children: ReactNode }) {
  const joining = mode === "signup";
  return (
    <div className={styles.auth}>
      <header className={styles.authHeader}>
        <Link href="/" className={styles.brand} aria-label="KÓ WON home"><Logo size={31} />KÓ WON</Link>
        <Link href="/" className={styles.backLink}><ArrowLeft size={16} />Back to home</Link>
      </header>
      <main className={styles.authLayout}>
        <aside className={`${styles.authArt} ${joining ? styles.joinArt : styles.loginArt}`} aria-label="Part of the KÓ WON community">
          <div className={styles.artPattern} aria-hidden="true" />
          <div className={styles.artIntro}>
            <p className={styles.eyebrow}>Nigerian roots. African ambition.</p>
            <h2>{joining ? <>Your people.<br /><em>Your possibilities.</em></> : <>Good hands.<br /><em>Good to be back.</em></>}</h2>
          </div>
          <div className={styles.authComposition}>
            <div className={styles.artSun} aria-hidden="true" />
            <div className={styles.authPortrait}>
              <Image src={joining ? heritagePhoto : cameraPhoto} alt={joining ? "African fashion expressed through a patterned headwrap and beaded jewellery" : "A videographer focused on his camera work"} fill preload placeholder="blur" sizes="(max-width: 760px) 160px, (max-width: 1240px) 30vw, 360px" style={{ objectPosition: joining ? "50% 28%" : "50% 37%" }} />
            </div>
            <div className={styles.authDetail}><Image src={joining ? fashionPhoto : beautyPhoto} alt={joining ? "Gold embroidery on a traditional outfit" : "A makeup artist putting care into a beauty look"} fill placeholder="blur" sizes="(max-width: 760px) 85px, 160px" style={{ objectPosition: joining ? "50% 40%" : "50% 26%" }} /></div>
            <BrandStar className={styles.authStar} />
            <span className={styles.artSignature}>{joining ? "A little more you." : "Right where you belong."}</span>
          </div>
          <div className={styles.artFoot}><span>Different skills. One shared spirit.</span><ArrowUpRight size={20} /></div>
        </aside>
        <section className={styles.formArea} aria-label={joining ? "Create your KÓ WON account" : "Sign in to KÓ WON"}>
          <div className={styles.formInner}>
            <p className={styles.formEyebrow}>{joining ? "A new beginning / Join KÓ WON" : "Your next move / Sign in"}</p>
            {children}
            <p className={styles.formFoot}>Rooted in community. Moving with ambition.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
