// STEP 2 + STEP 3 (admin side): Shows all plans in a table.
//
// Columns: Client | Plan Link | Client Reaction | actions
//
// "Client Reaction" shows what the client did with the plan:
//   Draft             → Not sent yet         (button: Send for Review)
//   Sent for Review   → Waiting for client   (copy link / WhatsApp / open)
//   Approved          → ✓ Approved           (plan is locked, nothing to do)
//   Changes Requested → the client's changes (Edit the link, then Send Again)
//   Rejected          → ✗ Rejected           (Edit the link, then Send Again)
//
// New plans are created from the Clients page ("Create Plan" next to a client).
//
// A CLIENT (logged in) sees this tab too, but only "My Plans": their own plans that were
// sent to them (the server only sends those), with a "Review Plan" button.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getClients, updateClient } from "../services/clientService";
import {
  getPlans,
  deletePlan,
  sendPlanForReview,
  getReviewLink,
  getLatestClientComment,
} from "../services/planService";
import { addNotification } from "../services/notificationService";
import { getMyRole, getLoggedInAccount } from "../services/authService";

function PlanListPage() {
  if (getMyRole() === "client") return <ClientPlans />;
  return <AdminPlanListPage />;
}

// ===== What a CLIENT sees: only their own plans, to review =====
const STATUS_TEXT = {
  "Sent for Review": { text: "Waiting for your review", style: "bg-blue-100 text-blue-700" },
  Approved: { text: "✓ You approved it", style: "bg-green-100 text-green-700" },
  "Changes Requested": { text: "You asked for changes", style: "bg-orange-100 text-orange-700" },
  Rejected: { text: "✗ You rejected it", style: "bg-red-100 text-red-700" },
};

function ClientPlans() {
  const [plans, setPlans] = useState(null);
  const me = getLoggedInAccount();

  useEffect(() => {
    async function load() {
      const list = await getPlans(); // only my plans that were sent to me (the server checks)
      setPlans(list.slice().sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")));
    }
    load();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Planning</h2>
        <p className="text-gray-500">
          Hello {me?.user?.name}! These are the work plans {me?.businessName} made for you. Open a plan
          to approve it or ask for changes.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {(plans || []).map((plan, index) => {
              const status = STATUS_TEXT[plan.status] || { text: plan.status, style: "bg-gray-100 text-gray-700" };
              return (
                <tr key={plan.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">Plan {plans.length - index}</div>
                    <div className="text-xs text-gray-500">
                      {plan.createdAt && new Date(plan.createdAt).toLocaleDateString("en-IN")}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={"px-2 py-0.5 rounded-full text-xs font-medium " + status.style}>{status.text}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/review/plan/${plan.reviewToken}`}
                      className={
                        "inline-block px-4 py-1.5 rounded text-sm font-medium " +
                        (plan.status === "Sent for Review"
                          ? "bg-blue-600 text-white hover:bg-blue-700"
                          : "border border-gray-300 text-gray-700 hover:bg-gray-50")
                      }
                    >
                      {plan.status === "Sent for Review" ? "Review Plan" : "View Plan"}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {plans && plans.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            No plans yet. When {me?.businessName} sends you a plan, it will show up here.
          </p>
        )}
        {!plans && <p className="text-center text-gray-500 py-10">Loading...</p>}
      </div>
    </div>
  );
}

// ===== What the ADMIN sees =====
function AdminPlanListPage() {
  const [plans, setPlans] = useState([]);
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null); // which plan's link was just copied

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setPlans(await getPlans());
    setClients(await getClients());
  }

  // Find the client of a plan (returns undefined if the client was deleted)
  function getClient(clientId) {
    return clients.find((c) => c.id === clientId);
  }

  function getClientName(clientId) {
    const client = getClient(clientId);
    return client ? client.businessName : "Unknown client";
  }

  async function handleDelete(plan) {
    const name = getClientName(plan.clientId);
    const ok = window.confirm(`Delete the plan for "${name}"? This cannot be undone.`);
    if (!ok) return;

    await deletePlan(plan.id);
    loadData();
  }

  // ----- Step 3: send for review -----

  async function handleSendForReview(plan) {
    const sentPlan = await sendPlanForReview(plan.id);
    await updateClient(plan.clientId, { status: "Plan Sent for Review" });
    await addNotification(`Plan for ${getClientName(plan.clientId)} sent for client review.`, "/plans");

    await loadData();
    handleCopyLink(sentPlan); // copy the link straight away to save a click
  }

  // Copy the review link so the admin can paste it in WhatsApp, email, etc.
  async function handleCopyLink(plan) {
    const link = getReviewLink(plan.reviewToken);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(plan.id);
      setTimeout(() => setCopiedId(null), 2000); // hide "Copied!" after 2 seconds
    } catch {
      // Some browsers block copying; show the link so it can be copied by hand
      window.prompt("Copy this review link:", link);
    }
  }

  // A WhatsApp link that opens a chat with the client, with the message ready to send
  function getWhatsAppLink(plan) {
    const client = getClient(plan.clientId);
    const phone = client ? client.phone : "";
    const message = `Hello ${getClientName(plan.clientId)}, please review your work plan here (create your account or log in, then you can approve it or ask for changes): ${getReviewLink(plan.reviewToken)}`;
    return `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
  }

  // Only show plans whose client name contains the search text
  const filteredPlans = plans.filter((plan) =>
    getClientName(plan.clientId).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Page title */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Planning</h2>
        <p className="text-gray-500">
          Plan links and the client's reaction. To create a plan, click "Create Plan" next to a
          client on the{" "}
          <Link to="/clients" className="text-blue-600 hover:underline">
            Clients
          </Link>{" "}
          page.
        </p>
      </div>

      {/* Search box */}
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by client..."
        className="w-full md:w-80 border border-gray-300 rounded px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Plan Link</th>
              <th className="px-4 py-3 whitespace-nowrap">Client Reaction</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filteredPlans.map((plan) => (
              <tr key={plan.id} className="border-t border-gray-100 hover:bg-gray-50 align-top">
                {/* Client */}
                <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                  {getClientName(plan.clientId)}
                  <div className="text-xs font-normal text-gray-500">
                    {new Date(plan.createdAt).toLocaleDateString("en-IN")}
                  </div>
                </td>

                {/* Plan link (opens in a new tab) */}
                <td className="px-4 py-3 text-sm max-w-xs break-all">
                  {plan.link ? (
                    <a
                      href={plan.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {plan.link}
                    </a>
                  ) : (
                    "-"
                  )}
                </td>

                {/* Client reaction */}
                <td className="px-4 py-3 text-sm">
                  {plan.status === "Draft" && <span className="text-gray-500">Not sent yet</span>}

                  {plan.status === "Sent for Review" && (
                    <span className="text-blue-700">Waiting for client...</span>
                  )}

                  {plan.status === "Approved" && (
                    <div>
                      <span className="font-medium text-green-700">✓ Approved</span>
                      <div>
                        <Link to="/schedule" className="text-xs text-blue-600 hover:underline">
                          Next: send the shoot schedule link →
                        </Link>
                      </div>
                    </div>
                  )}

                  {plan.status === "Changes Requested" && (
                    <div className="bg-orange-50 text-orange-800 rounded p-2 max-w-xs">
                      <div className="font-medium">Changes needed:</div>
                      <div className="whitespace-pre-line">{getLatestClientComment(plan)}</div>
                    </div>
                  )}

                  {plan.status === "Rejected" && (
                    <span className="font-medium text-red-700">✗ Rejected</span>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                  <div className="flex flex-col items-end gap-1">
                    {plan.status === "Draft" && (
                      <button
                        onClick={() => handleSendForReview(plan)}
                        className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Send for Review
                      </button>
                    )}

                    {(plan.status === "Changes Requested" || plan.status === "Rejected") && (
                      <button
                        onClick={() => handleSendForReview(plan)}
                        className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Send Again
                      </button>
                    )}

                    {plan.status === "Sent for Review" && (
                      <>
                        <button
                          onClick={() => handleCopyLink(plan)}
                          className="text-blue-600 hover:underline"
                        >
                          {copiedId === plan.id ? "✓ Copied!" : "Copy review link"}
                        </button>
                        <a
                          href={getWhatsAppLink(plan)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-green-600 hover:underline"
                        >
                          Send on WhatsApp
                        </a>
                        <a
                          href={getReviewLink(plan.reviewToken)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-gray-600 hover:underline"
                        >
                          Open client page
                        </a>
                      </>
                    )}

                    {/* An approved plan is locked: no Edit / Delete */}
                    {plan.status !== "Approved" && (
                      <div className="mt-1">
                        <Link
                          to={`/plans/${plan.id}/edit`}
                          className="text-blue-600 hover:underline mr-4"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(plan)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Message when the table is empty */}
        {filteredPlans.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            {plans.length === 0
              ? "No plans yet. Go to Clients and click \"Create Plan\" next to a client."
              : "No plans match your search."}
          </p>
        )}
      </div>
    </div>
  );
}

export default PlanListPage;
