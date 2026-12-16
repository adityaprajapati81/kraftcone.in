import { SERVICES_DATA } from "../data/siteData";
import { SectionKicker } from "./SectionKicker";
import { NextButton } from "./NextButton";
import { Icon } from "./Icons";
import { FloatingDecor } from "./FloatingDecor";
import { ServiceVisual } from "./ServiceVisuals";
import { useScrollSteps } from "./useScrollSteps";

const DECOR_ITEMS = [
  { icon: "bell", size: 22, left: "96%", top: "12%", rotate: "-3deg", duration: "11s", delay: "-5.8s" },
  { text: "#", left: "3%", top: "52%", rotate: "4deg", duration: "14s", delay: "-0.1s" },
  { icon: "cursor", size: 20, left: "93%", top: "86%", rotate: "11deg", duration: "11s", delay: "-2.4s" },
];

const PANEL_COUNT = 1 + SERVICES_DATA.items.length;
const TRANSITION_MS = 900;
const ENTER_SCALE_DELTA = 0.28;
const EXIT_SCALE_DELTA = 0.5;

const ICON_BG_CLASSES = {
  sunset: "bg-sunset",
  ocean: "bg-ocean",
  mint: "bg-mint",
  violet: "bg-violet",
  amber: "bg-amber",
  night: "svc-icon-night",
};

const GRADIENT_VARS = {
  sunset: "var(--g-sunset)",
  ocean: "var(--g-ocean)",
  mint: "var(--g-mint)",
  violet: "var(--g-violet)",
  amber: "var(--g-amber)",
  night: "var(--g-night)",
};

function panelTransitionStyle(panelIdx, currentProgress) {
  const delta = panelIdx - currentProgress;
  const absDelta = Math.abs(delta);
  if (absDelta >= 1) {
    return { opacity: 0, visibility: "hidden", transform: "translate3d(0, 0, 0) scale(1)" };
  }
  const scale = delta > 0 ? 1 - ENTER_SCALE_DELTA * delta : 1 + EXIT_SCALE_DELTA * -delta;
  return {
    opacity: Math.max(0, 1 - absDelta * 1.1),
    transform: `translate3d(0, 0, 0) scale(${scale})`,
    visibility: "visible",
    pointerEvents: absDelta < 0.5 ? "auto" : "none",
  };
}

function ServicesIntroPanel({ style }) {
  return (
    <div className="absolute inset-0 flex items-center will-change-transform" style={style}>
      <div className="mx-auto w-full max-w-[1200px] px-6 pt-20 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <div>
            <SectionKicker number={SERVICES_DATA.number}>{SERVICES_DATA.kicker}</SectionKicker>
            <h2 className="font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[72px]">
              {SERVICES_DATA.title}{" "}
              <span className="bg-sunset bg-clip-text text-transparent">{SERVICES_DATA.titleAccent}</span>
            </h2>
          </div>
          <p className="max-w-[340px] text-base leading-[1.6] text-muted">{SERVICES_DATA.intro}</p>
        </div>

        <p className="mt-14 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          <span aria-hidden="true" className="svc-hint grid h-9 w-9 place-items-center rounded-full border border-line text-ink">
            ↓
          </span>
          Scroll to explore
        </p>
      </div>
    </div>
  );
}

function ServiceDetailPanel({ item, index, total, active, style }) {
  const odd = index % 2 === 1;
  const gradient = GRADIENT_VARS[item.color] || GRADIENT_VARS.sunset;

  return (
    <article className="absolute inset-0 flex items-center will-change-transform" style={style} aria-label={item.title}>
      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-6 px-6 pt-20 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <div className={`order-1 h-[32vh] sm:h-[38vh] lg:h-[min(58vh,460px)] ${odd ? "lg:order-2" : "lg:order-1"}`}>
          <ServiceVisual name={item.visual} active={active} gradient={gradient} />
        </div>

        <div className={`order-2 ${odd ? "lg:order-1" : "lg:order-2"}`}>
          <div className="flex items-center gap-4">
            <div className={`grid h-12 w-12 place-items-center rounded-2xl text-white ${ICON_BG_CLASSES[item.color] || ""}`}>
              <Icon name={item.icon} className="h-6 w-6" />
            </div>
            <p className="text-xs font-semibold tracking-[0.14em] text-accent">
              SERVICE {item.number} / {String(total).padStart(2, "0")}
            </p>
          </div>

          <h3 className="mt-4 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-[40px] lg:mt-5 lg:text-[52px]">
            {item.title}
          </h3>
          <span aria-hidden="true" className="mt-4 block h-1 w-16 rounded-full" style={{ background: gradient }} />
          <p className="mt-4 max-w-[520px] text-base leading-[1.65] text-muted lg:mt-5 lg:text-lg">{item.text}</p>

          <ul className="mt-5 hidden max-w-[520px] grid-cols-2 gap-x-6 gap-y-2.5 sm:grid">
            {item.details.map((detail) => (
              <li key={detail} className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
                <span aria-hidden="true" className="h-2 w-2 flex-none rounded-full" style={{ background: gradient }} />
                {detail}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap gap-2 sm:hidden">
            {item.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-line bg-paper px-2.5 py-1.5 text-xs font-medium text-ink">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

export function Services() {
  const { wrapperRef, progress, activeIndex } = useScrollSteps(PANEL_COUNT, TRANSITION_MS);

  return (
    <section id="services" className="theme-transition relative bg-mist">
      <div ref={wrapperRef} className="relative" style={{ height: `${PANEL_COUNT * 100}vh` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-[300px] -top-[300px] h-[700px] w-[700px] rounded-full bg-violet opacity-[0.12] blur-[60px]"
          />
          <FloatingDecor items={DECOR_ITEMS} tone="accent" />
          <ServicesIntroPanel style={panelTransitionStyle(0, progress)} />
          {SERVICES_DATA.items.map((item, idx) => (
            <ServiceDetailPanel
              key={item.number}
              item={item}
              index={idx}
              total={SERVICES_DATA.items.length}
              active={activeIndex === idx + 1}
              style={panelTransitionStyle(idx + 1, progress)}
            />
          ))}
        </div>
      </div>

      <div className="relative z-[1] mx-auto max-w-[1200px] px-6 pb-20 pt-4 lg:px-10 lg:pb-[110px]">
        <NextButton href={SERVICES_DATA.buttonLink}>{SERVICES_DATA.buttonText}</NextButton>
      </div>
    </section>
  );
}
