// The Work Scheduler page of the Kraftcone website.
// It decides which scheduler page to show for each URL (this is called "routing").
//
// Every address here is inside BASE_PATH (see config.js): the route "/editors"
// is opened at /work-scheduler/editors. The Kraftcone site's App.jsx shows this
// component for every address that starts with /work-scheduler.
//
// The data is saved on the server (the api/ folder on Hostinger, with a MySQL database).
//
// WHO SEES WHAT (roles):
//   Admin (business owner)  → every tab
//   Shooter                 → only "Shoot Team", with only their own shoots
//   Editor                  → only "Editors", with only their own editing work
//   Social Media            → only "Social Media", with only their own videos to post
//   Client                  → only "My Projects" (View Plan opens their plan review)
//                             (buttons to their booking and videos)
// <RequireRole roles={[...]}> below keeps other roles out of a tab, and the server
// sends each person only their own work.
//
// To add a new page later:
//   1. Create the page file inside src/pages/
//   2. Import it below
//   3. Add a new <Route path="..." element={<YourPage />} />
import { Component } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { BASE_PATH, addTrailingSlash } from "./config";
import "./work-scheduler.css";
import Layout from "./components/Layout";
import { StartRedirect, RequireLogin, RequireRole, GuestOnly } from "./components/AuthGuards";
import ClientListPage from "./pages/ClientListPage";
import ClientFormPage from "./pages/ClientFormPage";
import PlanListPage from "./pages/PlanListPage";
import PlanFormPage from "./pages/PlanFormPage";
import NotificationsPage from "./pages/NotificationsPage";
import ClientPlanReviewPage from "./pages/ClientPlanReviewPage";
import SchedulePage from "./pages/SchedulePage";
import ClientSchedulePage from "./pages/ClientSchedulePage";
import ShootTeamPage from "./pages/ShootTeamPage";
import AssignTeamPage from "./pages/AssignTeamPage";
import ShooterPage from "./pages/ShooterPage";
import ShooterUploadPage from "./pages/ShooterUploadPage";
import EditorsPage from "./pages/EditorsPage";
import EditorJobPage from "./pages/EditorJobPage";
import EditorUploadPage from "./pages/EditorUploadPage";
import VideosPage from "./pages/VideosPage";
import ClientVideoPage from "./pages/ClientVideoPage";
import DashboardPage from "./pages/DashboardPage";
import SocialMediaPage from "./pages/SocialMediaPage";
import CreateAccountPage from "./pages/CreateAccountPage";
import LoginPage from "./pages/LoginPage";
import TeamPage from "./pages/TeamPage";
import MyProjectsPage from "./pages/MyProjectsPage";

// The message shown if a page crashes (so the visitor never sees an empty white page)
function ProblemMessage() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-lg shadow p-8 max-w-md text-center">
        <h1 className="text-xl font-bold text-gray-800 mb-2">Something went wrong</h1>
        <p className="text-gray-600 mb-6">This page had a problem. Please try again.</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
          >
            Try again
          </button>
          <a href="/" className="px-4 py-2 rounded border border-gray-300 text-gray-700 hover:bg-gray-50">
            Kraftcone website
          </a>
        </div>
      </div>
    </div>
  );
}

// Safety net: if a page crashes while showing, show a message instead of a white page.
// (React needs a "class" component for this.)
class CrashGuard extends Component {
  constructor(props) {
    super(props);
    this.state = { crashed: false };
  }

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    return this.state.crashed ? <ProblemMessage /> : this.props.children;
  }
}

function WorkSchedulerApp() {
  return (
    // "ws-app": the scheduler's styles only work inside this box, so they
    // can't change the look of the rest of the Kraftcone website
    <div className="ws-app">
      <CrashGuard>
        <SchedulerPages />
      </CrashGuard>
    </div>
  );
}

// Every scheduler page and its address
function SchedulerPages() {
  addTrailingSlash(); // /work-scheduler → /work-scheduler/
  return (
    // The "/" at the end keeps the start page at /work-scheduler/ (with the slash)
    <BrowserRouter basename={BASE_PATH + "/"}>
      <Routes>
        {/* ===== START ADDRESS: https://kraftcone.in/work-scheduler/ =====
            Logged in → Dashboard. Not logged in → Create Account (with a "Log in" link) */}
        <Route path="/" element={<StartRedirect />} />

        {/* ===== ADMIN PAGES =====
            Only for logged-in people (RequireLogin). Every page inside is shown with the
            sidebar and the top bar with the account profile (Layout) around it */}
        <Route
          element={
            <RequireLogin>
              <Layout />
            </RequireLogin>
          }
        >
          {/* Step 1: Client registration */}
          <Route path="/clients" element={<RequireRole roles={["admin"]}><ClientListPage /></RequireRole>} />
          <Route path="/clients/new" element={<RequireRole roles={["admin"]}><ClientFormPage /></RequireRole>} />
          {/* ":id" means this part of the URL is the client's id, e.g. /clients/123/edit */}
          <Route path="/clients/:id/edit" element={<RequireRole roles={["admin"]}><ClientFormPage /></RequireRole>} />

          {/* Step 2: Planning */}
          <Route path="/plans" element={<RequireRole roles={["admin"]}><PlanListPage /></RequireRole>} />
          {/* ":clientId" is the client the plan is for, e.g. /plans/new/123 */}
          <Route path="/plans/new/:clientId" element={<RequireRole roles={["admin"]}><PlanFormPage /></RequireRole>} />
          <Route path="/plans/:id/edit" element={<RequireRole roles={["admin"]}><PlanFormPage /></RequireRole>} />

          {/* Step 4: Shoot schedule */}
          <Route path="/schedule" element={<RequireRole roles={["admin"]}><SchedulePage /></RequireRole>} />

          {/* Step 5: Shoot team. ":planId" is the plan the team is for */}
          <Route path="/shoot-team" element={<RequireRole roles={["admin", "shooter"]}><ShootTeamPage /></RequireRole>} />
          <Route path="/shoot-team/assign/:planId" element={<RequireRole roles={["admin"]}><AssignTeamPage /></RequireRole>} />

          {/* Step 7: Editors */}
          <Route path="/editors" element={<RequireRole roles={["admin", "editor"]}><EditorsPage /></RequireRole>} />

          {/* Step 8: Edited videos (send them to the client) */}
          <Route path="/videos" element={<RequireRole roles={["admin"]}><VideosPage /></RequireRole>} />

          {/* Step 10: Social media (post the approved video) */}
          <Route path="/social-media" element={<RequireRole roles={["admin", "social"]}><SocialMediaPage /></RequireRole>} />

          {/* Dashboard (completed work = posted on social media) */}
          <Route path="/dashboard" element={<RequireRole roles={["admin"]}><DashboardPage /></RequireRole>} />

          {/* Team: the admin adds shooters, editors and social media people (with logins) */}
          <Route path="/team" element={<RequireRole roles={["admin"]}><TeamPage /></RequireRole>} />

          {/* A client's own page (a client logged in) */}
          <Route path="/my-projects" element={<RequireRole roles={["client"]}><MyProjectsPage /></RequireRole>} />

          {/* Notifications (all steps) */}
          <Route path="/notifications" element={<RequireRole roles={["admin"]}><NotificationsPage /></RequireRole>} />
        </Route>

        {/* ===== ACCOUNT PAGES (no sidebar) =====
            Already logged in? Then these go straight to the person's start tab (GuestOnly) */}
        <Route path="/create-account" element={<GuestOnly><CreateAccountPage /></GuestOnly>} />
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />

        {/* ===== CLIENT PAGES =====
            Opened from a private link. No sidebar, because the client sees these. */}

        {/* Step 3: Client reviews the plan. ":token" is the private code in the link */}
        <Route path="/review/plan/:token" element={<ClientPlanReviewPage />} />

        {/* Step 4: Client books the shoot date and time */}
        <Route path="/book/:token" element={<ClientSchedulePage />} />

        {/* Step 8: Client sees the edited video */}
        <Route path="/video/:token" element={<ClientVideoPage />} />

        {/* ===== SHOOTER PAGES =====
            Opened from the link the admin sends to the shoot team. No sidebar. */}

        {/* Step 5: Shoot details + "Shooting Completed" button */}
        <Route path="/shoot/:token" element={<ShooterPage />} />
        {/* Step 5: Send File or Link (raw shoot data) */}
        <Route path="/shoot/:token/upload" element={<ShooterUploadPage />} />

        {/* ===== EDITOR PAGES =====
            Opened from the link the admin sends to the editor. No sidebar. */}

        {/* Step 7: The raw data to edit + "Work Completed" button */}
        <Route path="/edit/:token" element={<EditorJobPage />} />
        {/* Step 8: Send Edited File or Link */}
        <Route path="/edit/:token/upload" element={<EditorUploadPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default WorkSchedulerApp;
