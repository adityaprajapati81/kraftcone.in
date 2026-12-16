import { PORTFOLIO_DATA } from "../data/siteData";
import { SectionKicker } from "./SectionKicker";
import { NextButton } from "./NextButton";
import { Icon } from "./Icons";
import { FloatingDecor } from "./FloatingDecor";

const DECOR_ITEMS = [
  { icon: "thumb", size: 22, left: "2%", top: "30%", rotate: "-12deg", duration: "14s", delay: "-4.7s" },
  { text: "<div>", left: "95%", top: "40%", rotate: "-5deg", duration: "11s", delay: "-7.0s" },
];

const BADGE_CLASSES = {
  accent: "bg-accent text-paper",
  violet: "bg-violet text-paper",
  mint: "bg-mint text-ink",
  amber: "bg-amber text-paper",
  ocean: "bg-ocean text-paper",
};

export function Portfolio() {
  return (
    <section id="portfolio" className="theme-transition relative overflow-hidden py-20 lg:py-[110px]">
      <FloatingDecor items={DECOR_ITEMS} tone="accent" />
      <div className="relative z-[1] mx-auto max-w-[1200px] px-6 lg:px-10">
        <SectionKicker number={PORTFOLIO_DATA.number}>{PORTFOLIO_DATA.kicker}</SectionKicker>
        <h2 className="font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]">
          {PORTFOLIO_DATA.titleStart}{" "}
          <span className="bg-sunset bg-clip-text text-transparent">{PORTFOLIO_DATA.titleAccent}</span>
        </h2>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PORTFOLIO_DATA.projects.map((project) => (
            <article key={project.name}>
              <div className="vid" style={{ "--c1": project.c1, "--c2": project.c2 }}>
                <div className="vid-screen">
                  <div className="vid-wave" />
                  <div className="vid-scan" />
                </div>
                <span className="absolute left-3.5 top-3.5 z-[2] rounded-full bg-[rgba(255,255,255,0.92)] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                  {project.category}
                </span>
                <span className="vid-play absolute left-1/2 top-1/2 z-[2] grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[rgba(255,255,255,0.92)] text-ink">
                  <Icon name="video" className="ml-[3px] h-[22px] w-[22px]" />
                </span>
                <span className="absolute bottom-3 left-3.5 z-[2] text-[11px] tracking-[0.08em] text-[rgba(255,255,255,0.85)]">
                  {PORTFOLIO_DATA.videoLabel}
                </span>
              </div>

              <h3 className="mt-4 flex items-center justify-between font-display text-lg font-semibold">
                {project.name}
                <span
                  className={`rounded-full px-[9px] py-[5px] text-[11px] font-semibold uppercase tracking-[0.08em] ${
                    BADGE_CLASSES[project.badgeColor] || ""
                  }`}
                >
                  {project.badge}
                </span>
              </h3>
            </article>
          ))}
        </div>

        <div className="mt-[72px]">
          <NextButton href={PORTFOLIO_DATA.buttonLink}>{PORTFOLIO_DATA.buttonText}</NextButton>
        </div>
      </div>
    </section>
  );
}
