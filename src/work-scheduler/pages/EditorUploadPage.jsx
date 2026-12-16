// STEP 8 (editor side): "Send Edited File or Link".
//
// Opened after the editor clicks "Work Completed":  /edit/abc123xyz/upload
// This page has NO admin sidebar.
//
// The editor sends the edited video as a link OR a file (shared <FileOrLinkForm>).
// It goes to the ADMIN first (with a notification). The admin then sends it
// to the client from the "Edited Videos" page.
//
// Sent the wrong video? "Edit / Re-send" lets the editor change it until the client
// answers. If the admin already sent it to the client, the client's link shows the new one.
import { useEffect, useState } from "react";
import { useParams, Link, Navigate, useLocation } from "react-router-dom";

import ClientPageFrame from "../components/ClientPageFrame";
import { getLoggedInAccount } from "../services/authService";
import FileOrLinkForm from "../components/FileOrLinkForm";
import { getClientById, updateClient } from "../services/clientService";
import {
  getJobByToken,
  getEditorById,
  saveEditedVideo,
  updateEditedVideo,
  canChangeEditedVideo,
  isEditedVideoSent,
} from "../services/editorService";
import { formatFileSize } from "../services/fileStorageService";
import { addNotification } from "../services/notificationService";

// No direct access: the editor must be logged in first (then they come back here),
// the same as the shooter's page
function EditorUploadPage() {
  const location = useLocation();
  if (!getLoggedInAccount()) {
    return <Navigate to="/login" replace state={{ from: location.pathname, role: "editor" }} />;
  }
  return <EditorUploadPageContent />;
}

function EditorUploadPageContent() {
  const { token } = useParams();

  const [job, setJob] = useState(null);
  const [client, setClient] = useState(null);
  const [editor, setEditor] = useState(null);
  const [editing, setEditing] = useState(false); // true while changing the edited video
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [token]);

  async function loadData() {
    const foundJob = await getJobByToken(token);
    setJob(foundJob || null);
    if (foundJob) {
      setClient(await getClientById(foundJob.clientId));
      setEditor(await getEditorById(foundJob.editorId));
    }
    setLoading(false);
  }

  // Called by <FileOrLinkForm> with { type: "link", ... } or { type: "file", ... }
  async function handleSend(editedVideo) {
    const description =
      editedVideo.type === "link"
        ? `link: ${editedVideo.link}`
        : `file: ${editedVideo.fileName} (${formatFileSize(editedVideo.fileSize)})`;
    const editorName = editor ? editor.name : "the editor";

    await saveEditedVideo(token, editedVideo);
    await updateClient(client.id, { status: "Edited Video Received" });
    await addNotification(
      `Edited video for ${client.businessName} received from ${editorName}, ${description}`,
      "/videos"
    );

    loadData(); // reload so the page shows the "sent" message
  }

  // Called by the form when the editor changes the edited video they already sent
  async function handleChange(editedVideo) {
    const description =
      editedVideo.type === "link"
        ? `link: ${editedVideo.link}`
        : `file: ${editedVideo.fileName} (${formatFileSize(editedVideo.fileSize)})`;
    const editorName = editor ? editor.name : "The editor";
    const alreadyWithClient = job.status === "Sent to Client";

    await updateEditedVideo(token, editedVideo);
    await addNotification(
      `${editorName} CHANGED the edited video for ${client.businessName}, ${description}` +
        (alreadyWithClient ? ". The client's link already shows the new video." : ""),
      "/videos"
    );

    setEditing(false);
    loadData();
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  if (!job || !client) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">This editing link is not valid, or it was sent to another editor. Log in as the editor it was sent to, or contact the admin.</p>
      </ClientPageFrame>
    );
  }

  // "Work Completed" hasn't been clicked yet
  if (job.status === "Sent to Editor") {
    return (
      <ClientPageFrame>
        <p className="text-gray-700 mb-4">
          Please click "Work Completed" before sending the edited video.
        </p>
        <Link to={`/edit/${token}`} className="text-blue-600 hover:underline">
          ← Back to the job details
        </Link>
      </ClientPageFrame>
    );
  }

  // Already sent: changing it
  if (isEditedVideoSent(job) && editing && canChangeEditedVideo(job)) {
    return (
      <ClientPageFrame>
        <p className="text-sm text-gray-500">Change the edited video for</p>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

        <FileOrLinkForm
          initial={job.editedVideo}
          onSend={handleChange}
          onCancel={() => setEditing(false)}
          buttonLabel="Save Changes"
          linkLabel="Link to the edited video or folder"
          fileLabel="Edited video file"
        />
      </ClientPageFrame>
    );
  }

  // Already sent
  if (isEditedVideoSent(job)) {
    return (
      <ClientPageFrame>
        <p className="text-sm text-gray-500">Edited video for</p>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>
        <div className="bg-green-50 text-green-800 rounded p-4">
          <div className="font-medium mb-1">✓ Edited video sent to the admin. Thank you!</div>
          {job.editedVideo.type === "link" ? (
            <div className="break-all">{job.editedVideo.link}</div>
          ) : (
            <div className="break-all">
              {job.editedVideo.fileName} ({formatFileSize(job.editedVideo.fileSize)})
            </div>
          )}
        </div>

        {canChangeEditedVideo(job) ? (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="w-full px-5 py-2 rounded border border-blue-600 text-blue-600 hover:bg-blue-50"
            >
              ✏️ Edit / Re-send
            </button>
            <p className="text-xs text-gray-500 mt-1">Sent the wrong video, file or folder? Change it here.</p>
          </div>
        ) : (
          <p className="text-sm text-gray-500 mt-4">
            The client has already answered on this video, so it can't be changed here anymore.
          </p>
        )}
      </ClientPageFrame>
    );
  }

  // Work completed: show the form
  return (
    <ClientPageFrame>
      <p className="text-sm text-gray-500">Send the edited video for</p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

      <FileOrLinkForm
        onSend={handleSend}
        buttonLabel="Send Edited Video"
        linkLabel="Link to the edited video or folder"
        fileLabel="Edited video file"
      />
    </ClientPageFrame>
  );
}

export default EditorUploadPage;
