// MY PROJECTS (a CLIENT logged in):  /work-scheduler/my-projects
//
// A simple list of buttons that open the same pages a client gets by link:
//   "Review Plan"      → the plan page (approve or ask for changes)
//   "Book Your Shoot"  → the booking page (choose date and time)
//   "Shoot Completed"  → after the shoot, send the shoot data (upload a file or paste a
//                        link). It is saved in the DJANGO backend (shootDataService.js) and
//                        goes to the ADMIN: Shoot Team tab, Editors tab + a notification.
//                        It can always be changed (Edit / Re-send), also after it went
//                        to the editor: the admin and the editor then get the new version.
//   "Watch Your Video" → the finished video (download, approve or ask for changes)
// The server only sends this client's own plans, booking and videos.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getPlans } from "../services/planService";
import { getBookings, formatDate, getSlotLabel } from "../services/scheduleService";
import { getShootData, sendShootData } from "../services/shootDataService";
import { getJobs } from "../services/editorService";
import { getClients } from "../services/clientService";
import { getLoggedInAccount } from "../services/authService";
import { addNotification } from "../services/notificationService";
import { formatFileSize } from "../services/fileStorageService";
import FileOrLinkForm from "../components/FileOrLinkForm";
import SentMaterial from "../components/SentMaterial";

// "15/12/2026, 3:45 pm"
function formatDateTime(iso) {
  return iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }) : "";
}

const buttonStyle = "inline-block px-4 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700";

function MyProjectsPage() {
  const [projects, setProjects] = useState(null);
  const [myBusiness, setMyBusiness] = useState("");
  const [editingId, setEditingId] = useState(null); // the booking whose shoot data is being changed
  const me = getLoggedInAccount();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const [plans, bookings, jobs, clients] = await Promise.all([getPlans(), getBookings(), getJobs(), getClients()]);
    // The shoot data is in Django: if it can't be reached, the rest of the page still works
    const shootData = await getShootData().catch(() => []);
    setMyBusiness(clients[0]?.businessName || "");
    setProjects(
      plans
        .slice()
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
        .map((plan) => ({
          plan: plan,
          booking: bookings.find((b) => b.planId === plan.id),
          sent: shootData.find((item) => bookings.some((b) => b.planId === plan.id && b.id === item.bookingId)),
          videos: jobs.filter((j) => j.planId === plan.id && j.clientToken),
        }))
    );
  }

  // Box 3: "Shoot Completed" with the shoot data (file or link) → saved in Django, to the ADMIN
  async function handleShootData(booking, sent, data) {
    const isChange = Boolean(sent);
    const name = myBusiness || me?.user?.name || "The client";
    const description =
      data.type === "link" ? `link: ${data.link}` : `file: ${data.fileName} (${formatFileSize(data.fileSize)})`;

    await sendShootData(booking, data, myBusiness);
    await addNotification(
      isChange
        ? `${name} CHANGED their shoot data, ${description}`
        : `${name} marked their shoot as completed and sent the shoot data, ${description}`,
      "/shoot-team"
    );

    setEditingId(null);
    load(); // box 3 now shows what was sent
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Projects</h2>
        <p className="text-gray-500">
          Hello {me?.user?.name}
          {myBusiness ? ` (${myBusiness})` : ""}! Here you can review your plan, book your shoot and watch
          your videos from {me?.businessName}. After your shoot, send the shoot data in step 3.
        </p>
      </div>

      {!projects && <p className="text-gray-500">Loading...</p>}

      {projects && projects.length === 0 && (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          Nothing here yet. When {me?.businessName} sends you your plan, it will show up here.
        </div>
      )}

      <div className="space-y-4">
        {(projects || []).map(({ plan, booking, sent, videos }, index) => (
          <div key={plan.id} className="bg-white rounded-lg shadow p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-semibold text-gray-800">
                Project {projects.length - index}
                {plan.createdAt && (
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    {new Date(plan.createdAt).toLocaleDateString("en-IN")}
                  </span>
                )}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">Plan: {plan.status}</span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* 1. The plan */}
              <div className="border border-gray-100 rounded p-3">
                <p className="text-xs text-gray-500 mb-2">1. Your plan</p>
                {plan.reviewToken ? (
                  <Link to={`/review/plan/${plan.reviewToken}`} className={buttonStyle}>
                    {plan.status === "Sent for Review" ? "Review Plan" : "View Plan"}
                  </Link>
                ) : (
                  <p className="text-sm text-gray-400">Not sent to you yet</p>
                )}
              </div>

              {/* 2. The shoot booking */}
              <div className="border border-gray-100 rounded p-3">
                <p className="text-xs text-gray-500 mb-2">2. Your shoot</p>
                {booking ? (
                  <>
                    <Link to={`/book/${booking.token}`} className={buttonStyle}>
                      {booking.status === "Booked" ? "View Booking" : "Book Your Shoot"}
                    </Link>
                    {booking.status === "Booked" && booking.date && (
                      <p className="text-xs text-green-700 mt-2">
                        ✓ {formatDate(booking.date)}, {getSlotLabel(booking.slotId)}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-400">Booking opens after the plan is approved</p>
                )}
              </div>

              {/* 3. Shoot completed + the shoot data (a file or a link) → to the admin */}
              <div className="border border-gray-100 rounded p-3">
                <p className="text-xs text-gray-500 mb-2">3. Shoot data</p>
                {!booking || booking.status !== "Booked" ? (
                  <p className="text-sm text-gray-400">Available after your shoot is booked</p>
                ) : sent && editingId !== booking.id ? (
                  <div className="text-sm">
                    <p className="text-green-700 font-medium mb-1">
                      ✓ Shoot completed{sent.shootDataAt ? ` ${formatDateTime(sent.shootDataAt)}` : ""}
                    </p>
                    <p className="text-xs text-gray-500 mb-1">Sent to {me?.businessName || "the admin"}:</p>
                    <SentMaterial material={sent.shootData} />
                    {sent.editorAssignedAt && (
                      <p className="mt-2 text-xs text-gray-500">✓ Sent to the editor (a change goes to them too)</p>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingId(booking.id)}
                      className="mt-2 block text-xs text-blue-600 hover:underline"
                    >
                      ✏️ Edit / Re-send
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-gray-500 mb-2">
                      {sent
                        ? "Change the shoot data you sent."
                        : "Shoot done? Upload the shoot data or paste a link, then click Shoot Completed."}
                    </p>
                    <FileOrLinkForm
                      initial={editingId === booking.id && sent ? sent.shootData : undefined}
                      onSend={(data) => handleShootData(booking, sent, data)}
                      sendRawFile
                      onCancel={editingId === booking.id ? () => setEditingId(null) : undefined}
                      buttonLabel={editingId === booking.id ? "Save Changes" : "Shoot Completed"}
                      linkLabel="Link to the shoot data (e.g. Google Drive)"
                      fileLabel="Shoot data file"
                    />
                  </>
                )}
              </div>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyProjectsPage;
