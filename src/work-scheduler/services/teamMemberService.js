// The TEAM: the people the admin adds, each with their own login and ONE role:
//   "shooter" → sees only the shoots they're assigned to (Shoot Team tab)
//   "editor"  → sees only the editing work assigned to them (Editors tab)
//   "social"  → sees only the videos assigned to them to post (Social Media tab)
// The admin (business owner) sees everything.
//
// A member looks like: { id, name, role, phone, email, createdAt }
// (people who aren't the admin only get id, name and role)
import { request } from "./api";

export const ROLES = {
  admin: "Admin",
  shooter: "Shooter",
  editor: "Editor",
  social: "Social Media",
  client: "Client",
};

// The choices on Create Account and Login ("I am a …")
export const SIGNUP_ROLES = [
  { id: "admin", label: "Business Owner (Admin)" },
  { id: "shooter", label: "Shooter" },
  { id: "editor", label: "Editor" },
  { id: "social", label: "Social Media" },
  { id: "client", label: "Client" },
];

// The roles the admin can give to a team member
export const TEAM_ROLES = ["shooter", "editor", "social"];

// Everyone in the team (the admin included), sorted by name
export async function getTeamMembers() {
  return request("GET", "/team");
}

// Only the members with this role, e.g. getMembersWithRole("shooter")
export async function getMembersWithRole(role) {
  const team = await getTeamMembers();
  return team.filter((member) => member.role === role);
}

// Admin: add a member. details → { name, phone, email, role, password }
// (options.quiet: no pop-up for an error, the page shows it)
export async function addTeamMember(details, options = {}) {
  return request("POST", "/team", details, options);
}

// Admin: change name, phone, email, or set a new password ({ password: "..." })
export async function updateTeamMember(id, changes, options = {}) {
  return request("PATCH", `/team/${id}`, changes, options);
}

// Admin: the business JOIN CODE (e.g. "K7QM-3XRA"). Shooters, editors, social media
// people and clients type it on Create Account to join this business.
export async function getJoinCode() {
  const answer = await request("GET", "/team/join-code");
  return answer.code;
}

// Admin: make a new join code. The old one stops working (people already in stay in).
export async function renewJoinCode() {
  const answer = await request("POST", "/team/join-code");
  return answer.code;
}

// Admin: remove a member (they can't log in anymore; their name stays on past work)
export async function removeTeamMember(id, options = {}) {
  await request("DELETE", `/team/${id}`, undefined, options);
}
