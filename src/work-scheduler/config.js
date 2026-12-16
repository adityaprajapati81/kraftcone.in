// The address where the Work Scheduler lives on the Kraftcone website.
// Every scheduler page is under it. The start page (clients list) is /work-scheduler/
// If you change it, also change the footer link in src/data/siteData.js.
export const BASE_PATH = "/work-scheduler";

// The full web address of a scheduler page, e.g. pageLink("/book/abc")
// → "https://kraftcone.in/work-scheduler/book/abc" (used for the links sent on WhatsApp)
// On your computer the page runs on "localhost", which WhatsApp won't make clickable,
// so a real address can be set in .env.local:   VITE_PUBLIC_SITE_URL=https://kraftcone.in
const SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin;

export function pageLink(path) {
  return `${SITE_URL}${BASE_PATH}${path}`;
}

// The scheduler's start page always ends with "/": kraftcone.in/work-scheduler/
// (someone who types /work-scheduler without it is moved there)
export function addTrailingSlash() {
  if (window.location.pathname === BASE_PATH) {
    window.history.replaceState(null, "", BASE_PATH + "/" + window.location.search + window.location.hash);
  }
}
