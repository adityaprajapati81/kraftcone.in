// All admin notification functions live in this file.
//
// Every time something happens in a step (client registered, plan sent,
// client approved the plan, ...), the page calls addNotification().
// The admin sees them on the Notifications page, and the sidebar shows
// how many are unread.
//
// Saved on the server (Hostinger MySQL). The server only sends each person their own work.

import { readList, writeList } from "./storage"; // the lists on the server
const STORAGE_KEY = "notifications";

// Helper: save the changes to the server
function saveNotifications(list) {
  return writeList(STORAGE_KEY, list);
}

// Get all notifications, newest first
export async function getNotifications() {
  const list = await readList(STORAGE_KEY);
  return list.sort((a, b) => b.id - a.id);
}

// Add a new notification.
//   message → the text the admin will read
//   link    → (optional) the page to open when the admin clicks "View", e.g. "/plans"
export async function addNotification(message, link = "") {
  const list = await getNotifications();
  list.push({
    id: Date.now(),
    message: message,
    link: link,
    read: false,
    createdAt: new Date().toISOString(),
  });
  await saveNotifications(list);
}

// How many notifications the admin hasn't seen yet
export async function countUnread() {
  const list = await getNotifications();
  return list.filter((n) => !n.read).length;
}

// Mark every notification as read
export async function markAllAsRead() {
  const list = await getNotifications();
  await saveNotifications(list.map((n) => ({ ...n, read: true })));
}
