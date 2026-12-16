// Shows the admin's notifications, newest first.
//
// When this page opens, all notifications are marked as read
// (so the number next to "Notifications" in the sidebar goes away).
// New ones are still highlighted in blue until the admin leaves the page.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getNotifications, markAllAsRead } from "../services/notificationService";

function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    async function load() {
      setNotifications(await getNotifications()); // keep the unread ones highlighted on screen
      await markAllAsRead(); // ...but mark them as read in storage
      window.dispatchEvent(new Event("notifications-updated")); // tell the sidebar to refresh
    }
    load();
  }, []);

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Notifications</h2>
        <p className="text-gray-500">Updates from every step of the work.</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        {notifications.length === 0 && (
          <p className="text-center text-gray-500 py-10">No notifications yet.</p>
        )}

        {notifications.map((item) => (
          <div
            key={item.id}
            className={
              "flex items-start justify-between gap-4 px-5 py-4 border-b border-gray-100 last:border-0 " +
              (item.read ? "" : "bg-blue-50")
            }
          >
            <div>
              <p className="text-gray-800">{item.message}</p>
              <p className="text-xs text-gray-500 mt-1">
                {new Date(item.createdAt).toLocaleString("en-IN")}
              </p>
            </div>
            {item.link && (
              <Link to={item.link} className="text-sm text-blue-600 hover:underline whitespace-nowrap">
                View
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default NotificationsPage;
