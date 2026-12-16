// STEP 3 (client side): The client reviews the plan.
//
// The client opens a private link like  /review/plan/abc123xyz
// This page has NO admin sidebar, because the client sees it.
//
// The client must have an account and be LOGGED IN to review (as Client, or the Admin).
// Not logged in → Create Account (opened "for this plan": only Admin and Client to choose,
// no join code needed) → Log in → back here.
//
// The page shows:
//   - the plan link from the admin
//   - a text box, used ONLY when the client wants changes
//   - 3 buttons: Approve, Changes, Reject
// Each button sends a notification to the admin.
//
// After the client answers, the page shows a message instead of the buttons.
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";

import ClientPageFrame from "../components/ClientPageFrame";

import { getPlanByToken, saveClientReview } from "../services/planService";
import { getClientById, updateClient } from "../services/clientService";
import { addNotification } from "../services/notificationService";
import { getLoggedInAccount } from "../services/authService";
import { clearLogin } from "../services/api";

function ClientPlanReviewPage() {
  const { token } = useParams(); // the code from the link
  const navigate = useNavigate();
  const [denied, setDenied] = useState(""); // logged in as someone else

  const [plan, setPlan] = useState(null);
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);

  const [changesText, setChangesText] = useState("");
  const [changesError, setChangesError] = useState("");
  const [saving, setSaving] = useState(false);

  // Load the plan (and its client) when the page opens
  useEffect(() => {
    loadPlan();
  }, [token]);

  async function loadPlan() {
    // Not logged in: create an account (or log in) first
    if (!getLoggedInAccount()) {
      navigate(`/create-account?for=plan&plan=${encodeURIComponent(token)}`, { replace: true });
      return;
    }
    let foundPlan;
    try {
      foundPlan = await getPlanByToken(token);
    } catch (error) {
      if (error.status === 401) {
        // The login has ended: log in again
        clearLogin();
        navigate(`/login?for=plan&plan=${encodeURIComponent(token)}`, { replace: true });
        return;
      }
      setDenied(error.message); // 403: this plan is for another client
      setLoading(false);
      return;
    }
    setPlan(foundPlan || null);
    if (foundPlan) {
      setClient(await getClientById(foundPlan.clientId));
    }
    setLoading(false);
  }

  // Button 1: Approve
  async function handleApprove() {
    const ok = window.confirm("Approve this plan?");
    if (!ok) return;

    setSaving(true);
    try {
      await saveClientReview(token, "Approved");
      await updateClient(plan.clientId, { status: "Plan Approved" });
      await addNotification(`${client.businessName} approved their plan.`, "/plans");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadPlan(); // reload so the page shows the result
  }

  // Button 2: Changes (the text box must be filled in)
  async function handleChanges() {
    if (changesText.trim() === "") {
      setChangesError("Please write the changes you want in the box above");
      return;
    }

    setSaving(true);
    try {
      await saveClientReview(token, "Changes Requested", changesText.trim());
      await updateClient(plan.clientId, { status: "Changes Requested" });
      await addNotification(
        `${client.businessName} asked for changes in their plan: "${changesText.trim()}"`,
        "/plans"
      );
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadPlan();
  }

  // Button 3: Reject
  async function handleReject() {
    const ok = window.confirm("Reject this plan?");
    if (!ok) return;

    setSaving(true);
    try {
      await saveClientReview(token, "Rejected");
      await updateClient(plan.clientId, { status: "Plan Rejected" });
      await addNotification(`${client.businessName} rejected their plan.`, "/plans");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadPlan();
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  // Logged in, but this plan is for someone else
  if (denied) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Not your plan</h2>
        <p className="text-gray-600 mb-4">{denied}</p>
        <p className="text-gray-600">
          If this is your plan, log out and{" "}
          <Link to={`/login?for=plan&plan=${encodeURIComponent(token)}`} onClick={() => clearLogin()} className="text-blue-600 hover:underline">
            log in with your own account
          </Link>
          .
        </p>
      </ClientPageFrame>
    );
  }

  // Wrong link, or the plan was deleted
  if (!plan || !client) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">
          This review link is not valid or has expired. Please contact us for a new link.
        </p>
      </ClientPageFrame>
    );
  }

  return (
    <ClientPageFrame>
      <p className="text-sm text-gray-500">Plan for</p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

      {/* The plan link from the admin */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-500 uppercase mb-1">Planning Link</h3>
        {/* Opens in a new tab. break-all stops a long link going off the screen */}
        <a
          href={plan.link}
          target="_blank"
          rel="noreferrer"
          className="text-blue-600 hover:underline break-all"
        >
          {plan.link}
        </a>
      </div>

      {/* Waiting for the client's answer */}
      {plan.status === "Sent for Review" && (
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
            placeholder="Write the changes you want in the plan"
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
      {plan.status === "Approved" && (
        <div className="bg-green-50 text-green-800 rounded p-4">
          ✓ You approved this plan. Thank you!
        </div>
      )}

      {plan.status === "Changes Requested" && (
        <div className="bg-orange-50 text-orange-800 rounded p-4">
          Your changes have been sent. We will update the plan and send it to you again.
        </div>
      )}

      {plan.status === "Rejected" && (
        <div className="bg-red-50 text-red-800 rounded p-4">
          You rejected this plan. We will get in touch with you.
        </div>
      )}

      {/* The admin hasn't sent the plan yet / is updating it */}
      {plan.status === "Draft" && (
        <p className="text-gray-600">This plan is being updated. Please check back later.</p>
      )}
    </ClientPageFrame>
  );
}

export default ClientPlanReviewPage;
