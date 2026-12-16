// STEP 8 + 9 (admin side): Edited Videos.
//
// Shows every editing job (newest first):
//   Edited Video column    → what the editor sent (or that they're still working)
//   Client Reaction column → what the client did with it
//
// Actions:
//   "Edited Video Received"   → "Send to Client" (opens WhatsApp to the client)
//   "Sent to Client"          → waiting for the client (send again / copy / open link)
//   "Video Changes Requested" → goes back to Step 7: re-assign an editor on the Editors page
//   "Video Rejected"          → goes back to Step 7: re-assign an editor on the Editors page
//   "Video Approved"          → next: post it on the Social Media page (Step 10)
//   "Posted on Social Media"  → the work is COMPLETED (shown on the Dashboard)
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import SentMaterial from "../components/SentMaterial";
import { getClients, updateClient } from "../services/clientService";
import {
  getJobs,
  getEditors,
  sendVideoToClient,
  getVideoLink,
  getClientVideoWhatsAppLink,
  getLatestVideoChanges,
} from "../services/editorService";
import { addNotification } from "../services/notificationService";

function VideosPage() {
  const [rows, setRows] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const jobs = await getJobs();
    const clients = await getClients();
    const editors = await getEditors();

    const newRows = jobs
      .map((job) => ({
        job: job,
        client: clients.find((c) => c.id === job.clientId),
        editor: editors.find((e) => e.id === job.editorId),
      }))
      .filter((row) => row.client) // skip rows whose client was deleted
      .sort((a, b) => b.job.sentAt.localeCompare(a.job.sentAt)); // newest first

    setRows(newRows);
  }

  // Send the edited video to the client
  async function handleSendToClient(row) {
    const sentJob = await sendVideoToClient(row.job.id);
    await updateClient(row.client.id, { status: "Video Sent to Client" });
    await addNotification(`Edited video sent to ${row.client.businessName}.`, "/videos");

    // Open WhatsApp with the message ready for the client
    window.open(getClientVideoWhatsAppLink(row.client, sentJob.clientToken), "_blank");

    loadData();
  }

  async function handleCopyLink(job) {
    const link = getVideoLink(job.clientToken);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(job.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("Copy this video link:", link);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Edited Videos</h2>
        <p className="text-gray-500">
          Edited videos from the editors, and what the client said about them.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Editor</th>
              <th className="px-4 py-3">Edited Video</th>
              <th className="px-4 py-3 whitespace-nowrap">Client Reaction</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { job, client, editor } = row;

              return (
                <tr key={job.id} className="border-t border-gray-100 hover:bg-gray-50 align-top">
                  {/* Client */}
                  <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                    {client.businessName}
                  </td>

                  {/* Editor */}
                  <td className="px-4 py-3 text-sm">
                    {editor ? editor.name : "-"}
                    {editor && <div className="text-gray-500">{editor.phone}</div>}
                  </td>

                  {/* Edited video */}
                  <td className="px-4 py-3 text-sm max-w-xs">
                    {job.status === "Sent to Editor" && (
                      <span className="text-gray-500">Editor is working on it...</span>
                    )}

                    {job.status === "Work Completed" && (
                      <span className="text-blue-700">Work completed. Waiting for the file...</span>
                    )}

                    {job.editedVideo && job.status !== "Sent to Editor" && job.status !== "Work Completed" && (
                      <div>
                        <div className="text-xs text-gray-500 mb-1">
                          Received {new Date(job.editedAt).toLocaleString("en-IN")}
                        </div>
                        <SentMaterial material={job.editedVideo} />
                      </div>
                    )}
                  </td>

                  {/* Client reaction */}
                  <td className="px-4 py-3 text-sm">
                    {job.status === "Edited Video Received" && (
                      <span className="text-gray-500">Not sent to client yet</span>
                    )}

                    {job.status === "Sent to Client" && (
                      <span className="text-blue-700">Waiting for client...</span>
                    )}

                    {job.status === "Video Approved" && (
                      <div>
                        <span className="font-medium text-green-700">✓ Approved</span>
                        <Link to="/social-media" className="block text-xs text-blue-600 hover:underline">
                          Next: post it on social media →
                        </Link>
                      </div>
                    )}

                    {job.status === "Posted on Social Media" && (
                      <div>
                        <span className="font-medium text-green-700">✓ Approved & posted — Completed</span>
                        <Link to="/dashboard" className="block text-xs text-blue-600 hover:underline">
                          See Dashboard →
                        </Link>
                      </div>
                    )}

                    {job.status === "Video Changes Requested" && (
                      <div className="bg-orange-50 text-orange-800 rounded p-2 max-w-xs">
                        <div className="font-medium">Changes needed:</div>
                        <div className="whitespace-pre-line">{getLatestVideoChanges(job)}</div>
                      </div>
                    )}

                    {job.status === "Video Rejected" && (
                      <span className="font-medium text-red-700">✗ Rejected</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1">
                      {job.status === "Edited Video Received" && (
                        <button
                          onClick={() => handleSendToClient(row)}
                          className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                        >
                          Send to Client
                        </button>
                      )}

                      {job.status === "Sent to Client" && (
                        <>
                          <button
                            onClick={() => handleSendToClient(row)}
                            className="text-blue-600 hover:underline"
                          >
                            Send again on WhatsApp
                          </button>
                          <button
                            onClick={() => handleCopyLink(job)}
                            className="text-blue-600 hover:underline"
                          >
                            {copiedId === job.id ? "✓ Copied!" : "Copy client link"}
                          </button>
                          <a
                            href={getVideoLink(job.clientToken)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-gray-600 hover:underline"
                          >
                            Open client page
                          </a>
                        </>
                      )}

                      {/* Changes or Reject → start again from Step 7 (assign an editor) */}
                      {(job.status === "Video Changes Requested" || job.status === "Video Rejected") && (
                        <Link
                          to="/editors"
                          className="px-3 py-1 rounded bg-orange-500 text-white hover:bg-orange-600"
                        >
                          Re-assign Editor →
                        </Link>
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
            Nothing yet. Edited videos show up here after you send raw data to an editor on the{" "}
            <Link to="/editors" className="text-blue-600 hover:underline">
              Editors
            </Link>{" "}
            page.
          </p>
        )}
      </div>
    </div>
  );
}

export default VideosPage;
