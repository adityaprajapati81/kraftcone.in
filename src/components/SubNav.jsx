import { useState, useEffect, useRef } from "react";
import { NAV_LINKS } from "../data/siteData";
import { useActiveSection } from "./Navbar";

const HOME_IDS = NAV_LINKS.map((link) => link.id);

// The bar appears once the visitor reaches the page's 2nd section
// (About on the home page, Services on the Digital Marketing page).

function useRevealOnSection(id) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = document.getElementById(id);
      if (!el) return;
      // true once the section's top edge has reached the top of the screen (and stays true below it).
      // 64px tolerance = bar height + a little, so jumping to #about via a link still shows the bar.
      setVisible(el.getBoundingClientRect().top <= 64);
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
  }, [id]);

  return visible;
}

// Second, full-width header: sticky at the top, shown only after the 2nd section is entered.
export function SubNav({ links = NAV_LINKS, ids = HOME_IDS, revealId = "about" }) {
  const activeId = useActiveSection(ids);
  const visible = useRevealOnSection(revealId);
  const rowRef = useRef(null);

  // On small screens the row scrolls sideways: keep the active item in view
  useEffect(() => {
    const row = rowRef.current;
    const item = row?.querySelector(".kc-subnav-item.is-active");
    if (!row || !item || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: item.offsetLeft - row.offsetLeft - 16, behavior: "smooth" });
  }, [activeId, visible]);

  return (
    <div className={`kc-subnav theme-transition${visible ? " is-visible" : ""}`} aria-hidden={!visible}>
      <nav ref={rowRef} aria-label="Section menu" className="kc-subnav-inner">
        {links.map((link, i) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            tabIndex={visible ? 0 : -1}
            className={`kc-subnav-item${activeId === link.id ? " is-active" : ""}`}
          >
            <span className="kc-subnav-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="kc-subnav-label">{link.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
