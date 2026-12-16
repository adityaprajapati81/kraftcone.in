// Shows all registered clients in a table, with a search box.
//
// How this page works:
//   1. When the page opens, useEffect loads the clients from clientService
//   2. The search box filters the list by business name
//   3. "Create Plan" opens Step 2 for that client
//      The Edit link opens the form page filled with that client's details
//   4. The Delete button removes a client (and their plans, shoot bookings,
//      shoot team, raw data and editing jobs) after asking for confirmation
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import StatusBadge from "../components/StatusBadge";
import { getClients, deleteClient } from "../services/clientService";
import { countPlansByClient, deletePlansByClient } from "../services/planService";
import { deleteBookingsByClient } from "../services/scheduleService";
import { deleteTeamsByClient } from "../services/teamService";
import { deleteJobsByClient } from "../services/editorService";

function ClientListPage() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");

  // Load clients once when the page opens
  useEffect(() => {
    loadClients();
  }, []);

  async function loadClients() {
    const data = await getClients();
    setClients(data);
  }

  async function handleDelete(client) {
    // Warn the admin if this client has plans, because they will be deleted too
    const planCount = await countPlansByClient(client.id);
    let message = `Delete "${client.businessName}"? This cannot be undone.`;
    if (planCount > 0) {
      message = `Delete "${client.businessName}" and their ${planCount} plan(s)? This cannot be undone.`;
    }

    const ok = window.confirm(message);
    if (!ok) return;

    await deletePlansByClient(client.id);
    await deleteBookingsByClient(client.id); // frees their booked shoot slot
    await deleteTeamsByClient(client.id); // also deletes their uploaded raw files
    await deleteJobsByClient(client.id);
    await deleteClient(client.id);
    loadClients(); // refresh the table
  }

  // Only show clients whose name contains the search text
  const filteredClients = clients.filter((client) =>
    client.businessName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Page title and "Add" button */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Clients</h2>
          <p className="text-gray-500">All registered client businesses.</p>
        </div>
        <Link
          to="/clients/new"
          className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          + Register Client
        </Link>
      </div>

      {/* Search box */}
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by business name..."
        className="w-full md:w-80 border border-gray-300 rounded px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Business Name</th>
              <th className="px-4 py-3">Contact Person</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Registered On</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filteredClients.map((client) => (
              <tr key={client.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">
                  {client.businessName}
                  {client.businessType && (
                    <div className="text-sm text-gray-500">{client.businessType}</div>
                  )}
                </td>
                <td className="px-4 py-3">{client.contactPerson}</td>
                <td className="px-4 py-3">{client.phone}</td>
                <td className="px-4 py-3">{client.city || "-"}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={client.status} />
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">
                  {new Date(client.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {/* Step 2: start a plan for this client */}
                  <Link
                    to={`/plans/new/${client.id}`}
                    className="text-sm text-green-700 hover:underline mr-4"
                  >
                    Create Plan
                  </Link>
                  <Link
                    to={`/clients/${client.id}/edit`}
                    className="text-sm text-blue-600 hover:underline mr-4"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(client)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Message when the table is empty */}
        {filteredClients.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            {clients.length === 0
              ? "No clients yet. Click \"+ Register Client\" to add the first one."
              : "No clients match your search."}
          </p>
        )}
      </div>
    </div>
  );
}

export default ClientListPage;
