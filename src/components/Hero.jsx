import { HERO_DATA } from "../data/siteData";
import { FloatingDecor } from "./FloatingDecor";
import { CampaignVisualizer } from "./CampaignVisualizer";

const DECOR_ITEMS = [
  { icon: "heart", size: 24, left: "5%", top: "18%", rotate: "-15deg", duration: "11s", delay: "0s" },
  { text: "<div>", left: "92%", top: "22%", rotate: "-8deg", duration: "14s", delay: "-2.3s" },
  { icon: "chart", size: 22, left: "88%", top: "70%", rotate: "6deg", duration: "14s", delay: "-6.9s" },
  { text: "</div>", left: "7%", top: "78%", rotate: "-1deg", duration: "11s", delay: "-4.6s" },
];

export function Hero() {
  return (
    <section id="home" className="relative overflow-hidden bg-night text-white">
      <FloatingDecor items={DECOR_ITEMS} tone="light" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[120px] -top-[120px] h-[520px] w-[520px] rounded-full bg-sunset opacity-25 blur-[40px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[160px] right-[260px] h-[380px] w-[380px] rounded-full bg-violet opacity-25 blur-[40px]"
      />
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />

      <div className="hero-inner relative z-[1] mx-auto grid max-w-[1200px] items-center gap-8 px-6 lg:grid-cols-2 lg:gap-10 lg:px-10">
        <div>
          <p className="mb-6 font-script text-[22px] font-medium leading-none text-[#ffd0bd]">{HERO_DATA.eyebrow}</p>
          <h1 className="font-display text-[44px] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-[62px] lg:text-[82px]">
            {HERO_DATA.titleLine1}
            <br />
            {HERO_DATA.titleLine2}
            <br />
            <span className="bg-amber bg-clip-text text-transparent">{HERO_DATA.titleAccent}</span>
          </h1>
          <p className="mt-7 max-w-[620px] text-lg leading-normal text-[#f1e3dc] lg:text-[22px]">{HERO_DATA.subtitle}</p>
          {/*scroll button*/}
          <a
            href="#about"
            className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-paper py-2.5 pl-2.5 pr-4 text-xs font-semibold uppercase tracking-[0.12em] text-ink no-underline shadow-[0_8px_20px_rgba(0,0,0,0.2)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            {HERO_DATA.scrollText}
            <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-sunset text-sm text-paper">
              ↓
            </span>
          </a>
        </div>
        <CampaignVisualizer />
      </div>
    </section>
  );
}
