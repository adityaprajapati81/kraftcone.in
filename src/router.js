import { useEffect, useState } from "react";

// Tiny client-side router (no extra dependency).
// Pages: "/" (home, one-page sections), "/digital-marketing", "/contactus" and
// "/work-scheduler/..." (the Work Scheduler uses its own router inside, see src/work-scheduler).
// Links such as "/#services" go back to the home page and scroll to that section.

const NAV_EVENT = "kc:navigate";

function normalize(pathname) {
  const clean = pathname.replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
}

export function currentPath() {
  return normalize(window.location.pathname);
}

// behavior "instant" overrides the site's `scroll-behavior: smooth` when switching pages
export function scrollToHash(hash, behavior = "instant") {
  const id = hash && hash !== "#" ? decodeURIComponent(hash.slice(1)) : "";
  // wait for the new page to render
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const el = id && document.getElementById(id);
      if (el) el.scrollIntoView({ behavior });
      else window.scrollTo({ top: 0, behavior });
    });
  });
}

// "#home" is the top of the home page: keep the address clean ("/" instead of "/#home")
const TOP_HASH = "#home";

export function navigate(to) {
  const url = new URL(to, window.location.href);
  if (url.hash === TOP_HASH) url.hash = "";
  const samePage = normalize(url.pathname) === currentPath();
  window.history.pushState(null, "", url.pathname + url.search + url.hash);
  window.dispatchEvent(new Event(NAV_EVENT));
  scrollToHash(url.hash, samePage ? "smooth" : "instant");
}

export function usePath() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const update = () => setPath(currentPath());
    window.addEventListener("popstate", update);
    window.addEventListener(NAV_EVENT, update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener(NAV_EVENT, update);
    };
  }, []);

  // Handle a direct visit such as /#contact or /digital-marketing#dm-faqs
  useEffect(() => {
    if (window.location.hash === TOP_HASH) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      return;
    }
    if (window.location.hash) scrollToHash(window.location.hash);
  }, []);

  // Intercept clicks on internal links that change page ("/digital-marketing", "/#about" ...)
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      e.preventDefault();
      navigate(href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return path;
}
