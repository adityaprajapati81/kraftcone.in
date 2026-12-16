// STEP 10 (admin only): Dashboard.
//
// Top: 3 numbers — total clients, work in progress, work completed.
// Below: "Completed Work" — every client whose video was approved by the client
// (Step 9) AND posted on social media (Step 10), newest first, with the final
// video and the links to the posts.
//
// This page is inside the admin layout (with the sidebar), so clients,
// shooters and editors never see it. (Admin login comes with the backend.)
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import SentMaterial from "../components/SentMaterial";
import PostLinks from "../components/PostLinks";
import { getClients } from "../services/clientService";
import { getJobs, getEditors, isWorkCompleted } from "../services/editorService";

function DashboardPage() {
  const [completed, setCompleted] = useState([]); // completed work, newest first
  const [totalClients, setTotalClients] = useState(0);
  const [inProgress, setInProgress] = useState(0);

  useEffect(() => {
    async function loadData() {
      const clients = await getClients();
      const jobs = await getJobs();
      const editors = await getEditors();

      // Completed work = jobs the client approved AND the admin posted on social media
      const completedJobs = jobs.filter((job) => isWorkCompleted(job));

      const rows = completedJobs
        .map((job) => ({
          job: job,
          client: clients.find((c) => c.id === job.clientId),
          editor: editors.find((e) => e.id === job.editorId),
          postedAt: job.postedAt, // when the admin clicked "Mark as Posted"
        }))
        .filter((row) => row.client) // skip rows whose client was deleted
        .sort((a, b) => b.postedAt.localeCompare(a.postedAt));

      setCompleted(rows);
      setTotalClients(clients.length);
      // In progress = clients that are not completed yet
      setInProgress(clients.filter((c) => c.status !== "Completed").length);
    }
    loadData();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
        <p className="text-gray-500">Overview of all work, and every completed job.</p>
      </div>

      {/* The 3 numbers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <SummaryCard label="Total Clients" value={totalClients} color="text-gray-800" />
        <SummaryCard label="In Progress" value={inProgress} color="text-blue-600" />
        <SummaryCard label="Completed" value={completed.length} color="text-green-600" />
      </div>

      {/* Completed work */}
      <h3 className="font-semibold text-gray-700 mb-2">Completed Work</h3>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Editor</th>
              <th className="px-4 py-3">Completed On</th>
              <th className="px-4 py-3">Final Video</th>
              <th className="px-4 py-3">Social Media</th>
            </tr>
          </thead>
          <tbody>
            {completed.map(({ job, client, editor, postedAt }) => (
              <tr key={job.id} className="border-t border-gray-100 hover:bg-gray-50 align-top">
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-800">✓ {client.businessName}</div>
                  {client.businessType && (
                    <div className="text-sm text-gray-500">{client.businessType}</div>
                  )}
                </td>
                <td className="px-4 py-3 text-sm">
                  {client.contactPerson}
                  <div className="text-gray-500">{client.phone}</div>
                </td>
                <td className="px-4 py-3 text-sm">{editor ? editor.name : "-"}</td>
                <td className="px-4 py-3 text-sm whitespace-nowrap">
                  {new Date(postedAt).toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-3 text-sm max-w-xs">
                  <SentMaterial material={job.editedVideo} />
                </td>
                <td className="px-4 py-3 text-sm">
                  <PostLinks posts={job.socialPosts} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {completed.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            No completed work yet. Work shows up here once the approved video is marked as
            posted on the{" "}
            <Link to="/social-media" className="text-blue-600 hover:underline">
              Social Media
            </Link>{" "}
            page.
          </p>
        )}
      </div>
    </div>
  );
}

// One white box with a big number, e.g. "Completed 3"
function SummaryCard({ label, value, color }) {
  return (
    <div className="bg-white rounded-lg shadow p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`text-3xl font-bold mt-1 ${color}`}>{value}</div>
    </div>
  );
}

export default DashboardPage;
