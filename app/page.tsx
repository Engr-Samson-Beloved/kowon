import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ArrowRight, Search, Plus } from "lucide-react";
import Navbar from "@/components/navbar";
import ScrollAnimate from "@/components/scroll-animate";
import { appHref } from "@/lib/app-links";
import styles from "./landing.module.css";
import trainingPhoto from "@/public/FrontPage/computer-training.jpeg";
import fashionPhoto from "@/public/FrontPage/_.jpeg";
import cameraPhoto from "@/public/FrontPage/videographer.jpeg";
import beautyPhoto from "@/public/FrontPage/Makeup.jpeg";
import repairPhoto from "@/public/FrontPage/REpair2.jpeg";
import heritagePhoto from "@/public/FrontPage/african-heritage.jpeg";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const marketplace = (category: string) => appHref(`/discover?view=Services&category=${encodeURIComponent(category)}`);

function Asterisk({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M50 3v94M3 50h94M17 17l66 66M17 83l66-66" stroke="currentColor" strokeWidth="13" /></svg>;
}

export default function Page() {
  return (
    <div className={styles.landing}>
      <Navbar />
      <main>
        <section className={`${styles.wrap} ${styles.hero}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span className={styles.littleDiamond} /> Nigerian roots. African ambition.</p>
            <h1>Good hands.<br /><em>Great things.</em></h1>
            <p className={styles.heroLead}>The tailor who gets your style. The creative who sees your vision. The person who can fix it. Find your people on KÒ WÓN.</p>
            <form action={appHref("/discover")} role="search" className={styles.search}>
              <Search size={21} aria-hidden="true" />
              <input name="q" aria-label="What do you need help with?" placeholder="What do you need help with?" />
              <button type="submit" aria-label="Find a service"><ArrowRight size={22} /></button>
            </form>
            <div className={styles.quickLinks}><span>A place to start:</span><Link href={marketplace("Fashion & Crafts")}>Fashion</Link><Link href={marketplace("Beauty & Style")}>Beauty</Link><Link href={marketplace("Technical Services")}>Repairs</Link></div>
            <Link href={appHref("/discover")} className={styles.underlined}>Your skill belongs here too <ArrowUpRight size={19} /></Link>
          </div>
          <div className={styles.heroArt}>
            <div className={styles.sunDisc} aria-hidden="true" />
            <div className={styles.stitchLine} aria-hidden="true" />
            <div className={styles.heroPortrait}>
              <Image src={cameraPhoto} alt="A videographer focused on his camera work" fill preload placeholder="blur" sizes="(max-width: 760px) 64vw, (max-width: 1240px) 33vw, 410px" style={{ objectPosition: "48% 42%" }} />
            </div>
            <div className={styles.heroCloth}>
              <Image src={fashionPhoto} alt="Gold embroidery on a navy-blue traditional outfit" fill placeholder="blur" sizes="(max-width: 760px) 30vw, 185px" style={{ objectPosition: "50% 38%" }} />
            </div>
            <div className={styles.heroBeauty}>
              <Image src={beautyPhoto} alt="A makeup artist adding the finishing touches to a beauty look" fill placeholder="blur" sizes="(max-width: 760px) 33vw, 190px" style={{ objectPosition: "50% 27%" }} />
            </div>
            <Asterisk className={styles.heroStar} />
            <span className={styles.verticalNote}>CREATIVITY LIVES HERE.</span>
            <div className={styles.heroSignature}>Different skills.<br /><em>One shared spirit.</em><span>↗</span></div>
          </div>
        </section>

        <div className={styles.wovenBand} aria-hidden="true"><span>MADE HERE.</span><Asterisk /><span>FOUND HERE.</span><Asterisk /><span>BUILT TOGETHER.</span><Asterisk /></div>

        <section id="marketplace" className={`${styles.wrap} ${styles.introduction}`}>
          <ScrollAnimate><p className={styles.eyebrow}>Everyday needs. Extraordinary people.</p><div className={styles.sectionHeading}><h2>There’s someone<br /><em>for that.</em></h2><div><p>From something made by hand to something built online. There’s a whole world of skill to discover.</p><Link href={appHref("/discover")} className={styles.underlined}>Explore all services <ArrowUpRight size={19} /></Link><br/><Link href={appHref("/discover?view=Businesses")} className={styles.underlined}>Find businesses by area <ArrowUpRight size={19} /></Link></div></div></ScrollAnimate>
        </section>

        <section className={styles.styleScene} aria-labelledby="style-heading">
          <div className={styles.fabricPattern} aria-hidden="true" />
          <div className={`${styles.wrap} ${styles.styleComposition}`}>
            <div className={styles.styleImages}>
              <div className={styles.heritagePortrait}><Image src={heritagePhoto} alt="A woman wearing a vibrant patterned headwrap, matching fabric, and beaded jewellery" fill placeholder="blur" sizes="(max-width: 760px) 65vw, 380px" style={{ objectPosition: "50% 32%" }} /></div>
              <div className={styles.makeupPortrait}><Image src={beautyPhoto} alt="Detailed makeup being applied by hand" fill placeholder="blur" sizes="(max-width: 760px) 43vw, 260px" style={{ objectPosition: "50% 24%" }} /></div>
              <span className={styles.handwritten}>A little more you.</span>
              <Asterisk className={styles.styleStar} />
            </div>
            <div className={styles.styleCopy}>
              <ScrollAnimate><p className={styles.eyebrow}>Wear it. Own it. Feel it.</p><h2 id="style-heading">Our style.<br /><em>Your signature.</em></h2><p>A fresh look for the big day. An outfit that fits just right. Find the hands that make you feel like yourself.</p></ScrollAnimate>
              <div className={styles.sceneLinks}>
                <Link href={marketplace("Beauty & Style")}><span><small>01 / YOUR NEXT LOOK</small>Beauty & style</span><ArrowUpRight /></Link>
                <Link href={marketplace("Fashion & Crafts")}><span><small>02 / SOMETHING MADE FOR YOU</small>Fashion & crafts</span><ArrowUpRight /></Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.createScene} aria-labelledby="create-heading">
          <div className={styles.createBackdrop} aria-hidden="true">CREATE</div>
          <div className={`${styles.wrap} ${styles.createComposition}`}>
            <div className={styles.createCopy}><ScrollAnimate><p className={styles.eyebrow}>For the moments. For the movement.</p><h2 id="create-heading">You have<br />a story.<br /><em>Make it seen.</em></h2><p>Your first product shoot. The day everyone comes together. A new chapter for your brand. Connect with people who know how to capture it.</p><Link href={marketplace("Visual Media")} className={styles.lightLink}>Find photography & video <ArrowUpRight size={21} /></Link></ScrollAnimate></div>
            <figure className={styles.cameraFigure}><div className={styles.cameraImage}><Image src={cameraPhoto} alt="A videographer using a professional camera and stabiliser outdoors" fill placeholder="blur" sizes="(max-width: 760px) 85vw, 480px" style={{ objectPosition: "50% 42%" }} /></div><figcaption>Behind every good story, someone sees it differently.</figcaption><Asterisk className={styles.cameraStar} /></figure>
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.learnScene}`} aria-labelledby="learn-heading">
          <div className={styles.learningHeading}><ScrollAnimate><p className={styles.eyebrow}>Pass it on. Build something new.</p><h2 id="learn-heading">The next big thing<br />starts with <em>“show me.”</em></h2></ScrollAnimate><span className={styles.chapterMark} aria-hidden="true">↗</span></div>
          <figure className={styles.learningPhoto}><Image src={trainingPhoto} alt="People practising computer skills together in a training classroom" fill placeholder="blur" sizes="(max-width: 1240px) calc(100vw - 40px), 1160px" style={{ objectPosition: "50% 40%" }} /><figcaption>Curiosity is a good place to start.</figcaption></figure>
          <div className={styles.learningLinks}><p>Pick up a skill. Get a website for your shop. Find someone who can help you take that next step.</p><div><Link href={marketplace("Academics")} className={styles.underlined}>Learning & mentoring <ArrowUpRight size={20} /></Link><Link href={marketplace("Code & Dev")} className={styles.underlined}>Websites & design <ArrowUpRight size={20} /></Link></div></div>
        </section>

        <section className={styles.repairScene} aria-labelledby="repair-heading"><div className={`${styles.wrap} ${styles.repairComposition}`}><figure className={styles.repairPhoto}><Image src={repairPhoto} alt="A mechanic’s hands holding spanners next to a car" fill placeholder="blur" sizes="(max-width: 760px) 70vw, 310px" style={{ objectPosition: "45% 35%" }} /></figure><div><p className={styles.eyebrow}>The hands that keep us moving.</p><h2 id="repair-heading">Broken? Stuck?<br /><em>Let’s fix it.</em></h2><p>From a quick repair to a job that needs a toolbox, find someone who knows what to do.</p><Link href={marketplace("Technical Services")} className={styles.underlined}>Find repairs & technical help <ArrowUpRight size={20} /></Link></div><span className={styles.repairSymbol} aria-hidden="true">✳</span></div></section>

        <section id="our-story" className={`${styles.wrap} ${styles.story}`}>
          <div className={styles.storyMark} aria-hidden="true">k<span>✳</span><small>ROOTED HERE.<br />GOING FURTHER.</small></div>
          <div><ScrollAnimate><p className={styles.eyebrow}>KÒ WÓN · Our story is still being written.</p><h2>Small beginnings.<br /><em>Bigger possibilities.</em></h2><p>We started with student talent and a simple belief: good work should be within reach.</p><p>That belief is growing. From our Nigerian roots toward a wider African marketplace for independent talent, local services, and businesses. More people. More possibilities. The same community spirit.</p><Link href={appHref("/discover")} className={styles.underlined}>Be part of what’s next <ArrowUpRight size={20} /></Link></ScrollAnimate></div>
        </section>

        <section id="roadmap" className={styles.roadmap}><div className={styles.wrap}><div className={styles.roadmapHeading}><p className={styles.eyebrow}>A look ahead · Planned, not live yet</p><h2>Growing with<br /><em>the way you work.</em></h2><p>Our next chapter is about helping you show up, stand out, and work with more confidence.</p></div><div className={styles.roadmapList}>{[
          ["A home for your business", "Create a business profile with your name, location, and details so people can discover your business."],
          ["More confidence in who you choose", "We’re planning business verification, including CAC checks in Nigeria, search visibility for verified businesses, customer reviews, and reporting tools."],
          ["Payment protection & useful AI tools", "Proposed escrow would hold and release payment against agreed work. Planned AI tools would help improve listing descriptions and product photos. Terms and dispute handling will be defined before launch."],
          ["Clear pricing as we grow", "We’re exploring subscriptions and transaction-based fees as we expand beyond Nigeria. Prices, supported markets, and terms will be shared before you commit."],
        ].map(([title,text])=><details key={title}><summary>{title}<Plus size={21} aria-hidden="true" /></summary><p>{text}</p></details>)}</div></div></section>

        <section className={styles.invitation}><div className={styles.invitationPattern} aria-hidden="true"/><div className={styles.wrap}><p className={styles.eyebrow}>For the doers. The dreamers. The everyday makers.</p><h2>Your people.<br /><em>Your possibilities.</em></h2><div className={styles.invitationLinks}><Link href={appHref("/discover?view=Services")}>Find a service <ArrowUpRight size={21}/></Link><Link href={appHref("/auth/signup?redirect=%2Fprofile%2Fedit%3Fonboarding%3D1")}>Offer your skills <ArrowUpRight size={21}/></Link></div></div><Asterisk className={styles.invitationStar}/></section>
      </main>
      <footer className={styles.footer}><div className={styles.wrap}><div className={styles.footerLinks}><p>Local skills. African ambition.</p><nav aria-label="Footer navigation"><Link href={appHref("/discover")}>Marketplace</Link><Link href={appHref("/discover?view=Jobs")}>Find work</Link><Link href={appHref("/auth/login?redirect=%2Fdiscover")}>Sign in</Link><a href="#our-story">Our story</a></nav></div><div className={styles.wordmark}>KÒ WÓN<span>↗</span></div><div className={styles.footerBottom}><span>© {new Date().getFullYear()} KÒ WÓN</span><span>From Nigeria, toward Africa.</span></div></div></footer>
    </div>
  );
}
