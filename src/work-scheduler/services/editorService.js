// All editor functions live in this file (Step 7, Step 8 and Step 9).
//
// Two kinds of data are kept here:
//
//   1. EDITORS — the people who edit the videos
//        { id, name, phone, createdAt }
//
//   2. EDIT JOBS — one client's raw data sent to one editor
//        { id, teamId, planId, clientId, editorId, token, status, sentAt,
//          completedAt, editedVideo, editedAt, clientToken, sentToClientAt }
//        token       → the private code in the editor's link (/edit/abc123)
//        editedVideo → what the editor sent: { type: "link", link }
//                      or { type: "file", fileId, fileName, fileSize }
//        clientToken → the private code in the client's video link (/video/xyz789)
//
//      status goes through these steps:
//        "Sent to Editor"        → the admin sent the raw data to the editor (Step 7)
//        "Work Completed"        → the editor clicked "Work Completed"        (Step 8)
//        "Edited Video Received" → the editor sent the edited file or link   (Step 8)
//        "Sent to Client"        → the admin sent the edited video to the client (Step 8)
//        "Video Approved"        → the client clicked Approve                  (Step 9)
//        "Posted on Social Media" → the admin posted the video on social media (Step 10)
//        "Video Changes Requested" → the client clicked Changes (with text)   (Step 9)
//        "Video Rejected"        → the client clicked Reject                   (Step 9)
//      After "Video Changes Requested" or "Video Rejected" the job goes back to
//      Step 7: the admin picks an editor again on the Editors page, and the job
//      goes back to "Sent to Editor".
//      "Video Approved" → the video goes to the Social Media page, where the admin posts it.
//      "Posted on Social Media" means the work is COMPLETED (shown on the Dashboard).
//
//      socialPosts → filled in when posted: [{ platform: "Instagram", link: "https://..." }, ...]
//      postedAt    → when the admin clicked "Mark as Posted"
//
//      videoReviews → every answer of the client: [{ decision, comment, date }, ...]
//
// Saved on the server (Hostinger MySQL). The server only sends each person their own work.

import { readList, writeList } from "./storage"; // the lists on the server
import { openLink } from "./api"; // private links
import { pageLink } from "../config"; // the scheduler's address on the website
import { deleteFile } from "./fileStorageService";
import { getTeamMembers } from "./teamMemberService";

const JOBS_KEY = "editJobs";

// ---------- Small helpers ----------

function saveJobs(jobs) {
  return writeList(JOBS_KEY, jobs);
}

function makeToken() {
  // 24 random characters, made with the browser's secure random generator
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
}

// The full web address the editor opens
export function getEditorLink(token) {
  return pageLink(`/edit/${token}`);
}

// ---------- Editors ----------
// Editors are TEAM members with the role "Editor". The admin adds them (with their
// own login) on the Team tab.

// Get all editors, sorted by name
export async function getEditors() {
  const team = await getTeamMembers();
  return team.filter((member) => member.role === "editor");
}

export async function getEditorById(id) {
  const team = await getTeamMembers();
  return team.find((member) => member.id === Number(id));
}

// ---------- Edit jobs ----------

export async function getJobs() {
  return readList(JOBS_KEY);
}

// Find a job from the code in the editor's link.
// Needs the editor it was sent to (or the admin) to be logged in; otherwise undefined.
export async function getJobByToken(token) {
  try {
    return await openLink("edit", token);
  } catch {
    return undefined; // not logged in, or not this editor's work
  }
}

// How many jobs each editor is working on right now, e.g. { 1702: 2, 1703: 0 }
// (completed jobs, approved by the client, are not counted)
export async function countJobsPerEditor() {
  const jobs = await getJobs();
  const counts = {};
  for (const job of jobs) {
    if (isVideoApproved(job)) continue; // skip work the client already approved (editing is done)
    counts[job.editorId] = (counts[job.editorId] || 0) + 1;
  }
  return counts;
}

// true if the editor has any job at all, even completed ones
// (used to stop an editor from being deleted)
export async function editorHasJobs(editorId) {
  const jobs = await getJobs();
  return jobs.some((job) => job.editorId === Number(editorId));
}

// The editor with the fewest jobs (used to pre-select an editor automatically).
// Returns undefined if there are no editors.
export async function getSuggestedEditor() {
  const editors = await getEditors();
  const counts = await countJobsPerEditor();

  let best;
  for (const editor of editors) {
    const count = counts[editor.id] || 0;
    if (!best || count < (counts[best.id] || 0)) best = editor;
  }
  return best;
}

// Send a team's raw data to an editor.
// If this raw data was already sent before (e.g. a re-edit after the client
// asked for changes or rejected the video), the same job is used again:
// it gets the chosen editor and goes back to "Sent to Editor" (the link stays the same).
export async function sendToEditor(team, editorId) {
  const jobs = await getJobs();
  const existing = jobs.find((job) => job.teamId === team.id);

  if (existing) {
    existing.editorId = Number(editorId);
    existing.status = "Sent to Editor";
    existing.sentAt = new Date().toISOString();
    await saveJobs(jobs);
    return existing;
  }

  const newJob = {
    id: Date.now(),
    teamId: team.id,
    planId: team.planId,
    clientId: team.clientId,
    editorId: Number(editorId),
    token: makeToken(),
    status: "Sent to Editor",
    sentAt: new Date().toISOString(),
  };
  jobs.push(newJob);
  await saveJobs(jobs);
  return newJob;
}

// Delete every job of one client, and their edited video files
// (used when a client is deleted)
export async function deleteJobsByClient(clientId) {
  const jobs = await getJobs();
  for (const job of jobs) {
    if (job.clientId === Number(clientId) && job.editedVideo && job.editedVideo.fileId) {
      await deleteFile(job.editedVideo.fileId);
    }
  }
  await saveJobs(jobs.filter((job) => job.clientId !== Number(clientId)));
}

// A WhatsApp link that sends the editor the raw data.
//   - raw data is a link   → the message contains that link
//   - raw data is a file   → the message has its name (they download it after logging in)
//   - reEditNote (optional) → for a re-edit: what the client said about the last version
// It has ONLY the login link (no direct link to the job): the editor must log in, then
// open their Editors tab (the same as the shooter's message).
//   joinCode (optional) → the business join code, for an editor who has no account yet.
//                         It is written IN THE MESSAGE (the editor types it on Create
//                         Account): the link does not fill it in.
// eslint-disable-next-line no-unused-vars
export function getEditorWhatsAppLink(editor, clientName, rawData, token, reEditNote = "", joinCode = "") {
  // ONE link: Create Account as an Editor, with the role, name and phone already filled in
  // (NOT the join code: it is in the message, the editor types it). After creating the
  // account and logging in, the editor lands on the
  // EDITOR'S TAB (/editors), where this job is waiting with its raw data.
  // (That page also has "Already have an account? Log in", which goes to the same tab.)
  // An editor the admin already added gets that same account (see claim_added_member in
  // public/api/lib/auth.php), so the job is never lost on a second account.
  const params = new URLSearchParams({ role: "editor", next: "/editors" });
  if (editor.name) params.set("name", editor.name);
  if (editor.phone) params.set("phone", editor.phone);
  const link = joinCode
    ? pageLink(`/create-account?${params.toString()}`)
    : pageLink("/login?role=editor&next=/editors");

  let message = `Hello ${editor.name}, please edit the shoot video for ${clientName}.\n`;
  if (reEditNote !== "") {
    message += `\nClient feedback:\n${reEditNote}\n`;
  }
  message += `\nCreate your editor account (or log in) here. Your work and the raw data open on your Editor's tab:\n${link}`;
  if (joinCode) {
    message += `\n\nJoin code (type it on the Create Account page): ${joinCode}`;
  }
  return `https://wa.me/91${editor.phone}?text=${encodeURIComponent(message)}`;
}

// ---------- Step 8: edited video ----------

// Helper: change one job (found by its editor token) and save
async function updateJobByToken(token, changes) {
  const jobs = await getJobs();
  await saveJobs(jobs.map((job) => (job.token === token ? { ...job, ...changes } : job)));
}

// The editor clicked "Work Completed"
export async function markWorkCompleted(token) {
  await updateJobByToken(token, {
    status: "Work Completed",
    completedAt: new Date().toISOString(),
  });
}

// The editor sent the edited video (a link or a file)
export async function saveEditedVideo(token, editedVideo) {
  await updateJobByToken(token, {
    status: "Edited Video Received",
    editedVideo: editedVideo,
    editedAt: new Date().toISOString(),
  });
}

// The editor CHANGES the edited video after sending it (e.g. they sent the wrong one).
// Allowed until the client answers (see canChangeEditedVideo). The status stays the same,
// so if it was already sent to the client, the client's link shows the new version.
// If a new file replaces the old one, the old file is deleted.
export async function updateEditedVideo(token, newEditedVideo) {
  const job = await getJobByToken(token);
  const old = job && job.editedVideo;
  await updateJobByToken(token, { editedVideo: newEditedVideo, editedAt: new Date().toISOString() });
  if (old && old.type === "file" && old.fileId !== newEditedVideo.fileId) {
    await deleteFile(old.fileId);
  }
}

// ---------- The editor's own tab (Editors tab, logged in) ----------
// One click there: "Editing Completed" with the edited video (file or link).
// (Uses the job itself, not the editor link, so the tab keeps showing all their work.)
export async function completeEditing(job, editedVideo) {
  const jobs = await getJobs();
  const now = new Date().toISOString();
  await saveJobs(
    jobs.map((j) =>
      j.id === job.id
        ? { ...j, status: "Edited Video Received", completedAt: now, editedVideo: editedVideo, editedAt: now }
        : j
    )
  );  // A re-edit replaces the last version: delete its old file
  const old = job.editedVideo;
  if (old && old.type === "file" && old.fileId !== editedVideo.fileId) {
    await deleteFile(old.fileId);
  }
}

// The editor clicked "Raw Data Received" on a job whose raw data isn't in Django
// (the admin sees it on the Editors tab)
export async function markJobRawReceived(job) {
  const jobs = await getJobs();
  await saveJobs(jobs.map((j) => (j.id === job.id ? { ...j, rawReceivedAt: new Date().toISOString() } : j)));
}

// The editor changes the edited video they sent, from their tab (until the client answers)
export async function changeEditedVideo(job, newEditedVideo) {
  const jobs = await getJobs();
  await saveJobs(
    jobs.map((j) => (j.id === job.id ? { ...j, editedVideo: newEditedVideo, editedAt: new Date().toISOString() } : j))
  );
  const old = job.editedVideo;
  if (old && old.type === "file" && old.fileId !== newEditedVideo.fileId) {
    await deleteFile(old.fileId);
  }
}

// true while the editor may still change the edited video: sent, but the client
// hasn't answered yet
export function canChangeEditedVideo(job) {
  return job.status === "Edited Video Received" || job.status === "Sent to Client";
}

// The full web address the CLIENT opens to see the edited video
export function getVideoLink(clientToken) {
  return pageLink(`/video/${clientToken}`);
}

// Find a job from the code in the client's video link.
// Needs the client it is for (or the admin) to be logged in: otherwise it throws
// (error.status 401: not logged in, 403: logged in as someone else).
export async function getJobByClientToken(clientToken) {
  return openLink("video", clientToken);
}

// Admin: send the edited video to the client.
// Creates the client's link (only the first time) and returns the updated job.
export async function sendVideoToClient(jobId) {
  const jobs = await getJobs();
  let sentJob;

  const updated = jobs.map((job) => {
    if (job.id !== Number(jobId)) return job;
    sentJob = {
      ...job,
      status: "Sent to Client",
      clientToken: job.clientToken || makeToken(),
      sentToClientAt: new Date().toISOString(),
    };
    return sentJob;
  });

  await saveJobs(updated);
  return sentJob;
}

// A WhatsApp link that sends the client their edited video link
export function getClientVideoWhatsAppLink(client, clientToken) {
  // The link opens Create Account (with "Log in" at the top) for a client who isn't logged
  // in; after creating the account or logging in, the video opens.
  const message =
    `Hello ${client.businessName}, your edited video is ready.\n\n` +
    `Watch it here (log in, or create your account the first time):\n${getVideoLink(clientToken)}`;
  return `https://wa.me/91${client.phone}?text=${encodeURIComponent(message)}`;
}

// ---------- Step 9: client reviews the edited video ----------

// true once the editor has sent the edited video for the current round
// (used by the editor's pages to show "sent" instead of the buttons)
export function isEditedVideoSent(job) {
  return [
    "Edited Video Received",
    "Sent to Client",
    "Video Approved",
    "Posted on Social Media",
    "Video Changes Requested",
    "Video Rejected",
  ].includes(job.status);
}

// Save the client's answer.
//   decision → "Video Approved", "Video Changes Requested" or "Video Rejected"
//   comment  → the changes the client wants (empty for Approve / Reject)
export async function saveVideoReview(clientToken, decision, comment = "") {
  const jobs = await getJobs();
  const updated = jobs.map((job) => {
    if (job.clientToken !== clientToken) return job;
    return {
      ...job,
      status: decision,
      videoReviews: [
        ...(job.videoReviews || []),
        { decision: decision, comment: comment, date: new Date().toISOString() },
      ],
    };
  });
  await saveJobs(updated);
}

// The client's most recent change request ("" if there isn't one)
export function getLatestVideoChanges(job) {
  const reviews = job.videoReviews || [];
  const changes = reviews.filter((r) => r.decision === "Video Changes Requested");
  return changes.length > 0 ? changes[changes.length - 1].comment : "";
}

// The client's most recent answer on the video (or undefined if there is none)
export function getLatestVideoReview(job) {
  const reviews = job.videoReviews || [];
  return reviews[reviews.length - 1];
}

// true if the client asked for changes or rejected the video,
// so the job must go back to Step 7 (assign an editor again)
export function needsReEdit(job) {
  return job.status === "Video Changes Requested" || job.status === "Video Rejected";
}

// The note for the editor when a job is sent again (re-edit), based on the
// client's last answer. Returns "" for a first-time job.
export function getReEditNote(job) {
  const review = getLatestVideoReview(job);
  if (!review) return "";
  if (review.decision === "Video Changes Requested") {
    return `The client asked for these changes: "${review.comment}"`;
  }
  if (review.decision === "Video Rejected") {
    return "The client rejected the last version. Please make a new edit.";
  }
  return "";
}

// true if the client approved the video (also after it was posted on social media)
export function isVideoApproved(job) {
  return job.status === "Video Approved" || job.status === "Posted on Social Media";
}

// ---------- Step 10: post the approved video on social media ----------

// The platforms the admin can tick on the Social Media page. Edit this list to change them.
export const SOCIAL_PLATFORMS = ["Instagram", "Facebook", "YouTube", "LinkedIn", "X (Twitter)", "Other"];

// true when the work is COMPLETED: approved by the client AND posted on social media
export function isWorkCompleted(job) {
  return job.status === "Posted on Social Media";
}

// The admin posted the approved video on social media.
//   posts → [{ platform: "Instagram", link: "https://..." }, ...]  (link can be "")
// The admin gives an approved video to a SOCIAL MEDIA team member to post.
// That person then sees it on their Social Media tab. (userId "" = nobody: the admin posts it)
export async function assignSocialPerson(jobId, userId) {
  const jobs = await getJobs();
  await saveJobs(
    jobs.map((job) => (job.id === Number(jobId) ? { ...job, socialUserId: userId ? Number(userId) : null } : job))
  );
}

export async function markPostedOnSocialMedia(jobId, posts) {
  const jobs = await getJobs();
  const updated = jobs.map((job) =>
    job.id === Number(jobId)
      ? { ...job, status: "Posted on Social Media", socialPosts: posts, postedAt: new Date().toISOString() }
      : job
  );
  await saveJobs(updated);
}

// The admin also posted an already-posted video on more platforms.
// The new posts are added to the list (a platform already in the list is skipped).
// The work stays completed, with its first posting date.
//   newPosts → [{ platform: "YouTube", link: "https://..." }, ...]
export async function addSocialPosts(jobId, newPosts) {
  const jobs = await getJobs();
  const updated = jobs.map((job) => {
    if (job.id !== Number(jobId)) return job;
    const existing = job.socialPosts || [];
    const added = newPosts.filter((post) => !existing.some((old) => old.platform === post.platform));
    return { ...job, socialPosts: [...existing, ...added] };
  });
  await saveJobs(updated);
}

// Change the link of one platform of a posted video (e.g. a wrong link was pasted)
export async function updateSocialPostLink(jobId, platform, link) {
  const jobs = await getJobs();
  const updated = jobs.map((job) =>
    job.id === Number(jobId)
      ? {
          ...job,
          socialPosts: (job.socialPosts || []).map((post) =>
            post.platform === platform ? { ...post, link: link } : post
          ),
        }
      : job
  );
  await saveJobs(updated);
}

// Remove one platform from a posted video (e.g. it was ticked by mistake).
// At least one platform always stays (the page doesn't offer Remove for the last one).
export async function removeSocialPost(jobId, platform) {
  const jobs = await getJobs();
  const updated = jobs.map((job) =>
    job.id === Number(jobId)
      ? { ...job, socialPosts: (job.socialPosts || []).filter((post) => post.platform !== platform) }
      : job
  );
  await saveJobs(updated);
}
