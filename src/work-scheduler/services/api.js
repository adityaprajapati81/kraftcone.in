// Talks to the Work Scheduler's PHP backend (the api/ folder on Hostinger).
//
//   - Logged-in people send their login code (saved in the browser after logging in).
//   - Pages opened from a private link (client, shooter, editor) send that link instead.
// The server checks, for every request, what that person or link may see and change.

const API_URL = "/api"; // on Hostinger: https://kraftcone.in/api/...

// The DJANGO backend (work-scheduler-backend/): it keeps the shoot data clients send from
// "My Projects". The PHP part above keeps the logins and Create Account; Django checks the
// same login code with PHP.
//   on your computer → "/django-api" (vite.config.js sends it to Django on port 8001)
//   on the real site → set VITE_DJANGO_API_URL in .env.production, e.g.
//                      VITE_DJANGO_API_URL=https://api.kraftcone.in/api
export const DJANGO_API_URL = import.meta.env.VITE_DJANGO_API_URL || "/django-api";

const TOKEN_KEY = "ws_token"; // the login code
const ME_KEY = "ws_me"; // the logged-in person and their business (to show the profile at once)

// ---------- Login code ----------

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function saveLogin(token, me) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ME_KEY, JSON.stringify(me));
}

export function saveMe(me) {
  localStorage.setItem(ME_KEY, JSON.stringify(me));
}

export function getSavedMe() {
  return JSON.parse(localStorage.getItem(ME_KEY) || "null");
}

export function clearLogin() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ME_KEY);
}

// ---------- Private links ----------

let link = ""; // e.g. "shoot:9f8e7d…" while a page from a private link is open

// Open a private link: kind = "plan", "booking", "shoot", "edit" or "video".
// Returns the item the link is about, or undefined if the link isn't valid.
// After this, every request of the page is made "as this link".
//
// A PLAN link also needs the client (or the admin) to be logged in: then this throws an
// ApiError with status 401 (not logged in) or 403 (someone else), for the page to handle.
export async function openLink(kind, code) {
  link = `${kind}:${code}`;
  try {
    return await request("GET", `/link/${kind}/${encodeURIComponent(code)}`, undefined, { quiet: true });
  } catch (error) {
    link = "";
    if (error.status === 404) return undefined;
    if (error.status === 401 || error.status === 403) throw error;
    alert(error.message);
    throw error;
  }
}

// Back to the logged-in person's own work (used when an admin tab opens)
export function closeLink() {
  link = "";
}

// ---------- Requests ----------

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Send a request and return the answer.
//   options.quiet  → don't show a popup on error (the caller handles it)
//   options.noAuth → don't send the login code or link
//   options.base   → another server (DJANGO_API_URL); then only the login code is sent
export async function request(method, path, body, options = {}) {
  const settings = { method: method, headers: {} };
  const base = options.base || API_URL;
  if (!options.noAuth) {
    if (link && !options.base) settings.headers["X-Link"] = link;
    // The login code goes along too (a plan link checks who is logged in)
    if (getToken()) settings.headers["X-Auth-Token"] = getToken();
  }
  if (body instanceof FormData) {
    settings.body = body;
  } else if (body !== undefined) {
    settings.headers["Content-Type"] = "application/json";
    settings.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(base + path, settings);
  } catch {
    return fail(new ApiError("Can't reach the server. Please check your internet connection and try again.", 0), options);
  }

  const data = await response.json().catch(() => null);
  if (data === null) {
    if (options.base) {
      // The Django backend didn't answer with JSON: it isn't running, or it crashed
      return fail(
        new ApiError(
          `The Django server (shoot data) is not working (error ${response.status}). ` +
            "Check that it is running on port 8001 and that 'python manage.py migrate' was run.",
          response.status
        ),
        options
      );
    }
    return fail(new ApiError("The server sent an unexpected answer. Please try again.", response.status), options);
  }
  if (!response.ok) {
    // The login has expired or was ended: forget it and go to the login page
    if (response.status === 401 && !link && getToken() && !options.noAuth && !options.base) {
      clearLogin();
      window.location.href = "/work-scheduler/login";
      return new Promise(() => {}); // the page is leaving: nothing more to do here
    }
    return fail(new ApiError(data.error || `Something went wrong (error ${response.status})`, response.status), options);
  }
  return data;
}

function fail(error, options) {
  if (!options.quiet) alert(error.message);
  throw error;
}

// The address of a file download (with the login code and/or link, because a download
// link can't send headers). The editor's and shooter's links need the login too.
export function fileDownloadUrl(fileId) {
  const who = [];
  if (link) who.push(`link=${encodeURIComponent(link)}`);
  if (getToken()) who.push(`auth=${encodeURIComponent(getToken())}`);
  return `${API_URL}/files/${fileId}?${who.join("&")}`;
}

// A request to the DJANGO backend (same as request(), with the login code)
export function djangoRequest(method, path, body, options = {}) {
  return request(method, path, body, { ...options, base: DJANGO_API_URL });
}
