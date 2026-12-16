import { useState, useEffect } from "react";
import { NAV_LINKS, CONTACT_CTA, LOGO_HEADER } from "../data/siteData";
import { ThemeToggle } from "./ThemeToggle";

export function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);

  return active;
}


// Scroll progress bar: starts and appears together with the sticky second header,
// i.e. once the page's 2nd section has reached the top of the screen (same 64px tolerance as SubNav).
// Home: "about"; Digital Marketing page: "dm-services".
const REVEAL_OFFSET = 64;

function useScrollProgress(startId) {
  const [state, setState] = useState({ progress: 0, visible: false });

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const start = document.getElementById(startId);
      if (!start) {
        setState({ progress: 0, visible: false });
        return;
      }

      const startY = start.getBoundingClientRect().top + window.scrollY - REVEAL_OFFSET;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const range = Math.max(maxScroll - startY, 1);
      const raw = (window.scrollY - startY) / range;

      setState({
        visible: window.scrollY >= startY,
        progress: Math.min(Math.max(raw, 0), 1),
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
      if (raf) cancelAnimationFrame(raf);
    };
  }, [startId]);

  return state;
}

const SECTION_IDS = NAV_LINKS.map((link) => link.id);

export function Navbar({ isHome = true, progressStartId = "about" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const sectionActiveId = useActiveSection(SECTION_IDS);
  // On other pages (e.g. /digital-marketing) links point back to the home page sections
  const base = isHome ? "" : "/";
  const activeId = isHome ? sectionActiveId : null;
  const { progress, visible } = useScrollProgress(progressStartId);
  const closeMenu = () => setMenuOpen(false);

  // Clean URL: Home links scroll to top without adding "#home" to the address bar
  useEffect(() => {
    const onClick = (e) => {
      const link = e.target.closest('a[href="#home"]');
      if (!link) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <header className="kc-header theme-transition">
      <div className="kc-pill">
        <a href={isHome ? "#home" : "/"} aria-label={isHome ? "Back to top" : "Kraftcone home"} className="kc-logo">
          <img src={LOGO_HEADER} alt="Kraftcone logo" className="block h-[30px] w-auto dark:invert" />
        </a>

        <nav aria-label="Main menu" className="kc-desktop kc-nav">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`${base}#${link.id}`}
              className={`kc-link${activeId === link.id ? " is-active" : ""}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="kc-right">
          <a href={`${base}#contact`} className="kc-cta kc-desktop">
            {CONTACT_CTA} <span className="text-accent">→</span>
          </a>

          <div className="kc-desktop">
            <ThemeToggle />
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="kc-burger grid h-[42px] w-[42px] cursor-pointer place-content-center gap-1.5"
          >
            <span
              className={`block h-0.5 w-[22px] bg-ink transition-transform duration-300 ${menuOpen ? "translate-y-2 rotate-45" : ""
                }`}
            />
            <span
              className={`block h-0.5 w-4 bg-ink transition-opacity duration-300 ${menuOpen ? "opacity-0" : ""
                }`}
            />
            <span
              className={`block h-0.5 w-[22px] bg-ink transition-transform duration-300 ${menuOpen ? "-translate-y-2 -rotate-45" : ""
                }`}
            />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={`kc-mobile${menuOpen ? " open" : ""}`}>
        <div className="overflow-hidden">
          <nav aria-label="Mobile menu" className="px-6 pb-7 pt-5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`${base}#${link.id}`}
                onClick={closeMenu}
                className="block border-b border-line py-2 font-display text-3xl font-black leading-[1.25] text-ink no-underline"
              >
                {link.label}
              </a>
            ))}
            <a
              href={`${base}#contact`}
              onClick={closeMenu}
              className="mt-6 flex w-full items-center justify-center rounded-full bg-ink px-[22px] py-[16px] text-base font-semibold text-paper no-underline"
            >
              {CONTACT_CTA} <span className="ml-2.5 text-accent">→</span>
            </a>
            <ThemeToggle labelled className="mt-5" />
          </nav>
        </div>
      </div>
      {/* Sticky scroll progress bar (inline styles: index.css is precompiled Tailwind) */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          zIndex: 60,
          overflow: "hidden",
          pointerEvents: "none",
          opacity: visible ? 1 : 0,
          transition: "opacity 0.3s ease",
        }}
      >
        <div
          style={{
            height: "100%",
            width: "100%",
            transformOrigin: "left center",
            transform: `scaleX(${progress})`,
            backgroundImage: "linear-gradient(90deg, #ffb020 0%, #ff5a1f 30%, #ff2e7e 65%, #7a3cff 100%)",
          }}
        />
      </div>
    </header>
  );
}
