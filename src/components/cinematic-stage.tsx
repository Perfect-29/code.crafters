"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Code2,
  Grid2X2,
  Menu,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import BrandLogo from "@/components/brand-logo";
import WelcomeIntro from "@/components/welcome-intro";

const navigation = [
  { label: "Home", href: "#home", id: "home" },
  { label: "About", href: "#about", id: "about" },
  { label: "Services", href: "#services", id: "services" },
  { label: "Projects", href: "#work", id: "work" },
  { label: "Process", href: "#process", id: "process" },
  { label: "Contact", href: "#contact", id: "contact" },
];

export default function CinematicStage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [introReplay, setIntroReplay] = useState(0);

  useEffect(() => {
    const observed = navigation
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (!("IntersectionObserver" in window)) return;

    const visibility = new Map<Element, IntersectionObserverEntry>();
    let observer: IntersectionObserver | null = null;
    function observeSections() {
      observer?.disconnect();
      visibility.clear();
      const verticalInset = Math.round(window.innerHeight * 0.35);
      const nextObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => visibility.set(entry.target, entry));
          const current = [...visibility.values()]
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (current?.target.id) setActiveSection(current.target.id);
        },
        { rootMargin: `-${verticalInset}px 0px -${verticalInset}px 0px`, threshold: [0, 0.1, 0.25, 0.5] },
      );
      observer = nextObserver;
      observed.forEach((element) => nextObserver.observe(element));
    }

    observeSections();
    window.addEventListener("resize", observeSections);
    return () => {
      window.removeEventListener("resize", observeSections);
      observer?.disconnect();
    };
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  function replayIntro() {
    setIntroReplay((current) => current + 1);
  }

  return (
    <>
      <WelcomeIntro replayKey={introReplay} />
      <section className="home-experience" id="home">
        <div className="cinematic-stage">
          <header className="site-header">
            <div className="header-inner">
              <BrandLogo className="header-brand" />
              <nav className="desktop-nav" aria-label="Main navigation">
                {navigation.map((item) => (
                  <a
                    key={item.id}
                    className={activeSection === item.id ? "is-active" : ""}
                    href={item.href}
                    onClick={closeMenu}
                  >{item.label}</a>
                ))}
              </nav>
              <a className="header-cta" href="#contact">Start a project <ArrowUpRight size={13} /></a>
              <button
                type="button"
                className="mobile-menu-toggle"
                aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={menuOpen}
                aria-controls="mobile-navigation"
                onClick={() => setMenuOpen((open) => !open)}
              >{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
            </div>
            <div className={`mobile-nav-panel ${menuOpen ? "is-open" : ""}`} id="mobile-navigation">
              {navigation.map((item) => (
                <a key={item.id} href={item.href} onClick={closeMenu}>
                  {item.label}<ArrowUpRight size={14} />
                </a>
              ))}
              <a className="mobile-panel-cta" href="#contact" onClick={closeMenu}>
                Start a project <ArrowUpRight size={14} />
              </a>
            </div>
          </header>

          <section className="hero-section" id="hero">
            <div className="hero-atmosphere" aria-hidden="true">
              <svg className="hero-ambient-lines" viewBox="0 0 1440 860" preserveAspectRatio="none">
                <path className="ambient-line" d="M0 168h108l64-64h112M0 704h176l58-58h92M1440 154h-112l-56 56h-116M1440 710h-166l-52-52h-106" />
                <path className="ambient-trace ambient-trace-a" d="M0 168h108l64-64h112M0 704h176l58-58h92" />
                <path className="ambient-trace ambient-trace-b" d="M1440 154h-112l-56 56h-116M1440 710h-166l-52-52h-106" />
                <circle className="ambient-point ambient-point-a" cx="172" cy="104" r="2" />
                <circle className="ambient-point ambient-point-b" cx="234" cy="646" r="2" />
                <circle className="ambient-point ambient-point-c" cx="1272" cy="210" r="2" />
                <circle className="ambient-point ambient-point-d" cx="1222" cy="658" r="2" />
              </svg>
            </div>
            <div className="hero-content">
              <div className="hero-copy">
                <div className="eyebrow"><span className="eyebrow-line" />CREATIVE TECHNOLOGY STUDIO</div>
                <h1>
                  <span className="hero-line-primary">WE TURN IDEAS</span>
                  <span className="hero-line-secondary">INTO DIGITAL</span>
                  <em className="hero-line-reality">REALITY.</em>
                </h1>
                <p>From powerful websites and mobile apps to intelligent AI solutions and immersive digital experiences — we build technology that moves your business forward.</p>
                <div className="hero-actions">
                  <a className="button button-primary" href="#services">Explore our services <ArrowRight size={15} /></a>
                  <a className="button button-quiet" href="#contact">Start a project <ArrowUpRight size={15} /></a>
                </div>
                <button className="hero-replay-link" type="button" onClick={replayIntro}>
                  <Sparkles size={12} /> Replay studio intro
                </button>
              </div>
            </div>
            <div className="hero-services-strip" aria-label="Core services">
              <Link href="/services/web-development"><Code2 /><span>Web &amp; App<br />Development</span></Link>
              <Link href="/services/ai-ml-solutions"><Bot /><span>AI &amp; ML<br />Solutions</span></Link>
              <Link href="/services/3d-creative-design"><Grid2X2 /><span>3D &amp; Creative<br />Design</span></Link>
              <Link href="/services/automation-solutions"><Workflow /><span>Automation<br />Solutions</span></Link>
              <Link href="/services/digital-marketing"><Sparkles /><span>Digital<br />Marketing</span></Link>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}
