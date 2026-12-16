// STEP 7, 8 + 9 (editor side): The editor's job page.
//
// The editor opens a private link like  /edit/abc123xyz  (from their Editors tab).
// They must be logged in (as that editor, or the admin): otherwise → the Login page first.
// This page has NO admin sidebar.
//
// It shows the client, the plan, the shoot date and the RAW DATA to edit.
// If the client asked for changes or rejected the last version (Step 9),
// what the client said is shown at the top, so the editor knows what to redo.
// At the bottom:
//   - "Work Completed" button → tells the admin, then opens the
//     "Send Edited File or Link" page (/edit/abc123xyz/upload)
//   - after that, a message that the edited video was sent
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link, Navigate, useLocation } from "react-router-dom";

import ClientPageFrame from "../components/ClientPageFrame";
import { getLoggedInAccount } from "../services/authService";
import EditorJobDetails from "../components/EditorJobDetails";
import { getClientById, updateClient } from "../services/clientService";
import { getPlanById } from "../services/planService";
import { getBookingByPlan } from "../services/scheduleService";
import { getTeams } from "../services/teamService";
import {
  getJobByToken,
  getEditorById,
  markWorkCompleted,
  isEditedVideoSent,
} from "../services/editorService";
import { addNotification } from "../services/notificationService";

// No direct access: the editor must be logged in first (then they come back here),
// the same as the shooter's page
function EditorJobPage() {
  const location = useLocation();
  if (!getLoggedInAccount()) {
    return <Navigate to="/login" replace state={{ from: location.pathname, role: "editor" }} />;
  }
  return <EditorJobPageContent />;
}

function EditorJobPageContent() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [editor, setEditor] = useState(null);
  const [client, setClient] = useState(null);
  const [plan, setPlan] = useState(null);
  const [booking, setBooking] = useState(null);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      const foundJob = await getJobByToken(token);
      if (foundJob) {
        setJob(foundJob);
        setEditor(await getEditorById(foundJob.editorId));
        setClient(await getClientById(foundJob.clientId));
        setPlan(await getPlanById(foundJob.planId));
        setBooking(await getBookingByPlan(foundJob.planId));
        const teams = await getTeams();
        setTeam(teams.find((t) => t.id === foundJob.teamId));
      }
      setLoading(false);
    }
    loadData();
  }, [token]);

  // Editor clicks "Work Completed"
  async function handleWorkCompleted() {
    const ok = window.confirm("Is the editing completed?");
    if (!ok) return;

    setSaving(true);
    try {
      await markWorkCompleted(token);
      await updateClient(client.id, { status: "Editing Completed" });
      const editorName = editor ? editor.name : "The editor";
      await addNotification(`${editorName} completed the editing for ${client.businessName}.`, "/videos");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    navigate(`/edit/${token}/upload`); // go to "Send Edited File or Link"
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  if (!job || !client || !team) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">This editing link is not valid, or it was sent to another editor. Log in as the editor it was sent to, or contact the admin.</p>
      </ClientPageFrame>
    );
  }

  return (
    <ClientPageFrame>
      <EditorJobDetails
        editorName={editor ? editor.name : ""}
        client={client}
        booking={booking}
        plan={plan}
        job={job}
        rawData={team ? team.rawData : null}
      />

      <hr className="mb-6 border-gray-200" />

      {/* Still editing */}
      {job.status === "Sent to Editor" && (
        <button
          onClick={handleWorkCompleted}
          disabled={saving}
          className="w-full px-5 py-3 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Work Completed"}
        </button>
      )}

      {/* Editing done, edited video not sent yet */}
      {job.status === "Work Completed" && (
        <div>
          <p className="text-gray-700 mb-3">✓ Work completed. Now send the edited video.</p>
          <Link
            to={`/edit/${token}/upload`}
            className="block text-center w-full px-5 py-3 rounded bg-blue-600 text-white hover:bg-blue-700"
          >
            Send Edited File or Link →
          </Link>
        </div>
      )}

      {/* Edited video already sent */}
      {isEditedVideoSent(job) && (
        <div className="bg-green-50 text-green-800 rounded p-4">
          ✓ Edited video sent to the admin. Thank you!
          <Link to={`/edit/${token}/upload`} className="block mt-2 text-sm text-blue-600 hover:underline">
            See or edit what you sent →
          </Link>
        </div>
      )}
    </ClientPageFrame>
  );
}

export default EditorJobPage;
