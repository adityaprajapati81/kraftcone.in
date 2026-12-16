// TEAM (admin only): the people who work with you, each with their own login.
//
// The admin adds a person with a ROLE:
//   Shooter      → logs in and sees only "Shoot Team", with only the shoots given to them
//   Editor       → logs in and sees only "Editors", with only the editing work sent to them
//   Social Media → logs in and sees only "Social Media", with only the videos given to them
//
// Two ways to add people:
//   1. JOIN CODE (top of this tab): send the code to the person; they create their own
//      account on Create Account, choose their role (Shooter, Editor, Social Media or
//      Client) and type the code. They're in this business at once.
//      "Make a new code" stops the old one (people already in stay in).
//   2. "Add a team member": the admin types their details and a first password.
// "New password" sets a new one (e.g. if they forget it). "Remove" stops their login.
import { useEffect, useState } from "react";

import {
  getTeamMembers,
  addTeamMember,
  updateTeamMember,
  removeTeamMember,
  getJoinCode,
  renewJoinCode,
  ROLES,
  TEAM_ROLES,
} from "../services/teamMemberService";
import { PASSWORD_RULES, isStrongPassword } from "../services/authService";
import { pageLink } from "../config";
import InputField from "../components/InputField";
import { startTabFor } from "../components/AuthGuards";

const emptyForm = { name: "", phone: "", email: "", role: "shooter", password: "" };

// The colour of each role's label
const ROLE_STYLE = {
  admin: "bg-purple-100 text-purple-700",
  shooter: "bg-blue-100 text-blue-700",
  editor: "bg-amber-100 text-amber-700",
  social: "bg-pink-100 text-pink-700",
  client: "bg-green-100 text-green-700",
};

function TeamPage() {
  const [members, setMembers] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [topError, setTopError] = useState("");
  const [saving, setSaving] = useState(false);
  const [justAdded, setJustAdded] = useState(null); // { name, email, password } to tell the person
  const [roleFilter, setRoleFilter] = useState("all");
  const [joinCode, setJoinCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [inviteRole, setInviteRole] = useState("editor"); // who the join code link is for

  useEffect(() => {
    loadData();
    loadJoinCode();
  }, []);

  async function loadJoinCode() {
    setJoinCode(await getJoinCode());
  }

  async function handleNewCode() {
    const ok = window.confirm(
      "Make a new join code?\n\nThe old code will stop working. People who already joined stay in."
    );
    if (!ok) return;
    setJoinCode(await renewJoinCode());
    setCodeCopied(false);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(joinCode);
      setCodeCopied(true);
    } catch {
      window.prompt("Copy the join code:", joinCode);
    }
  }

  // The WhatsApp message with the join code and the Create Account link.
  // The link already chooses the role picked next to the button (e.g. Editor). The join
  // code is written IN THE MESSAGE: the person types it (the link does not fill it in).
  // After creating the account and logging in, the person lands on THEIR OWN tab
  // (an editor → the Editor's tab, a shooter → Shoot Team, ...).
  function joinCodeWhatsApp() {
    const params = new URLSearchParams({ role: inviteRole, next: startTabFor(inviteRole) });
    const message =
      `Hello! Join our Work Scheduler as ${ROLES[inviteRole]}.\n\n` +
      `Create your account here:\n` +
      `${pageLink(`/create-account?${params.toString()}`)}\n\n` +
      `Join code (type it on the Create Account page): ${joinCode}\n\n` +
      `After you log in, your ${ROLES[inviteRole]} tab opens with the work we send you.`;
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }

  async function loadData() {
    setMembers(await getTeamMembers());
  }

  function change(field, value) {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: "" });
    setTopError("");
  }

  // Check the form. Returns the error messages ({} = all OK).
  function validate() {
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter the name";
    if (!/^[6-9][0-9]{9}$/.test(form.phone.trim())) found.phone = "Enter a 10-digit mobile number";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) found.email = "Enter a valid email";
    if (!isStrongPassword(form.password)) found.password = "The password doesn't follow all the rules below";
    return found;
  }

  async function handleAdd(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await addTeamMember({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        role: form.role,
        password: form.password,
      });
      setJustAdded({ name: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password, role: form.role, phone: form.phone.trim() });
      setForm(emptyForm);
      loadData();
    } catch (error) {
      setTopError(error.message);
    }
    setSaving(false);
  }

  async function handleNewPassword(member) {
    const password = window.prompt(
      `New password for ${member.name}.\n` +
        "At least 8 characters, with a capital letter, a small letter, a number and a special character:"
    );
    if (password === null) return; // cancelled
    if (!isStrongPassword(password)) {
      alert("That password isn't strong enough. Nothing was changed.");
      return;
    }
    try {
      await updateTeamMember(member.id, { password: password });
      alert(`The password of ${member.name} was changed. They have to log in again with the new password.`);
    } catch {
      // the message was already shown
    }
  }

  async function handleRemove(member) {
    const ok = window.confirm(
      `Remove ${member.name} from the team?\n\nThey won't be able to log in anymore. Their name stays on the work they already did.`
    );
    if (!ok) return;
    try {
      await removeTeamMember(member.id);
      loadData();
    } catch {
      // the message was already shown
    }
  }

  // The WhatsApp message with the login details for a new team member.
  // The link opens Login with their role and email filled in; after logging in they land
  // on THEIR OWN tab (an editor → the Editor's tab, a shooter → Shoot Team, ...).
  function whatsAppLink(person) {
    const params = new URLSearchParams({ role: person.role, email: person.email, next: startTabFor(person.role) });
    const message =
      `Hello ${person.name}, you have been added to our Work Scheduler as ${ROLES[person.role]}.\n` +
      `Log in here (your ${ROLES[person.role]} tab opens after logging in):\n` +
      `${pageLink(`/login?${params.toString()}`)}\n` +
      `Email: ${person.email}\n` +
      `Password: ${person.password}`;
    return `https://wa.me/91${person.phone}?text=${encodeURIComponent(message)}`;
  }

  const shown = (members || []).filter((m) => roleFilter === "all" || m.role === roleFilter);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Team</h2>
        <p className="text-gray-500">
          Add the people who work with you. Each person logs in with their own email and sees
          only their own tab, with only the work you give them.
        </p>
      </div>

      {/* ===== Join code ===== */}
      <div className="bg-white rounded-lg shadow p-6 mb-8 max-w-3xl">
        <h3 className="font-semibold text-gray-700 mb-1">Business join code</h3>
        <p className="text-sm text-gray-500 mb-4">
          Send this code to your shooters, editors, social media people and clients. They create their
          own account, choose their role and enter the code, and they're in your business. Only send it
          to people you trust.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-2xl tracking-widest bg-gray-100 rounded px-4 py-2 text-gray-800" data-testid="join-code">
            {joinCode || "…"}
          </span>
          <button type="button" onClick={copyCode} className="px-3 py-2 rounded border border-gray-300 text-sm hover:bg-gray-50">
            {codeCopied ? "✓ Copied" : "Copy"}
          </button>
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            aria-label="Who the link is for"
            className="px-2 py-2 rounded border border-gray-300 text-sm bg-white"
          >
            {["editor", "shooter", "social", "client"].map((r) => (
              <option key={r} value={r}>
                Send to: {ROLES[r]}
              </option>
            ))}
          </select>
          <a
            href={joinCodeWhatsApp()}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded bg-green-600 text-white text-sm hover:bg-green-700"
          >
            Send on WhatsApp
          </a>
          <button type="button" onClick={handleNewCode} className="px-3 py-2 text-sm text-red-600 hover:underline">
            Make a new code
          </button>
        </div>
      </div>

      {/* ===== Add a person ===== */}
      <form onSubmit={handleAdd} noValidate className="bg-white rounded-lg shadow p-6 mb-8 max-w-3xl">
        <h3 className="font-semibold text-gray-700 mb-4">Add a team member</h3>

        <div className="grid md:grid-cols-2 gap-x-4">
          <InputField label="Name" name="name" value={form.name} onChange={(e) => change("name", e.target.value)} error={errors.name} placeholder="e.g. Rushi" />
          <InputField label="Phone No." name="phone" type="tel" value={form.phone} onChange={(e) => change("phone", e.target.value)} error={errors.phone} placeholder="10 digits" />
          <InputField label="Email (to log in)" name="email" type="email" value={form.email} onChange={(e) => change("email", e.target.value)} error={errors.email} placeholder="name@example.com" />

          <div className="mb-4">
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              id="role"
              value={form.role}
              onChange={(e) => change("role", e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {TEAM_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLES[role]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <InputField
              label="First password (tell it to them)"
              name="password"
              type="text"
              value={form.password}
              onChange={(e) => change("password", e.target.value)}
              error={errors.password}
              placeholder="e.g. Rushi@2026"
            />
            <ul className="-mt-2 mb-4 grid sm:grid-cols-2 gap-x-4 text-xs">
              {PASSWORD_RULES.map((rule) => (
                <li key={rule.label} className={rule.test(form.password) ? "text-green-700" : "text-gray-500"}>
                  {rule.test(form.password) ? "✓" : "○"} {rule.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {topError && <p className="text-red-600 text-sm mb-3">{topError}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Adding..." : "+ Add to Team"}
        </button>
      </form>

      {/* After adding: send them the login details */}
      {justAdded && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-8 max-w-3xl flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-green-800">
            ✓ <strong>{justAdded.name}</strong> was added as {ROLES[justAdded.role]}. Send them their login details:
          </div>
          <div className="flex gap-2">
            <a
              href={whatsAppLink(justAdded)}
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

      {/* ===== The team ===== */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <h3 className="font-semibold text-gray-700 mr-2">Your team and clients</h3>
        {["all", "shooter", "editor", "social", "client"].map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => setRoleFilter(role)}
            className={
              "px-3 py-1 rounded-full text-sm border " +
              (roleFilter === role ? "bg-gray-800 text-white border-gray-800" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50")
            }
          >
            {role === "all" ? "All" : ROLES[role]}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Login email</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((member) => (
              <tr key={member.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">{member.name}</td>
                <td className="px-4 py-3">
                  <span className={"px-2 py-0.5 rounded-full text-xs font-medium " + ROLE_STYLE[member.role]}>
                    {ROLES[member.role]}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{member.phone}</td>
                <td className="px-4 py-3 text-sm break-all">{member.email}</td>
                <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                  {member.role === "admin" ? (
                    <span className="text-gray-400">You</span>
                  ) : (
                    <>
                      <button type="button" onClick={() => handleNewPassword(member)} className="text-blue-600 hover:underline mr-4">
                        New password
                      </button>
                      <button type="button" onClick={() => handleRemove(member)} className="text-red-600 hover:underline">
                        Remove
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {members && shown.length === 0 && (
          <p className="text-center text-gray-500 py-8">No one here yet. Add a team member above.</p>
        )}
        {!members && <p className="text-center text-gray-500 py-8">Loading...</p>}
      </div>
    </div>
  );
}

export default TeamPage;
