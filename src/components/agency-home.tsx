"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  ChevronDown,
  MoveUpRight,
  PanelsTopLeft,
  Rocket,
  Sparkles,
} from "lucide-react";
import BrandLogo from "@/components/brand-logo";
import CinematicStage from "@/components/cinematic-stage";
import EnquiryForm from "@/components/enquiry-form";
import ServiceIcon from "@/components/service-icon";
import ContactIcons from "@/components/contact-icons";
import type { ContactConfig } from "@/lib/contact";
import { projects, services } from "@/lib/content";

type ContactDetails = {
  email: string;
  phone: string;
  phoneHref: string;
  whatsapp: string;
  contactIcons: ContactConfig;
  socials: { label: string; href: string }[];
};

type ServiceCard = {
  slug: string;
  number: string;
  title: string;
  description: string;
  detail: string;
  items: readonly string[];
};

type ProjectCard = {
  slug: string;
  name: string;
  category: string;
  description: string;
  brief: string;
  type: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseServices(payload: unknown): ServiceCard[] | null {
  if (!isRecord(payload) || !Array.isArray(payload.services)) return null;
  const parsed = payload.services.flatMap((item, index) => {
    if (!isRecord(item) || typeof item.slug !== "string" || typeof item.title !== "string") return [];
    const description = typeof item.summary === "string" ? item.summary : "";
    if (!description) return [];
    return [{
      slug: item.slug,
      number: String(index + 1).padStart(2, "0"),
      title: item.title,
      description,
      detail: typeof item.description === "string" ? item.description : description,
      items: Array.isArray(item.items) ? item.items.filter((value): value is string => typeof value === "string") : [],
    }];
  });
  return parsed.length > 0 ? parsed : null;
}

function parseProjects(payload: unknown): ProjectCard[] | null {
  if (!isRecord(payload) || !Array.isArray(payload.projects)) return null;
  const artworkTypes = new Set(["beauty", "estate", "transit", "safety", "studio"]);
  const parsed = payload.projects.flatMap((item) => {
    if (!isRecord(item) || typeof item.slug !== "string" || typeof item.name !== "string") return [];
    const description = typeof item.summary === "string" ? item.summary : item.name;
    return [{
      slug: item.slug,
      name: item.name,
      category: typeof item.category === "string" ? item.category : "Digital experience",
      description,
      brief: typeof item.brief === "string" ? item.brief : description,
      type: typeof item.artwork_type === "string" && artworkTypes.has(item.artwork_type)
        ? item.artwork_type
        : "studio",
    }];
  });
  return parsed.length > 0 ? parsed : null;
}

const initialServices: ServiceCard[] = services.map((service) => ({
  ...service,
  items: [...service.items],
}));
const initialProjects: ProjectCard[] = projects.map((project) => ({
  ...project,
  description: project.description,
}));

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={shouldReduceMotion ? false : { opacity: 1, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function ProjectArtwork({ type }: { type: string }) {
  return (
    <div className={`project-art art-${type}`} aria-hidden="true">
      {type === "beauty" && (
        <>
          <div className="beauty-orbit" />
          <div className="beauty-card"><span>YOUR MOMENT</span><strong>Find your<br />kind of glow.</strong><i>Explore services <ArrowRight size={12} /></i></div>
          <div className="beauty-stamp">N.</div>
        </>
      )}
      {type === "estate" && (
        <>
          <div className="estate-sun" />
          <div className="estate-building building-one" />
          <div className="estate-building building-two" />
          <div className="estate-building building-three" />
          <span className="estate-caption">SPACE TO<br />BECOME.</span>
          <span className="estate-index">01 — 05</span>
        </>
      )}
      {type === "transit" && (
        <div className="transit-dashboard">
          <span className="dashboard-kicker">NETWORK OVERVIEW <i /></span>
          <strong>City movement,<br />in focus.</strong>
          <div className="chart-lines"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <div className="chart-baseline" />
          <span className="chart-label">MON &nbsp; TUE &nbsp; WED &nbsp; THU &nbsp; FRI</span>
        </div>
      )}
      {type === "safety" && (
        <div className="safety-phone">
          <div className="phone-speaker" /><span className="phone-kicker">YOUR SAFETY SPACE</span>
          <span className="phone-ring"><span><Sparkles size={18} /></span></span>
          <strong>All is well.</strong><span className="phone-label">Hold for a discreet alert</span>
          <div className="phone-action">I&apos;M SAFE <Check size={11} /></div>
        </div>
      )}
      {type === "studio" && (
        <>
          <div className="studio-grid" />
          <div className="studio-orb"><span /></div>
          <span className="studio-caption">CRAFTED<br />TO MOVE.</span>
          <span className="studio-coordinates">40°43&apos; N &nbsp; 73°59&apos; W</span>
        </>
      )}
      <span className="art-grain" />
    </div>
  );
}

export default function AgencyHome({ contact }: { contact: ContactDetails }) {
  const shouldReduceMotion = useReducedMotion();
  const [serviceCards, setServiceCards] = useState(initialServices);
  const [projectCards, setProjectCards] = useState(initialProjects);

  useEffect(() => {
    const controller = new AbortController();
    const loadServices = async () => {
      try {
        const response = await fetch("/api/services", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(`Services request failed (${response.status}).`);
        const content = parseServices(await response.json());
        if (!content) throw new Error("The services response had an invalid shape.");
        setServiceCards(content);
      } catch (error) {
        if (!controller.signal.aborted) console.error("Could not load services from the backend:", error);
      }
    };
    const loadProjects = async () => {
      try {
        const response = await fetch("/api/projects", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(`Projects request failed (${response.status}).`);
        const content = parseProjects(await response.json());
        if (!content) throw new Error("The projects response had an invalid shape.");
        setProjectCards(content);
      } catch (error) {
        if (!controller.signal.aborted) console.error("Could not load projects from the backend:", error);
      }
    };
    void loadServices();
    void loadProjects();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (shouldReduceMotion) return;
    let context: { revert: () => void } | undefined;
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    let refreshFrame = 0;
    let timeoutId = 0;
    let refreshPage: (() => void) | undefined;
    import("gsap/ScrollTrigger").then(({ ScrollTrigger }) =>
      import("gsap").then(({ gsap }) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        context = gsap.context(() => {
          gsap.fromTo(".process-progress", { scaleX: 0 }, {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger: "#process", start: "top 70%", end: "bottom 65%", scrub: 0.5 },
          });
        });

        const refresh = () => {
          window.cancelAnimationFrame(refreshFrame);
          refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
        };
        refreshPage = refresh;

        if ("ResizeObserver" in window) {
          resizeObserver = new ResizeObserver(refresh);
          const process = document.getElementById("process");
          if (process) resizeObserver.observe(process);
        }

        window.addEventListener("resize", refresh);
        window.addEventListener("load", refresh);
        void document.fonts?.ready.then(refresh).catch(() => refresh());
        timeoutId = window.setTimeout(refresh, 250);
      }),
    );
    return () => {
      cancelled = true;
      if (refreshPage) {
        window.removeEventListener("resize", refreshPage);
        window.removeEventListener("load", refreshPage);
      }
      resizeObserver?.disconnect();
      window.cancelAnimationFrame(refreshFrame);
      window.clearTimeout(timeoutId);
      context?.revert();
    };
  }, [shouldReduceMotion]);

  return (
    <>
      <CinematicStage />
      <main>
        <section className="section about-section" id="about">
          <div className="section-shell about-layout">
            <Reveal className="about-visual">
              <div className="about-visual-frame">
                <div className="about-visual-glow" />
                <div className="about-orbit orbit-a" /><div className="about-orbit orbit-b" />
                <div className="about-core"><div className="core-cut" /><span>CC</span></div>
                <span className="about-visual-tag">IDEAS, IN ORBIT</span>
                <span className="about-visual-index">CC / 001</span>
                <span className="about-visual-caption">DESIGN<br />MEETS<br /><b>ENGINEERING.</b></span>
              </div>
              <div className="about-visual-foot"><span>BUILT WITH INTENTION</span><span>◎ &nbsp; ALWAYS IN MOTION</span></div>
            </Reveal>
            <div className="about-copy">
              <Reveal>
                <div className="eyebrow"><span className="eyebrow-line" />A STUDIO FOR WHAT&apos;S NEXT</div>
                <h2>Technology meets creativity.<br /><em>Ideas become impact.</em></h2>
                <p className="section-lede">CODE CRAFTERS is a creative technology studio building modern websites, mobile applications, AI-powered solutions, immersive 3D experiences, automation systems, and custom software. We bring strategy, design, and engineering together to turn ambitious ideas into useful digital products.</p>
              </Reveal>
              <div className="about-principles">
                <Reveal delay={0.05}><div className="principle"><span>OUR MISSION</span><p>Make meaningful technology more human, useful, and accessible.</p></div></Reveal>
                <Reveal delay={0.12}><div className="principle"><span>OUR VISION</span><p>Help good ideas find their place in a changing digital world.</p></div></Reveal>
              </div>
              <Reveal delay={0.18}>
                <div className="about-note"><span className="note-icon"><Sparkles size={16} /></span><p>Small details, considered deeply.<br /><b>Big ideas, built to last.</b></p><a href="#contact" aria-label="Talk with Code Crafters"><MoveUpRight size={17} /></a></div>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="section-shell">
            <Reveal className="section-heading-row">
              <div><div className="eyebrow"><span className="eyebrow-line" />WHAT WE DO</div><h2>One team. <em>Many ways</em><br />to move forward.</h2></div>
              <p className="section-side-note">A considered mix of strategy, design, and technology—shaped around the thing you want to make possible.</p>
            </Reveal>
            <div className="service-grid">
              {serviceCards.map((service, index) => (
                <Reveal key={service.slug} delay={(index % 3) * 0.055} className="service-reveal">
                  <Link className="service-card" href={`/services/${service.slug}`}>
                    <div className="service-topline"><span>{service.number}</span><span className="service-icon"><ServiceIcon slug={service.slug} /></span></div>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <span className="service-link">Explore service <ArrowUpRight size={14} /></span>
                  </Link>
                </Reveal>
              ))}
            </div>
            <Reveal><div className="services-footnote"><span>HAVE SOMETHING ELSE IN MIND?</span><a href="#contact">Let&apos;s shape it together <ArrowRight size={14} /></a></div></Reveal>
          </div>
        </section>

        <section className="section work-section" id="work">
          <div className="section-shell">
            <Reveal className="section-heading-row work-heading">
              <div><div className="eyebrow"><span className="eyebrow-line" />SELECTED CONCEPTS</div><h2>Ideas in <em>good company.</em></h2></div>
              <p className="section-side-note">A selection of experience concepts and explorations. Each is an opportunity to make a useful idea feel unmistakable.</p>
            </Reveal>
            <div className="project-grid">
              {projectCards.map((project, index) => (
                <Reveal key={project.slug} delay={(index % 2) * 0.09} className={`project-reveal ${index === 0 || index === 3 ? "project-wide" : ""}`}>
                  <Link className={`project-card project-card-${project.type}`} href={`/work/${project.slug}`}>
                    <ProjectArtwork type={project.type} />
                    <div className="project-info">
                      <div><span className="project-category">{project.category}</span><h3>{project.name}</h3></div>
                      <span className="project-arrow"><ArrowUpRight size={19} /></span>
                      <p>{project.description}</p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
            <Reveal><p className="work-disclaimer">Concept showcases — created to explore product ideas, visual direction, and digital craft.</p></Reveal>
          </div>
        </section>

        <section className="section process-section" id="process">
          <div className="section-shell">
            <Reveal className="section-heading-row process-heading">
              <div><div className="eyebrow"><span className="eyebrow-line" />HOW WE MAKE IT HAPPEN</div><h2>Clear steps.<br /><em>Good momentum.</em></h2></div>
              <p className="section-side-note">The best work comes from a shared understanding. Our process keeps the big picture in view and the next step clear.</p>
            </Reveal>
            <div className="process-track">
              <div className="process-line"><span className="process-progress" /></div>
              {([
                ["01", "Discover", "Understand your idea, requirements, goals, and challenges.", Sparkles],
                ["02", "Design", "Create the strategy, user journey, wireframes, and visual direction.", PanelsTopLeft],
                ["03", "Develop", "Build, integrate, test, and optimize the solution.", Code2],
                ["04", "Launch", "Deploy the final product and prepare for future improvements.", Rocket],
              ] as const).map(([number, title, description, StepIcon], index) => (
                <Reveal key={number} delay={index * 0.08} className="process-step">
                  <span className="step-number">{number}</span><span className="step-dot"><StepIcon size={17} /></span>
                  <h3>{title}</h3><p>{description}</p>
                </Reveal>
              ))}
            </div>
            <Reveal><div className="process-bottom"><span>NO BLACK BOXES. NO SURPRISES.</span><span>JUST GOOD WORK, TOGETHER. <ArrowRight size={14} /></span></div></Reveal>
          </div>
        </section>

        <section className="section why-section">
          <div className="section-shell why-layout">
            <Reveal className="why-copy">
              <div className="eyebrow"><span className="eyebrow-line" />WHY CODE CRAFTERS</div>
              <h2>Thoughtful by nature.<br /><em>Technical by design.</em></h2>
              <p className="section-lede">Technology should make progress feel possible. We bring a curious mindset and a steady hand to every collaboration.</p>
              <a className="text-link" href="#contact">Meet your next creative partner <ArrowRight size={15} /></a>
            </Reveal>
            <div className="why-grid">
              {[
                ["01", "Premium design", "We make every interaction clear, useful, and carefully considered."],
                ["02", "Modern technology", "We choose the right tools for the work, not the trend of the week."],
                ["03", "Performance focus", "We keep the experience lean, responsive, and pleasant to use."],
                ["04", "Creative thinking", "We look beyond the obvious to find a better way through."],
                ["05", "Reliable development", "We build with maintainability and the next chapter in mind."],
                ["06", "Responsive experiences", "We shape every product for the screens and people it serves."],
              ].map(([number, title, description], index) => (
                <Reveal key={number} delay={(index % 2) * 0.07}>
                  <div className="why-card"><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div><Check size={15} className="why-check" /></div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-top-glow" />
          <div className="section-shell contact-shell">
            <Reveal className="contact-heading">
              <div className="eyebrow"><span className="eyebrow-line" />HAVE A GOOD ONE IN MIND?</div>
              <h2>YOUR NEXT BIG IDEA<br /><em>STARTS HERE.</em></h2>
              <p>Tell us what you&apos;re thinking. We&apos;ll bring curiosity, a few good questions, and a clear next step.</p>
            </Reveal>
            <div className="contact-layout">
              <Reveal className="contact-aside">
                <span className="aside-label">A GOOD PLACE TO BEGIN</span>
                <h3>Make the first<br />move <em>count.</em></h3>
                <p>Share a little about the challenge, the opportunity, or the thing you can&apos;t stop thinking about.</p>
                <div className="contact-channels">
                  {contact.email ? <a href={`mailto:${contact.email}`}><span>Email us</span><b>{contact.email}</b><ArrowUpRight size={16} /></a> : <div className="channel-unavailable"><span>Email</span><b>Contact details shared on request</b></div>}
                  {contact.phone && <a href={contact.phoneHref}><span>Phone</span><b>{contact.phone}</b><ArrowUpRight size={16} /></a>}
                  {contact.whatsapp ? <a href={contact.whatsapp} target="_blank" rel="noreferrer"><span>WhatsApp</span><b>Start a conversation</b><ArrowUpRight size={16} /></a> : <div className="channel-unavailable"><span>WhatsApp</span><b>Contact details shared on request</b></div>}
                </div>
                <div className="contact-socials">
                  <span>FIND US ELSEWHERE</span>
                  {contact.socials.length > 0
                    ? contact.socials.map((social) => <a key={social.label} href={social.href} target="_blank" rel="noreferrer">{social.label}<ArrowUpRight size={12} /></a>)
                    : <span className="social-unavailable">Social links coming soon</span>}
                </div>
                <ContactIcons contact={contact.contactIcons} />
              </Reveal>
              <Reveal className="contact-form-wrap" delay={0.08}>
                <div className="form-title"><span>PROJECT ENQUIRY</span><span>01 — 07</span></div>
                <EnquiryForm />
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="section-shell">
          <div className="footer-main">
            <div className="footer-brand-block">
              <BrandLogo className="footer-brand" />
              <p>Creative digital solutions<br />for what&apos;s next.</p>
            </div>
            <div className="footer-column"><span>EXPLORE</span>{[
              { label: "Home", href: "#home" },
              { label: "About", href: "#about" },
              { label: "Services", href: "#services" },
              { label: "Projects", href: "#work" },
              { label: "Process", href: "#process" },
            ].map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}</div>
            <div className="footer-column"><span>OUR SERVICES</span>{serviceCards.slice(0, 5).map((service) => <Link key={service.slug} href={`/services/${service.slug}`}>{service.title}</Link>)}</div>
            <div className="footer-column footer-contact"><span>GET IN TOUCH</span><a href="#contact">Start a project <ArrowUpRight size={13} /></a>{contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}{contact.phone && <a href={contact.phoneHref}>{contact.phone}</a>}{contact.whatsapp && <a href={contact.whatsapp} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={13} /></a>}{contact.socials.map((social) => <a key={social.label} href={social.href} target="_blank" rel="noreferrer">{social.label} <ArrowUpRight size={13} /></a>)}</div>
          </div>
          <div className="footer-bottom"><span>© 2026 CODE CRAFTERS. ALL RIGHTS RESERVED.</span><span>BUILT FOR WHAT&apos;S NEXT <i>✳</i></span><a href="#home">BACK TO TOP <ChevronDown size={13} /></a></div>
        </div>
      </footer>
    </>
  );
}
