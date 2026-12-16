import { useEffect, useRef, useState } from "react";
import { DIGITAL_MARKETING_DATA } from "../data/siteData";
import { SectionKicker } from "../components/SectionKicker";
import { NextButton } from "../components/NextButton";
import { FloatingDecor } from "../components/FloatingDecor";
import { Icon } from "../components/Icons";
import { DmResultsChart } from "../components/DmResultsChart";
import { DmServicesStack } from "../components/DmServicesStack";
import { RollingWords } from "../components/RollingWords";

const { hero, services, results, caseStudies, faqs, cta } = DIGITAL_MARKETING_DATA;

const HEADING = "font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]";

const HERO_DECOR = [
  { icon: "search", size: 22, left: "6%", top: "20%", rotate: "-12deg", duration: "12s", delay: "0s" },
  { text: "#SEO", left: "90%", top: "24%", rotate: "-6deg", duration: "14s", delay: "-2.3s" },
  { icon: "chart", size: 22, left: "86%", top: "74%", rotate: "6deg", duration: "13s", delay: "-6.9s" },
  { icon: "insta", size: 20, left: "8%", top: "80%", rotate: "-4deg", duration: "11s", delay: "-4.6s" },
];

const CTA_DECOR = [
  { icon: "bell", size: 22, left: "5%", top: "24%", rotate: "-10deg", duration: "14s", delay: "-3.5s" },
  { text: "<ads>", left: "90%", top: "68%", rotate: "-3deg", duration: "11s", delay: "-5.8s" },
];

function SectionHead({ data, center = false, light = false }) {
  return (
    <div className={`dm-head${center ? " dm-head-center" : ""}`}>
      <SectionKicker number={data.number} className={light ? "text-[#ffb8a0]" : "text-accent"}>
        {data.kicker}
      </SectionKicker>
      <h2 className={HEADING}>
        {data.title}{" "}
        <span className="bg-sunset bg-clip-text text-transparent">{data.titleAccent}</span>
      </h2>
      {data.intro && <p className="dm-intro">{data.intro}</p>}
    </div>
  );
}

function Hero() {
  return (
    <section id="dm-hero" className="relative overflow-hidden bg-night text-white">
      <FloatingDecor items={HERO_DECOR} tone="light" />
      <div aria-hidden="true" className="dm-glow dm-glow-a" />
      <div aria-hidden="true" className="dm-glow dm-glow-b" />
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />

      <div className="dm-container dm-hero-inner">
        <nav aria-label="Breadcrumb" className="dm-breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/#services">Services</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Digital Marketing</span>
        </nav>

        <p className="mb-6 font-script text-[22px] font-medium leading-none text-[#ffd0bd]">{hero.eyebrow}</p>
        <h1 className="dm-hero-title font-display">
          {hero.titleStart} <span className="bg-amber bg-clip-text text-transparent">{hero.titleAccent}</span>
        </h1>
        <p className="dm-hero-lead">{hero.lead}</p>
        <p className="dm-hero-text">{hero.text}</p>

        {/*<ul className="dm-chips" aria-label="Channels we cover">
          {hero.chips.map((chip) => (
            <li key={chip}>{chip}</li>
          ))}
        </ul>*/}

        <div className="dm-actions">
          <NextButton href={hero.primaryLink} dark>
            {hero.primaryText}
          </NextButton>
          <a
            href={hero.secondaryLink}
            className="group relative isolate inline-flex cursor-pointer items-center gap-4 overflow-hidden rounded-full border-[1.5px] border-white bg-transparent px-5 py-[10px] font-display text-base font-bold text-white no-underline transition-[color,scale] duration-[250ms] hover:border-transparent focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] active:scale-[0.97] before:absolute before:inset-0 before:-z-10 before:-translate-x-[101%] before:-skew-x-12 before:rounded-l-full before:bg-[image:var(--g-sunset)] before:transition-[translate,transform,border-radius] before:duration-[600ms] before:ease-[cubic-bezier(0.7,0,0.2,1)] hover:before:translate-x-0 hover:before:skew-x-0 hover:before:rounded-full after:pointer-events-none after:absolute after:inset-y-0 after:-left-[60%] after:w-[35%] after:-skew-x-[20deg] after:bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.45),transparent)] after:transition-[left] after:duration-[800ms] after:ease-[cubic-bezier(0.4,0,0.2,1)] hover:after:left-[120%]"
          >
            {hero.secondaryText}
            <span
              aria-hidden="true"
              className="grid size-[34px] place-items-center rounded-full bg-[var(--ink)] text-base text-[var(--paper)] transition-[translate,rotate,background-color,color] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-x-[2px] group-hover:-translate-y-px group-hover:-rotate-[-45deg] group-hover:bg-[var(--paper)] group-hover:text-[var(--ink)]"
            >
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

const BENEFITS = services.items.map((item) => item.benefit);

function Services() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const headRef = useRef(null);

  // Roll to the next benefit every few seconds (only while the heading is on screen)
  useEffect(() => {
    const el = headRef.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const start = () => {
      clearInterval(timer);
      timer = setInterval(() => setActive((i) => (i + 1) % BENEFITS.length), services.rollEveryMs);
    };
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : clearInterval(timer)));
    if (!paused) io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [paused]);

  // Hovering a chip shows that service's benefit and pauses the rolling
  const onChipHover = (i) => {
    if (i === null) return setPaused(false);
    setPaused(true);
    setActive(i);
  };

  return (
    <section id="dm-services" className="dm-services theme-transition">
      <div className="dm-container">
        <div ref={headRef} className="dm-head dm-head-wide">
          <SectionKicker number={services.number} className="text-accent">
            {services.kicker}
          </SectionKicker>
          <h2 className={HEADING}>
            {services.title}{" "}
            <RollingWords words={BENEFITS} index={active} srText={services.titleAccent} />
          </h2>
          <p className="dm-intro dm-intro-right">{services.intro}</p>
        </div>
        <DmServicesStack activeIndex={active} onChipHover={onChipHover} />
      </div>
    </section>
  );
}

function Results() {
  return (
    <section id="dm-results" className="dm-section dm-section-mist theme-transition">
      <div className="dm-container">
        <SectionHead data={results} />
        <DmResultsChart />
      </div>
    </section>
  );
}

function CaseStudies() {
  return (
    <section id="dm-cases" className="dm-section theme-transition">
      <div className="dm-container">
        <SectionHead data={caseStudies} />
        <div className="dm-case-grid">
          {caseStudies.items.map((item) => (
            <article key={item.title} className="dm-case" style={{ backgroundImage: `var(--g-${item.color})` }}>
              <div className="dm-case-top">
                <span className="dm-case-label">{item.label}</span>
                <Icon name={item.icon} style={{ width: 28, height: 28, color: "#fff" }} />
              </div>
              {item.stat && (
                <p className="dm-case-stat">
                  {item.stat} <span>{item.statLabel}</span>
                </p>
              )}
              <h3 className="dm-case-title">{item.title}</h3>
              <p className="dm-case-text">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faqs() {
  const [open, setOpen] = useState(0);
  return (
    <section id="dm-faqs" className="dm-section dm-section-mist theme-transition">
      <div className="dm-container dm-faq-layout">
        <SectionHead data={faqs} />
        <div className="dm-faq-list">
          {faqs.items.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className={`dm-faq${isOpen ? " is-open" : ""}`}>
                <h3>
                  <button
                    type="button"
                    id={`dm-faq-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`dm-faq-a${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    <span>{item.q}</span>
                    <span aria-hidden="true" className="dm-faq-sign" />
                  </button>
                </h3>
                <div id={`dm-faq-a${i}`} role="region" aria-labelledby={`dm-faq-q${i}`} className="dm-faq-answer">
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section id="dm-cta" className="relative overflow-hidden bg-night text-white">
      <FloatingDecor items={CTA_DECOR} tone="light" />
      <div className="dm-container dm-cta">
        <h2 className={`${HEADING} text-white`}>
          {cta.titleStart} <span className="bg-sunset bg-clip-text text-transparent">{cta.titleAccent}</span>
        </h2>
        <p className="dm-cta-text">{cta.text}</p>
        <NextButton href={cta.buttonLink} dark>
          {cta.buttonText}
        </NextButton>
      </div>
    </section>
  );
}

export function DigitalMarketing() {
  return (
    <main>
      <Hero />
      <Services />
      <Results />
      <CaseStudies />
      <Faqs />
      <ClosingCta />
    </main>
  );
}
