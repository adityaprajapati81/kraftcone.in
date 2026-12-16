// STEP 2 (admin only): Admin adds the plan link for a client.
//
// The page shows the client's name as the heading, and ONE box for the plan link.
// The box only accepts a PASTED link:
//   - typing is blocked
//   - pasting something that is not a link shows an error
//   - Backspace / Delete (or the "Clear" button) empties the box
//
// The same page is used for both:
//   /plans/new/123    → new plan for client 123      (ADD mode)
//   /plans/456/edit   → change the link of plan 456  (EDIT mode)
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";

import { getClientById, updateClient } from "../services/clientService";
import { addPlan, updatePlan, getPlanById } from "../services/planService";
import { addNotification } from "../services/notificationService";

// true if the text is a web link (starts with http:// or https:// and has no spaces)
function isValidLink(text) {
  return /^https?:\/\/\S+$/.test(text);
}

function PlanFormPage() {
  // In ADD mode the URL has the clientId, in EDIT mode it has the plan id
  const { id, clientId } = useParams();
  const isEditMode = Boolean(id);

  const [client, setClient] = useState(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const navigate = useNavigate();

  // Load the client (and the plan, in EDIT mode) when the page opens
  useEffect(() => {
    async function loadData() {
      let theClientId = clientId;

      if (isEditMode) {
        const plan = await getPlanById(id);
        if (!plan) {
          setNotFound(true);
          return;
        }
        setLink(plan.link || "");
        theClientId = plan.clientId;
      }

      const foundClient = await getClientById(theClientId);
      if (!foundClient) {
        setNotFound(true);
        return;
      }
      setClient(foundClient);
    }

    loadData();
  }, [id, clientId, isEditMode]);

  // ----- The paste-only link box -----

  // Runs when the admin pastes (Ctrl+V, or right-click → Paste)
  function handlePaste(e) {
    e.preventDefault(); // we decide what goes in the box, not the browser
    const pastedText = e.clipboardData.getData("text").trim();

    if (isValidLink(pastedText)) {
      setLink(pastedText);
      setError("");
    } else {
      setError("Only a link can be pasted here (it must start with http:// or https://)");
    }
  }

  // Runs when the admin presses a key inside the box
  function handleKeyDown(e) {
    // Backspace / Delete clear the whole link
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      setLink("");
      return;
    }
    // Keys that are still allowed: Tab (move to next field), Enter (submit),
    // arrows, and shortcuts like Ctrl+V (paste), Ctrl+C (copy), Ctrl+A (select all)
    const allowedKeys = ["Tab", "Enter", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) return;

    // Any other key would type a letter, so block it
    e.preventDefault();
    setError("Typing is not allowed. Please paste the link.");
  }

  // ----- Saving -----

  async function handleSubmit(e) {
    e.preventDefault();

    if (link === "") {
      setError("Paste the plan link");
      return;
    }

    setSaving(true);
    try {
      if (isEditMode) {
        await updatePlan(id, { clientId: client.id, link: link });
      } else {
        await addPlan({ clientId: client.id, link: link });
        // Move the client to the next step
        await updateClient(client.id, { status: "Planning" });
        await addNotification(`Plan created for ${client.businessName}.`, "/plans");
      }
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    navigate("/plans");
  }

  // ----- What is shown on screen -----

  if (notFound) {
    return (
      <div>
        <p className="text-gray-600 mb-4">Client or plan not found.</p>
        <Link to="/plans" className="text-blue-600 hover:underline">
          ← Back to plans
        </Link>
      </div>
    );
  }

  if (!client) {
    return <p className="text-gray-500">Loading...</p>;
  }

  return (
    <div className="max-w-2xl">
      {/* Page title: the client's name */}
      <div className="mb-6">
        <Link to="/plans" className="text-sm text-blue-600 hover:underline">
          ← Back to plans
        </Link>
        <p className="text-gray-500 mt-2">
          Step 2: {isEditMode ? "Change the plan link for" : "Plan for"}
        </p>
        <h2 className="text-2xl font-bold text-gray-800">{client.businessName}</h2>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
        <label htmlFor="link" className="block text-sm font-medium text-gray-700 mb-1">
          Plan Link <span className="text-red-500">*</span>
        </label>

        <div className="flex gap-2">
          {/* onChange does nothing on purpose: the only way to fill this box is to paste */}
          <input
            id="link"
            type="text"
            value={link}
            onChange={() => {}}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            onDrop={(e) => e.preventDefault()}
            placeholder="Paste the link here (Ctrl+V)"
            autoComplete="off"
            className={
              "flex-1 border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 " +
              (error ? "border-red-500" : "border-gray-300")
            }
          />
          {link !== "" && (
            <button
              type="button"
              onClick={() => setLink("")}
              className="px-3 rounded border border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              Clear
            </button>
          )}
        </div>

        {error ? (
          <p className="text-red-500 text-sm mt-1">{error}</p>
        ) : (
          <p className="text-gray-500 text-xs mt-1">
            Only a link can be pasted, e.g. a Google Docs or Google Drive link.
          </p>
        )}

        {/* Buttons */}
        <div className="flex justify-end gap-3 mt-6">
          <Link
            to="/plans"
            className="px-4 py-2 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : isEditMode ? "Save Changes" : "Create Plan"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PlanFormPage;
