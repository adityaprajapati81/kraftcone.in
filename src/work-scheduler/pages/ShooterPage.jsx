// STEP 5 (shooter side): The shooter's page.
//
// The shooter opens a private link like  /shoot/abc123xyz  (sent on WhatsApp by the admin).
// This page has NO admin sidebar.
//
// It shows the shoot details and a "Shooting Completed" button.
// Clicking it tells the admin, then takes the shooter to the
// "Send File or Link" page (/shoot/abc123xyz/upload).
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link, Navigate, useLocation } from "react-router-dom";

import ClientPageFrame from "../components/ClientPageFrame";
import { getLoggedInAccount } from "../services/authService";
import { getClientById, updateClient } from "../services/clientService";
import { getPlanById } from "../services/planService";
import { getBookingByPlan, formatDate, getSlotLabel } from "../services/scheduleService";
import { getTeamByToken, markShootCompleted } from "../services/teamService";
import { addNotification } from "../services/notificationService";

// No direct access: the shooter must be logged in first (then they come back here)
function ShooterPage() {
  const location = useLocation();
  if (!getLoggedInAccount()) {
    return <Navigate to="/login" replace state={{ from: location.pathname, role: "shooter" }} />;
  }
  return <ShooterPageContent />;
}

function ShooterPageContent() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [team, setTeam] = useState(null);
  const [client, setClient] = useState(null);
  const [plan, setPlan] = useState(null);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      const foundTeam = await getTeamByToken(token);
      if (foundTeam) {
        setTeam(foundTeam);
        setClient(await getClientById(foundTeam.clientId));
        setPlan(await getPlanById(foundTeam.planId));
        setBooking(await getBookingByPlan(foundTeam.planId));
      }
      setLoading(false);
    }
    loadData();
  }, [token]);

  async function handleCompleted() {
    const ok = window.confirm("Is the shooting completed?");
    if (!ok) return;

    setSaving(true);
    try {
      await markShootCompleted(token);
      await updateClient(client.id, { status: "Shoot Completed" });
      await addNotification(`Shoot completed for ${client.businessName}.`, "/shoot-team");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    navigate(`/shoot/${token}/upload`); // go to "Send File or Link"
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  if (!team || !client || !booking) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">This shoot link is not valid. Please contact the admin.</p>
      </ClientPageFrame>
    );
  }

  return (
    <ClientPageFrame>
      <p className="text-sm text-gray-500">Shoot for</p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

      {/* Shoot details */}
      <div className="space-y-4 mb-6">
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase">Date &amp; Time</h3>
          <p className="text-gray-800">
            {formatDate(booking.date)}, {getSlotLabel(booking.slotId)}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase">Address</h3>
          <p className="text-gray-800 whitespace-pre-line">{client.address || "-"}</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase">Contact</h3>
          <p className="text-gray-800">
            {client.contactPerson}, {client.phone}
          </p>
        </div>

        {plan && plan.link && (
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase">Plan</h3>
            <a
              href={plan.link}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline break-all"
            >
              {plan.link}
            </a>
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase">Team</h3>
          <p className="text-gray-800">{team.members.map((m) => m.name).join(", ")}</p>
        </div>
      </div>

      <hr className="mb-6 border-gray-200" />

      {/* Before the shoot is completed */}
      {team.status === "Assigned" && (
        <button
          onClick={handleCompleted}
          disabled={saving}
          className="w-full px-5 py-3 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Shooting Completed"}
        </button>
      )}

      {/* Shoot completed, raw data not sent yet */}
      {team.status === "Shoot Completed" && (
        <div>
          <p className="text-gray-700 mb-3">✓ Shoot completed. Now send the raw data.</p>
          <Link
            to={`/shoot/${token}/upload`}
            className="block text-center w-full px-5 py-3 rounded bg-blue-600 text-white hover:bg-blue-700"
          >
            Send File or Link →
          </Link>
        </div>
      )}

      {/* All done */}
      {team.status === "Raw Data Received" && (
        <div className="bg-green-50 text-green-800 rounded p-4">
          ✓ Shoot completed and raw data sent. Thank you!
          <Link to={`/shoot/${token}/upload`} className="block mt-2 text-sm text-blue-600 hover:underline">
            See or edit what you sent →
          </Link>
        </div>
      )}
    </ClientPageFrame>
  );
}

export default ShooterPage;
