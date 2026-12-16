// The account profile at the top right of every admin tab.
//
// The button shows the logged-in account's logo (or its initials), business name and
// owner name. Clicking it opens a panel with the full profile and a "Log out" button.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getLoggedInAccount, logOut } from "../services/authService";
import { ROLES } from "../services/teamMemberService";

// "Lion Consultant" → "LC" (shown when there's no logo)
function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

// The round logo, or the initials when there is no logo
function Avatar({ account, size }) {
  const box = { width: size, height: size };
  if (account.logo) {
    return (
      <img
        src={account.logo}
        alt={`${account.businessName} logo`}
        style={box}
        className="rounded-full object-contain bg-white border border-gray-200 shrink-0"
      />
    );
  }
  return (
    <div
      style={{ ...box, fontSize: size * 0.4 }}
      className="rounded-full bg-blue-600 text-white font-semibold flex items-center justify-center shrink-0"
    >
      {initials(account.businessName)}
    </div>
  );
}

function ProfileMenu() {
  const navigate = useNavigate();
  const account = getLoggedInAccount();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close the panel when clicking anywhere else, or pressing Escape
  useEffect(() => {
    if (!open) return;
    function onClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!account) return null;
  const me = account.user || { name: account.ownerName, role: "admin" }; // the person logged in
  const isAdmin = me.role === "admin";

  async function handleLogOut() {
    await logOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="relative" ref={menuRef}>
      {/* The button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Account profile"
        className="flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50"
      >
        <Avatar account={account} size={36} />
        <span className="text-left leading-tight hidden sm:block">
          <span className="block text-sm font-semibold text-gray-800">{account.businessName}</span>
          <span className="block text-xs text-gray-500">{me.name} · {ROLES[me.role]}</span>
        </span>
        <span className="text-gray-400 text-xs">▾</span>
      </button>

      {/* The panel */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="p-5 flex items-center gap-4 border-b border-gray-100">
            <Avatar account={account} size={64} />
            <div className="min-w-0">
              <div className="font-bold text-gray-800 truncate">{account.businessName}</div>
              <div className="text-sm text-gray-500">{account.businessCategory}</div>
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-medium">
                {ROLES[me.role]}
              </span>
            </div>
          </div>

          <dl className="p-5 space-y-3 text-sm">
            {!isAdmin && (
              <>
                <div>
                  <dt className="text-xs text-gray-500">Logged in as</dt>
                  <dd className="text-gray-800">{me.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Your login email</dt>
                  <dd className="text-gray-800 break-all">{me.email}</dd>
                </div>
              </>
            )}
            <div>
              <dt className="text-xs text-gray-500">Owner</dt>
              <dd className="text-gray-800">{account.ownerName}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">Phone</dt>
              <dd className="text-gray-800">{account.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">{isAdmin ? "Email" : "Business email"}</dt>
              <dd className="text-gray-800 break-all">
                {account.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">Member since</dt>
              <dd className="text-gray-800">
                {new Date(account.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              </dd>
            </div>
          </dl>

          <div className="p-3 border-t border-gray-100">
            <button
              type="button"
              onClick={handleLogOut}
              className="w-full px-4 py-2 rounded border border-red-200 text-red-600 hover:bg-red-50"
            >
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfileMenu;
