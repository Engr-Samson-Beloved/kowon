import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ArrowRight, Search, Globe2, Monitor, Scissors, Camera, BookOpen, Wrench, Sparkles, ShieldCheck, Building2, Wallet, Check, MoveUpRight } from "lucide-react";
import Navbar from "@/components/navbar";
import ScrollAnimate from "@/components/scroll-animate";
import styles from "./landing.module.css";

const categories = [
  { name: "Design & development", query: "Code & Dev", icon: Monitor, text: "Build your next big thing", color: "lilac" },
  { name: "Fashion & crafts", query: "Fashion & Crafts", icon: Scissors, text: "Made with a personal touch", color: "sand" },
  { name: "Photography & video", query: "Visual Media", icon: Camera, text: "Tell your story beautifully", color: "rose" },
  { name: "Beauty & style", query: "Beauty & Style", icon: Sparkles, text: "Show up as your best self", color: "sage" },
  { name: "Repairs & technical", query: "Technical Services", icon: Wrench, text: "Practical skills, real solutions", color: "blue" },
  { name: "Learning & tutoring", query: "Academics", icon: BookOpen, text: "Make your next breakthrough", color: "peach" },
];
const marketplace = (category: string) => `/marketplace?tab=showcase&category=${encodeURIComponent(category)}`;

export default function Page() {
  return (
    <div className={styles.landing}>
      <div className={styles.announcement}><span className={styles.dot} /> Born on campus. Growing beyond borders. <a href="#our-story">Meet the next chapter <ArrowUpRight size={13} /></a></div>
      <Navbar />
      <main>
        <section className={`${styles.container} ${styles.hero}`}>
          <div className={styles.heroCopy}>
            <div className={styles.eyebrow}><span /> Local skills. Limitless possibilities.</div>
            <h1>Big ideas meet<br /><span>their people.</span></h1>
            <p className={styles.lead}>Find the talent to bring it to life. From a website for your business to a tailor around the corner, good work starts on KÓ WON.</p>
            <form action="/marketplace" className={styles.search} role="search">
              <Search size={21} aria-hidden="true" /><input name="q" aria-label="What service are you looking for?" placeholder="What do you need done?" /><button type="submit" aria-label="Search marketplace"><ArrowRight size={22} /></button>
            </form>
            <div className={styles.popular}><span>Try:</span>{["Code & Dev", "Fashion & Crafts", "Visual Media"].map((name) => <Link key={name} href={marketplace(name)}>{name}<ArrowUpRight size={12} /></Link>)}</div>
            <div className={styles.heroActions}><Link href="/auth/signup" className={styles.textLink}>Put your skills to work <ArrowUpRight size={17} /></Link><span>No matter where you start.</span></div>
          </div>
          <div className={styles.heroVisual} aria-label="Illustrated examples of creative and local services">
            <div className={styles.visualTop}><span className={styles.dot} /> A world of skills, closer to you <Globe2 size={17} /></div>
            <div className={styles.visualGrid}>
              <Link href={marketplace("Code & Dev")} className={`${styles.artCard} ${styles.designArt}`}>
                <div className={styles.miniBrowser}><div><i /><i /><i /></div><div className={styles.browserBody}><span>MAKE<br />YOUR<br /><b>MARK.</b></span><div className={styles.orbit} /></div><small>YOUR NEXT BIG IDEA ↗</small></div>
                <div className={styles.artLabel}><span>Digital possibilities</span><ArrowUpRight size={19} /></div>
              </Link>
              <Link href={marketplace("Fashion & Crafts")} className={`${styles.artCard} ${styles.fashionArt}`}><div className={styles.fabric}><span /><span /><span /><span /></div><Scissors size={38} strokeWidth={1.2} className={styles.scissors} /><div className={styles.artLabel}><span>Made with care</span><ArrowUpRight size={19} /></div></Link>
              <Link href={marketplace("Visual Media")} className={`${styles.artCard} ${styles.photoArt}`}><Camera size={76} strokeWidth={1} /><div className={styles.artLabel}><span>A fresh perspective</span><ArrowUpRight size={19} /></div></Link>
              <div className={`${styles.artCard} ${styles.communityArt}`}><span className={styles.communitySymbol}>k<span>✳</span></span><p>Different skills.<br /><strong>Shared ambition.</strong></p><small>THE KÓ WON COMMUNITY</small></div>
            </div>
            <div className={styles.visualNote}><span className={styles.noteIcon}><Check size={15} /></span> Online expertise. Real-world craft.<span className={styles.noteArrow}>↗</span></div>
          </div>
        </section>
        <div className={styles.beliefStrip}><div className={styles.container}><span>For the doers.<br /><strong>And the dreamers.</strong></span><p><Monitor size={21} /> Digital & remote</p><p><Wrench size={21} /> Local & hands-on</p><p><Globe2 size={21} /> Rooted in Nigeria. Looking to Africa.</p></div></div>

        <section className={`${styles.container} ${styles.section}`} id="marketplace">
          <ScrollAnimate><div className={styles.sectionHead}><div><div className={styles.eyebrow}>There’s a skill for that</div><h2>What’s on your to-do list?</h2></div><Link href="/marketplace" className={styles.textLink}>Explore the marketplace <ArrowUpRight size={18} /></Link></div></ScrollAnimate>
          <div className={styles.categoryGrid}>{categories.map(({name, query, icon: Icon, text, color}, index) => <ScrollAnimate key={name} delay={index * 45}><Link href={marketplace(query)} className={`${styles.categoryCard} ${styles[color]}`}><div className={styles.categoryTop}><span><Icon size={27} strokeWidth={1.5} /></span><ArrowUpRight size={19} /></div><h3>{name}</h3><p>{text}</p></Link></ScrollAnimate>)}</div>
        </section>

        <section className={`${styles.container} ${styles.paths}`} id="how-it-works">
          <ScrollAnimate className={styles.clientPath}><div className={styles.eyebrow}>For your next project</div><h2>Less searching.<br />More getting it done.</h2><p>Discover services, explore profiles, and connect with people who understand the brief.</p><ol><li><span>01</span> Find a skill that fits your idea</li><li><span>02</span> Talk scope, timing, and expectations</li><li><span>03</span> Take the next step together</li></ol><Link href="/marketplace" className={styles.button}>Find your person <ArrowUpRight size={18} /></Link></ScrollAnimate>
          <ScrollAnimate className={styles.talentPath} delay={100}><div className={styles.eyebrow}>For your next opportunity</div><div className={styles.talentGraphic} aria-hidden="true"><span>YOUR SKILL</span><MoveUpRight size={70} strokeWidth={1} /><span>YOUR NEXT CHAPTER</span></div><h2>You bring the skill.<br />Let’s open doors.</h2><p>Student, maker, or independent professional—your work deserves to be seen. Join the community and explore opportunities.</p><Link href="/auth/signup" className={styles.textLink}>Start your journey <ArrowUpRight size={18} /></Link></ScrollAnimate>
        </section>

        <section className={`${styles.container} ${styles.section}`} id="our-story"><ScrollAnimate><div className={styles.story}><div><div className={styles.eyebrow}>A bigger stage. The same spirit.</div><h2>Born on campus.<br />Built for what’s next.</h2></div><div><p>KÓ WON started with a simple belief: great talent shouldn’t be hard to find, and opportunity shouldn’t depend on where you begin.</p><p>Our student roots stay with us as we grow toward a broader African marketplace—connecting independent talent, local services, and businesses with people who need them.</p><span className={styles.storySignature}>KÓ WON <span>It’s affordable. It’s possible.</span></span></div></div></ScrollAnimate></section>

        <section className={styles.futureSection} id="roadmap"><div className={`${styles.container} ${styles.section}`}><ScrollAnimate><div className={styles.sectionHead}><div><div className={styles.eyebrow}>On the horizon · Planned features</div><h2>More confidence.<br />More room to grow.</h2></div><p className={styles.headNote}>A look at what we’re building toward. These features are not available yet; launch details will be shared as they’re ready.</p></div></ScrollAnimate><div className={styles.futureGrid}>{[
          {icon:Building2, title:"A home for your business", text:"Dedicated business profiles to showcase your brand, portfolio, and services—not just post jobs."},
          {icon:ShieldCheck, title:"Trust you can build on", text:"Planned business verification, including CAC checks in Nigeria, search visibility for verified businesses, reviews, and reporting tools."},
          {icon:Wallet, title:"Clearer payment protection", text:"Proposed escrow to hold and release payments against agreed work, with clear terms and dispute handling before launch."},
          {icon:Sparkles, title:"A smarter first impression", text:"AI-assisted listing descriptions and product-photo improvements, designed to help your work stand out."},
        ].map(({icon:Icon,title,text})=><article key={title} className={styles.futureCard}><Icon size={24} strokeWidth={1.5}/><h3>{title}</h3><p>{text}</p></article>)}</div><div className={styles.pricingNote}><span>Growing thoughtfully.</span><p>We’re exploring subscriptions and transaction-based fees as we expand beyond Nigeria. Pricing, supported markets, and terms will be clear before you commit.</p></div></div></section>

        <section className={`${styles.container} ${styles.finalSection}`}><ScrollAnimate><div className={styles.finalCta}><span className={styles.eyebrow}>Your next move starts here</span><h2>There’s a world of talent.<br /><span>Make it part of your story.</span></h2><div><Link href="/marketplace" className={styles.button}>Explore services <ArrowUpRight size={18}/></Link><Link href="/auth/signup" className={styles.outlineButton}>Offer your skills <ArrowUpRight size={18}/></Link></div></div></ScrollAnimate></section>
      </main>
      <footer className={styles.footer}><div className={styles.container}><div className={styles.footerTop}><div><Link href="/" className={styles.footerBrand}><Image src="/kowon.png" alt="" width={30} height={30}/>KÓ WON</Link><p>Local skills. Bigger possibilities.<br />From Nigeria, toward Africa.</p></div><div><h3>Explore</h3><Link href="/marketplace">Find services</Link><Link href="/marketplace?tab=exchange">Find opportunities</Link><Link href="/marketplace?tab=products">Discover products</Link></div><div><h3>Be part of it</h3><Link href="/auth/signup">Join the community</Link><Link href="/auth/login">Sign in</Link><a href="#our-story">Our story</a></div><div><h3>What’s next</h3><a href="#roadmap">Business profiles</a><a href="#roadmap">Trust & payment roadmap</a><a href="#roadmap">Planned pricing</a></div></div><div className={styles.footerBottom}><span>© {new Date().getFullYear()} KÓ WON</span><span>Rooted in community. Moving with ambition.</span></div></div></footer>
    </div>
  );
}
