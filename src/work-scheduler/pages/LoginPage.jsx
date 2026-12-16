// LOGIN page:  /work-scheduler/login
//
// Everyone logs in here: first "Log in as" (Business Owner, Shooter, Editor, Social Media
// or Client), then email and password. The server checks that the role matches the
// account. After logging in each person goes to their own tab:
//   Admin → Dashboard · Shooter → Shoot Team · Editor → Editors ·
//   Social Media → Social Media · Client → Planning
//
// Opened from a PLAN LINK (/login?for=plan&plan=CODE): the dropdown has only Business
// Owner (Admin) and Client, and after logging in the person goes back to the plan.
//
// The Create Account page sends people here after the account is created, with a
// "your account has been created" message.
import { useState } from "react";
import { useLocation, useNavigate, useSearchParams, Link } from "react-router-dom";

import AuthFrame from "../components/AuthFrame";
import RolePicker from "../components/RolePicker";
import { ROLES } from "../services/teamMemberService";
import { logIn } from "../services/authService";
import { startTabFor, safeNext, clientLinkFrom } from "../components/AuthGuards";

function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // { accountCreated, email, role, from } passed by other pages. A link can also say
  // ?role=editor&next=/editors (the link sent to an editor who already has an account).
  const info = {
    ...(location.state || {}),
    role: location.state?.role || searchParams.get("role") || undefined,
    email: location.state?.email || (searchParams.get("email") || "").slice(0, 200) || undefined,
    from: location.state?.from || safeNext(searchParams.get("next")) || undefined,
  };
  // Opened from a client's PLAN link or edited VIDEO link: back to it after logging in
  const clientLink = clientLinkFrom(location.search);
  const planToken = clientLink ? clientLink.token : "";
  const planQuery = clientLink ? clientLink.query : "";
  const onlyRoles = planToken ? ["admin", "client"] : null;

  const [role, setRole] = useState(ROLES[info.role] && (!onlyRoles || onlyRoles.includes(info.role)) ? info.role : planToken ? "client" : "admin");
  const [email, setEmail] = useState(info.email || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password");
      return;
    }
    setSaving(true);
    let startTab;
    try {
      const me = await logIn(email, password, role);
      startTab = startTabFor(me.user.role);
    } catch (err) {
      setError(err.message);
      setSaving(false);
      return;
    }
    // Go to the tab they wanted (if they were sent here), otherwise their own start tab.
    // (If that tab isn't for their role, they're sent to their own tab.)
    if (clientLink) {
      navigate(clientLink.back, { replace: true }); // back to the plan or the video
      return;
    }
    navigate(info.from && info.from !== "/" ? info.from : startTab, { replace: true });
  }

  return (
    <AuthFrame title="Log in" subtitle={
        clientLink
          ? clientLink.kind === "video"
            ? "Log in to see your edited video."
            : "Log in to review your plan."
          : "Log in to your Work Scheduler account."
      }>
      {info.accountCreated && (
        <div className="bg-green-50 text-green-800 rounded p-4 mb-4 text-sm">
          ✓ Your account has been created. Log in with <strong>{info.email}</strong>{" "}
          to start.
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <RolePicker
          only={onlyRoles}
          label="Log in as"
          value={role}
          onChange={(newRole) => {
            setRole(newRole);
            setError("");
          }}
        />

        <div className="mb-4">
          <label htmlFor="loginEmail" className="block text-sm font-medium text-gray-700 mb-1">
            {role === "admin" ? "Business Email" : "Email"}
          </label>
          <input
            id="loginEmail"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            placeholder="e.g. info@lionconsultant.com"
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-2">
          <label htmlFor="loginPassword" className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <div className="relative">
            <input
              id="loginPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              className="w-full border border-gray-300 rounded px-3 py-2 pr-16 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-600 hover:underline"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="mt-5 w-full px-5 py-3 rounded bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="text-center text-sm text-gray-600 mt-6">
        Don't have an account?{" "}
        <Link to={planToken ? `/create-account${planQuery}` : `/create-account?role=${role}`} state={{ from: info.from }} className="text-blue-600 hover:underline">
          Create one
        </Link>
      </p>
    </AuthFrame>
  );
}

export default LoginPage;
