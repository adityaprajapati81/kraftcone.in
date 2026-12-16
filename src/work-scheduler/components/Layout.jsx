// Layout = the frame around every admin page: sidebar on the left; on the right a top
// bar with the account profile, and the page content under it.
// <Outlet /> is the spot where the current page (from WorkSchedulerApp.jsx) is shown.
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import ProfileMenu from "./ProfileMenu";

function Layout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="flex-1 min-w-0">
        {/* Top bar: the logged-in account's profile on the right, on every tab */}
        <header className="flex justify-end px-8 py-3 border-b border-gray-200 bg-white sticky top-0 z-40">
          <ProfileMenu />
        </header>

        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
