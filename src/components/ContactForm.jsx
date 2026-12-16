import { useState } from "react";
import { CONTACT_FORM } from "../data/siteData";

const EMPTY = { name: "", email: "", phone: "", service: "", message: "" };
const REQUIRED = ["name", "email", "message"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+()\-\s\d]{7,20}$/;
const WEB3FORMS_URL = "https://api.web3forms.com/submit";

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!values.email.trim()) errors.email = "Please enter your email.";
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = "Please enter a valid email address.";
  if (values.phone.trim() && !PHONE_RE.test(values.phone.trim())) errors.phone = "Please enter a valid phone number.";
  if (!values.message.trim()) errors.message = "Please tell us a little about your project.";
  return errors;
}

function buildMailto(values) {
  const subject = `New enquiry${values.service ? ` · ${values.service}` : ""} from ${values.name}`;
  const lines = [`Name: ${values.name}`, `Email: ${values.email}`];
  if (values.phone) lines.push(`Phone: ${values.phone}`);
  if (values.service) lines.push(`Service: ${values.service}`);
  lines.push("", values.message);
  return `mailto:${CONTACT_FORM.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

// Sends the form. Returns "success" or "mailto"; throws on failure.
async function sendForm(values, botcheck) {
  const clean = {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    service: values.service,
    message: values.message.trim(),
  };

  if (CONTACT_FORM.web3formsKey) {
    const res = await fetch(WEB3FORMS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: CONTACT_FORM.web3formsKey,
        subject: `${CONTACT_FORM.emailSubject}${clean.service ? ` · ${clean.service}` : ""}`,
        from_name: "Kraftcone Website",
        replyto: clean.email,
        botcheck,
        ...clean,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || `HTTP ${res.status}`);
    return "success";
  }

  if (CONTACT_FORM.endpoint) {
    const res = await fetch(CONTACT_FORM.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(clean),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return "success";
  }

  window.location.href = buildMailto(clean);
  return "mailto";
}

export function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [botcheck, setBotcheck] = useState(false); // hidden spam trap
  const [status, setStatus] = useState("idle"); // idle | sending | success | mailto | error

  const errors = validate(values);
  const canSubmit = Object.keys(errors).length === 0;
  const sending = status === "sending";

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (status !== "idle" && status !== "sending") setStatus("idle");
  };

  const onBlur = (e) => setTouched((prev) => ({ ...prev, [e.target.name]: true }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      // show every message and jump to the first problem
      setTouched({ name: true, email: true, phone: true, message: true });
      e.currentTarget.querySelector(`[name="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }
    if (sending) return;
    if (botcheck) return; // a bot filled the hidden field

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

  const showError = (name) => touched[name] && errors[name];

  const field = (name) => ({
    id: `cf-${name}`,
    name,
    value: values[name],
    onChange,
    onBlur,
    required: REQUIRED.includes(name) || undefined,
    "aria-invalid": showError(name) ? "true" : undefined,
    "aria-describedby": showError(name) ? `cf-${name}-error` : undefined,
  });

  const error = (name) =>
    showError(name) ? (
      <span id={`cf-${name}-error`} className="kc-form-error">
        {errors[name]}
      </span>
    ) : null;

  return (
    <form className="kc-form" onSubmit={onSubmit} noValidate>
      <h3 className="kc-form-title">{CONTACT_FORM.title}</h3>

      {/* Spam trap: hidden from people, bots tend to tick it */}
      <input
        type="checkbox"
        name="botcheck"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="kc-form-trap"
        checked={botcheck}
        onChange={(e) => setBotcheck(e.target.checked)}
      />

      <div className="kc-form-row">
        <label className="kc-form-field" htmlFor="cf-name">
          <span>Full name *</span>
          <input type="text" autoComplete="name" placeholder="Your name" {...field("name")} />
          {error("name")}
        </label>
        <label className="kc-form-field" htmlFor="cf-email">
          <span>Email *</span>
          <input type="email" autoComplete="email" placeholder="you@company.com" {...field("email")} />
          {error("email")}
        </label>
      </div>

      <div className="kc-form-row">
        <label className="kc-form-field" htmlFor="cf-phone">
          <span>Phone</span>
          <input type="tel" autoComplete="tel" placeholder="+91 98765 43210" {...field("phone")} />
          {error("phone")}
        </label>
        <label className="kc-form-field" htmlFor="cf-service">
          <span>Service</span>
          <select {...field("service")}>
            <option value="">Select a service</option>
            {CONTACT_FORM.services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="kc-form-field" htmlFor="cf-message">
        <span>Message *</span>
        <textarea rows={5} placeholder="Tell us about your project and goals" {...field("message")} />
        {error("message")}
      </label>

      <div className="kc-form-actions">
        <button
          type="submit"
          className={`kc-form-submit${sending ? " is-sending" : ""}`}
          aria-disabled={!canSubmit || sending}
        >
          {sending ? "Sending…" : CONTACT_FORM.submitText}
          <span aria-hidden="true" className="kc-form-submit-arrow">
            {sending ? <span className="kc-form-spinner" /> : "→"}
          </span>
        </button>
        {!canSubmit && status === "idle" && <p className="kc-form-hint">{CONTACT_FORM.requiredHint}</p>}
      </div>

      <p className="kc-form-status" role="status" aria-live="polite">
        {status === "success" && <span className="kc-form-success">✓ {CONTACT_FORM.successText}</span>}
        {status === "mailto" && CONTACT_FORM.mailtoText}
        {status === "error" && <span className="kc-form-error">{CONTACT_FORM.errorText}</span>}
      </p>
    </form>
  );
}
