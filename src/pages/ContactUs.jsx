// Contact Us page ("/contactus") — React + Tailwind CSS only (no separate CSS file).
// Content: kraftcone.com/contactus. Colours & fonts: the site's own CSS variables
// (--ink, --paper, --mist, --line, --muted, --accent, --g-*) defined in src/index.css,
// so light/dark mode keeps working automatically.

import { StackedContactForm } from "../components/StackedContactForm";

// Route settings read by App.jsx (URL, browser-tab title, sticky second header)
export const CONTACT_PAGE = {
  path: "/contactus",
  pageTitle: "Contact Us · Kraftcone",
  subNav: [
    { id: "cu-hero", label: "Overview" },
    { id: "cu-call", label: "Call us" },
    { id: "cu-location", label: "Our Location" },
    { id: "cu-start", label: "Get Started" },
  ],
  subNavRevealId: "cu-call",
};

/* ------------------------------------------------------------------ */
/* 1. CONTENT — edit text, numbers and addresses here only             */
/* ------------------------------------------------------------------ */
const CONTACT = {
  hero: {
    eyebrow: "Vision, Strategy, Impact.",
    titleStart: "Stay Connected With",
    titleAccent: "Kraftcone",
    text: "Reach out to us – because your goals deserve the best support!",
  },
  phones: [
    { code: "US", country: "USA", value: "+1-571-619-3990", href: "tel:+15716193990", gradient: "var(--g-sunset)" },
    { code: "CA", country: "Canada", value: "+1-905-226-2626", href: "tel:+19052262626", gradient: "var(--g-violet)" },
    { code: "IN", country: "India", value: "+91 88494 38207", href: "tel:+918849438207", gradient: "var(--g-amber)" },
    { code: "AU", country: "Australia", value: "+61-410-241-617", href: "tel:+61410241617", gradient: "var(--g-ocean)" },
  ],
  email: {
    label: "Email us",
    value: "info@kraftcone.com",
    href: "mailto:info@kraftcone.com",
    // Gmail "compose" page: a real web page, so it can open in a new tab
    gmail: "https://mail.google.com/mail/?view=cm&fs=1&to=info@kraftcone.com",
  },
  whatsapp: { label: "WhatsApp", value: "+91 88494 38207", href: "https://wa.me/918849438207" },
  mapEmbed:
    "https://maps.google.com/maps?q=625%2C%20Sun%20gravitas%2C%20Nr.%20Shyamal%20Cross%20Road%2C%20Radio%20Mirchi%20Road%20%2C%20Ahmedabad-%20380015.&t=m&z=15&output=embed&iwloc=near",
  offices: [
    {
      country: "India",
      city: "Ahmedabad",
      address: "625, Sun Gravitas, Nr. Shyamal Cross Road, Radio Mirchi Road, Ahmedabad – 380015",
      href: "https://www.google.com/maps/search/?api=1&query=23.0108288,72.5283131",
    },
    {
      country: "USA",
      city: "Piscataway, NJ",
      address: "95 Orion Rd, Piscataway, NJ 08854",
      href: "https://www.google.com/maps/search/?api=1&query=95+Orion+Rd,+Piscataway,+NJ+08854",
    },
  ],
  start: {
    title: "Start Your Journey",
    titleAccent: "With Us.",
    text: "Have a question? We've got the answer – reach out today!",
  },
};

/* ------------------------------------------------------------------ */
/* 2. SHARED CLASS STRINGS — reused so every section looks the same    */
/* ------------------------------------------------------------------ */
const container = "relative z-[1] mx-auto max-w-[1200px] px-6 lg:px-10";
const sectionTitle =
  "font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]";
const gradientText = "bg-clip-text text-transparent";
const label = "block text-xs font-semibold uppercase tracking-[0.12em]";
const card =
  "rounded-3xl border border-[var(--line)] bg-[var(--paper)] p-7 transition duration-300 hover:-translate-y-1 hover:border-transparent hover:shadow-[0_18px_40px_rgba(10,10,10,0.1)] dark:hover:border-[var(--line)] dark:hover:shadow-[0_18px_40px_rgba(0,0,0,0.5)]";
const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[var(--accent)]";

// External links (WhatsApp, Maps) open in a new tab; tel:/mailto: links don't.
const external = (href) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});

/* ------------------------------------------------------------------ */
/* 3. ICONS — small inline SVGs (inherit colour from text colour)      */
/* ------------------------------------------------------------------ */
function Icon({ name, size = 20, className = "" }) {
  const paths = {
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="2" />
        <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    pin: (
      <>
        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="12" cy="9.5" r="2.6" stroke="currentColor" strokeWidth="2" />
      </>
    ),
    call: (
      <path
        fill="currentColor"
        d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      />
    ),
    whatsapp: (
      <>
        <path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.4z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        <path
          fill="currentColor"
          d="M9.1 7.9c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .6.5l.7 1.6c.1.2.1.4 0 .6l-.4.6c-.1.2-.2.3 0 .6a6.6 6.6 0 0 0 2.9 2.5c.3.1.4.1.6-.1l.7-.8c.2-.2.3-.2.6-.1l1.6.8c.3.1.4.2.4.4 0 .4-.1 1.1-.7 1.6-.6.5-1.5.7-2.4.4a10 10 0 0 1-5.6-4.9c-.6-1.2-.5-2.4.2-3.3z"
        />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      {paths[name]}
    </svg>
  );
}

/* Numbered script heading used above each section title ("01 Call us") */
function Kicker({ number, children, light = false }) {
  return (
    <div
      className={`mb-5 flex items-center gap-3.5 font-['Dancing_Script',cursive] text-[22px] font-medium leading-none ${
        light ? "text-[#ffb8a0]" : "text-[var(--accent)]"
      }`}
    >
      <b className="inline-grid size-[34px] place-items-center rounded-full bg-[image:var(--g-sunset)] font-['Poppins',sans-serif] text-sm font-bold text-white">
        {number}
      </b>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. SECTIONS                                                         */
/* ------------------------------------------------------------------ */
function Hero() {
  const { hero, email, whatsapp } = CONTACT;
  return (
    <section id="cu-hero" className="relative overflow-hidden bg-[image:var(--g-night)] text-white">
      {/* soft colour glows */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-[120px] -top-[120px] size-[520px] rounded-full bg-[image:var(--g-sunset)] opacity-25 blur-[40px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-[180px] -left-[140px] size-[420px] rounded-full bg-[image:var(--g-violet)] opacity-25 blur-[40px]" />

      <div className={`${container} pb-20 pt-[130px] sm:pt-[170px] lg:pb-[120px]`}>
        <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap gap-2 text-[13px] text-white/60">
          <a href="/" className="text-white/80 no-underline hover:text-white hover:underline">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-[#ffb8a0]">
            Contact Us
          </span>
        </nav>

        <p className="mb-6 font-['Dancing_Script',cursive] text-[22px] font-medium leading-none text-[#ffd0bd]">
          {hero.eyebrow}
        </p>
        <h1 className="max-w-[900px] font-display text-[42px] font-semibold leading-[1.04] tracking-[-0.025em] sm:text-[60px] lg:text-[78px]">
          {hero.titleStart} <span className={`${gradientText} bg-[image:var(--g-amber)]`}>{hero.titleAccent}</span>
        </h1>
        <p className="mt-7 text-xl font-semibold lg:text-2xl">{hero.text}</p>

        <div className="mt-10 flex flex-wrap items-center gap-6">
          <a
            href={email.gmail}
            target="_blank"
            rel="noopener noreferrer"
            className={`group inline-flex items-center gap-3 rounded-full border-[1.5px] border-white/80 py-2.5 pl-6 pr-2.5 text-[15px] font-semibold text-white no-underline transition duration-300 hover:border-transparent hover:bg-[image:var(--g-sunset)] ${focusRing}`}
          >
            {email.label}
            <span className="grid size-8 place-items-center rounded-full bg-white text-[#0a0a0a] transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </a>
          <a
            href={whatsapp.href}
            {...external(whatsapp.href)}
            className="inline-flex items-center gap-2.5 border-b-[1.5px] border-white/40 pb-0.5 font-semibold text-white no-underline transition-colors hover:border-[#ff5a1f]"
          >
            <Icon name="whatsapp" size={18} /> Chat on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

function CallUs() {
  const { phones, email, whatsapp } = CONTACT;
  const channels = [
    { ...email, icon: "mail" },
    { ...whatsapp, icon: "whatsapp" },
  ];

  return (
    <section id="cu-call" className="bg-[var(--paper)] py-20 text-[var(--ink)] lg:py-[110px]">
      <div className={container}>
        <div className="mb-12 max-w-[760px]">
          <Kicker number="01">Call us</Kicker>
          <h2 className={sectionTitle}>
            Talk to us in <span className={`${gradientText} bg-[image:var(--g-sunset)]`}>four countries.</span>
          </h2>
        </div>

        {/* Phone cards: 2 columns on phones, 4 on desktop */}
        <ul className="grid list-none grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {phones.map((phone) => (
            <li key={phone.code}>
              <a href={phone.href} className={`group flex h-full flex-col text-[var(--ink)] no-underline ${card} !p-5 sm:!p-7 ${focusRing}`}>
                <span
                  aria-hidden="true"
                  style={{ backgroundImage: phone.gradient }}
                  className="mb-[18px] grid size-10 place-items-center rounded-[14px] text-[13px] font-bold tracking-[0.04em] text-white sm:mb-7 sm:size-12 sm:text-[15px]"
                >
                  {phone.code}
                </span>
                <span className={`${label} text-[var(--accent)]`}>{phone.country}</span>
                <span className="mt-1.5 font-display text-[15px] font-semibold tracking-[-0.01em] sm:text-xl">{phone.value}</span>
                <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]">
                  <Icon name="call" size={14} /> Call now
                </span>
              </a>
            </li>
          ))}
        </ul>

        {/* Email + WhatsApp */}
        <ul className="mt-5 grid list-none gap-5 md:grid-cols-2">
          {channels.map((ch) => (
            <li key={ch.label}>
              <a
                href={ch.href}
                {...external(ch.href)}
                className={`group flex items-center gap-3.5 rounded-3xl bg-[var(--ink)] p-5 text-[var(--paper)] no-underline transition-transform duration-300 hover:-translate-y-1 sm:gap-5 sm:px-7 sm:py-6 ${focusRing}`}
              >
                <span className="grid size-[52px] shrink-0 place-items-center rounded-full bg-[image:var(--g-sunset)] text-white">
                  <Icon name={ch.icon} size={24} />
                </span>
                <span className="min-w-0">
                  <span className={`${label} text-[#ffb8a0] dark:text-[var(--accent)]`}>{ch.label}</span>
                  <span className="mt-1.5 block break-words font-display text-[17px] font-semibold sm:text-xl">{ch.value}</span>
                </span>
                <span aria-hidden="true" className="ml-auto text-[22px] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[var(--accent)]">
                  →
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function OurLocation() {
  const { mapEmbed, offices } = CONTACT;
  return (
    <section id="cu-location" className="bg-[var(--mist)] py-20 text-[var(--ink)] lg:py-[110px]">
      <div className={container}>
        <div className="mb-12 max-w-[760px]">
          <Kicker number="02">Our Location</Kicker>
          <h2 className={sectionTitle}>
            Find us <span className={`${gradientText} bg-[image:var(--g-sunset)]`}>here.</span>
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="min-h-[360px] overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--paper)]">
            <iframe
              title="Kraftcone office, Sun Gravitas, Ahmedabad"
              src={mapEmbed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="block size-full min-h-[360px] border-0 dark:[filter:invert(0.9)_hue-rotate(180deg)_saturate(0.8)]"
            />
          </div>

          <ul className="grid list-none gap-6">
            {offices.map((office) => (
              <li key={office.country} className={`flex flex-col ${card}`}>
                <span className="mb-5 grid size-[46px] place-items-center rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent)]">
                  <Icon name="pin" size={22} />
                </span>
                <span className={`${label} text-[var(--accent)]`}>
                  {office.country} · {office.city}
                </span>
                <p className="mt-2.5 text-base leading-[1.65]">{office.address}</p>
                <a
                  href={office.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-[18px] inline-flex gap-2 self-start border-b-[1.5px] border-[var(--line)] pb-0.5 text-sm font-semibold text-[var(--ink)] no-underline transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] ${focusRing}`}
                >
                  Get directions <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function StartJourney() {
  const { start, email, phones, offices } = CONTACT;
  const india = phones.find((p) => p.code === "IN");
  const details = [
    { icon: "mail", content: <a href={email.href}>{email.value}</a> },
    { icon: "call", content: <a href={india.href}>{india.value}</a> },
    { icon: "pin", content: <span>{offices[0].address}</span> },
  ];

  return (
    // overflow-clip (not overflow-hidden) so the sticky form cards keep working
    <section id="cu-start" className="relative overflow-clip bg-[image:var(--g-night)] py-20 text-white lg:py-[110px]">
      <div className={container}>
        {/* Left column stays fixed (sticky) while the form cards scroll on the right */}
        <div className="grid items-start gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="lg:sticky lg:top-[120px]">
            <Kicker number="03" light>
              Let's Connect
            </Kicker>
            <h2 className={sectionTitle}>
              {start.title} <span className={`${gradientText} bg-[image:var(--g-sunset)]`}>{start.titleAccent}</span>
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-[#f1e3dc]">{start.text}</p>

            <ul className="mt-9 grid list-none gap-4 text-[#f1e3dc]">
              {details.map((d) => (
                <li
                  key={d.icon}
                  className="flex items-start gap-3.5 leading-relaxed [&_a]:border-b [&_a]:border-white/30 [&_a]:text-white [&_a]:no-underline [&_a:hover]:border-[#ff5a1f]"
                >
                  <Icon name={d.icon} className="mt-[3px] text-[#ffb8a0]" />
                  {d.content}
                </li>
              ))}
            </ul>
          </div>

          {/* Step-by-step stacking-card form (sends via Web3Forms, like before) */}
          <StackedContactForm idPrefix="cu-cf" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. PAGE                                                             */
/* ------------------------------------------------------------------ */
export function ContactUs() {
  return (
    <main>
      <Hero />
      <CallUs />
      <OurLocation />
      <StartJourney />
    </main>
  );
}

export default ContactUs;
