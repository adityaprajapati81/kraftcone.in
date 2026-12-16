// A small coloured label that shows a status, e.g. "Registered" or "Draft".
//
// To give a new status its own colour, add it to statusColors below.
// Any status not in the list is shown in grey.
//
// Example:  <StatusBadge status="Draft" />

const statusColors = {
  // Client statuses
  Registered: "bg-green-100 text-green-700",
  Planning: "bg-yellow-100 text-yellow-700",
  "Plan Sent for Review": "bg-blue-100 text-blue-700",
  "Plan Approved": "bg-green-100 text-green-700",
  "Plan Rejected": "bg-red-100 text-red-700",
  "Shoot Link Sent": "bg-blue-100 text-blue-700",
  "Shoot Scheduled": "bg-purple-100 text-purple-700",
  "Team Assigned": "bg-purple-100 text-purple-700",
  "Shoot Completed": "bg-teal-100 text-teal-700",
  "Raw Data Received": "bg-green-100 text-green-700",
  "Editor Assigned": "bg-indigo-100 text-indigo-700",
  "Editing Completed": "bg-teal-100 text-teal-700",
  "Edited Video Received": "bg-green-100 text-green-700",
  "Video Sent to Client": "bg-blue-100 text-blue-700",
  "Video Approved": "bg-green-100 text-green-700",
  "Posted on Social Media": "bg-pink-100 text-pink-700",
  "Video Changes Requested": "bg-orange-100 text-orange-700",
  "Video Rejected": "bg-red-100 text-red-700",
  "Re-editing": "bg-indigo-100 text-indigo-700",
  Completed: "bg-green-600 text-white",

  // Plan statuses
  Draft: "bg-gray-200 text-gray-700",
  "Sent for Review": "bg-blue-100 text-blue-700",
  Approved: "bg-green-100 text-green-700",
  Rejected: "bg-red-100 text-red-700",

  // Used by both clients and plans
  "Changes Requested": "bg-orange-100 text-orange-700",
};

function StatusBadge({ status }) {
  const color = statusColors[status] || "bg-gray-100 text-gray-600";

  return (
    <span className={`px-2 py-1 rounded-full text-xs whitespace-nowrap ${color}`}>
      {status}
    </span>
  );
}

export default StatusBadge;
