// The frame used by every CLIENT page (the pages opened from a private link):
// a grey background with a white card in the middle. No admin sidebar.
//
// "children" means "whatever is put inside <ClientPageFrame> ... </ClientPageFrame>".
//
// Example:
//   <ClientPageFrame>
//     <h2>Hello</h2>
//   </ClientPageFrame>

//
// A team member who is LOGGED IN (e.g. a shooter who clicked "Open" on their Shoot
// Team tab) also sees a "← Back to my work" link at the top.
import { Link } from "react-router-dom";

import { getLoggedInAccount, getMyRole } from "../services/authService";
import { startTabFor } from "./AuthGuards";

function ClientPageFrame({ children }) {
  const loggedIn = Boolean(getLoggedInAccount());
  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        {loggedIn && (
          <Link to={startTabFor(getMyRole())} className="inline-block mb-2 text-sm text-blue-600 hover:underline">
            ← Back to my work
          </Link>
        )}
        <h1 className="text-center text-lg font-bold text-gray-700 mb-6">Work Scheduler</h1>
        <div className="bg-white rounded-lg shadow p-6 md:p-8">{children}</div>
      </div>
    </div>
  );
}

export default ClientPageFrame;
