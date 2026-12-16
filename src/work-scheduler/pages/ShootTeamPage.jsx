// STEP 5 (admin side): Shoot Team.
//
// Shows every client whose shoot date is booked (Step 4).
// For each one the admin can:
//   - "Assign Team" → add the shooters (name + phone)
//   - "Send" next to each shooter → sends them their shoot link on WhatsApp
//   - see when the shoot is completed and the raw data (file or link) the shooter sent
//   - see the shoot data the CLIENT sent from "My Projects" (Shoot Completed + file or link,
//     saved in the Django backend)
//
// A SHOOTER (logged in) sees "My Shoots" instead, with only the shoots they are assigned
// to (the server only sends those):
//   Current shoots → one card per shoot:
//                    1. Your plan  → "View Plan" (the plan link)
//                    2. Your shoot → the scheduled date and time
//                    3. Shoot data → "Shoot Completed" button, then upload the shoot data
//                       (a file or a link). It goes to the ADMIN only, never to the client.
//   Past work      → table of the shoots they finished: plan link, shoot date,
//                    completed on, the shoot data they sent
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getClients } from "../services/clientService";
import { getPlans } from "../services/planService";
import { getBookings, formatDate, getSlotLabel } from "../services/scheduleService";
import {
  getTeams,
  getShooterLink,
  getShooterWhatsAppLink,
  markShootCompleted,
  saveRawData,
  formatVideoCount,
} from "../services/teamService";
import { updateClient } from "../services/clientService";
import { addNotification } from "../services/notificationService";
import FileOrLinkForm from "../components/FileOrLinkForm";
import { downloadFile, formatFileSize } from "../services/fileStorageService";
import VideoCount from "../components/VideoCount";
import { getMyRole, getLoggedInAccount } from "../services/authService";
import SentMaterial from "../components/SentMaterial";
import { getShootData, shootDataFileUrl } from "../services/shootDataService";

function ShootTeamPage() {
  if (getMyRole() !== "admin") return <ShooterDashboard />;
  return <AdminShootTeamPage />;
}

// ===== What a SHOOTER sees =====

// "14/12/2026, 3:45 pm"
function formatDateTime(iso) {
  return iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }) : "-";
}

const cardButton = "inline-block px-4 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50";

// The plan link (opens in a new tab)
function PlanLink({ plan }) {
  if (!plan || !plan.link) return <span className="text-gray-400">-</span>;
  return (
    <a href={plan.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
      Open plan ↗
    </a>
  );
}

function ShooterDashboard() {
  const [rows, setRows] = useState(null);
  const [savingId, setSavingId] = useState(null); // the shoot whose button is working
  const myName = (getLoggedInAccount()?.user || {}).name;

  useEffect(() => {
    load();
  }, []);

  async function load() {
    // Only my shoots (the server checks)
    const [teams, plans, clients, bookings] = await Promise.all([getTeams(), getPlans(), getClients(), getBookings()]);
    setRows(
      teams.map((team) => ({
        team: team,
        plan: plans.find((p) => p.id === team.planId),
        client: clients.find((c) => c.id === team.clientId),
        booking: bookings.find((b) => b.planId === team.planId && b.status === "Booked"),
      }))
    );
  }

  // Box 3, step 1: "Shoot Completed"
  async function handleCompleted({ team, client }) {
    const ok = window.confirm(`Is the shoot for ${client ? client.businessName : "this client"} completed?`);
    if (!ok) return;
    setSavingId(team.id);
    try {
      await markShootCompleted(team.token);
      if (client) await updateClient(client.id, { status: "Shoot Completed" });
      await addNotification(`Shoot completed for ${client ? client.businessName : "a client"} by ${myName}.`, "/shoot-team");
    } catch {
      // the message was already shown
    }
    setSavingId(null);
    load(); // now box 3 shows the upload form
  }

  // Box 3, step 2: the shoot data (file or link) → to the ADMIN (Shoot Team tab)
  async function handleSendData({ team, client }, rawData) {
    const description =
      rawData.type === "link" ? `link: ${rawData.link}` : `file: ${rawData.fileName} (${formatFileSize(rawData.fileSize)})`;
    await saveRawData(team, rawData, client ? client.businessName : ""); // saved in Django
    if (client) await updateClient(client.id, { status: "Raw Data Received" });
    await addNotification(
      `Shoot data received from ${myName} for ${client ? client.businessName : "a client"} (${formatVideoCount(rawData)}), ${description}`,
      "/shoot-team"
    );
    load(); // the shoot moves to "Past work"
  }

  const shootDate = (row) => (row.booking ? row.booking.date : "");
  const current = (rows || [])
    .filter((row) => row.team.status !== "Raw Data Received")
    .sort((a, b) => shootDate(a).localeCompare(shootDate(b))); // next shoot first
  const past = (rows || [])
    .filter((row) => row.team.status === "Raw Data Received")
    .sort((a, b) => (b.team.rawDataAt || "").localeCompare(a.team.rawDataAt || "")); // newest first

  const th = "px-4 py-3";
  const td = "px-4 py-3 text-sm";

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Shoots</h2>
        <p className="text-gray-500">Hello {myName}! Your shoots, with the plan and the schedule, and the work you've done.</p>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-3 gap-4 mb-8 max-w-xl">
        {[
          ["To shoot", current.filter((r) => r.team.status === "Assigned").length],
          ["Shoot data to send", current.filter((r) => r.team.status === "Shoot Completed").length],
          ["Completed", past.length],
        ].map(([label, count]) => (
          <div key={label} className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-gray-800">{rows ? count : "…"}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      {/* ===== Current shoots: one card per shoot ===== */}
      <h3 className="font-semibold text-gray-700 mb-3">Current shoots</h3>
      <div className="space-y-4 mb-10">
        {current.map((row) => {
          const { team, plan, client, booking } = row;
          return (
            <div key={team.id} className="bg-white rounded-lg shadow p-5" data-testid="shoot-card">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h4 className="font-semibold text-gray-800">
                  {client ? client.businessName : "-"}
                  {client && client.city && <span className="ml-2 text-sm font-normal text-gray-500">{client.city}</span>}
                </h4>
                <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">
                  {team.status === "Assigned" ? "To shoot" : "Shoot completed · send the data"}
                </span>
              </div>

              <div className="grid md:grid-cols-3 gap-3">
                {/* 1. The plan */}
                <div className="border border-gray-100 rounded p-3">
                  <p className="text-xs text-gray-500 mb-2">1. Your plan</p>
                  {plan && plan.link ? (
                    <a href={plan.link} target="_blank" rel="noreferrer" className={cardButton}>
                      View Plan
                    </a>
                  ) : (
                    <p className="text-sm text-gray-400">No plan link</p>
                  )}
                </div>

                {/* 2. The scheduled shoot */}
                <div className="border border-gray-100 rounded p-3">
                  <p className="text-xs text-gray-500 mb-2">2. Your shoot</p>
                  {booking ? (
                    <p className="text-sm text-green-700">
                      ✓ {formatDate(booking.date)}, {getSlotLabel(booking.slotId)}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Not booked yet</p>
                  )}
                </div>

                {/* 3. Shoot completed + the shoot data (to the admin) */}
                <div className="border border-gray-100 rounded p-3">
                  <p className="text-xs text-gray-500 mb-2">3. Shoot data</p>
                  {team.status === "Assigned" ? (
                    <button
                      type="button"
                      onClick={() => handleCompleted(row)}
                      disabled={savingId === team.id}
                      className={cardButton}
                    >
                      {savingId === team.id ? "Saving..." : "Shoot Completed"}
                    </button>
                  ) : (
                    <>
                      <p className="text-xs text-green-700 mb-2">
                        ✓ Shoot completed {formatDateTime(team.completedAt)}. Now send the shoot data to the admin.
                      </p>
                      <FileOrLinkForm
                        onSend={(rawData) => handleSendData(row, rawData)}
                        buttonLabel="Send to Admin"
                        linkLabel="Link to the shoot data (e.g. Google Drive)"
                        fileLabel="Shoot data file"
                        countLabel="Number of videos you shot"
                        sendRawFile
                      />
                      <p className="text-xs text-gray-400 mt-2">Only the admin receives this, not the client.</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {rows && current.length === 0 && (
          <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
            No shoots right now. New shoots the admin gives you will show up here.
          </div>
        )}
        {!rows && <p className="text-gray-500">Loading...</p>}
      </div>

      {/* ===== Past work ===== */}
      <h3 className="font-semibold text-gray-700 mb-3">Past work</h3>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className={th}>Client</th>
              <th className={th}>Plan Link</th>
              <th className={th}>Shoot date</th>
              <th className={th}>Completed on</th>
              <th className={th}>Shoot data sent</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody>
            {past.map(({ team, plan, client, booking }) => (
              <tr key={team.id} className="border-t border-gray-100 hover:bg-gray-50 align-top">
                <td className={td + " font-medium text-gray-800"}>{client ? client.businessName : "-"}</td>
                <td className={td}>
                  <PlanLink plan={plan} />
                </td>
                <td className={td}>
                  {booking ? (
                    <>
                      <div>{formatDate(booking.date)}</div>
                      <div className="text-xs text-gray-500">{getSlotLabel(booking.slotId)}</div>
                    </>
                  ) : (
                    "-"
                  )}
                </td>
                <td className={td}>{formatDateTime(team.completedAt)}</td>
                <td className={td + " max-w-xs"}>
                  {team.rawData ? (
                    <>
                      <VideoCount rawData={team.rawData} />
                      <SentMaterial material={team.rawData} />
                      <div className="text-xs text-gray-500 mt-1">Sent {formatDateTime(team.rawDataAt)}</div>
                    </>
                  ) : (
                    "-"
                  )}
                </td>
                <td className={td + " text-right"}>
                  <Link to={`/shoot/${team.token}`} className="text-blue-600 hover:underline">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && past.length === 0 && (
          <p className="text-center text-gray-500 py-8">No finished shoots yet. When you send the shoot data, the shoot moves here.</p>
        )}
      </div>
    </div>
  );
}

// ===== What the ADMIN sees =====
function AdminShootTeamPage() {
  const [rows, setRows] = useState([]); // one row per booked shoot
  const [copiedId, setCopiedId] = useState(null);
  const isAdmin = getMyRole() === "admin";
  const myName = (getLoggedInAccount()?.user || {}).name;

  useEffect(() => {
    loadData();
  }, []);

  // Put together, for every booked shoot: the plan, the client, the booking and the team
  async function loadData() {
    const plans = await getPlans();
    const clients = await getClients();
    const bookings = await getBookings();
    const teams = await getTeams();
    // The shoot data clients sent (Django). The admin only: others don't get it.
    const shootData = isAdmin ? await getShootData().catch(() => []) : [];

    const bookedShoots = bookings.filter((b) => b.status === "Booked");

    const newRows = bookedShoots.map((booking) => ({
      booking: booking,
      plan: plans.find((p) => p.id === booking.planId),
      client: clients.find((c) => c.id === booking.clientId),
      team: teams.find((t) => t.planId === booking.planId),
      sent: shootData.find((item) => item.bookingId === booking.id),
    }));

    // Only keep rows whose plan and client still exist, earliest shoot first
    setRows(
      newRows
        .filter((row) => row.plan && row.client)
        .sort((a, b) => a.booking.date.localeCompare(b.booking.date))
    );
  }

  // "Mon, 14 Dec 2026, 9:00 AM - 11:00 AM"
  function getShootWhen(booking) {
    return `${formatDate(booking.date)}, ${getSlotLabel(booking.slotId)}`;
  }

  async function handleCopyLink(team) {
    const link = getShooterLink(team.token);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(team.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("Copy this shooter link:", link);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">{isAdmin ? "Shoot Team" : "My Shoots"}</h2>
        <p className="text-gray-500">
          {isAdmin
            ? "Step 5: Assign the people for each booked shoot and collect the raw data."
            : `Hello ${myName}! These are the shoots assigned to you. Open one to mark it completed and send the raw data.`}
        </p>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Shoot Date &amp; Time</th>
              <th className="px-4 py-3">Team</th>
              <th className="px-4 py-3">Raw Data</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ booking, plan, client, team, sent }) => (
              <tr key={plan.id} className="border-t border-gray-100 hover:bg-gray-50 align-top">
                {/* Client */}
                <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                  {client.businessName}
                </td>

                {/* Shoot date & time */}
                <td className="px-4 py-3 text-sm">
                  <div>{formatDate(booking.date)}</div>
                  <div className="text-gray-500">{getSlotLabel(booking.slotId)}</div>
                </td>

                {/* Team members, each with a Send button */}
                <td className="px-4 py-3 text-sm">
                  {!team && <span className="text-gray-500">No team yet</span>}

                  {team &&
                    team.members.map((member, index) => (
                      <div key={index} className="flex items-center gap-3 mb-1">
                        <span>
                          {member.name}{" "}
                          <span className="text-gray-500">({member.phone})</span>
                        </span>
                        {isAdmin && team.status === "Assigned" && (
                          <a
                            href={getShooterWhatsAppLink(
                              member,
                              client.businessName,
                              getShootWhen(booking),
                              team.token
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="text-green-600 hover:underline"
                          >
                            Send
                          </a>
                        )}
                      </div>
                    ))}
                </td>

                {/* Raw data from the shooter (and/or the shoot data sent by the client) */}
                <td className="px-4 py-3 text-sm max-w-xs">
                  {isAdmin && sent && (
                    <div className="mb-2 p-2 rounded bg-green-50">
                      <div className="text-green-700 font-medium">✓ Shoot completed (sent by the client)</div>
                      <SentMaterial material={sent.shootData} />
                      <div className="text-xs text-gray-500 mt-1">
                        Sent {formatDateTime(sent.shootDataAt)}
                        {sent.shootDataChangedAt && `, changed ${formatDateTime(sent.shootDataChangedAt)}`}
                      </div>
                    </div>
                  )}

                  {(!team || team.status === "Assigned") && !sent && (
                    <span className="text-gray-500">Shoot not completed yet</span>
                  )}

                  {/* Shoot done, but no data yet (neither from the shooter nor from the client) */}
                  {team && team.status === "Shoot Completed" && !sent && (
                    <span className="text-blue-700">Shoot completed. Waiting for raw data...</span>
                  )}

                  {/* The client's shoot data arrived (saved in Django) */}
                  {isAdmin && sent && (!team || team.status !== "Raw Data Received") && (
                    <span className="block text-green-700 font-medium">✓ Raw data received from the client</span>
                  )}

                  {isAdmin && ((team && team.status === "Raw Data Received") || sent) && (
                    <Link to="/editors" className="block text-xs text-blue-600 hover:underline mb-1">
                      Next: send it to an editor →
                    </Link>
                  )}

                  {team && team.status === "Raw Data Received" && team.rawDataFrom !== "client" && team.rawData.type === "link" && (
                    <div>
                      <div className="text-green-700 font-medium">✓ Link received</div>
                      <VideoCount rawData={team.rawData} />
                      <a
                        href={team.rawData.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline break-all"
                      >
                        {team.rawData.link}
                      </a>
                    </div>
                  )}

                  {team && team.status === "Raw Data Received" && team.rawDataFrom !== "client" && team.rawData.type === "file" && (
                    <div>
                      <div className="text-green-700 font-medium">✓ File received</div>
                      <VideoCount rawData={team.rawData} />
                      <div className="break-all">
                        {team.rawData.fileName}{" "}
                        <span className="text-gray-500">
                          ({formatFileSize(team.rawData.fileSize)})
                        </span>
                      </div>
                      {team.rawData.source === "django" ? (
                        // Saved in the Django backend (sent by the shooter)
                        <a href={shootDataFileUrl(team.rawData)} className="text-blue-600 hover:underline">
                          Download
                        </a>
                      ) : (
                        <button
                          onClick={() => downloadFile(team.rawData.fileId, team.rawData.fileName)}
                          className="text-blue-600 hover:underline"
                        >
                          Download
                        </button>
                      )}
                    </div>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                  <div className="flex flex-col items-end gap-1">
                    {/* The shooter: open their shoot page (mark completed, send raw data) */}
                    {!isAdmin && team && (
                      <Link
                        to={`/shoot/${team.token}`}
                        className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Open
                      </Link>
                    )}

                    {isAdmin && !team && (
                      <Link
                        to={`/shoot-team/assign/${plan.id}`}
                        className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Assign Team
                      </Link>
                    )}

                    {isAdmin && team && team.status === "Assigned" && (
                      <>
                        <Link
                          to={`/shoot-team/assign/${plan.id}`}
                          className="text-blue-600 hover:underline"
                        >
                          Edit Team
                        </Link>
                        <button
                          onClick={() => handleCopyLink(team)}
                          className="text-blue-600 hover:underline"
                        >
                          {copiedId === team.id ? "✓ Copied!" : "Copy shooter link"}
                        </button>
                        <a
                          href={getShooterLink(team.token)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-gray-600 hover:underline"
                        >
                          Open shooter page
                        </a>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {rows.length === 0 && !isAdmin && (
          <p className="text-center text-gray-500 py-10">
            No shoots are assigned to you yet. When the admin assigns you a shoot, it will show up here.
          </p>
        )}

        {rows.length === 0 && isAdmin && (
          <p className="text-center text-gray-500 py-10">
            No booked shoots yet. When a client books a date on the{" "}
            <Link to="/schedule" className="text-blue-600 hover:underline">
              Shoot Schedule
            </Link>{" "}
            page, it will show up here.
          </p>
        )}
      </div>
    </div>
  );
}

export default ShootTeamPage;
