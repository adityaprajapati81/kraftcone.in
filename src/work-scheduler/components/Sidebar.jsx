// The left-side menu.
//
// To add a menu item: add an object to the menuItems list below.
//   label → text shown in the menu
//   path  → the URL it opens (must also exist in App.jsx)
//   ready → set to true when the page is built; false shows it greyed out as "Soon"
//
// At the bottom is the "Notifications" link with the number of unread notifications.
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import { countUnread } from "../services/notificationService";
import { getMyRole } from "../services/authService";

//   roles → who sees it in the menu ("admin" sees everything)
const menuItems = [
  { label: "Clients", path: "/clients", ready: true, roles: ["admin"] },
  { label: "Planning", path: "/plans", ready: true, roles: ["admin"] },
  { label: "Shoot Schedule", path: "/schedule", ready: true, roles: ["admin"] },
  { label: "Shoot Team", path: "/shoot-team", ready: true, roles: ["admin", "shooter"] },
  { label: "Editors", path: "/editors", ready: true, roles: ["admin", "editor"] },
  { label: "Edited Videos", path: "/videos", ready: true, roles: ["admin"] },
  { label: "Social Media", path: "/social-media", ready: true, roles: ["admin", "social"] },
  { label: "Dashboard", path: "/dashboard", ready: true, roles: ["admin"] },
  { label: "Team", path: "/team", ready: true, roles: ["admin"] },
  { label: "My Projects", path: "/my-projects", ready: true, roles: ["client"] },
];

// Style for a clickable menu link (highlighted when it's the current page)
function linkStyle({ isActive }) {
  return isActive
    ? "flex items-center justify-between px-3 py-2 rounded bg-blue-600"
    : "flex items-center justify-between px-3 py-2 rounded hover:bg-gray-800";
}

function Sidebar() {
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation(); // changes every time the admin opens another page
  const role = getMyRole();
  const isAdmin = role === "admin";
  const myMenu = menuItems.filter((item) => item.roles.includes(role));

  useEffect(() => {
    if (!isAdmin) return; // only the admin gets notifications
    async function refreshCount() {
      setUnreadCount(await countUnread());
    }

    refreshCount(); // refresh when the page changes

    // Also refresh when:
    //  - "storage": the client answers in another browser tab
    //  - "notifications-updated": the Notifications page marks them as read
    window.addEventListener("storage", refreshCount);
    window.addEventListener("notifications-updated", refreshCount);

    // Stop listening when the sidebar is removed (React clean-up)
    return () => {
      window.removeEventListener("storage", refreshCount);
      window.removeEventListener("notifications-updated", refreshCount);
    };
  }, [location, isAdmin]);

  return (
    <aside className="w-64 bg-gray-900 text-white p-6 flex flex-col">
      <h1 className="text-xl font-bold">Work Scheduler</h1>
      {/* A normal link (not NavLink): it leaves the scheduler for the Kraftcone home page */}
      <a href="/" className="text-sm text-gray-400 hover:text-white mt-1 mb-8">
        ← Kraftcone website
      </a>

      <nav className="flex flex-col gap-1">
        {myMenu.map((item) => {
          // Pages that are not built yet: show greyed out, not clickable
          if (!item.ready) {
            return (
              <div
                key={item.path}
                className="flex items-center justify-between px-3 py-2 rounded text-gray-500 cursor-not-allowed"
              >
                {item.label}
                <span className="text-xs">Soon</span>
              </div>
            );
          }

          // Pages that are ready: clickable link
          return (
            <NavLink key={item.path} to={item.path} className={linkStyle}>
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Notifications link, pushed to the bottom with mt-auto */}
      {isAdmin && (
      <div className="mt-auto pt-6 border-t border-gray-800">
        <NavLink to="/notifications" className={linkStyle}>
          Notifications
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
              {unreadCount}
            </span>
          )}
        </NavLink>
      </div>
      )}
    </aside>
  );
}

export default Sidebar;
