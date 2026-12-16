// STEP 4 (admin side): Shoot Schedule.
//
// Shows every client whose plan was APPROVED in Step 3.
// For each one the admin can:
//   - "Send Schedule Link" → creates a private booking link for the client
//   - copy the link / send it on WhatsApp / open it
//   - see the date and time the client booked
//   - "Cancel booking" → frees the slot so the client can pick again
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getClients, updateClient } from "../services/clientService";
import { getPlans } from "../services/planService";
import {
  getBookings,
  createBookingLink,
  cancelBooking,
  getBookingLink,
  formatDate,
  getSlotLabel,
} from "../services/scheduleService";
import { addNotification } from "../services/notificationService";

function SchedulePage() {
  const [plans, setPlans] = useState([]);
  const [clients, setClients] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [copiedId, setCopiedId] = useState(null); // which plan's link was just copied

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const allPlans = await getPlans();
    setPlans(allPlans.filter((plan) => plan.status === "Approved")); // only approved plans
    setClients(await getClients());
    setBookings(await getBookings());
  }

  function getClient(clientId) {
    return clients.find((c) => c.id === clientId);
  }

  function getClientName(clientId) {
    const client = getClient(clientId);
    return client ? client.businessName : "Unknown client";
  }

  // The booking of a plan (undefined if the link hasn't been sent yet)
  function getBooking(planId) {
    return bookings.find((b) => b.planId === planId);
  }

  // ----- Actions -----

  async function handleSendLink(plan) {
    const booking = await createBookingLink(plan);
    await updateClient(plan.clientId, { status: "Shoot Link Sent" });
    await addNotification(`Shoot booking link sent to ${getClientName(plan.clientId)}.`, "/schedule");

    await loadData();
    handleCopyLink(plan.id, booking.token); // copy straight away to save a click
  }

  async function handleCopyLink(planId, token) {
    const link = getBookingLink(token);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(planId);
      setTimeout(() => setCopiedId(null), 2000); // hide "Copied!" after 2 seconds
    } catch {
      // Some browsers block copying; show the link so it can be copied by hand
      window.prompt("Copy this booking link:", link);
    }
  }

  function getWhatsAppLink(plan, token) {
    const client = getClient(plan.clientId);
    const phone = client ? client.phone : "";
    const message = `Hello ${getClientName(plan.clientId)}, please choose a date and time for your shoot here: ${getBookingLink(token)}`;
    return `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
  }

  async function handleCancel(plan, booking) {
    const ok = window.confirm(
      `Cancel the shoot booking of ${getClientName(plan.clientId)}? The slot will become free and the client can pick a new one with the same link.`
    );
    if (!ok) return;

    await cancelBooking(booking.id);
    await updateClient(plan.clientId, { status: "Shoot Link Sent" });
    await addNotification(`Shoot booking of ${getClientName(plan.clientId)} was cancelled.`, "/schedule");
    loadData();
  }

  // ----- What is shown on screen -----

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Shoot Schedule</h2>
        <p className="text-gray-500">
          Step 4: Send the booking link to clients with an approved plan.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Plan Link</th>
              <th className="px-4 py-3">Shoot Date &amp; Time</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => {
              const booking = getBooking(plan.id);

              return (
                <tr key={plan.id} className="border-t border-gray-100 hover:bg-gray-50 align-top">
                  {/* Client */}
                  <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                    {getClientName(plan.clientId)}
                  </td>

                  {/* Plan link */}
                  <td className="px-4 py-3 text-sm max-w-xs break-all">
                    <a
                      href={plan.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {plan.link}
                    </a>
                  </td>

                  {/* Shoot date & time */}
                  <td className="px-4 py-3 text-sm">
                    {!booking && <span className="text-gray-500">Link not sent yet</span>}

                    {booking && booking.status === "Link Sent" && (
                      <span className="text-blue-700">Waiting for client to pick...</span>
                    )}

                    {booking && booking.status === "Booked" && (
                      <div className="text-green-800">
                        <div className="font-medium">✓ {formatDate(booking.date)}</div>
                        <div>{getSlotLabel(booking.slotId)}</div>
                        <Link to="/shoot-team" className="text-xs text-blue-600 hover:underline">
                          Next: assign the shoot team →
                        </Link>
                      </div>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1">
                      {!booking && (
                        <button
                          onClick={() => handleSendLink(plan)}
                          className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                        >
                          Send Schedule Link
                        </button>
                      )}

                      {booking && booking.status === "Link Sent" && (
                        <>
                          <button
                            onClick={() => handleCopyLink(plan.id, booking.token)}
                            className="text-blue-600 hover:underline"
                          >
                            {copiedId === plan.id ? "✓ Copied!" : "Copy booking link"}
                          </button>
                          <a
                            href={getWhatsAppLink(plan, booking.token)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-green-600 hover:underline"
                          >
                            Send on WhatsApp
                          </a>
                          <a
                            href={getBookingLink(booking.token)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-gray-600 hover:underline"
                          >
                            Open client page
                          </a>
                        </>
                      )}

                      {booking && booking.status === "Booked" && (
                        <button
                          onClick={() => handleCancel(plan, booking)}
                          className="text-red-600 hover:underline"
                        >
                          Cancel booking
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Message when the table is empty */}
        {plans.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            No approved plans yet. When a client approves their plan on the{" "}
            <Link to="/plans" className="text-blue-600 hover:underline">
              Planning
            </Link>{" "}
            page, they will show up here.
          </p>
        )}
      </div>
    </div>
  );
}

export default SchedulePage;
