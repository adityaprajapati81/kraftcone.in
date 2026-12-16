// STEP 7 (admin side): Editors.
//
// Top part — "Raw data for editing":
//   Every client whose raw data has arrived (Step 5), NEWEST FIRST.
//   Rows that NEED A RE-EDIT (the client asked for changes or rejected the
//   final video in Step 9) are shown first, marked "Needs re-edit".
//   The raw data (link or file) is picked up automatically from the shoot team.
//   Shoot data the CLIENT sent from "My Projects" also shows up here ("Sent by the
//   client"). It stays saved in the Django backend until it's sent to an editor.
//   An editor is pre-selected automatically; the admin can pick another one.
//   "Send to Editor" saves it and opens WhatsApp with the message for the editor
//   (for a re-edit, the message includes what the client said).
//
// Bottom part — "Editors":
//   The editors of the team, with their jobs in progress. The admin adds, edits and
//   deletes editors right here (components/EditorManager.jsx; each one gets their own
//   login). They also show on the Team tab.
//
// An EDITOR (logged in) sees this tab too, but only the raw data sent to them (from the
// Django backend), with a "Raw Data Received" button that the admin sees here. Then they
// upload the EDITED video (a file or a link, saved in Django) and click "Edit Done":
// the admin sees "Edit completed" here, with the edited video (+ a notification).
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import SentMaterial from "../components/SentMaterial";
import VideoCount from "../components/VideoCount";
import EditorJobDetails from "../components/EditorJobDetails";
import EditorManager from "../components/EditorManager";
import { getClients, updateClient } from "../services/clientService";
import { getTeams, applyClientShootData } from "../services/teamService";
import { getPlans } from "../services/planService";
import { getBookings } from "../services/scheduleService";
import { getShootData, markSentToEditor } from "../services/shootDataService";
import {
  getEditors,
  getJobs,
  countJobsPerEditor,
  getSuggestedEditor,
  sendToEditor,
  getEditorLink,
  getEditorWhatsAppLink,
  needsReEdit,
  isVideoApproved,
  isEditedVideoSent,
  getReEditNote,
  markWorkCompleted,
} from "../services/editorService";
import { addNotification } from "../services/notificationService";
import { getMyRole, getLoggedInAccount } from "../services/authService";
import { getJoinCode } from "../services/teamMemberService";

function EditorsPage() {
  // An editor only sees their own work
  if (getMyRole() !== "admin") return <MyEditingWork />;
  return <AdminEditorsPage />;
}

// ===== What an EDITOR sees =====
// One card for every job the admin sent to this editor (the same card as their job page,
// /edit/<code>): the client, the shoot date, the plan and the RAW DATA, then
//   "Work Completed" → "Send Edited File or Link" (/edit/<code>/upload).
// Jobs the client already approved move to Past Work (below).

// "14/12/2026, 3:45 pm"
function formatDateTime(iso) {
  return iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }) : "-";
}

// The RAW DATA of one job: { material, from, at } or null.
// First the shoot's own copy (team.rawData, sent by the shoot team or the client).
// If it's missing there, the raw data saved in Django for this job (same team or plan).
function findRawData(job, team, shootData) {
  if (team && team.rawData) {
    return {
      material: team.rawData,
      from: team.rawDataFrom === "client" ? "the client" : "the shoot team",
      at: team.rawDataChangedAt || team.rawDataAt || "",
    };
  }
  const item =
    shootData.find((i) => i.teamId && i.teamId === job.teamId) ||
    shootData.find((i) => i.planId === job.planId);
  if (item && item.shootData) {
    return {
      material: item.shootData,
      from: item.source === "shooter" ? "the shoot team" : "the client",
      at: item.shootDataChangedAt || item.shootDataAt || "",
    };
  }
  return null;
}

function MyEditingWork() {
  const navigate = useNavigate();
  const [cards, setCards] = useState(null); // [{ job, client, plan, booking, team }]
  const [savingToken, setSavingToken] = useState(null);
  const [version, setVersion] = useState(0); // goes up on every load: Past Work reloads too
  const me = getLoggedInAccount()?.user || {};

  useEffect(() => {
    load();
  }, []);

  async function load() {
    // The server only gives an editor their own jobs (and their clients, plans, shoots)
    const [jobs, clients, plans, bookings, teams, shootData] = await Promise.all([
      getJobs().catch(() => []),
      getClients().catch(() => []),
      getPlans().catch(() => []),
      getBookings().catch(() => []),
      getTeams().catch(() => []),
      getShootData().catch(() => []), // raw data saved in Django (only this editor's)
    ]);
    const myId = Number(me.id);
    setCards(
      jobs
        .filter((job) => job.editorId === myId && !isVideoApproved(job))
        .sort((a, b) => (b.sentAt || "").localeCompare(a.sentAt || ""))
        .map((job) => {
          const team = teams.find((t) => t.id === job.teamId);
          return {
            job,
            client: clients.find((c) => c.id === job.clientId),
            plan: plans.find((p) => p.id === job.planId),
            booking: bookings.find((b) => b.planId === job.planId),
            team,
            raw: findRawData(job, team, shootData),
          };
        })
    );
    setVersion((v) => v + 1);
  }

  // "Work Completed" (the same as on the job page)
  async function handleWorkCompleted({ job, client }) {
    const ok = window.confirm("Is the editing completed?");
    if (!ok) return;
    setSavingToken(job.token);
    try {
      await markWorkCompleted(job.token);
      if (client) await updateClient(client.id, { status: "Editing Completed" });
      await addNotification(
        `${me.name || "The editor"} completed the editing for ${client ? client.businessName : "a client"}.`,
        "/videos"
      );
    } catch {
      setSavingToken(null); // it didn't work (the message was already shown): try again
      return;
    }
    setSavingToken(null);
    navigate(`/edit/${job.token}/upload`); // "Send Edited File or Link"
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Editing Work</h2>
        <p className="text-gray-500">Hello {me.name}! The videos the admin sent you to edit.</p>
      </div>

      {!cards && <p className="text-gray-500">Loading...</p>}

      {cards && cards.length === 0 && (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          No work yet. When the admin sends you a shoot's raw data, it will show up here.
        </div>
      )}

      <div className="space-y-6">
        {(cards || []).map((card) => {
          const { job, client, plan, booking, raw } = card;
          return (
            <div key={job.id} className="bg-white rounded-lg shadow p-8 max-w-3xl">
              {/* The same card as the job page (/edit/<code>): shoot date, plan, raw data */}
              <EditorJobDetails
                editorName={me.name}
                client={client}
                booking={booking}
                plan={plan}
                job={job}
                rawData={raw ? raw.material : null}
              />

              <hr className="mb-6 border-gray-200" />

              {/* Still editing */}
              {job.status === "Sent to Editor" && (
                <button
                  onClick={() => handleWorkCompleted(card)}
                  disabled={savingToken === job.token}
                  className="w-full px-5 py-3 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {savingToken === job.token ? "Saving..." : "Work Completed"}
                </button>
              )}

              {/* Editing done, edited video not sent yet */}
              {job.status === "Work Completed" && (
                <div>
                  <p className="text-gray-700 mb-3">✓ Work completed. Now send the edited video.</p>
                  <Link
                    to={`/edit/${job.token}/upload`}
                    className="block text-center w-full px-5 py-3 rounded bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Send Edited File or Link →
                  </Link>
                </div>
              )}

              {/* Edited video already sent */}
              {isEditedVideoSent(job) && (
                <div className="bg-green-50 text-green-800 rounded p-4">
                  ✓ Edited video sent to the admin{job.editedAt ? ` on ${formatDateTime(job.editedAt)}` : ""}. Thank you!
                  <Link to={`/edit/${job.token}/upload`} className="block mt-2 text-sm text-blue-600 hover:underline">
                    See or edit what you sent →
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PastWork key={version} />
    </div>
  );
}

// ===== The editor's PAST WORK =====
// Every job sent to this editor where the edited video was already sent, newest first.
// (The server only gives an editor their own jobs.) Each row shows the client, when the
// work was sent to them, when they sent the edited video, what they sent, and where the
// video is now (with the admin, with the client, approved, posted...).

// Where the video is now, in the editor's words: [label, colour]
const PAST_WORK_STATUS = {
  "Edited Video Received": ["Sent to admin", "bg-blue-100 text-blue-700"],
  "Sent to Client": ["With the client", "bg-indigo-100 text-indigo-700"],
  "Video Approved": ["Approved by client", "bg-green-100 text-green-700"],
  "Posted on Social Media": ["Posted on social media", "bg-pink-100 text-pink-700"],
  "Video Changes Requested": ["Client asked for changes", "bg-orange-100 text-orange-700"],
  "Video Rejected": ["Rejected by client", "bg-red-100 text-red-700"],
};

function PastWork() {
  const [jobs, setJobs] = useState(null);
  const [clients, setClients] = useState([]);

  useEffect(() => {
    async function load() {
      const [myJobs, myClients] = await Promise.all([
        getJobs().catch(() => []),
        getClients().catch(() => []),
      ]);
      setClients(myClients);
      setJobs(
        myJobs
          .filter(isEditedVideoSent)
          .sort((a, b) => (b.editedAt || b.sentAt || "").localeCompare(a.editedAt || a.sentAt || ""))
      );
    }
    load();
  }, []);

  const clientName = (id) => clients.find((c) => c.id === id)?.businessName || "Client";
  const approved = (jobs || []).filter(isVideoApproved).length;

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
        <div>
          <h3 className="text-xl font-bold text-gray-800">Past Work</h3>
          <p className="text-sm text-gray-500">The videos you have edited and sent, newest first.</p>
        </div>
        {jobs && jobs.length > 0 && (
          <p className="text-sm text-gray-600">
            {jobs.length} {jobs.length === 1 ? "video" : "videos"} edited · {approved} approved by the client
          </p>
        )}
      </div>

      {!jobs && <p className="text-gray-500">Loading...</p>}

      {jobs && jobs.length === 0 && (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          No past work yet. Videos you finish and send will show up here.
        </div>
      )}

      {jobs && jobs.length > 0 && (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-sm text-gray-600">
              <tr>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Sent to you</th>
                <th className="px-4 py-3">You sent the video</th>
                <th className="px-4 py-3">What you sent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const [label, color] = PAST_WORK_STATUS[job.status] || [job.status, "bg-gray-100 text-gray-600"];
                return (
                  <tr key={job.id} className="border-t border-gray-100 align-top hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">{clientName(job.clientId)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDateTime(job.sentAt)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDateTime(job.editedAt || job.completedAt)}</td>
                    <td className="px-4 py-3 text-sm max-w-xs">
                      {job.editedVideo ? <SentMaterial material={job.editedVideo} /> : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs whitespace-nowrap ${color}`}>{label}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                      <Link to={`/edit/${job.token}`} className="text-blue-600 hover:underline">
                        Open
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ===== What the ADMIN sees =====
function AdminEditorsPage() {
  const [rows, setRows] = useState([]); // one row per client with raw data
  const [editors, setEditors] = useState([]);
  const [jobCounts, setJobCounts] = useState({}); // { editorId: number of jobs in progress }
  const [selected, setSelected] = useState({}); // { teamId: editorId picked in the dropdown }

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const clients = await getClients();
    const teams = await getTeams();
    const jobs = await getJobs();
    const allEditors = await getEditors();
    const suggested = await getSuggestedEditor();
    const shootData = await getShootData().catch(() => []); // sent by clients (Django)

    // Teams that have sent their raw data, newest first
    const received = teams
      .filter((team) => team.status === "Raw Data Received")
      .sort((a, b) => b.rawDataAt.localeCompare(a.rawDataAt));

    const newRows = received
      .map((team) => ({
        team: team,
        client: clients.find((c) => c.id === team.clientId),
        job: jobs.find((job) => job.teamId === team.id),
        // the raw data saved in Django (sent by the shooter, or the client's shoot data)
        shootItem:
          team.rawData && team.rawData.shootDataId
            ? shootData.find((item) => item.id === team.rawData.shootDataId)
            : team.rawDataFrom === "client"
              ? shootData.find((item) => item.source !== "shooter" && item.planId === team.planId)
              : undefined,
      }))
      .filter((row) => row.client); // skip rows whose client was deleted

    // Shoot data sent by the CLIENT, for shoots with no raw data from a shooter yet.
    // The row's id is "c5" (shoot data 5) until it gets a team when it's sent.
    for (const item of shootData) {
      if (item.source === "shooter") continue; // the shooter's data: shown with its team above
      if (item.editorAssignedAt) continue; // already sent: its team shows it now
      if (received.some((team) => team.planId === item.planId)) continue;
      const client = clients.find((c) => c.id === item.clientId);
      if (!client) continue;
      newRows.push({
        shootItem: item,
        team: { id: `c${item.id}`, rawData: item.shootData, rawDataAt: item.shootDataAt || "", rawDataFrom: "client" },
        client: client,
        job: undefined,
      });
    }
    // Newest first (by when the data arrived)
    newRows.sort((a, b) => (b.team.rawDataAt || "").localeCompare(a.team.rawDataAt || ""));

    // Rows that need a re-edit go to the top
    newRows.sort((a, b) => {
      const aNeeds = a.job && needsReEdit(a.job) ? 0 : 1;
      const bNeeds = b.job && needsReEdit(b.job) ? 0 : 1;
      return aNeeds - bNeeds;
    });

    // Pre-select the editor in each dropdown:
    //   already sent → the editor it was sent to
    //   not sent yet → the suggested editor (fewest jobs in progress)
    const preselected = {};
    for (const row of newRows) {
      if (row.job) preselected[row.team.id] = String(row.job.editorId);
      else if (suggested) preselected[row.team.id] = String(suggested.id);
      else preselected[row.team.id] = "";
    }

    setRows(newRows);
    setEditors(allEditors);
    setJobCounts(await countJobsPerEditor());
    setSelected(preselected);
  }

  function getEditor(editorId) {
    return editors.find((e) => e.id === Number(editorId));
  }

  // The "Send" button is shown when:
  //   - the raw data hasn't been sent to an editor yet
  //   - it was sent but the editor hasn't started (to resend or pick another editor)
  //   - the client asked for changes or rejected the video (re-edit)
  function canSend(job) {
    return !job || job.status === "Sent to Editor" || needsReEdit(job);
  }

  // ----- Sending raw data to an editor -----

  async function handleSend(row) {
    const editor = getEditor(selected[row.team.id]);
    if (!editor) {
      alert("Please add an editor first: \"+ Add editor\" below.");
      return;
    }

    const isReEdit = row.job && needsReEdit(row.job);
    const reEditNote = isReEdit ? getReEditNote(row.job) : "";

    // Open the WhatsApp tab NOW (still part of the click), so the browser doesn't block it;
    // its address is filled in below, once everything is saved
    const whatsAppTab = window.open("", "_blank");

    // 1. The editing job FIRST (PHP): this is what puts the work on the editor's Editors tab.
    //    Shoot data sent by the client with no team yet gets its team first.
    let team = row.team;
    let job;
    try {
      if (typeof team.id === "string" && row.shootItem) team = await applyClientShootData(row.shootItem);
      job = await sendToEditor(team, editor.id);
    } catch {
      if (whatsAppTab) whatsAppTab.close();
      return; // the message was already shown; nothing was sent
    }

    // 2. Tell Django it went to this editor (so they can open and download it there).
    //    If Django isn't running right now, the work is still sent: the editor's tab also
    //    finds Django's raw data through this job.
    if (row.shootItem) {
      await markSentToEditor(row.shootItem.id, editor.id).catch(() => {});
    }

    // The business join code, for an editor who has no account yet (in the WhatsApp message)
    const joinCode = await getJoinCode().catch(() => "");
    await updateClient(row.client.id, { status: isReEdit ? "Re-editing" : "Editor Assigned" }).catch(() => {});
    await addNotification(
      isReEdit
        ? `Re-edit of ${row.client.businessName} sent to editor ${editor.name}.`
        : `Raw data of ${row.client.businessName} sent to editor ${editor.name}.`,
      "/editors"
    ).catch(() => {});

    // WhatsApp with the message ready for the editor
    const link = getEditorWhatsAppLink(editor, row.client.businessName, row.team.rawData, job.token, reEditNote, joinCode);
    if (whatsAppTab) whatsAppTab.location.href = link;
    else window.location.href = link; // pop-ups blocked: open it here

    loadData();
  }

  // Dropdown options: "Name (1 job)", "Name (2 jobs)"
  const editorOptions = editors.map((editor) => {
    const count = jobCounts[editor.id] || 0;
    return (
      <option key={editor.id} value={editor.id}>
        {editor.name} ({count} {count === 1 ? "job" : "jobs"})
      </option>
    );
  });

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Editors</h2>
        <p className="text-gray-500">
          Step 7: Send the raw shoot data to an editor.
        </p>
      </div>

      {/* ========== Raw data for editing ========== */}
      <h3 className="font-semibold text-gray-700 mb-2">Raw data for editing</h3>
      <div className="bg-white rounded-lg shadow overflow-x-auto mb-10">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Raw Data</th>
              <th className="px-4 py-3">Editor</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { team, client, job, shootItem } = row;
              const sentEditor = job ? getEditor(job.editorId) : null;
              const reEdit = job && needsReEdit(job);

              return (
                <tr
                  key={team.id}
                  className={
                    "border-t border-gray-100 align-top " +
                    (reEdit ? "bg-orange-50" : "hover:bg-gray-50")
                  }
                >
                  {/* Client + when the raw data arrived */}
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800 whitespace-nowrap">
                      {client.businessName}
                    </div>
                    <div className="text-xs text-gray-500">
                      Received {team.rawDataAt ? new Date(team.rawDataAt).toLocaleString("en-IN") : ""}
                    </div>
                    {team.rawDataFrom === "client" && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-800">
                        Sent by the client
                      </span>
                    )}

                    {/* Re-edit: what the client said about the last version */}
                    {reEdit && (
                      <div className="mt-2 text-sm text-orange-800 max-w-xs">
                        <span className="px-2 py-0.5 rounded-full text-xs bg-orange-200">
                          Needs re-edit
                        </span>
                        <div className="mt-1 whitespace-pre-line">{getReEditNote(job)}</div>
                      </div>
                    )}
                  </td>

                  {/* Raw data (fetched automatically from Step 5) */}
                  <td className="px-4 py-3 text-sm max-w-xs">
                    <VideoCount rawData={team.rawData} />
                    <SentMaterial material={team.rawData} />
                  </td>

                  {/* Editor dropdown (pre-selected automatically) */}
                  <td className="px-4 py-3 text-sm">
                    {editors.length === 0 ? (
                      <span className="text-gray-500">Add an editor below ("+ Add editor")</span>
                    ) : canSend(job) ? (
                      <select
                        value={selected[team.id] || ""}
                        onChange={(e) => setSelected({ ...selected, [team.id]: e.target.value })}
                        className="border border-gray-300 rounded px-2 py-1 bg-white"
                      >
                        {editorOptions}
                      </select>
                    ) : (
                      <span className="text-gray-800">{sentEditor ? sentEditor.name : "-"}</span>
                    )}

                    {sentEditor && !reEdit && (
                      <div className="text-xs text-green-700 mt-1">
                        ✓ Sent to {sentEditor.name} on{" "}
                        {new Date(job.sentAt).toLocaleDateString("en-IN")}
                      </div>
                    )}
                    {/* The editor clicked "Raw Data Received" (client's shoot data, Django) */}
                    {shootItem && shootItem.editorAssignedAt && (
                      shootItem.editorReceivedAt ? (
                        <div className="text-xs text-green-700 font-medium mt-1">
                          ✓ Editor received the raw data {new Date(shootItem.editorReceivedAt).toLocaleString("en-IN")}
                        </div>
                      ) : (
                        <div className="text-xs text-orange-600 mt-1">Waiting for the editor to confirm they received it</div>
                      )
                    )}
                    {/* The editor clicked "Raw Data Received" (a job whose raw data isn't in Django) */}
                    {!(shootItem && shootItem.editorAssignedAt) && job && job.rawReceivedAt && (
                      <div className="text-xs text-green-700 font-medium mt-1">
                        ✓ Editor received the raw data {new Date(job.rawReceivedAt).toLocaleString("en-IN")}
                      </div>
                    )}
                    {/* The editor clicked "Edit Done" (edited video saved in Django) */}
                    {shootItem && shootItem.editDoneAt && shootItem.editedVideo && (
                      <div className="mt-2 p-2 rounded bg-blue-50 text-xs max-w-xs">
                        <div className="text-blue-800 font-semibold mb-1">
                          ✓ Edit completed {new Date(shootItem.editDoneAt).toLocaleString("en-IN")}
                        </div>
                        <SentMaterial material={shootItem.editedVideo} />
                      </div>
                    )}
                    {job && !canSend(job) && (
                      <Link to="/videos" className="block text-xs text-blue-600 hover:underline mt-1">
                        {isVideoApproved(job) ? "✓ Approved by client" : job.status} → see Edited Videos
                      </Link>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1">
                      {canSend(job) && (
                        <button
                          onClick={() => handleSend(row)}
                          className={
                            "px-3 py-1 rounded text-white " +
                            (reEdit ? "bg-orange-500 hover:bg-orange-600" : "bg-blue-600 hover:bg-blue-700")
                          }
                        >
                          {!job ? "Send to Editor" : reEdit ? "Send for Re-edit" : "Send Again"}
                        </button>
                      )}
                      {job && (
                        <a
                          href={getEditorLink(job.token)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-gray-600 hover:underline"
                        >
                          Open editor page
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {rows.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            No raw data yet. It will show up here when a shooter sends it from the{" "}
            <Link to="/shoot-team" className="text-blue-600 hover:underline">
              Shoot Team
            </Link>{" "}
            link.
          </p>
        )}
      </div>

      {/* ========== Editors: add, edit and delete them ========== */}
      <EditorManager editors={editors} jobCounts={jobCounts} onChanged={loadData} />
    </div>
  );
}

export default EditorsPage;
