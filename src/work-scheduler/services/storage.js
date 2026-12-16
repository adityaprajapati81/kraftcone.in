// Reading and saving the work lists (clients, plans, bookings, teams, editJobs,
// notifications) on the server.
//
// The service files work like this:
//     const list = await readList("clients");   ← get the list from the server
//     ...change the list...
//     await writeList("clients", list);         ← save it
//
// writeList compares the list with the one that was read, and sends the server ONLY
// what changed: new items, changed fields, removed items. So:
//   - the server can check every single change (who may change what), and
//   - two people working at the same time don't overwrite each other's work.
import { request } from "./api";

// The lists as they were last read (to see what changed)
const lastRead = {};

// Get a list from the server (only the items this person may see)
export async function readList(listName) {
  const list = await request("GET", `/records/${listName}`);
  lastRead[listName] = new Map(list.map((item) => [item.id, JSON.stringify(item)]));
  return list;
}

// Save a list: send only the changes since readList
export async function writeList(listName, list) {
  const before = lastRead[listName] || new Map();
  const stillThere = new Set();

  for (const item of list) {
    const old = before.get(item.id);
    if (old === undefined) {
      // A new item: the server gives it its real id
      const { id: _tempId, ...fields } = item; // eslint-disable-line no-unused-vars
      const saved = await request("POST", `/records/${listName}`, fields);
      item.id = saved.id; // so the page gets the real id
      continue;
    }
    stillThere.add(item.id);
    // Only the fields that changed
    const oldItem = JSON.parse(old);
    const changes = {};
    for (const key of Object.keys(item)) {
      if (key !== "id" && JSON.stringify(item[key]) !== JSON.stringify(oldItem[key])) changes[key] = item[key];
    }
    if (Object.keys(changes).length > 0) {
      await request("PATCH", `/records/${listName}/${item.id}`, changes);
    }
  }

  // Removed items
  for (const id of before.keys()) {
    if (!stillThere.has(id)) await request("DELETE", `/records/${listName}/${id}`);
  }

  lastRead[listName] = new Map(list.map((item) => [item.id, JSON.stringify(item)]));
}
