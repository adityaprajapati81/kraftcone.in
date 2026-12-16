// All plan data functions live in this file.
//   Step 2 (admin): create, edit and delete plans
//   Step 3 (client): send the plan for review, and save the client's answer
//                    (Approved, Changes Requested or Rejected)
//
// A "plan" describes the work we will do for one client.
// Each plan is linked to a client using clientId.
//
// Saved on the server (Hostinger MySQL). The server only sends each person their own work.

import { readList, writeList } from "./storage"; // the lists on the server
import { openLink } from "./api"; // private links
import { pageLink } from "../config"; // the scheduler's address on the website
const STORAGE_KEY = "plans";

// Helper: save the changes to the server
function savePlans(plans) {
  return writeList(STORAGE_KEY, plans);
}

// Helper: make a random code for the client's private review link.
function makeToken() {
  // 24 random characters, made with the browser's secure random generator
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Step 2: basic plan functions ----------

// Get the list of all plans
export async function getPlans() {
  return readList(STORAGE_KEY);
}

// Get one plan by id (returns undefined if not found)
export async function getPlanById(id) {
  const plans = await getPlans();
  return plans.find((plan) => plan.id === Number(id));
}

// Save a new plan and return it
export async function addPlan(planData) {
  const plans = await getPlans();

  const newPlan = {
    ...planData,
    clientId: Number(planData.clientId),
    id: Date.now(),
    status: "Draft", // Step 3 changes this to "Sent for Review", "Approved", "Changes Requested" or "Rejected"
    reviewToken: "", // filled in when the plan is first sent for review
    reviewHistory: [], // every send / approve / change request is added here
    createdAt: new Date().toISOString(),
  };

  plans.push(newPlan);
  await savePlans(plans);
  return newPlan;
}

// Update an existing plan
export async function updatePlan(id, planData) {
  const plans = await getPlans();

  const updated = plans.map((plan) =>
    plan.id === Number(id)
      ? {
          ...plan,
          ...planData,
          clientId: Number(planData.clientId),
          updatedAt: new Date().toISOString(),
        }
      : plan
  );

  await savePlans(updated);
}

// Delete a plan by id
export async function deletePlan(id) {
  const plans = await getPlans();
  await savePlans(plans.filter((plan) => plan.id !== Number(id)));
}

// Delete every plan of one client (used when a client is deleted)
export async function deletePlansByClient(clientId) {
  const plans = await getPlans();
  await savePlans(plans.filter((plan) => plan.clientId !== Number(clientId)));
}

// Count how many plans a client has
export async function countPlansByClient(clientId) {
  const plans = await getPlans();
  return plans.filter((plan) => plan.clientId === Number(clientId)).length;
}

// ---------- Step 3: client review ----------

// The full web address the client opens to review a plan
export function getReviewLink(token) {
  return pageLink(`/review/plan/${token}`);
}

// Admin sends the plan to the client.
// Creates the review link (only the first time) and returns the updated plan.
export async function sendPlanForReview(id) {
  const plans = await getPlans();
  const now = new Date().toISOString();
  let sentPlan;

  const updated = plans.map((plan) => {
    if (plan.id !== Number(id)) return plan;

    sentPlan = {
      ...plan,
      reviewToken: plan.reviewToken || makeToken(),
      status: "Sent for Review",
      reviewHistory: [
        ...(plan.reviewHistory || []),
        { action: "Sent for Review", comment: "", date: now },
      ],
    };
    return sentPlan;
  });

  await savePlans(updated);
  return sentPlan;
}

// Find a plan from the code in the client's review link
// (looks in every account, because the client isn't logged in)
export async function getPlanByToken(token) {
  return openLink("plan", token);
}

// Save the client's answer.
//   decision → "Approved", "Changes Requested" or "Rejected"
//   comment  → the changes the client wants (empty for Approved / Rejected)
export async function saveClientReview(token, decision, comment = "") {
  const plans = await getPlans();
  const now = new Date().toISOString();

  const updated = plans.map((plan) => {
    if (plan.reviewToken !== token) return plan;

    return {
      ...plan,
      status: decision,
      reviewHistory: [
        ...(plan.reviewHistory || []),
        { action: decision, comment: comment, date: now },
      ],
    };
  });

  await savePlans(updated);
}

// The client's most recent comment (the changes they asked for).
// Returns "" if there isn't one.
export function getLatestClientComment(plan) {
  const history = plan.reviewHistory || [];
  const answers = history.filter(
    (item) => item.action === "Changes Requested" || item.action === "Rejected"
  );
  return answers.length > 0 ? answers[answers.length - 1].comment : "";
}
