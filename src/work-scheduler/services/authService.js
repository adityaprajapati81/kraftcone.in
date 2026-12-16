// All account functions: Create Account (with the email code), Log in, Log out.
//
// Everything is checked and saved on the SERVER (Hostinger MySQL):
//   - passwords are saved there only as a secure fingerprint, never as text
//   - the rules below (business email, strong password) are checked there too;
//     they're also here so the page can show them while typing
import { request, saveLogin, saveMe, getSavedMe, getToken, clearLogin } from "./api";

// ---------- Business email only ----------

// Free PERSONAL email services: an account must use a BUSINESS email
// (e.g. info@lionconsultant.com). (The same list is on the server, in api/lib/auth.php.)
export const PERSONAL_EMAIL_DOMAINS = [
  "gmail.com", "googlemail.com",
  "yahoo.com", "yahoo.in", "yahoo.co.in", "ymail.com", "rocketmail.com",
  "outlook.com", "outlook.in", "hotmail.com", "hotmail.co.in", "live.com", "live.in", "msn.com",
  "icloud.com", "me.com", "mac.com",
  "rediffmail.com", "rediff.com",
  "aol.com", "proton.me", "protonmail.com", "pm.me",
  "zoho.com", "zohomail.com", "zohomail.in",
  "gmx.com", "gmx.net", "mail.com", "yandex.com", "yandex.ru",
  "tutanota.com", "tuta.io", "inbox.com", "fastmail.com",
];

// true if the email is from a free personal email service (e.g. name@gmail.com)
export function isPersonalEmail(email) {
  const domain = email.trim().toLowerCase().split("@")[1] || "";
  return PERSONAL_EMAIL_DOMAINS.includes(domain);
}

// ---------- Passwords ----------

// The rules of a strong password. Each rule: { label, test(password) }.
// The pages show them as a checklist while typing.
export const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "One capital letter (A-Z)", test: (p) => /[A-Z]/.test(p) },
  { label: "One small letter (a-z)", test: (p) => /[a-z]/.test(p) },
  { label: "One number (0-9)", test: (p) => /[0-9]/.test(p) },
  { label: "One special character (e.g. @ # $ !)", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function isStrongPassword(password) {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}

// ---------- Create Account ----------

// Send the form: the server checks it and creates the account.
//   Business owner → { role: "admin", logo, businessName, businessCategory, ownerName, phone, email, password }
//   Everyone else  → { role, joinCode, name, phone, email, password } (+ clientBusinessName for a client)
// Throws an error (with the message to show) if something is wrong.
export async function createAccount(details) {
  return request("POST", "/auth/signup", details, { quiet: true, noAuth: true });
}

// The pages opened from a PLAN LINK (or an edited VIDEO link: kind "video") show which
// business and client it is for
//   → { businessName, clientBusinessName, contactPerson }, or null if the link isn't valid
export async function getPlanInfo(planToken, kind = "plan") {
  try {
    return await request("GET", `/auth/${kind}-info/${encodeURIComponent(planToken)}`, undefined, { quiet: true, noAuth: true });
  } catch {
    return null;
  }
}

// ---------- Logging in and out ----------

// Check the email and password. If right, the login is remembered in this browser.
// Throws an error with the message to show if wrong.
// role → what they chose under "I am a" (the server checks it matches their account)
export async function logIn(email, password, role) {
  const answer = await request("POST", "/auth/login", { email: email, password: password, role: role }, { quiet: true, noAuth: true });
  saveLogin(answer.token, answer.me);
  return answer.me;
}

export async function logOut() {
  try {
    await request("POST", "/auth/logout", undefined, { quiet: true });
  } catch {
    // Even if the server can't be reached, forget the login in this browser
  }
  clearLogin();
}

// The logged-in person, or null. (Not "async": it uses what was saved at login, so
// pages can check it at once.) It returns the BUSINESS details, plus "user":
//   { businessName, logo, ownerName, ..., user: { id, name, role, email, phone } }
export function getLoggedInAccount() {
  const me = getSavedMe();
  if (!me || !getToken()) return null;
  return { ...me.account, user: me.user };
}

// The role of the logged-in person: "admin", "shooter", "editor", "social" or "client" (or "")
export function getMyRole() {
  const me = getSavedMe();
  return me && getToken() ? me.user.role : "";
}

// Ask the server again who is logged in (e.g. if the admin changed something).
// If the login has ended, it is forgotten.
export async function refreshLogin() {
  if (!getToken()) return null;
  try {
    const me = await request("GET", "/auth/me", undefined, { quiet: true });
    saveMe(me);
    return me;
  } catch (error) {
    if (error.status === 401) clearLogin();
    return null;
  }
}
