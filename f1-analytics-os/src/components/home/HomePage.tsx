"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  Activity, ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Gauge, Pause, Play, Trophy,
} from "lucide-react";

const licenseUrl = "https://creativecommons.org/licenses/by-sa/4.0/";

const moments = [
  {
    image: "hamilton-2026",
    event: "Barcelona-Catalunya · 14 June",
    title: "Hamilton wins for Ferrari",
    description: "Lewis Hamilton took his first Grand Prix win for Ferrari, ahead of George Russell and Lando Norris.",
    report: "https://www.formula1.com/en/latest/article/hamilton-claims-stellar-maiden-grand-prix-victory-for-ferrari-in-barcelona-as-antonelli-suffers-shock-retirement.4yCXiPLHUdcnl2BwNpqUIa",
    photo: "Hamilton at the 2026 Australian GP",
    source: "https://commons.wikimedia.org/wiki/File:Ferrari_SF-26_of_Lewis_Hamilton_(028A8067).jpg",
    credit: "Yu Chu Chin",
    position: "60% 51%",
  },
  {
    image: "antonelli-2026",
    event: "Mexico City · 1 November",
    title: "F1’s youngest world champion",
    description: "Kimi Antonelli sealed the Drivers’ Championship with third place in Mexico City at 20 years and 68 days old.",
    report: "https://www.fia.com/news/f1-antonelli-crowned-f1s-youngest-world-champion-verstappen-wins-mexico-city",
    photo: "Antonelli at the 2026 Italian GP",
    source: "https://commons.wikimedia.org/wiki/File:Antonelli_Italian_Grand_Prix_2026.jpg",
    credit: "Gzzz",
    position: "62% 49%",
  },
  {
    image: "leclerc-2026",
    event: "Silverstone · 5 July",
    title: "Leclerc wins at Silverstone",
    description: "Charles Leclerc took the British Grand Prix for Ferrari, the team’s second Grand Prix win of 2026.",
    report: "https://www.formula1.com/en/latest/article/leclerc-wins-dramatic-british-grand-prix-from-russell-and-hamilton-as-antonelli-suffers-issue.3bGl6laB38GIr1PfxJTNmY",
    photo: "Leclerc at the 2026 British GP",
    source: "https://commons.wikimedia.org/wiki/File:Charles_Leclerc_Ferrari_F1_Car_(55383928044).jpg",
    credit: "Jason Puddephatt",
    position: "56% 51%",
  },
];

const tools = [
  { icon: Trophy, title: "Championship standings", text: "Follow the driver and constructor points tables throughout the season.", href: "/dashboard" },
  { icon: Gauge, title: "Race telemetry", text: "Pick a Grand Prix, driver and lap to examine recorded speed, braking, throttle and more.", href: "/dashboard?module=telemetry" },
  { icon: Activity, title: "Commercial intelligence", text: "Track team reach, media coverage and commercial indicators.", href: "/dashboard?module=commercial" },
];

export default function HomePage() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState<boolean>();
  const reducedMotion = useReducedMotion();
  const autoPlay = playing ?? !reducedMotion;
  const moment = moments[active];
  const { scrollYProgress } = useScroll();
  const progress = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useEffect(() => {
    if (!autoPlay) return;
    const interval = window.setInterval(() => setActive((index) => (index + 1) % moments.length), 8000);
    return () => window.clearInterval(interval);
  }, [autoPlay]);

  function goToSlide(index: number) {
    setPlaying(false);
    setActive((index + moments.length) % moments.length);
  }

  return (
    <main className="f1-home">
      {!reducedMotion && <motion.div className="home-scroll-progress" style={{ scaleX: progress }} aria-hidden />}
      <section className="home-hero" aria-label="Formula 1 highlights">
        <div className="home-photo-layer" aria-hidden>
          {moments.map((slide, index) => (
            <div key={slide.image} className={`home-photo ${index === active ? "is-active" : ""}`}>
              <Image src={`/moments/${slide.image}-1920.webp`} alt="" fill sizes="100vw"
                preload={index === 0} loading={index === 0 ? undefined : "lazy"}
                style={{ objectPosition: slide.position }} />
            </div>
          ))}
        </div>
        <div className="home-photo-shade" aria-hidden />
        <header className="home-nav home-wrap">
          <Link className="home-brand" href="/" aria-label="F1 Analytics OS home">
            <Activity size={20} aria-hidden />
            <span>F1 Analytics <b>OS</b></span>
          </Link>
          <nav className="home-nav-links" aria-label="Main">
            <a href="#explore">Explore</a>
            <Link href="/dashboard?module=telemetry">Telemetry</Link>
            <Link href="/dashboard" className="home-nav-action">Dashboard <ArrowUpRight size={15} aria-hidden /></Link>
          </nav>
        </header>

        <div className="home-wrap home-hero-content">
          <div className="home-hero-copy">
            <p className="home-kicker">FORMULA 1 INTELLIGENCE</p>
            <h1>F1 Analytics<br /><em>Operating System.</em></h1>
            <p className="home-intro">Follow the championship, study real lap telemetry, and track the business of Formula 1.</p>
            <div className="home-actions">
              <Link href="/dashboard" className="home-primary">Open dashboard <ArrowUpRight size={18} aria-hidden /></Link>
              <a href="#explore" className="home-secondary">Explore <ArrowDown size={17} aria-hidden /></a>
            </div>
          </div>
          <aside className="home-glass home-moment" aria-label="Race photo slideshow">
            <div className="home-moment-head">
              <span>2026 Race Moments</span>
              <span>{String(active + 1).padStart(2, "0")} / {String(moments.length).padStart(2, "0")}</span>
            </div>
            <div className="home-moment-copy" aria-live={autoPlay ? "off" : "polite"} key={active}>
              <p>{moment.event}</p>
              <h2>{moment.title}</h2>
              <p>{moment.description}</p>
            </div>
            <a className="home-photo-credit" href={moment.source} target="_blank" rel="noreferrer">{moment.photo} · {moment.credit}</a>
            <div className="home-moment-footer">
              <a href={moment.report} target="_blank" rel="noreferrer">Race report <ArrowUpRight size={12} aria-hidden /></a>
              <div className="home-slide-controls">
                <button type="button" aria-label="Previous photo" onClick={() => goToSlide(active - 1)}><ChevronLeft size={16} /></button>
                <button type="button" aria-label={autoPlay ? "Pause slideshow" : "Play slideshow"} onClick={() => setPlaying(!autoPlay)}>
                  {autoPlay ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button type="button" aria-label="Next photo" onClick={() => goToSlide(active + 1)}><ChevronRight size={16} /></button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section id="explore" className="home-wrap home-explore" aria-labelledby="home-explore-heading">
        <div className="home-section-title">
          <h2 id="home-explore-heading">Explore the dashboard</h2>
          <Link href="/dashboard">All modules <ArrowRight size={18} aria-hidden /></Link>
        </div>
        <div className="home-tool-grid">
          {tools.map((tool, index) => (
            <motion.div key={tool.title} initial={reducedMotion ? false : { opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: reducedMotion ? 0 : 0.45, delay: reducedMotion ? 0 : index * 0.07 }}>
              <Link className="home-glass home-tool" href={tool.href}>
                <span className="home-tool-icon"><tool.icon size={21} aria-hidden /></span>
                <span className="home-tool-heading">{tool.title}<ArrowUpRight size={19} aria-hidden /></span>
                <span>{tool.text}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="home-wrap home-footer">
        <Link href="/" className="home-brand"><Activity size={18} aria-hidden /><span>F1 Analytics <b>OS</b></span></Link>
        <details>
          <summary>Photo credits</summary>
          {moments.map((slide) => (
            <p key={slide.image}>
              <a href={slide.source}>{slide.photo} · {slide.credit}</a>{" · "}
              <a href={licenseUrl}>CC BY-SA 4.0</a>{" · Resized and displayed with responsive cropping"}
            </p>
          ))}
        </details>
      </footer>
    </main>
  );
}
