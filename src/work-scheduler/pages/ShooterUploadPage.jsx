// STEP 5 (shooter side): "Send File or Link".
//
// Opened after the shooter clicks "Shooting Completed":  /shoot/abc123xyz/upload
// This page has NO admin sidebar.
//
// The shooter sends ONE of:
//   - a link to the raw shoot data (e.g. Google Drive folder)
//   - the raw video file itself
// and the number of videos they shot (e.g. 5): the editor sees it as the work to do.
// The form itself is the shared <FileOrLinkForm> component.
// After sending, the admin gets a notification. The raw data is saved in the DJANGO
// backend (shootDataService.js) and stays there for the editor (Step 7).
//
// Sent the wrong folder or file? "Edit / Re-send" lets the shooter change it,
// until the client approves the final video. The editor's page shows the new one.
import { useEffect, useState } from "react";
import { useParams, Link, Navigate, useLocation } from "react-router-dom";

import ClientPageFrame from "../components/ClientPageFrame";
import { getLoggedInAccount } from "../services/authService";
import FileOrLinkForm from "../components/FileOrLinkForm";
import { getClientById, updateClient } from "../services/clientService";
import { getTeamByToken, saveRawData, updateRawData, formatVideoCount } from "../services/teamService";
import { getJobs, isVideoApproved } from "../services/editorService";
import { formatFileSize } from "../services/fileStorageService";
import { addNotification } from "../services/notificationService";

// No direct access: the shooter must be logged in first (then they come back here)
function ShooterUploadPage() {
  const location = useLocation();
  if (!getLoggedInAccount()) {
    return <Navigate to="/login" replace state={{ from: location.pathname, role: "shooter" }} />;
  }
  return <ShooterUploadPageContent />;
}

function ShooterUploadPageContent() {
  const { token } = useParams();

  const [team, setTeam] = useState(null);
  const [client, setClient] = useState(null);
  const [job, setJob] = useState(null); // the editing job of this shoot (once sent to an editor)
  const [editing, setEditing] = useState(false); // true while changing the raw data
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [token]);

  async function loadData() {
    const foundTeam = await getTeamByToken(token);
    setTeam(foundTeam || null);
    if (foundTeam) {
      setClient(await getClientById(foundTeam.clientId));
      const jobs = await getJobs();
      setJob(jobs.find((j) => j.teamId === foundTeam.id) || null);
    }
    setLoading(false);
  }

  // Called by <FileOrLinkForm> with { type: "link", ... } or { type: "file", ... }
  async function handleSend(rawData) {
    const description =
      rawData.type === "link"
        ? `link: ${rawData.link}`
        : `file: ${rawData.fileName} (${formatFileSize(rawData.fileSize)})`;

    await saveRawData(team, rawData, client.businessName); // saved in Django
    await updateClient(client.id, { status: "Raw Data Received" });
    await addNotification(
      `Raw data received for ${client.businessName} (${formatVideoCount(rawData)}), ${description}`,
      "/shoot-team"
    );

    loadData(); // reload so the page shows the "sent" message
  }

  // Called by the form when the shooter changes the raw data they already sent
  async function handleChange(rawData) {
    const description =
      rawData.type === "link"
        ? `link: ${rawData.link}`
        : `file: ${rawData.fileName} (${formatFileSize(rawData.fileSize)})`;

    await updateRawData(team, rawData, client.businessName); // saved in Django
    await addNotification(
      `The shooter CHANGED the raw data for ${client.businessName} (${formatVideoCount(rawData)}), ${description}` +
        (job ? ". The editor's page already shows the new raw data." : ""),
      "/shoot-team"
    );

    setEditing(false);
    loadData();
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  if (!team || !client) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">This shoot link is not valid. Please contact the admin.</p>
      </ClientPageFrame>
    );
  }

  // The shoot hasn't been marked completed yet
  if (team.status === "Assigned") {
    return (
      <ClientPageFrame>
        <p className="text-gray-700 mb-4">
          Please mark the shoot as completed before sending the raw data.
        </p>
        <Link to={`/shoot/${token}`} className="text-blue-600 hover:underline">
          ← Back to the shoot details
        </Link>
      </ClientPageFrame>
    );
  }

  // Already sent: changing it
  if (team.status === "Raw Data Received" && editing) {
    return (
      <ClientPageFrame>
        <p className="text-sm text-gray-500">Change the raw data for</p>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

        <FileOrLinkForm
          initial={team.rawData}
          onSend={handleChange}
          onCancel={() => setEditing(false)}
          buttonLabel="Save Changes"
          linkLabel="Link to the raw shoot data"
          fileLabel="Raw shoot file"
          countLabel="Number of videos you shot"
          sendRawFile
        />
      </ClientPageFrame>
    );
  }

  // Already sent
  if (team.status === "Raw Data Received") {
    // Once the client approves the final video, the raw data can't be changed anymore
    const locked = job && isVideoApproved(job);
    return (
      <ClientPageFrame>
        <p className="text-sm text-gray-500">Raw data for</p>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>
        <div className="bg-green-50 text-green-800 rounded p-4">
          <div className="font-medium mb-1">✓ Raw data sent. Thank you!</div>
          {formatVideoCount(team.rawData) && (
            <div className="mb-1">Videos sent: {formatVideoCount(team.rawData)}</div>
          )}
          {team.rawData.type === "link" ? (
            <div className="break-all">{team.rawData.link}</div>
          ) : (
            <div className="break-all">
              {team.rawData.fileName} ({formatFileSize(team.rawData.fileSize)})
            </div>
          )}
        </div>

        {locked ? (
          <p className="text-sm text-gray-500 mt-4">
            The client has approved the final video, so the raw data can't be changed anymore.
          </p>
        ) : (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="w-full px-5 py-2 rounded border border-blue-600 text-blue-600 hover:bg-blue-50"
            >
              ✏️ Edit / Re-send
            </button>
            <p className="text-xs text-gray-500 mt-1">
              Sent the wrong folder, file or number? Change it here.
            </p>
          </div>
        )}
      </ClientPageFrame>
    );
  }

  // Shoot completed: show the form
  return (
    <ClientPageFrame>
      <p className="text-sm text-gray-500">Send raw data for</p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

      <FileOrLinkForm
        onSend={handleSend}
        buttonLabel="Send Raw Data"
        linkLabel="Link to the raw shoot data"
        fileLabel="Raw shoot file"
        countLabel="Number of videos you shot"
        sendRawFile
      />
    </ClientPageFrame>
  );
}

export default ShooterUploadPage;
