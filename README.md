# Kraftcone · Digital Solutions (React + Vite)

Converted directly from `Kraftcone · Digital Solutions.html` preserving all styles, animations, scroll-step interactions, SVGs, embedded logos, and cursor dust effect.

## Setup & Run

```bash
npm install
npm run dev
```

## Work Scheduler page (`/work-scheduler/`)

The Work Scheduler is a page of this website at **https://kraftcone.in/work-scheduler/**,
linked in the footer under Services (after Digital Marketing).

- Its pages are in `src/work-scheduler/` (pages, components, services). It has its own
  sidebar, so the website header and footer are not shown there.
- Its styles only work inside the scheduler (see `src/work-scheduler/work-scheduler.css`),
  so they can't change the look of the rest of the website.
- **No server is needed.** The scheduler saves its data in the visitor's **browser**
  (localStorage, and IndexedDB for uploaded video files), so it works on any web hosting,
  with nothing else to run. Just `npm run build` and upload `dist/` as usual.
- The links sent to clients, shooters and editors (on WhatsApp) start with
  `/work-scheduler/...`, e.g. `https://kraftcone.in/work-scheduler/book/<code>`.
- To change the address, edit `BASE_PATH` in `src/work-scheduler/config.js` and the
  footer link in `src/data/siteData.js`.

### Accounts, login and the profile

- **https://kraftcone.in/work-scheduler/** (the footer link): logged in → **Dashboard**;
  not logged in → **Create Account** (with a "Log in" option at the top).
- All admin tabs need a login. The Clients list is at `/work-scheduler/clients`.
  The links sent to clients, shooters and editors work without a login.
- Every admin tab shows the logged-in account's **profile at the top right** (logo or
  initials, business name, owner). Click it for the full profile and **Log out**.
- `/work-scheduler/login`: email + password. After logging in, the person goes to the
  Dashboard, or to the tab they were trying to open.

### Create Account page (`/work-scheduler/create-account`)

The business owner creates their account: logo (optional), business name, category,
owner name, phone, business email, a strong password, and a slider puzzle. A 6-digit
code is then sent to the email, and after the right code the page goes to the Login page.

- **Sending the code by email** uses the free EmailJS service. Set it up once in
  `src/work-scheduler/emailConfig.js` (the steps are written at the top of that file).
  Until then the page runs in **test mode** and shows the code on the screen.
- Passwords are never saved as text, only as a secure hash (PBKDF2).
- Like the rest of the scheduler, accounts are saved in the browser.

### What "saved in the browser" means

- The data stays in the browser where it was entered. Another computer or phone, or
  another browser, sees its own, separate data. Clearing the browser's data deletes it.
- A link sent to a client (plan review, booking, video) only shows the data when it is
  opened in the **same browser** as the admin pages.

To share the data between devices, the scheduler needs a server: the Django backend in
`work-scheduler-backend/` is ready for that (see its README.md), but it must run on a
server that supports Python (on Hostinger: a VPS).
