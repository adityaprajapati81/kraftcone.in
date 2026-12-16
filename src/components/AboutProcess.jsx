import { useRef, useState, useEffect } from "react";
import { ABOUT_DATA } from "../data/siteData";
import { SectionKicker } from "./SectionKicker";
import { NextButton } from "./NextButton";
import { FloatingDecor } from "./FloatingDecor";
import { ProcessVisual } from "./ProcessVisuals";

const DECOR_ITEMS = [
  { icon: "play", size: 22, left: "3%", top: "20%", rotate: "13deg", duration: "11s", delay: "-1.2s" },
  { text: "</a>", left: "94%", top: "64%", rotate: "-10deg", duration: "14s", delay: "-3.5s" },
];

const PANEL_COUNT = 1 + ABOUT_DATA.steps.length;
const PANEL_WIDTH_PCT = `${100 / PANEL_COUNT}%`;
const SCROLL_MS = 800;
const WHEEL_THROTTLE_MS = 150;
const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

function AboutIntroPanel() {
  return (
    <div className="relative flex h-full flex-none items-center overflow-hidden" style={{ width: PANEL_WIDTH_PCT }}>
      <FloatingDecor items={DECOR_ITEMS} tone="accent" />
      <div className="relative z-[1] mx-auto w-full max-w-[1200px] px-6 py-12 lg:px-10 lg:py-0">
        <SectionKicker number={ABOUT_DATA.number}>{ABOUT_DATA.kicker}</SectionKicker>
        <h2 className="font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]">
          {ABOUT_DATA.titleStart}{" "}
          <span className="bg-sunset bg-clip-text text-transparent">{ABOUT_DATA.titleAccent}</span>
        </h2>
        <p className="mt-6 max-w-[640px] text-lg leading-[1.6] text-muted">{ABOUT_DATA.text}</p>

        <div className="mt-12 flex flex-wrap gap-12 border-t border-line pt-8">
          {ABOUT_DATA.stats.map((stat) => (
            <div key={stat.label}>
              <div className="bg-ocean bg-clip-text font-display text-[52px] font-black leading-none text-transparent">
                {stat.value}
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm font-medium text-muted">
                {stat.label}
                {stat.placeholder && (
                  <span className="rounded bg-accent px-1.5 py-[3px] text-[10px] font-semibold uppercase tracking-[0.08em] text-paper">
                    Placeholder
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12">
          <NextButton href={ABOUT_DATA.buttonLink}>{ABOUT_DATA.buttonText}</NextButton>
        </div>
      </div>
    </div>
  );
}

function ProcessStepPanel({ step, active }) {
  return (
    <article className="flex h-full flex-none items-center overflow-hidden" style={{ width: PANEL_WIDTH_PCT }} aria-label={step.title}>
      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-8 px-6 py-12 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-0">
        <ProcessVisual name={step.visual} active={active} />
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-accent">{step.label}</p>
          <h3 className="mt-2 font-display text-[32px] font-semibold leading-[1.1] sm:text-[40px] lg:text-[56px]">{step.title}</h3>
          <p className="mt-5 max-w-[560px] text-base leading-[1.7] text-muted lg:text-lg">{step.text}</p>
          <ul className="mt-6 space-y-3">
            {step.points.map((pt) => (
              <li key={pt} className="flex items-start gap-3 text-base font-medium text-ink">
                <span aria-hidden="true" className="mt-[7px] h-2 w-2 flex-none rounded-full bg-sunset" />
                {pt}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

export function AboutProcess() {
  const wrapperRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const currentIdxRef = useRef(0);
  const lockUntilRef = useRef(0);
  const programScrollingRef = useRef(false);
  const releaseTimerRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let lastWheel = 0;
    let touchStartY = null;

    const isPinned = () => {
      const rect = wrapper.getBoundingClientRect();
      return rect.top <= 1 && rect.bottom >= window.innerHeight - 1;
    };

    const setIndex = (idx) => {
      currentIdxRef.current = idx;
      setActiveIndex(idx);
    };

    const scrollToPanel = (idx) => {
      const top = wrapper.getBoundingClientRect().top + window.scrollY;
      const scrollable = wrapper.offsetHeight - window.innerHeight;
      programScrollingRef.current = true;
      clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = setTimeout(() => {
        programScrollingRef.current = false;
      }, SCROLL_MS + 300);
      lockUntilRef.current = performance.now() + SCROLL_MS;
      setIndex(idx);
      window.scrollTo({
        top: top + (idx / (PANEL_COUNT - 1)) * scrollable,
        behavior: reduced ? "auto" : "smooth",
      });
    };

    let rafId = null;

    const measureAndUpdate = () => {
      rafId = null;
      const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      const scrolled = -wrapper.getBoundingClientRect().top;
      const p = clamp(scrolled / scrollable, 0, 1);
      const rounded = Number(p.toFixed(4));
      setProgress((prev) => (Math.abs(prev - rounded) < 0.001 ? prev : rounded));
      if (!programScrollingRef.current) {
        const nextIdx = Math.round(p * (PANEL_COUNT - 1));
        if (currentIdxRef.current !== nextIdx) {
          setIndex(nextIdx);
        }
      }
    };

    const onScroll = () => {
      if (rafId == null) {
        rafId = requestAnimationFrame(measureAndUpdate);
      }
    };

    const onWheel = (e) => {
      if (!isPinned()) return;
      const dir = Math.sign(e.deltaY);
      if (!dir) return;
      const now = performance.now();
      const throttled = now - lastWheel > WHEEL_THROTTLE_MS;
      lastWheel = now;
      const next = currentIdxRef.current + dir;
      if (next < 0 || next > PANEL_COUNT - 1) return;
      e.preventDefault();
      if (throttled && now >= lockUntilRef.current) {
        scrollToPanel(next);
      }
    };

    const onTouchStart = (e) => {
      touchStartY = e.touches[0].clientY;
    };

    const onTouchMove = (e) => {
      if (touchStartY === null || !isPinned()) return;
      const deltaY = touchStartY - e.touches[0].clientY;
      const next = currentIdxRef.current + Math.sign(deltaY);
      if (deltaY !== 0 && next >= 0 && next <= PANEL_COUNT - 1) {
        e.preventDefault();
      }
    };

    const onTouchEnd = (e) => {
      if (touchStartY === null) return;
      const deltaY = touchStartY - e.changedTouches[0].clientY;
      touchStartY = null;
      if (Math.abs(deltaY) < 40 || !isPinned()) return;
      const next = currentIdxRef.current + Math.sign(deltaY);
      if (next >= 0 && next <= PANEL_COUNT - 1 && performance.now() >= lockUntilRef.current) {
        scrollToPanel(next);
      }
    };

    const onKeyDown = (e) => {
      const keyMap = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
      if (!(e.key in keyMap) || !isPinned()) return;
      const next = currentIdxRef.current + keyMap[e.key];
      if (next < 0 || next > PANEL_COUNT - 1) return;
      e.preventDefault();
      if (performance.now() >= lockUntilRef.current) {
        scrollToPanel(next);
      }
    };

    measureAndUpdate();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(releaseTimerRef.current);
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, []);

  const translatePct = ((progress * (PANEL_COUNT - 1)) / PANEL_COUNT) * 100;

  return (
    <section id="about" className="theme-transition relative">
      <div ref={wrapperRef} className="relative" style={{ height: `${PANEL_COUNT * 100}vh` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 dark:hidden"
            style={{
              background:
                "radial-gradient(ellipse 55% 50% at 8% 12%, rgba(255,90,31,0.07), transparent 70%), radial-gradient(ellipse 50% 55% at 95% 90%, rgba(122,60,255,0.07), transparent 70%), radial-gradient(ellipse 40% 40% at 90% 8%, rgba(0,194,255,0.05), transparent 70%)",
            }}
          />
          <div className="flex h-full" style={{ width: `${PANEL_COUNT * 100}%`, transform: `translate3d(-${translatePct}%, 0, 0)` }}>
            <AboutIntroPanel />
            {ABOUT_DATA.steps.map((step, idx) => (
              <ProcessStepPanel key={step.title} step={step} active={activeIndex === idx + 1} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}