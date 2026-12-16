// The shoot data a CLIENT sends from "My Projects" ("Shoot Completed" + a file or a link).
//
// Saved in the DJANGO backend (work-scheduler-backend/shootdata), NOT in the PHP part:
// the PHP part only keeps the logins and Create Account.
//
// One item per shoot booking:
//   { id, bookingId, planId, clientId,
//     shootData: { type: "link", link }
//              or { type: "file", source: "django", shootDataId, fileName, fileSize, downloadKey* },
//     shootDataAt, shootDataChangedAt,       ← when it was sent / last changed
//     editorUserId, editorAssignedAt,        ← filled in when the admin sends it to an editor
//     editorReceivedAt,                      ← when the editor clicked "Raw Data Received"
//     clientName }
//   (* downloadKey only for the admin and the editor)
//
// It stays saved there until the admin sends it to an editor, and after that too: the
// client can still change it (Edit / Re-send), and the admin and the editor always see the
// latest version (see getTeams in teamService.js).
import { djangoRequest, getToken, DJANGO_API_URL } from "./api";

// Put the chosen file — or every file of a chosen FOLDER, with its place inside the folder —
// into the form. (Django packs a folder into one .zip.)
function appendUpload(form, data) {
  if (data.type !== "file") return;
  if (data.files && data.files.length > 0) {
    form.append("folderName", data.folderName || "folder");
    for (const file of data.files) {
      form.append("files", file);
      form.append("paths", file.webkitRelativePath || file.name);
    }
  } else if (data.file) {
    form.append("file", data.file);
  }
}

// The shoot data this person may see (admin: all; client: their own; editor: theirs)
export async function getShootData() {
  // quiet: if Django can't be reached, the pages still work (they just don't show it)
  return djangoRequest("GET", "/shoot-data/", undefined, { quiet: true });
}

// Client: "Shoot Completed". `data` comes from FileOrLinkForm (with sendRawFile):
//   { type: "link", link }  or  { type: "file", file }  (file = null keeps the old file)
export async function sendShootData(booking, data, clientName = "") {
  const form = new FormData();
  form.append("bookingId", String(booking.id));
  form.append("type", data.type);
  form.append("clientName", clientName);
  if (data.type === "link") form.append("link", data.link);
  appendUpload(form, data);
  return djangoRequest("POST", "/shoot-data/", form);
}

// Shooter: the raw data of their shoot (team). `data` comes from FileOrLinkForm (with
// sendRawFile and countLabel): { type: "link", link, videoCount } or { type: "file", file, videoCount }
export async function sendShooterRawData(team, data, clientName = "") {
  const form = new FormData();
  form.append("teamId", String(team.id));
  form.append("type", data.type);
  form.append("videoCount", String(data.videoCount || ""));
  form.append("clientName", clientName);
  if (data.type === "link") form.append("link", data.link);
  appendUpload(form, data);
  return djangoRequest("POST", "/shoot-data/", form);
}

// Admin: it was sent to an editor (the editor can then see and download it)
export async function markSentToEditor(itemId, editorUserId) {
  return djangoRequest("POST", `/shoot-data/${itemId}/assign-editor/`, { editorUserId: editorUserId });
}

// Editor: "Raw Data Received" (the admin sees it on the Editors tab)
export async function markRawDataReceived(itemId) {
  return djangoRequest("POST", `/shoot-data/${itemId}/received/`);
}

// Editor: "Edit Done" with the EDITED video, saved in Django next to the raw data.
// `data` comes from FileOrLinkForm (with sendRawFile): { type: "link", link } or
// { type: "file", file } (file = null keeps the edited file sent before).
// Returns the shoot data item, with editedVideo and editDoneAt filled in.
export async function sendEditedVideo(itemId, data) {
  const form = new FormData();
  form.append("type", data.type);
  if (data.type === "link") form.append("link", data.link);
  appendUpload(form, data);
  return djangoRequest("POST", `/shoot-data/${itemId}/edited/`, form);
}

// Admin: a client was deleted → delete their shoot data and files too
export async function deleteShootDataByClient(clientId) {
  try {
    await djangoRequest("DELETE", `/shoot-data/?clientId=${Number(clientId)}`, undefined, { quiet: true });
  } catch {
    // Django not reachable: the data just stays there (nothing else breaks)
  }
}

// Who is asking, for a file address: the download key (editor) or the login code
function fileAccess(material) {
  return material.downloadKey
    ? `key=${encodeURIComponent(material.downloadKey)}`
    : `auth=${encodeURIComponent(getToken())}`;
}

// The start of a file's address: the raw data (".../file") or the edited video (".../edited-file")
function fileBase(material) {
  const file = material.kind === "edited" ? "edited-file" : "file";
  return `${DJANGO_API_URL}/shoot-data/${material.shootDataId}/${file}`;
}

// The address to download a client's shoot data file (from Django)
export function shootDataFileUrl(material) {
  return `${fileBase(material)}/?${fileAccess(material)}`;
}

// The address to PLAY a file in the page (a <video> player), instead of downloading it
export function shootDataPlayUrl(material) {
  return `${shootDataFileUrl(material)}&inline=1`;
}

// A FOLDER (sent as one .zip): the files inside it → { folder, entries: [{ name, size, video, playable }] }
export async function getFolderEntries(material) {
  const response = await fetch(`${fileBase(material)}/entries/?${fileAccess(material)}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The folder could not be opened");
  return data;
}

// The address of ONE file inside a folder: to play it (inline = true) or download it on its own
export function folderEntryUrl(material, name, inline = false) {
  return `${fileBase(material)}/entry/?${fileAccess(material)}&name=${encodeURIComponent(name)}${inline ? "&inline=1" : ""}`;
}
