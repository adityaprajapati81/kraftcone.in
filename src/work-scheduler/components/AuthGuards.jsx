// Small pieces that decide WHERE a person goes, depending on whether they are logged
// in and on their ROLE. They are used in WorkSchedulerApp.jsx around the routes.
//
//   <StartRedirect />           → the start address /work-scheduler/:
//                                 not logged in → Create Account; logged in → their own start tab
//   <RequireLogin>              → around the tabs: not logged in → Create Account
//   <RequireRole roles=[...]>   → around one tab: only these roles may open it
//   <GuestOnly>                 → around Create Account and Login: logged in → their start tab
//
// The SERVER also checks every request, so even if someone got past these, they would
// still only receive their own work.
import { Navigate, useLocation } from "react-router-dom";

import { getLoggedInAccount, getMyRole } from "../services/authService";
import { closeLink } from "../services/api";

// The first tab each role sees after logging in
export const START_TAB = {
  admin: "/dashboard",
  shooter: "/shoot-team",
  editor: "/editors",
  social: "/social-media",
  client: "/my-projects",
};

export function startTabFor(role) {
  return START_TAB[role] || "/login";
}

// The "next" page from a link (e.g. ?next=/editors in the link sent to an editor).
// Only a page of the scheduler itself is accepted ("/editors"), never another website.
export function safeNext(value) {
  return typeof value === "string" && /^\/[A-Za-z0-9/_-]*$/.test(value) && !value.startsWith("//") ? value : "";
}

export function StartRedirect() {
  return <Navigate to={getLoggedInAccount() ? startTabFor(getMyRole()) : "/create-account"} replace />;
}

export function RequireLogin({ children }) {
  const location = useLocation();
  closeLink(); // the tabs show the logged-in person's own work (not a private link's)
  if (!getLoggedInAccount()) {
    // Remember the page they wanted, so the Login page can open it after logging in
    return <Navigate to="/create-account" replace state={{ from: location.pathname }} />;
  }
  return children;
}

export function RequireRole({ roles, children }) {
  const role = getMyRole();
  if (!roles.includes(role)) {
    return <Navigate to={startTabFor(role)} replace />;
  }
  return children;
}

// A CLIENT's private link that sent them to Create Account / Login first:
//   /create-account?for=plan&plan=CODE    (their work plan)
//   /create-account?for=video&video=CODE  (their edited video)
// → { kind, token, query, back, what }, or null.
//   query: to pass on between Create Account and Login; back: the page to open after login
export function clientLinkFrom(search) {
  const params = new URLSearchParams(search);
  const kind = params.get("for");
  if (kind !== "plan" && kind !== "video") return null;
  const token = params.get(kind) || "";
  if (!token) return null;
  return {
    kind,
    token,
    query: `?for=${kind}&${kind}=${encodeURIComponent(token)}`,
    back: kind === "plan" ? `/review/plan/${encodeURIComponent(token)}` : `/video/${encodeURIComponent(token)}`,
    what: kind === "plan" ? "plan" : "video",
  };
}

export function GuestOnly({ children }) {
  // Came from a client's plan or video link and already logged in: back to that page
  const clientLink = clientLinkFrom(window.location.search);
  if (getLoggedInAccount() && clientLink) {
    return <Navigate to={clientLink.back} replace />;
  }
  if (getLoggedInAccount()) {
    return <Navigate to={startTabFor(getMyRole())} replace />;
  }
  return children;
}
