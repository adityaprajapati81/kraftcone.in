import { CONTACT_DATA } from "../data/siteData";
import { SectionKicker } from "./SectionKicker";
import { NextButton } from "./NextButton";
import { FloatingDecor } from "./FloatingDecor";
import { StackedContactForm } from "./StackedContactForm";

const DECOR_ITEMS = [
  { icon: "insta", size: 22, left: "4%", top: "22%", rotate: "-10deg", duration: "14s", delay: "-3.5s" },
  { text: "<p>", left: "93%", top: "70%", rotate: "-3deg", duration: "11s", delay: "-5.8s" },
  { icon: "search", size: 20, left: "90%", top: "28%", rotate: "4deg", duration: "14s", delay: "-0.1s" },
];

export function Contact() {
  return (
    <section id="contact" className="theme-transition relative overflow-clip bg-night py-20 text-white lg:py-[110px]">
      <FloatingDecor items={DECOR_ITEMS} tone="light" />
      <div className="relative z-[1] mx-auto max-w-[1200px] px-6 lg:px-10">
        {/* Left column stays fixed (sticky) while the form cards scroll on the right */}
        <div className="grid items-start gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="lg:sticky lg:top-[120px]">
            <SectionKicker number={CONTACT_DATA.number} className="text-[#ffb8a0]">
              {CONTACT_DATA.kicker}
            </SectionKicker>
            <h2 className="font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-[56px] lg:text-[64px]">
              {CONTACT_DATA.titleStart}{" "}
              <span className="bg-sunset bg-clip-text text-transparent">{CONTACT_DATA.titleAccent}</span>
            </h2>
            <p className="mt-6 max-w-[640px] text-lg leading-[1.6] text-[#f1e3dc]">{CONTACT_DATA.intro}</p>

            <ul className="kc-contact-lines list-none text-[17px] leading-[2] text-[#f1e3dc]">
              {CONTACT_DATA.lines.map((line) => (
                <li key={line.label}>
                  <strong className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#ffb8a0]">{line.label}</strong>
                  {line.href ? (
                    <a
                      href={line.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white no-underline"
                    >
                      {line.value}
                    </a>
                  ) : (
                    line.value
                  )}
                </li>
              ))}
            </ul>
          </div>

          <StackedContactForm idPrefix="home-cf" />
        </div>

        <div className="mt-[72px]">
          <NextButton href={CONTACT_DATA.buttonLink} dark arrow="↑">
            {CONTACT_DATA.buttonText}
          </NextButton>
        </div>
      </div>
    </section>
  );
}
