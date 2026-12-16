// "I am a …" — the role dropdown at the top of Create Account and Login.
//   Business Owner (Admin) · Shooter · Editor · Social Media · Client
import { SIGNUP_ROLES } from "../services/teamMemberService";

//   only → limit the choices, e.g. ["admin", "client"] on the pages opened from a plan link
function RolePicker({ value, onChange, label = "I am a", only }) {
  const choices = only ? SIGNUP_ROLES.filter((role) => only.includes(role.id)) : SIGNUP_ROLES;
  return (
    <div className="mb-6">
      <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
        {label}<span className="text-red-500"> *</span>
      </label>
      <select
        id="role"
        name="role"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {choices.map((role) => (
          <option key={role.id} value={role.id}>
            {role.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default RolePicker;
