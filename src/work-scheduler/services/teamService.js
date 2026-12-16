// All shoot team functions live in this file (Step 5).
//
// A "team" is the people sent to do one client's shoot:
//   {
//     id, planId, clientId,
//     shooterIds: [ 5, 8 ],                ← the team members (role Shooter) doing this shoot
//     members: [ { userId, name, phone }, ... ],  ← their names and phones
//     token,                               ← the private code in the shooter's link
//     status,                              ← see below
//     completedAt,                         ← when "Shooting Completed" was clicked
//     rawData: { type, link, fileId, fileName, fileSize },  ← what the shooter sent
//     rawDataAt                            ← when the raw data was sent
//   }
//
//   status "Assigned"          → the team is saved, the shoot hasn't happened yet
//   status "Shoot Completed"   → the shooter clicked "Shooting Completed"
//   status "Raw Data Received" → the shooter sent the file or link
//
// The raw data stays here until an editor is assigned (Step 6).
//
// Saved on the server. A shooter only receives the teams they are in.

import { readList, writeList } from "./storage"; // the lists on the server
import { openLink } from "./api"; // private links
import { pageLink } from "../config"; // the scheduler's address on the website
import { deleteFile } from "./fileStorageService";
import { getShootData, sendShooterRawData } from "./shootDataService";

const STORAGE_KEY = "teams";

// Helper: save the changes to the server
function saveTeams(teams) {
  return writeList(STORAGE_KEY, teams);
}

// Helper: make a random code for the shooter's private link
function makeToken() {
  // 24 random characters, made with the browser's secure random generator
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Helper: change one team (found by its token) and save
async function updateTeamByToken(token, changes) {
  const teams = await getTeams();
  const updated = teams.map((team) => (team.token === token ? { ...team, ...changes } : team));
  await saveTeams(updated);
}

// ---------- Reading ----------

export async function getTeams() {
  const teams = await readList(STORAGE_KEY);

  // Raw data saved in DJANGO (sent by the shooter, or the client's shoot data): use the
  // latest version from Django, because it may have been changed (Edit / Re-send) after it
  // went to the editor. (Django sends each person only what they may see; others keep the
  // saved copy.)
  const inDjango = (team) => (team.rawData && team.rawData.shootDataId) || team.rawDataFrom === "client";
  if (teams.some(inDjango)) {
    const latest = await getShootData().catch(() => []);
    for (const team of teams) {
      if (!inDjango(team)) continue;
      const item =
        team.rawData && team.rawData.shootDataId
          ? latest.find((i) => i.id === team.rawData.shootDataId)
          : latest.find((i) => i.source !== "shooter" && i.planId === team.planId);
      if (item) {
        team.rawData = item.shootData;
        team.rawDataChangedAt = item.shootDataChangedAt || team.rawDataChangedAt;
      }
    }
  }
  return teams;
}

// The team of one plan (or undefined if no team is assigned yet)
export async function getTeamByPlan(planId) {
  const teams = await getTeams();
  return teams.find((team) => team.planId === Number(planId));
}

// Find a team from the code in the shooter's link.
// Needs the shooter (or the admin) to be logged in; otherwise undefined.
export async function getTeamByToken(token) {
  try {
    return await openLink("shoot", token);
  } catch {
    return undefined; // not logged in, or not this person's shoot
  }
}

// The full web address the shooter opens
export function getShooterLink(token) {
  return pageLink(`/shoot/${token}`);
}

// A WhatsApp link that sends one team member their shoot details.
// It has ONLY the login link (no direct link to the shoot): the shooter must log in.
// The link is on its own line, so WhatsApp makes it clickable.
// eslint-disable-next-line no-unused-vars
export function getShooterWhatsAppLink(member, clientName, shootWhen, token) {
  const message =
    `Hello ${member.name}, you are assigned to the shoot for ${clientName} on ${shootWhen}.\n\n` +
    `Log in here:\n` +
    `${pageLink("/login")}\n\n` +
    `Then open your Shoot Team tab. After the shoot, click "Shoot Completed" and send the shoot data there.`;
  return `https://wa.me/91${member.phone}?text=${encodeURIComponent(message)}`;
}

// ---------- Admin ----------

// Save the team of a plan. Creates the team the first time, or updates
// the members if a team already exists (the link stays the same).
//   shooters → the chosen team members: [ { id, name, phone }, ... ]
export async function saveTeam(plan, shooters) {
  const teams = await getTeams();
  const existing = teams.find((team) => team.planId === plan.id);
  const shooterIds = shooters.map((s) => s.id);
  const members = shooters.map((s) => ({ userId: s.id, name: s.name, phone: s.phone || "" }));

  if (existing) {
    existing.shooterIds = shooterIds;
    existing.members = members;
    await saveTeams(teams);
    return existing;
  }

  const newTeam = {
    id: Date.now(),
    planId: plan.id,
    clientId: plan.clientId,
    shooterIds: shooterIds,
    members: members,
    token: makeToken(),
    status: "Assigned",
    completedAt: "",
    rawData: null,
    rawDataAt: "",
    createdAt: new Date().toISOString(),
  };
  teams.push(newTeam);
  await saveTeams(teams);
  return newTeam;
}

// Admin, Editors tab: the CLIENT sent the shoot data themselves (My Projects → "Shoot
// Completed"; saved in the Django backend). When it goes to an editor, the shoot's team
// gets it as its raw data (a team is made for the plan if it has none), so the editor finds
// it like a shooter's. For a file only the file's details and its download key are kept
// here: the file itself stays in Django.
//   item → one item of getShootData() (shootDataService.js), seen by the admin
export async function applyClientShootData(item) {
  const teams = await getTeams();
  const changes = {
    status: "Raw Data Received",
    rawData: item.shootData,
    rawDataAt: item.shootDataAt || new Date().toISOString(),
    rawDataFrom: "client",
  };
  const existing = teams.find((team) => team.planId === item.planId);
  if (existing) {
    Object.assign(existing, changes);
    await saveTeams(teams);
    return existing;
  }

  const newTeam = {
    id: Date.now(),
    planId: item.planId,
    clientId: item.clientId,
    shooterIds: [],
    members: [],
    token: makeToken(),
    completedAt: item.shootDataAt || "",
    createdAt: new Date().toISOString(),
    ...changes,
  };
  teams.push(newTeam);
  await saveTeams(teams);
  return newTeam;
}

// Delete every team of one client, and their uploaded files
// (used when a client is deleted)
export async function deleteTeamsByClient(clientId) {
  const teams = await getTeams();
  for (const team of teams) {
    if (team.clientId === Number(clientId) && team.rawData && team.rawData.fileId) {
      await deleteFile(team.rawData.fileId);
    }
  }
  await saveTeams(teams.filter((team) => team.clientId !== Number(clientId)));
}

// ---------- Shooter ----------

// The shooter clicked "Shooting Completed"
export async function markShootCompleted(token) {
  await updateTeamByToken(token, {
    status: "Shoot Completed",
    completedAt: new Date().toISOString(),
  });
}

// The shooter sent the raw data (a link or a file + the number of videos).
// The data itself is saved in the DJANGO backend (shootDataService.js); the team here only
// gets the status and a short reference to it (shootDataId, name, link), so the admin's
// pages keep working and always show the latest version (see getTeams).
//   team       → the shooter's team
//   rawData    → from <FileOrLinkForm sendRawFile countLabel=...>
//   clientName → the client's business name (to recognise it in Django)
export async function saveRawData(team, rawData, clientName = "") {
  const item = await sendShooterRawData(team, rawData, clientName);
  await updateTeamByToken(team.token, {
    status: "Raw Data Received",
    rawData: item.shootData,
    rawDataAt: new Date().toISOString(),
  });
}

// The shooter CHANGES the raw data after sending it (e.g. they sent the wrong folder).
// The status stays the same. Django replaces the old version (and deletes an old file).
export async function updateRawData(team, newRawData, clientName = "") {
  const item = await sendShooterRawData(team, newRawData, clientName);
  await updateTeamByToken(team.token, { rawData: item.shootData, rawDataChangedAt: new Date().toISOString() });
  // Raw data sent before this change was saved in PHP: delete that old file
  const old = team.rawData;
  if (old && old.type === "file" && old.fileId && old.source !== "django") {
    await deleteFile(old.fileId);
  }
}

// The number of videos the shooter sent, as text: "5 videos", "1 video".
// Returns "" if there is no number (raw data sent before this was added).
export function formatVideoCount(rawData) {
  const count = rawData && rawData.videoCount;
  if (!count) return "";
  return count === 1 ? "1 video" : `${count} videos`;
}
