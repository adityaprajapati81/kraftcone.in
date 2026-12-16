// All client data functions live in this file.
//
// Saved on the server (Hostinger MySQL). The server only sends each person their own work.

import { readList, writeList } from "./storage"; // the lists on the server
const STORAGE_KEY = "clients";

// Helper: save the changes to the server
function saveClients(clients) {
  return writeList(STORAGE_KEY, clients);
}

// Get the list of all clients
export async function getClients() {
  return readList(STORAGE_KEY);
}

// Get one client by id (returns undefined if not found)
export async function getClientById(id) {
  const clients = await getClients();
  return clients.find((client) => client.id === Number(id));
}

// Save a new client and return it
export async function addClient(clientData) {
  const clients = await getClients();

  const newClient = {
    ...clientData,
    id: Date.now(), // simple unique id (the database will create real ids later)
    status: "Registered", // Step 1 done. Later steps will change this.
    createdAt: new Date().toISOString(),
  };

  clients.push(newClient);
  await saveClients(clients);
  return newClient;
}

// Update an existing client's details
export async function updateClient(id, clientData) {
  const clients = await getClients();

  const updated = clients.map((client) =>
    client.id === Number(id)
      ? { ...client, ...clientData, updatedAt: new Date().toISOString() }
      : client
  );

  await saveClients(updated);
}

// Delete a client by id
export async function deleteClient(id) {
  const clients = await getClients();
  const remaining = clients.filter((client) => client.id !== Number(id));
  await saveClients(remaining);
}

// Check if a business name is already registered (ignores capital letters and spaces).
// When editing, pass the client's own id as ignoreId so it doesn't match itself.
export async function isBusinessNameTaken(businessName, ignoreId = null) {
  const clients = await getClients();
  const nameToCheck = businessName.trim().toLowerCase();
  return clients.some(
    (client) =>
      client.id !== Number(ignoreId) &&
      client.businessName.trim().toLowerCase() === nameToCheck
  );
}
