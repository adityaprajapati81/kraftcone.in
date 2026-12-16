// STEP 5 (admin side): Assign the shoot team for one client.
//
// Opened from the Shoot Team page:  /shoot-team/assign/123  (123 = plan id)
//
// The admin ticks one or more SHOOTERS from the team (added on the Team tab).
// Only the ticked shooters see this shoot when they log in (on their Shoot Team tab).
// After "Save Team", a "Send" button appears next to each person: it opens WhatsApp
// with a message telling them about the shoot.
//
// Shooters can also be managed right here (the same as on the Team tab):
//   "+ Add Shooter" → a small form (name, phone, email, first password); the new shooter
//                     is added to the team with their own login and ticked for this shoot
//   "Delete"        → removes the shooter from the team (they can't log in anymore;
//                     their name stays on the work they already did)
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { getClientById, updateClient } from "../services/clientService";
import { getPlanById } from "../services/planService";
import { getBookingByPlan, formatDate, getSlotLabel } from "../services/scheduleService";
import { getTeamByPlan, saveTeam, getShooterWhatsAppLink } from "../services/teamService";
import { addNotification } from "../services/notificationService";
import { getMembersWithRole, addTeamMember, removeTeamMember } from "../services/teamMemberService";
import { PASSWORD_RULES, isStrongPassword } from "../services/authService";
import InputField from "../components/InputField";

const emptyShooter = { name: "", phone: "", email: "", password: "" };

function AssignTeamPage() {
  const { planId } = useParams();

  const [plan, setPlan] = useState(null);
  const [client, setClient] = useState(null);
  const [booking, setBooking] = useState(null);
  const [savedTeam, setSavedTeam] = useState(null); // the team as it is saved

  const [shooters, setShooters] = useState([]); // every shooter in the team
  const [chosenIds, setChosenIds] = useState([]); // the ticked shooters
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // "+ Add Shooter" form
  const [showAdd, setShowAdd] = useState(false);
  const [newShooter, setNewShooter] = useState(emptyShooter);
  const [addErrors, setAddErrors] = useState({});
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(null); // { name, email, password } to tell the shooter
  const [message, setMessage] = useState(""); // e.g. "Rushi was deleted. Click Save Team."

  useEffect(() => {
    async function loadData() {
      const foundPlan = await getPlanById(planId);
      const foundBooking = foundPlan ? await getBookingByPlan(foundPlan.id) : null;
      if (!foundPlan || !foundBooking) {
        setNotFound(true);
        return;
      }
      setPlan(foundPlan);
      setBooking(foundBooking);
      setClient(await getClientById(foundPlan.clientId));
      setShooters(await getMembersWithRole("shooter"));

      // If a team was saved before, tick its shooters
      const team = await getTeamByPlan(foundPlan.id);
      if (team) {
        setSavedTeam(team);
        setChosenIds(team.shooterIds || []);
      }
    }
    loadData();
  }, [planId]);

  // ----- Ticking shooters -----

  function toggleShooter(id) {
    setError("");
    setChosenIds(chosenIds.includes(id) ? chosenIds.filter((x) => x !== id) : [...chosenIds, id]);
  }

  // ----- Add a shooter (right here, the same as on the Team tab) -----

  function handleNewShooterChange(e) {
    setNewShooter({ ...newShooter, [e.target.name]: e.target.value });
    setAddErrors({ ...addErrors, [e.target.name]: "", top: "" });
  }

  async function handleAddShooter() {
    const found = {};
    if (newShooter.name.trim().length < 2) found.name = "Enter the name";
    if (!/^[6-9][0-9]{9}$/.test(newShooter.phone.trim())) found.phone = "Enter a 10-digit mobile number";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newShooter.email.trim())) found.email = "Enter a valid email";
    if (!isStrongPassword(newShooter.password)) found.password = "The password doesn't follow all the rules below";
    setAddErrors(found);
    if (Object.keys(found).length > 0) return;

    setAdding(true);
    try {
      const added = await addTeamMember({
        name: newShooter.name.trim(),
        phone: newShooter.phone.trim(),
        email: newShooter.email.trim(),
        role: "shooter",
        password: newShooter.password,
      });
      setShooters(await getMembersWithRole("shooter"));
      if (added && added.id) setChosenIds((ids) => [...ids, added.id]); // ticked for this shoot
      setJustAdded({ name: newShooter.name.trim(), email: newShooter.email.trim().toLowerCase(), password: newShooter.password });
      setNewShooter(emptyShooter);
      setShowAdd(false);
      setMessage("");
    } catch (err) {
      setAddErrors({ top: err.message || "The shooter could not be added. Please try again." });
    }
    setAdding(false);
  }

  // ----- Delete a shooter from the team -----

  async function handleDeleteShooter(shooter) {
    const ok = window.confirm(
      `Delete ${shooter.name} from your team?\n\n` +
        "They won't be able to log in anymore. Their name stays on the work they already did."
    );
    if (!ok) return;
    try {
      await removeTeamMember(shooter.id);
    } catch {
      return; // the message was already shown
    }
    setShooters(await getMembersWithRole("shooter"));
    const wasInSavedTeam = savedTeam && (savedTeam.shooterIds || []).includes(shooter.id);
    setChosenIds((ids) => ids.filter((x) => x !== shooter.id));
    if (justAdded && justAdded.email === (shooter.email || "").toLowerCase()) setJustAdded(null);
    setMessage(
      wasInSavedTeam
        ? `${shooter.name} was deleted. They were in this shoot's team: tick another shooter if needed and click Save Team.`
        : `${shooter.name} was deleted from your team.`
    );
  }

  // ----- Saving -----

  async function handleSave(e) {
    e.preventDefault();
    if (chosenIds.length === 0) {
      setError("Tick at least one shooter");
      return;
    }

    const chosen = shooters.filter((s) => chosenIds.includes(s.id));
    const isNewTeam = !savedTeam;

    setSaving(true);
    let team;
    try {
      team = await saveTeam(plan, chosen);
      if (isNewTeam) {
        await updateClient(client.id, { status: "Team Assigned" });
      }
      const names = chosen.map((m) => m.name).join(", ");
      await addNotification(`Shoot team for ${client.businessName}: ${names}.`, "/shoot-team");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);
    setSavedTeam(team);
  }

  // ----- What is shown on screen -----

  if (notFound) {
    return (
      <div>
        <p className="text-gray-600 mb-4">This shoot was not found.</p>
        <Link to="/shoot-team" className="text-blue-600 hover:underline">
          ← Back to Shoot Team
        </Link>
      </div>
    );
  }

  if (!plan || !client) {
    return <p className="text-gray-500">Loading...</p>;
  }

  const shootWhen = `${formatDate(booking.date)}, ${getSlotLabel(booking.slotId)}`;

  return (
    <div className="max-w-2xl">
      {/* Page title */}
      <div className="mb-6">
        <Link to="/shoot-team" className="text-sm text-blue-600 hover:underline">
          ← Back to Shoot Team
        </Link>
        <p className="text-gray-500 mt-2">Step 5: Shoot team for</p>
        <h2 className="text-2xl font-bold text-gray-800">{client.businessName}</h2>
        <p className="text-gray-600">{shootWhen}</p>
      </div>

      {/* The form */}
      <form onSubmit={handleSave} noValidate className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="font-semibold text-gray-700 mb-1">Shooters for this shoot</h3>
            <p className="text-sm text-gray-500">Only the ticked shooters will see this shoot when they log in.</p>
          </div>
          {!showAdd && (
            <button
              type="button"
              onClick={() => {
                setShowAdd(true);
                setJustAdded(null);
              }}
              className="px-3 py-1.5 rounded border border-blue-600 text-blue-600 text-sm hover:bg-blue-50 whitespace-nowrap"
            >
              + Add Shooter
            </button>
          )}
        </div>

        {/* A shooter was just added: their login details, to send them */}
        {justAdded && (
          <div className="mb-4 p-3 rounded bg-green-50 text-sm text-green-900">
            <p className="font-medium">✓ {justAdded.name} was added to your team and ticked for this shoot.</p>
            <p className="mt-1">
              Their login: <strong>{justAdded.email}</strong> / password <strong>{justAdded.password}</strong> (log in
              as Shooter). Send it to them, then click Save Team.
            </p>
          </div>
        )}
        {message && <div className="mb-4 p-3 rounded bg-yellow-50 text-sm text-yellow-900">{message}</div>}

        {/* The "+ Add Shooter" form */}
        {showAdd && (
          <div className="mb-5 p-4 rounded border border-blue-200 bg-blue-50/40">
            <h4 className="font-semibold text-gray-800 mb-3">Add a shooter</h4>
            <div className="grid md:grid-cols-2 gap-x-4">
              <InputField label="Name" name="name" value={newShooter.name} onChange={handleNewShooterChange} error={addErrors.name} required />
              <InputField label="Phone No." name="phone" value={newShooter.phone} onChange={handleNewShooterChange} error={addErrors.phone} placeholder="10-digit mobile number" required />
              <InputField label="Email (to log in)" name="email" type="email" value={newShooter.email} onChange={handleNewShooterChange} error={addErrors.email} required />
              <InputField label="First password" name="password" value={newShooter.password} onChange={handleNewShooterChange} error={addErrors.password} required />
            </div>
            <ul className="text-xs text-gray-500 -mt-2 mb-3 grid md:grid-cols-2">
              {PASSWORD_RULES.map((rule) => (
                <li key={rule.label} className={rule.test(newShooter.password) ? "text-green-700" : ""}>
                  {rule.test(newShooter.password) ? "✓" : "•"} {rule.label}
                </li>
              ))}
            </ul>
            {addErrors.top && <p className="text-red-500 text-sm mb-2">{addErrors.top}</p>}
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setNewShooter(emptyShooter);
                  setAddErrors({});
                }}
                className="px-4 py-2 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddShooter}
                disabled={adding}
                className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {adding ? "Adding..." : "Add Shooter"}
              </button>
            </div>
          </div>
        )}

        {shooters.length === 0 ? (
          <p className="text-gray-600">
            There are no shooters in your team yet. Click <strong>+ Add Shooter</strong> to add one (or add
            them on the{" "}
            <Link to="/team" className="text-blue-600 hover:underline">
              Team tab
            </Link>
            ).
          </p>
        ) : (
          <div className="space-y-2">
            {shooters.map((shooter) => (
              <div
                key={shooter.id}
                className="flex items-center gap-3 border border-gray-200 rounded px-3 py-2 hover:bg-gray-50"
              >
                <label className="flex items-center gap-3 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chosenIds.includes(shooter.id)}
                    onChange={() => toggleShooter(shooter.id)}
                    className="h-4 w-4"
                  />
                  <span className="font-medium text-gray-800">{shooter.name}</span>
                  <span className="text-sm text-gray-500">{shooter.phone}</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDeleteShooter(shooter)}
                  className="text-sm text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

        <div className="flex justify-end mt-6">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Team"}
          </button>
        </div>
      </form>

      {/* After saving: a Send button for each person */}
      {savedTeam && (
        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <h3 className="font-semibold text-gray-700 mb-1">Send the shoot link</h3>
          <p className="text-sm text-gray-500 mb-4">
            Each person gets a WhatsApp message about the shoot. They log in to the Work
            Scheduler, and on their Shoot Team tab they mark it completed and send the raw data.
          </p>

          {savedTeam.members.map((member, index) => (
            <div
              key={index}
              className="flex items-center justify-between border-t border-gray-100 py-3"
            >
              <div>
                <div className="font-medium text-gray-800">{member.name}</div>
                <div className="text-sm text-gray-500">{member.phone}</div>
              </div>
              <a
                href={getShooterWhatsAppLink(member, client.businessName, shootWhen, savedTeam.token)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700"
              >
                Send
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AssignTeamPage;
