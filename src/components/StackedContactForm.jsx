// Step-by-step contact form with "stacking cards" on scroll — React + Tailwind only.
// Each step is a sticky card: as you scroll, the next card slides up and stacks on top
// of the previous one (earlier cards peek out at the top).
// Used in: home page Contact section (components/Contact.jsx) and the Contact Us page.
//
// IMPORTANT for the sticky effect: no parent of this form may use `overflow-hidden`
// (it breaks `position: sticky`). Use `overflow-clip` on the section instead.

import { useEffect, useRef, useState } from "react";
import { CONTACT_FORM } from "../data/siteData";

/* ------------------------------------------------------------------ */
/* 1. CONTENT — edit the questions and options here                    */
/* ------------------------------------------------------------------ */
const SERVICES = CONTACT_FORM.services; // reuses the list from siteData.js
const BUDGETS = ["Under $5k", "$5k – $15k", "$15k – $50k", "$50k +", "Not sure yet"];
const TIMELINES = ["As soon as possible", "In 1 – 3 months", "In 3 – 6 months", "Just exploring"];

const EMPTY = { services: [], name: "", email: "", company: "", budget: "", timeline: "", message: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEB3FORMS_URL = "https://api.web3forms.com/submit";

/* ------------------------------------------------------------------ */
/* 2. CARD THEMES — white / black / brand gradient, like the reference */
/* ------------------------------------------------------------------ */
const THEMES = {
  light: {
    card: "bg-white text-[#0a0a0a] border border-black/5",
    step: "text-black/45",
    badge: "bg-[image:var(--g-sunset)] text-white",
    chip: "border-black/15 text-[#0a0a0a] hover:border-[#0a0a0a]",
    chipOn: "border-[#0a0a0a] bg-[#0a0a0a] text-white",
  },
  dark: {
    card: "bg-[#0a0a0a] text-white border border-white/10",
    step: "text-white/45",
    badge: "bg-[image:var(--g-sunset)] text-white",
    input: "border-white/25 placeholder:text-white/55 focus:border-[#ff5a1f]",
  },
  brand: {
    card: "bg-[image:var(--g-sunset)] text-white",
    step: "text-white/70",
    badge: "bg-white text-[#ff2e7e]",
    chip: "border-white/60 text-white hover:border-white",
    chipOn: "border-white bg-white text-[#ff2e7e]",
  },
};

/* ------------------------------------------------------------------ */
/* 3. SMALL PIECES                                                     */
/* ------------------------------------------------------------------ */
const ICONS = {
  spark: <path d="M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="2" />
      <path d="M3 10h18M16 15h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  rocket: (
    <>
      <path d="M12 3c3.5 2 5 5.5 5 9l-2.5 3h-5L7 12c0-3.5 1.5-7 5-9z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="9.5" r="1.8" fill="currentColor" />
      <path d="M10 18l2 3 2-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  pen: <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
};

function StepIcon({ name, className }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-16 shrink-0 rotate-[-8deg] place-items-center rounded-2xl shadow-[0_12px_30px_rgba(255,46,126,0.35)] transition-transform duration-500 group-hover/card:rotate-0 sm:size-20 ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-8 sm:size-9">
        {ICONS[name]}
      </svg>
    </span>
  );
}

/* One sticky card. `index` sets how far from the top it sticks, so earlier cards peek out. */
function StepCard({ index, total, title, icon, theme, children, labelId }) {
  const t = THEMES[theme];
  return (
    <li
      className="sticky mb-6 list-none last:mb-0"
      // 96px clears the fixed header; each later card sits 14px lower so the previous one peeks out
      style={{ top: `${96 + index * 14}px` }}
    >
      <section
        aria-labelledby={labelId}
        className={`group/card rounded-[28px] p-6 shadow-[0_-12px_40px_rgba(0,0,0,0.28)] sm:p-9 ${t.card}`}
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className={`text-xs font-semibold tracking-[0.14em] ${t.step}`}>
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </p>
            <h3 id={labelId} className="mt-3 font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[36px]">
              {title}
            </h3>
          </div>
          <StepIcon name={icon} className={t.badge} />
        </div>
        <div className="mt-8">{children}</div>
      </section>
    </li>
  );
}

/* Pill-shaped option button. multi = checkbox behaviour, otherwise radio behaviour. */
function Chips({ options, value, onChange, theme, multi = false }) {
  const t = THEMES[theme];
  const isOn = (o) => (multi ? value.includes(o) : value === o);
  const toggle = (o) => {
    if (multi) onChange(isOn(o) ? value.filter((v) => v !== o) : [...value, o]);
    else onChange(isOn(o) ? "" : o);
  };
  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={isOn(o)}
          onClick={() => toggle(o)}
          className={`cursor-pointer rounded-full border-[1.5px] px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff5a1f] active:scale-[0.97] ${
            isOn(o) ? t.chipOn : t.chip
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/* Underlined text input / textarea used on the dark cards */
function Field({ id, label, error, as = "input", ...props }) {
  const Tag = as;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Tag
        id={id}
        placeholder={label}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full border-b-[1.5px] bg-transparent px-1 py-3 text-base text-white outline-none transition-colors ${
          as === "textarea" ? "min-h-[120px] resize-y" : ""
        } ${error ? "border-[#ff6b6b]" : THEMES.dark.input}`}
        {...props}
      />
      {error && (
        <span id={`${id}-error`} className="text-[13px] text-[#ff8a8a]">
          {error}
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. SENDING — same delivery as the old form (Web3Forms → endpoint → email app) */
/* ------------------------------------------------------------------ */
function validate(v) {
  const e = {};
  if (!v.name.trim()) e.name = "Please enter your name.";
  if (!v.email.trim()) e.email = "Please enter your work email.";
  else if (!EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (!v.message.trim()) e.message = "Please tell us a little about your project.";
  return e;
}

function toPayload(v) {
  return {
    name: v.name.trim(),
    email: v.email.trim(),
    company: v.company.trim(),
    services: v.services.join(", "),
    budget: v.budget,
    timeline: v.timeline,
    message: v.message.trim(),
  };
}

async function sendForm(v, botcheck) {
  const data = toPayload(v);

  if (CONTACT_FORM.web3formsKey) {
    const res = await fetch(WEB3FORMS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: CONTACT_FORM.web3formsKey,
        subject: `${CONTACT_FORM.emailSubject}${data.services ? ` · ${data.services}` : ""}`,
        from_name: "Kraftcone Website",
        replyto: data.email,
        botcheck,
        ...data,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);
    return "success";
  }

  if (CONTACT_FORM.endpoint) {
    const res = await fetch(CONTACT_FORM.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return "success";
  }

  const lines = Object.entries(data)
    .filter(([k, val]) => val && k !== "message")
    .map(([k, val]) => `${k[0].toUpperCase() + k.slice(1)}: ${val}`);
  const body = [...lines, "", data.message].join("\n");
  window.location.href = `mailto:${CONTACT_FORM.email}?subject=${encodeURIComponent(
    `New enquiry from ${data.name}`
  )}&body=${encodeURIComponent(body)}`;
  return "mailto";
}

/* ------------------------------------------------------------------ */
/* 5. THE FORM                                                         */
/* ------------------------------------------------------------------ */
export function StackedContactForm({ idPrefix = "scf" }) {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [botcheck, setBotcheck] = useState(false); // hidden spam trap
  const [status, setStatus] = useState("idle"); // idle | sending | success | mailto | error

  const thanksRef = useRef(null);

  // After sending, the form shrinks to the thank-you card: bring it into view
  useEffect(() => {
    if (status === "success") thanksRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [status]);

  const errors = validate(values);
  const sending = status === "sending";
  const set = (name) => (val) => setValues((prev) => ({ ...prev, [name]: val }));
  const showError = (name) => (touched[name] ? errors[name] : undefined);

  const inputProps = (name) => ({
    id: `${idPrefix}-${name}`,
    name,
    value: values[name],
    onChange: (e) => set(name)(e.target.value),
    onBlur: () => setTouched((prev) => ({ ...prev, [name]: true })),
  });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (sending || botcheck) return;
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      setTouched({ name: true, email: true, message: true });
      document.getElementById(`${idPrefix}-${firstError}`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const result = await sendForm(values, botcheck);
      setStatus(result);
      if (result === "success") {
        setValues(EMPTY);
        setTouched({});
      }
    } catch {
      setStatus("error");
    }
  };

  // Thank-you card after a successful send
  if (status === "success") {
    return (
      <div ref={thanksRef} role="status" className="rounded-[28px] bg-white p-8 text-center text-[#0a0a0a] sm:p-12">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[image:var(--g-sunset)] text-3xl text-white">✓</span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-black/45">Message received</p>
        <h3 className="mt-3 font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[34px]">
          Thank you. Your message is on its way to the team.
        </h3>
        <p className="mt-4 text-black/60">We'll get back to you within one business day.</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-8 cursor-pointer rounded-full border-[1.5px] border-[#0a0a0a] px-6 py-3 text-sm font-semibold transition-colors hover:bg-[#0a0a0a] hover:text-white"
        >
          Send another message
        </button>
      </div>
    );
  }

  const total = 5;
  return (
    <form onSubmit={onSubmit} noValidate aria-label={CONTACT_FORM.title}>
      {/* Spam trap: hidden from people, bots tend to tick it */}
      <input
        type="checkbox"
        name="botcheck"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] size-px opacity-0"
        checked={botcheck}
        onChange={(e) => setBotcheck(e.target.checked)}
      />

      <ol className="m-0 p-0">
        <StepCard index={0} total={total} theme="light" icon="spark" title="What can we help with?" labelId={`${idPrefix}-s1`}>
          <Chips options={SERVICES} value={values.services} onChange={set("services")} theme="light" multi />
        </StepCard>

        <StepCard index={1} total={total} theme="dark" icon="user" title="Tell us about you" labelId={`${idPrefix}-s2`}>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Field label="Your name *" autoComplete="name" error={showError("name")} {...inputProps("name")} />
            <Field label="Work email *" type="email" autoComplete="email" error={showError("email")} {...inputProps("email")} />
            <div className="sm:col-span-2">
              <Field label="Company or website" autoComplete="organization" {...inputProps("company")} />
            </div>
          </div>
        </StepCard>

        <StepCard index={2} total={total} theme="brand" icon="wallet" title="Budget" labelId={`${idPrefix}-s3`}>
          <Chips options={BUDGETS} value={values.budget} onChange={set("budget")} theme="brand" />
        </StepCard>

        <StepCard index={3} total={total} theme="light" icon="rocket" title="When would you like to start?" labelId={`${idPrefix}-s4`}>
          <Chips options={TIMELINES} value={values.timeline} onChange={set("timeline")} theme="light" />
        </StepCard>

        <StepCard index={4} total={total} theme="dark" icon="pen" title="Your project" labelId={`${idPrefix}-s5`}>
          <Field
            as="textarea"
            rows={4}
            label="Goals, challenges, links – anything that helps us understand the project *"
            error={showError("message")}
            {...inputProps("message")}
          />
        </StepCard>
      </ol>

      {/* Submit */}
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={sending}
          className="group relative isolate inline-flex cursor-pointer items-center gap-4 overflow-hidden rounded-full bg-[image:var(--g-sunset)] py-2.5 pl-7 pr-2.5 font-display text-base font-bold text-white transition-[scale,opacity] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#ff5a1f] active:scale-[0.97] disabled:cursor-wait disabled:opacity-70"
        >
          {sending ? "Sending…" : "Start the Conversation"}
          <span
            aria-hidden="true"
            className="grid size-[38px] place-items-center rounded-full bg-white text-[#ff2e7e] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-45"
          >
            {sending ? <span className="size-4 animate-spin rounded-full border-2 border-[#ff2e7e] border-t-transparent" /> : "→"}
          </span>
        </button>
        <p className="text-sm text-white/60">We reply within one business day. Your details stay with us.</p>
      </div>

      <p role="status" aria-live="polite" className="mt-4 min-h-[1.5em] text-sm">
        {status === "mailto" && <span className="text-white/80">{CONTACT_FORM.mailtoText}</span>}
        {status === "error" && <span className="text-[#ff8a8a]">{CONTACT_FORM.errorText}</span>}
      </p>
    </form>
  );
}

export default StackedContactForm;
