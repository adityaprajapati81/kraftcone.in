import { Fragment, useEffect, useRef } from "react";
import { DIGITAL_MARKETING_DATA } from "../data/siteData";
import { Icon } from "./Icons";
import { NextButton } from "./NextButton";

// "Our Services" on the Digital Marketing page.
// 1. Service chips: click to jump to a card.
// 2. Full-width cards that stick and stack while scrolling; the cards underneath
//    shrink back, darken and peek out as strips above the current card.
// 3. After the last card, a dark panel rises over the stack (cards blur behind it).

const { services } = DIGITAL_MARKETING_DATA;
const ITEMS = services.items;
const TOTAL = ITEMS.length;
const THEMES = services.cardThemes;
const AFTER = services.after;
const pad = (n) => String(n).padStart(2, "0");

const STICKY_TOP = 100; // keep in sync with .dsc-slot { top } in pages.css
const STACK_SHIFT = 16; // px each covered card moves up (the visible strip)
const STACK_SCALE = 0.05; // how much each covered card shrinks
const STACK_DIM = 0.14; // how much each covered card darkens

const clamp01 = (n) => Math.min(1, Math.max(0, n));

// Illustration per service, built from glossy icon "tiles".
const ART = {
  "Social Media Marketing": { main: "share", a: "heart", b: "thumb" },
  "Search Engine Optimization": { main: "search", a: "trend", b: "chart" },
  "Google Ads": { main: "cursor", a: "chart", b: "trend" },
  "Meta Ads": { main: "thumb", a: "insta", b: "heart" },
  "Performance Marketing": { main: "trend", a: "chart", b: "clock" },
  "Influencer Marketing": { main: "heart", a: "video", b: "sparkle" },
};

function ServiceArt({ title }) {
  const art = ART[title] || ART["Social Media Marketing"];
  return (
    <div className="dsc-art" aria-hidden="true">
      <span className="dsc-tile dsc-tile-b">
        <Icon name={art.b} />
      </span>
      <span className="dsc-tile dsc-tile-a">
        <Icon name={art.a} />
      </span>
      <span className="dsc-tile dsc-tile-main">
        <Icon name={art.main} />
      </span>
      <span className="dsc-orb" />
    </div>
  );
}

// Title split into words so they can slide in one after another
function SplitTitle({ text }) {
  return (
    <h3 className="dsc-title">
      {text.split(" ").map((word, i, all) => (
        <Fragment key={i}>
          <span className="dsc-word" style={{ "--w": i }}>
            <span>{word}</span>
          </span>
          {i < all.length - 1 ? " " : null}
        </Fragment>
      ))}
    </h3>
  );
}

function AfterPanel({ panelRef }) {
  return (
    <div ref={panelRef} className="dsa">
      <span className="dsa-drop" aria-hidden="true">
        <Icon name="cursor" />
      </span>
      <span className="dsa-star" aria-hidden="true">
        <Icon name="sparkle" />
      </span>

      <div className="dsa-grid">
        <aside className="dsa-side">
          <p className="dsa-kicker">
            <span aria-hidden="true" />
            {AFTER.kicker}
          </p>
          <p className="dsa-note">{AFTER.note}</p>
        </aside>

        <div>
          <h3 className="dsa-title">
            <span className="dsa-line">{AFTER.titleStart}</span>
            <span className="dsa-line dsa-accent">{AFTER.titleAccent}</span>
          </h3>
          <p className="dsa-text">{AFTER.text}</p>

          <ul className="dsa-features">
            {AFTER.features.map((f, i) => (
              <li key={f.title} className="dsa-feature" style={{ "--i": i }}>
                <span className="dsa-num">{pad(i + 1)}</span>
                <span className="dsa-icon" aria-hidden="true">
                  <Icon name={f.icon} />
                </span>
                <h4>{f.title}</h4>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>

          <div className="dsa-cta">
            <NextButton href={services.buttonLink} dark>
              {services.buttonText}
            </NextButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DmServicesStack({ activeIndex = -1, onChipHover = () => {} }) {
  const listRef = useRef(null);
  const panelRef = useRef(null);

  // Scroll-driven stacking, title reveal and the rising panel
  useEffect(() => {
    const list = listRef.current;
    const panel = panelRef.current;
    if (!list || !panel) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const slots = [...list.querySelectorAll(".dsc-slot")];
    const cards = slots.map((s) => s.querySelector(".dsc-card"));
    let raf = 0;

    const update = () => {
      raf = 0;
      // arrival: 0 = card still below, 1 = card has reached its sticky spot
      const arrival = slots.map((slot) => {
        const top = parseFloat(getComputedStyle(slot).top) || 0;
        const rect = slot.getBoundingClientRect();
        return clamp01(1 - (rect.top - top) / rect.height);
      });
      const pRect = panel.getBoundingClientRect();
      const rise = clamp01(1 - (pRect.top - STICKY_TOP) / (window.innerHeight * 0.75));
      panel.style.setProperty("--rise", rise.toFixed(3));
      panel.classList.toggle("is-in", rise > 0.35);

      cards.forEach((card, i) => {
        let depth = rise; // the panel also pushes the stack back
        for (let j = i + 1; j < cards.length; j++) depth += arrival[j];

        card.classList.toggle("is-in", arrival[i] > 0.35);
        card.classList.toggle("is-covered", depth > 0.6);
        if (reduced) return;
        const d = Math.min(depth, 3);
        card.style.transform = `translateY(${-d * STACK_SHIFT}px) scale(${1 - d * STACK_SCALE})`;
        const blur = rise > 0.01 ? ` blur(${(rise * 6).toFixed(2)}px)` : "";
        card.style.filter = d > 0.01 ? `brightness(${1 - Math.min(d, 2) * STACK_DIM})${blur}` : "";
        card.style.opacity = depth > 2.6 ? String(clamp01(3.4 - depth)) : "";
        card.style.setProperty("--enter", arrival[i].toFixed(3));
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Playful hover: illustration follows the mouse + a soft spotlight
  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    card.style.setProperty("--mx", (x - 0.5).toFixed(3));
    card.style.setProperty("--my", (y - 0.5).toFixed(3));
    card.style.setProperty("--px", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--py", `${(y * 100).toFixed(1)}%`);
  };
  const onPointerLeave = (e) => {
    e.currentTarget.style.setProperty("--mx", "0");
    e.currentTarget.style.setProperty("--my", "0");
  };

  // Chips: scroll to the point where that card has just stacked into place
  const jumpTo = (i) => {
    const list = listRef.current;
    const slot = list?.querySelector(".dsc-slot");
    if (!slot) return;
    const gap = parseFloat(getComputedStyle(slot).marginBottom) || 0;
    const top = parseFloat(getComputedStyle(slot).top) || 0;
    const listTop = list.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: listTop + i * (slot.offsetHeight + gap) - top + 2, behavior: "smooth" });
  };

  return (
    <>
      <div className="dsc-chips" role="group" aria-label={services.chipsLabel}>
        {ITEMS.map((item, i) => (
          <button
            key={item.title}
            type="button"
            className={`dsc-chip${i === activeIndex ? " is-active" : ""}`}
            onClick={() => jumpTo(i)}
            onMouseEnter={() => onChipHover(i)}
            onMouseLeave={() => onChipHover(null)}
            onFocus={() => onChipHover(i)}
            onBlur={() => onChipHover(null)}
          >
            <span className="dsc-chip-n">{pad(i + 1)}</span>
            {item.title}
          </button>
        ))}
      </div>

      <div ref={listRef} className="dsc-list">
        {ITEMS.map((item, i) => {
          const theme = THEMES[i % THEMES.length];
          return (
            <div key={item.title} className="dsc-slot" style={{ zIndex: i + 1 }}>
              <article
                className={`dsc-card dsc-${theme}`}
                aria-label={`${item.title}, service ${i + 1} of ${TOTAL}`}
                onPointerMove={onPointerMove}
                onPointerLeave={onPointerLeave}
              >
                <span className="dsc-glow" aria-hidden="true" />
                <div className="dsc-body">
                  <p className="dsc-count">
                    {pad(i + 1)} / {pad(TOTAL)}
                  </p>
                  <SplitTitle text={item.title} />
                  <p className="dsc-text">{item.short}</p>
                </div>

                <ServiceArt title={item.title} />

                <a className="dsc-go" href={services.buttonLink} aria-label={`${services.cardLinkLabel} ${item.title}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </article>
            </div>
          );
        })}

        <AfterPanel panelRef={panelRef} />
      </div>
    </>
  );
}
