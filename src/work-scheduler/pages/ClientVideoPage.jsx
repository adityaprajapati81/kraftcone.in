// STEP 8 + 9 (client side): The client sees and reviews their edited video.
//
// The client opens a private link like  /video/xyz789  (sent on WhatsApp by the admin).
// This page has NO admin sidebar.
//
// The page shows:
//   - the edited video (a link to open, or a file to download)
//   - a text box, used ONLY when the client wants changes
//   - 3 buttons: Approve, Changes, Reject
// "Changes" only works when the text box is filled in.
// Each button sends a notification to the admin.
//
// After the client answers, the page shows a message instead of the buttons.
//   Approve        → the work is COMPLETED (shown on the admin's Dashboard)
//   Changes/Reject → the work goes back to the admin to assign an editor again
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";

import ClientPageFrame from "../components/ClientPageFrame";
import SentMaterial from "../components/SentMaterial";
import { getClientById, updateClient } from "../services/clientService";
import { getJobByClientToken, saveVideoReview, isVideoApproved } from "../services/editorService";
import { addNotification } from "../services/notificationService";
import { getLoggedInAccount } from "../services/authService";
import { clearLogin } from "../services/api";

function ClientVideoPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [denied, setDenied] = useState(""); // logged in as someone else
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);

  const [changesText, setChangesText] = useState("");
  const [changesError, setChangesError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [token]);

  async function loadData() {
    // Not logged in: create an account (or log in) first, then come back to this video
    if (!getLoggedInAccount()) {
      navigate(`/create-account?for=video&video=${encodeURIComponent(token)}`, { replace: true });
      return;
    }
    let foundJob;
    try {
      foundJob = await getJobByClientToken(token);
    } catch (error) {
      if (error.status === 401) {
        // The login has ended: log in again
        clearLogin();
        navigate(`/login?for=video&video=${encodeURIComponent(token)}`, { replace: true });
        return;
      }
      setDenied(error.message); // 403: this video is for another client
      setLoading(false);
      return;
    }
    setJob(foundJob || null);
    if (foundJob) {
      setClient(await getClientById(foundJob.clientId));
    }
    setLoading(false);
  }

  // Button 1: Approve
  async function handleApprove() {
    const ok = window.confirm("Approve this video?");
    if (!ok) return;

    setSaving(true);
    try {
      await saveVideoReview(token, "Video Approved");
      await updateClient(client.id, { status: "Video Approved" });
      await addNotification(
        `${client.businessName} approved the edited video. Next: post it on social media.`,
        "/social-media"
      );
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadData(); // reload so the page shows the result
  }

  // Button 2: Changes (the text box must be filled in)
  async function handleChanges() {
    if (changesText.trim() === "") {
      setChangesError("Please write the changes you want in the box above");
      return;
    }

    setSaving(true);
    try {
      await saveVideoReview(token, "Video Changes Requested", changesText.trim());
      await updateClient(client.id, { status: "Video Changes Requested" });
      await addNotification(
        `${client.businessName} asked for changes in the edited video: "${changesText.trim()}"`,
        "/videos"
      );
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadData();
  }

  // Button 3: Reject
  async function handleReject() {
    const ok = window.confirm("Reject this video?");
    if (!ok) return;

    setSaving(true);
    try {
      await saveVideoReview(token, "Video Rejected");
      await updateClient(client.id, { status: "Video Rejected" });
      await addNotification(`${client.businessName} rejected the edited video.`, "/videos");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadData();
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  if (denied) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Not your video</h2>
        <p className="text-gray-600 mb-4">{denied}</p>
        <p className="text-gray-600">
          If this is your video, log out and{" "}
          <Link to={`/login?for=video&video=${encodeURIComponent(token)}`} onClick={() => clearLogin()} className="text-blue-600 hover:underline">
            log in with your own account
          </Link>
          .
        </p>
      </ClientPageFrame>
    );
  }

  if (!job || !client || !job.editedVideo) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">This video link is not valid. Please contact us.</p>
      </ClientPageFrame>
    );
  }

  // The client asked for changes / rejected, and a new version is being made
  const isBeingChanged = ["Sent to Editor", "Work Completed", "Edited Video Received"].includes(
    job.status
  );

  return (
    <ClientPageFrame>
      <p className="text-sm text-gray-500">Your edited video</p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

      {/* The edited video (folder, file or link) */}
      {!isBeingChanged && (
        <div className="bg-blue-50 rounded p-4 mb-6">
          <h3 className="text-sm font-semibold text-blue-800 uppercase mb-1">Edited Video</h3>
          <SentMaterial material={job.editedVideo} />
        </div>
      )}

      {/* Waiting for the client's answer */}
      {job.status === "Sent to Client" && (
        <div>
          <label htmlFor="changes" className="block text-sm font-medium text-gray-700 mb-1">
            Changes required (fill this only if you click "Changes")
          </label>
          <textarea
            id="changes"
            rows={5}
            value={changesText}
            onChange={(e) => {
              setChangesText(e.target.value);
              setChangesError("");
            }}
            placeholder="Write the changes you want in the video"
            className={
              "w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 " +
              (changesError ? "border-red-500" : "border-gray-300")
            }
          />
          {changesError && <p className="text-red-500 text-sm mt-1">{changesError}</p>}

          {/* The 3 buttons */}
          <div className="flex flex-wrap gap-3 mt-4">
            <button
              onClick={handleApprove}
              disabled={saving}
              className="px-5 py-2 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
            >
              Approve
            </button>
            <button
              onClick={handleChanges}
              disabled={saving}
              className="px-5 py-2 rounded bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50"
            >
              Changes
            </button>
            <button
              onClick={handleReject}
              disabled={saving}
              className="px-5 py-2 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              Reject
            </button>
          </div>
        </div>
      )}

      {/* Messages after the client has answered */}
      {isVideoApproved(job) && (
        <div className="bg-green-50 text-green-800 rounded p-4">
          ✓ You approved this video. Thank you!
        </div>
      )}

      {job.status === "Video Changes Requested" && (
        <div className="bg-orange-50 text-orange-800 rounded p-4">
          Your changes have been sent. We will update the video and send it to you again.
        </div>
      )}

      {isBeingChanged && (
        <div className="bg-orange-50 text-orange-800 rounded p-4">
          We are working on a new version of your video and will send it to you again.
        </div>
      )}

      {job.status === "Video Rejected" && (
        <div className="bg-red-50 text-red-800 rounded p-4">
          You rejected this video. We will make a new version and send it to you again.
        </div>
      )}
    </ClientPageFrame>
  );
}

export default ClientVideoPage;
