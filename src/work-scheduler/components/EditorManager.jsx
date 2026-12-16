// The "Editors" list on the admin's Editors tab, where the admin manages the editors:
//   - "+ Add editor"  → name, phone, email and a first password; then send them their
//                       login on WhatsApp (the link opens their Editor's tab after login)
//   - "Edit"          → change name, phone, email (to log in) or set a new password
//   - "Delete"        → the editor can't log in anymore (their name stays on past work).
//                       Not possible while they still have jobs in progress: the server
//                       says so (send those jobs to another editor first).
// Editors are team members with the role "editor": the Team tab shows the same people.
//
// Props:
//   editors   → the editors (from getEditors)
//   jobCounts → { editorId: number of jobs in progress }
//   onChanged → called after a change, to reload the page's data
import { useState } from "react";

import { addTeamMember, updateTeamMember, removeTeamMember, ROLES } from "../services/teamMemberService";
import { PASSWORD_RULES, isStrongPassword } from "../services/authService";
import { startTabFor } from "./AuthGuards";
import { pageLink } from "../config";

const emptyForm = { name: "", phone: "", email: "", password: "" };

const inputStyle =
  "w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500";

// Check the form: { field: "message" } for every problem (empty = all good)
function check(form, { passwordRequired }) {
  const found = {};
  if (form.name.trim().length < 2) found.name = "Enter the name";
  if (!/^[6-9][0-9]{9}$/.test(form.phone.trim())) found.phone = "Enter a 10-digit mobile number";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = "Enter a valid email";
  if (passwordRequired || form.password !== "") {
    if (!isStrongPassword(form.password)) found.password = "The password doesn't follow all the rules below";
  }
  return found;
}

// The WhatsApp message with the login details for an editor who was just added
function loginWhatsAppLink(person) {
  const params = new URLSearchParams({ role: "editor", email: person.email, next: startTabFor("editor") });
  const message =
    `Hello ${person.name}, you have been added to our Work Scheduler as ${ROLES.editor}.\n` +
    `Log in here (your Editor tab opens after logging in):\n` +
    `${pageLink(`/login?${params.toString()}`)}\n` +
    `Email: ${person.email}\n` +
    `Password: ${person.password}`;
  return `https://wa.me/91${person.phone}?text=${encodeURIComponent(message)}`;
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {error && <span className="block text-sm text-red-600 mt-1">{error}</span>}
    </label>
  );
}

function PasswordRules({ password }) {
  return (
    <ul className="grid sm:grid-cols-2 gap-x-6 text-xs mt-1">
      {PASSWORD_RULES.map((rule) => (
        <li key={rule.label} className={rule.test(password) ? "text-green-700" : "text-gray-500"}>
          {rule.test(password) ? "✓" : "○"} {rule.label}
        </li>
      ))}
    </ul>
  );
}

// The form to add an editor, or to edit one (editing = the editor being changed)
function EditorForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(
    editing ? { name: editing.name, phone: editing.phone || "", email: editing.email || "", password: "" } : emptyForm
  );
  const [errors, setErrors] = useState({});
  const [topError, setTopError] = useState("");
  const [saving, setSaving] = useState(false);

  function change(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setTopError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = check(form, { passwordRequired: !editing });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const details = { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() };
      if (editing) {
        await updateTeamMember(editing.id, form.password ? { ...details, password: form.password } : details, { quiet: true });
        onSaved(null);
      } else {
        await addTeamMember({ ...details, role: "editor", password: form.password }, { quiet: true });
        onSaved({ ...details, password: form.password });
      }
    } catch (error) {
      if (/email/i.test(error.message)) setErrors({ email: error.message });
      else setTopError(error.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="bg-white rounded-lg shadow p-5 mb-4 space-y-4" data-testid="editor-form">
      <h4 className="font-semibold text-gray-700">{editing ? `Edit ${editing.name}` : "Add an editor"}</h4>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Name" error={errors.name}>
          <input className={inputStyle} value={form.name} onChange={(e) => change("name", e.target.value)} placeholder="e.g. Dharani" />
        </Field>
        <Field label="Phone No." error={errors.phone}>
          <input
            className={inputStyle}
            value={form.phone}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => change("phone", e.target.value.replace(/\D/g, ""))}
            placeholder="10 digits"
          />
        </Field>
        <Field label="Email (to log in)" error={errors.email}>
          <input className={inputStyle} type="email" value={form.email} onChange={(e) => change("email", e.target.value)} placeholder="name@example.com" />
        </Field>
        <Field label={editing ? "New password (leave empty to keep the old one)" : "First password (tell it to them)"} error={errors.password}>
          <input className={inputStyle} type="text" value={form.password} onChange={(e) => change("password", e.target.value)} placeholder="e.g. Dharani@2026" autoComplete="new-password" />
        </Field>
      </div>
      {(!editing || form.password) && <PasswordRules password={form.password} />}
      {editing && form.password && (
        <p className="text-xs text-gray-500">A new password logs {editing.name} out on every device.</p>
      )}
      {topError && <p className="text-sm text-red-600">{topError}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Saving..." : editing ? "Save changes" : "+ Add editor"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function EditorManager({ editors, jobCounts, onChanged }) {
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState(null); // null, "add", or the editor being edited
  const [justAdded, setJustAdded] = useState(null); // { name, phone, email, password }
  const [message, setMessage] = useState({ text: "", error: false });

  const filtered = editors.filter(
    (editor) =>
      editor.name.toLowerCase().includes(search.toLowerCase()) ||
      (editor.phone || "").includes(search) ||
      (editor.email || "").toLowerCase().includes(search.toLowerCase())
  );

  async function handleSaved(added) {
    const wasEditing = mode && mode !== "add" ? mode.name : "";
    setMode(null);
    setJustAdded(added);
    setMessage({ text: added ? "" : `✓ ${wasEditing}'s details were saved.`, error: false });
    await onChanged();
  }

  async function handleDelete(editor) {
    const ok = window.confirm(
      `Delete the editor ${editor.name}? They won't be able to log in anymore. Their name stays on the work they already did.`
    );
    if (!ok) return;
    try {
      await removeTeamMember(editor.id, { quiet: true });
      setMessage({ text: `✓ ${editor.name} was deleted.`, error: false });
      if (mode && mode.id === editor.id) setMode(null);
      await onChanged();
    } catch (error) {
      setMessage({ text: error.message, error: true });
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h3 className="font-semibold text-gray-700">Editors</h3>
        {mode === null && (
          <button
            type="button"
            onClick={() => {
              setMode("add");
              setJustAdded(null);
              setMessage({ text: "", error: false });
            }}
            className="px-4 py-2 rounded bg-blue-600 text-white text-sm hover:bg-blue-700"
          >
            + Add editor
          </button>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-3">
        Each editor logs in with their own email and sees only the work sent to them. Add, edit or
        delete editors here (they also show on the Team tab).
      </p>

      {mode !== null && (
        <EditorForm
          key={mode === "add" ? "add" : mode.id}
          editing={mode === "add" ? null : mode}
          onSaved={handleSaved}
          onCancel={() => setMode(null)}
        />
      )}

      {justAdded && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-green-800">
            ✓ <strong>{justAdded.name}</strong> was added as an editor. Send them their login details:
          </div>
          <div className="flex gap-2">
            <a
              href={loginWhatsAppLink(justAdded)}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded bg-green-600 text-white hover:bg-green-700 text-sm"
            >
              Send on WhatsApp
            </a>
            <button type="button" onClick={() => setJustAdded(null)} className="px-3 py-1.5 text-sm text-gray-600 hover:underline">
              Close
            </button>
          </div>
        </div>
      )}

      {message.text && (
        <p
          className={`text-sm rounded p-3 mb-4 ${message.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}
          role={message.error ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search editor by name, phone or email..."
        className="w-full md:w-80 border border-gray-300 rounded px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left" data-testid="editors-table">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Email (to log in)</th>
              <th className="px-4 py-3">Jobs in progress</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((editor) => (
              <tr key={editor.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">{editor.name}</td>
                <td className="px-4 py-3">{editor.phone}</td>
                <td className="px-4 py-3 text-sm text-gray-600 break-all">{editor.email}</td>
                <td className="px-4 py-3">{jobCounts[editor.id] || 0}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setMode(editor);
                      setJustAdded(null);
                      setMessage({ text: "", error: false });
                    }}
                    className="px-3 py-1 rounded border border-blue-600 text-blue-700 text-sm hover:bg-blue-50 mr-2"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(editor)}
                    className="px-3 py-1 rounded border border-red-600 text-red-700 text-sm hover:bg-red-50"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p className="text-center text-gray-500 py-8">
            {editors.length === 0 ? 'No editors yet. Click "+ Add editor" to add one.' : "No editors match your search."}
          </p>
        )}
      </div>
    </div>
  );
}

export default EditorManager;
