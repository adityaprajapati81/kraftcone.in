// CREATE ACCOUNT page:  /work-scheduler/create-account
//
// The business owner (the admin) creates their Work Scheduler account.
//
// First "I am a": Business Owner (Admin), Shooter, Editor, Social Media or Client.
//
// Business Owner → creates a NEW business: logo (optional), business name, category,
//   owner name, phone, business email (no Gmail etc.), password, puzzle.
// Shooter / Editor / Social Media / Client → joins a business with its JOIN CODE (the
//   admin finds it on the Team tab): join code, name, (client: their business name),
//   phone, email, password, puzzle. They're in the business at once.
//
// Opened from a PLAN LINK (/create-account?for=plan&plan=CODE): the dropdown has only
// Business Owner (Admin) and Client. A client needs no join code and no business name:
// the plan link tells which business and client it is. After Log in → back to the plan.
//
// "Create Account" sends the form to the server, which checks it again and saves the
// account. Then the page goes to the Login page.
import { useEffect, useState } from "react";
import { useNavigate, useLocation, useSearchParams, Link } from "react-router-dom";

import AuthFrame from "../components/AuthFrame";
import InputField from "../components/InputField";
import SliderCaptcha from "../components/SliderCaptcha";
import RolePicker from "../components/RolePicker";
import { safeNext, clientLinkFrom } from "../components/AuthGuards";
import { ROLES } from "../services/teamMemberService";
import {
  isPersonalEmail,
  isStrongPassword,
  PASSWORD_RULES,
  createAccount,
  getPlanInfo,
} from "../services/authService";

// The choices for "Business Category". Edit this list to change them.
const BUSINESS_CATEGORIES = [
  "Restaurant & Food",
  "Retail & Shopping",
  "Real Estate",
  "Healthcare & Clinic",
  "Education & Coaching",
  "Beauty & Salon",
  "Fitness & Gym",
  "Hotel & Travel",
  "Consulting & Services",
  "Events & Weddings",
  "Technology & IT",
  "Manufacturing",
  "Other",
];

const LOGO_MAX_MB = 5; // biggest logo file allowed
const LOGO_SIZE = 256; // the logo is made smaller to at most 256 × 256 pixels before saving

const emptyForm = {
  joinCode: "",
  name: "",
  clientBusinessName: "",
  businessName: "",
  businessCategory: "",
  otherCategory: "",
  ownerName: "",
  phone: "",
  email: "",
  password: "",
  confirmPassword: "",
};

// Make an uploaded image smaller (at most LOGO_SIZE pixels wide/high) and return it
// as a data URL (the image written as text), so it can be saved with the account.
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, LOGO_SIZE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image can't be opened"));
    };
    img.src = url;
  });
}

function CreateAccountPage() {
  const navigate = useNavigate();
  const locationState = useLocation().state;
  const [searchParams] = useSearchParams();
  // The tab they wanted to open (passed on to Login). The link sent to an editor says
  // ?next=/editors, so after creating the account and logging in they land on the Editor's tab.
  const from = safeNext(searchParams.get("next")) || locationState?.from;

  // "I am a …". A link from the admin can choose it:
  //   /work-scheduler/create-account?role=shooter
  // (The join code is never filled in from a link: it is sent in the WhatsApp message and
  // the person types it.)
  // Opened from a client's PLAN link or edited VIDEO link: only Admin and Client, and the
  // link's code goes along (see clientLinkFrom in AuthGuards.jsx)
  const clientLink = clientLinkFrom(useLocation().search);
  const planToken = clientLink ? clientLink.token : "";
  const onlyRoles = planToken ? ["admin", "client"] : null;
  const planQuery = clientLink ? clientLink.query : "";
  const isVideoLink = clientLink !== null && clientLink.kind === "video";
  const [planInfo, setPlanInfo] = useState(null); // { businessName, clientBusinessName, contactPerson }

  const firstRole = planToken ? "client" : ROLES[searchParams.get("role")] ? searchParams.get("role") : "admin";
  const [role, setRole] = useState(firstRole);
  const isOwner = role === "admin";
  const fromPlanLink = planToken !== "" && role === "client"; // no join code / business name needed

  // A link from the admin can also fill in the person's name and phone (the editor's link does)
  const linkPhone = (searchParams.get("phone") || "").replace(/\D/g, "").slice(-10);
  const [form, setForm] = useState({
    ...emptyForm,
    joinCode: "", // never filled in from a link: the person types the code sent to them
    name: (searchParams.get("name") || "").slice(0, 100),
    phone: linkPhone,
  });

  // Show which business and client the plan is for (and fill in the client's name)
  useEffect(() => {
    if (!planToken) return;
    getPlanInfo(planToken, clientLink.kind).then((info) => {
      setPlanInfo(info);
      if (info && info.contactPerson) setForm((prev) => (prev.name ? prev : { ...prev, name: info.contactPerson }));
    });
  }, [planToken]);
  const [logo, setLogo] = useState(""); // the logo as a data URL ("" = none)
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [captchaOk, setCaptchaOk] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0); // changing it shows a fresh puzzle
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState(""); // e.g. "can't reach the server"

  function handleChange(e) {
    let { name, value } = e.target;
    if (name === "phone") value = value.replace(/\D/g, "").slice(0, 10); // digits only
    if (name === "joinCode") value = value.toUpperCase().slice(0, 9); // e.g. K7QM-3XRA
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
    setTopError("");
  }

  // ----- Logo -----

  async function handleLogo(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrors({ ...errors, logo: "Choose a PNG, JPG or WEBP image" });
      return;
    }
    if (file.size > LOGO_MAX_MB * 1024 * 1024) {
      setErrors({ ...errors, logo: `The image must be smaller than ${LOGO_MAX_MB} MB` });
      return;
    }
    try {
      setLogo(await shrinkImage(file));
      setErrors({ ...errors, logo: "" });
    } catch (error) {
      setErrors({ ...errors, logo: error.message });
    }
  }

  // ----- Check the form -----

  async function validate() {
    const found = {};
    if (isOwner) {
      if (form.businessName.trim().length < 2) found.businessName = "Enter the business name";
      if (!form.businessCategory) found.businessCategory = "Choose the business category";
      if (form.businessCategory === "Other" && !form.otherCategory.trim()) {
        found.otherCategory = "Write the business category";
      }
      if (form.ownerName.trim().length < 2) found.ownerName = "Enter the owner's name";
    } else {
      if (!fromPlanLink && form.joinCode.replace(/[^A-Za-z0-9]/g, "").length !== 8) found.joinCode = "Enter the 8-character join code, e.g. K7QM-3XRA";
      if (form.name.trim().length < 2) found.name = "Enter your name";
      if (role === "client" && !fromPlanLink && form.clientBusinessName.trim().length < 2) found.clientBusinessName = "Enter your business name";
    }
    if (!/^[6-9][0-9]{9}$/.test(form.phone)) found.phone = "Enter a 10-digit mobile number";

    const email = form.email.trim();
    if (!email) found.email = "The email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) found.email = "Enter a valid email, e.g. name@business.com";
    else if (isOwner && isPersonalEmail(email)) {
      found.email = "Please use your business email (e.g. info@yourbusiness.com), not a personal Gmail, Yahoo, Outlook or similar address.";
    }

    if (!isStrongPassword(form.password)) found.password = "The password doesn't follow all the rules below";
    if (form.confirmPassword !== form.password) found.confirmPassword = "The passwords don't match";
    if (!captchaOk) found.captcha = "Please solve the puzzle";
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = await validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Save the account on the server
    setSaving(true);
    setTopError("");
    try {
      if (isOwner) {
        await createAccount({
          role: "admin",
          logo: logo,
          businessName: form.businessName.trim(),
          businessCategory: form.businessCategory === "Other" ? form.otherCategory.trim() : form.businessCategory,
          ownerName: form.ownerName.trim(),
          phone: form.phone,
          email: form.email.trim(),
          password: form.password,
        });
      } else {
        await createAccount({
          role: role,
          joinCode: fromPlanLink ? "" : form.joinCode.trim(),
          planToken: fromPlanLink && !isVideoLink ? planToken : "",
          videoToken: fromPlanLink && isVideoLink ? planToken : "",
          name: form.name.trim(),
          clientBusinessName: role === "client" && !fromPlanLink ? form.clientBusinessName.trim() : "",
          phone: form.phone,
          email: form.email.trim(),
          password: form.password,
        });
      }
    } catch (error) {
      // A join code or email problem goes under that box; anything else at the bottom
      if (/already exists/i.test(error.message) && fromPlanLink && !/email/i.test(error.message)) {
        setTopError(error.message); // this client already has an account
      } else if (/join code/i.test(error.message)) {
        setErrors((prev) => ({ ...prev, joinCode: error.message }));
      } else if (/email/i.test(error.message)) {
        setErrors((prev) => ({ ...prev, email: error.message }));
      } else {
        setTopError(error.message);
      }
      setCaptchaOk(false);
      setCaptchaKey(captchaKey + 1); // a fresh puzzle for the next try
      setSaving(false);
      return;
    }
    // Account created: go to the Login page
    navigate("/login" + planQuery, { state: { accountCreated: true, email: form.email.trim().toLowerCase(), role: role, from: from } });
  }

  // ===================== What is shown on screen =====================

  return (
    <AuthFrame
      title="Create your account"
      subtitle={
        fromPlanLink
          ? isVideoLink
            ? "Create your account to see your edited video."
            : "Create your account to review your plan."
          : isOwner
          ? "Set up Work Scheduler for your business."
          : "Join your business's Work Scheduler with its join code."
      }
    >
      {/* Opened from a plan or video link: whose plan / video it is */}
      {planToken && (
        <div className="bg-amber-50 border border-amber-200 rounded px-4 py-3 mb-4 text-sm text-amber-900">
          {planInfo ? (
            <>
              {isVideoLink ? "🎬" : "📋"} <strong>{planInfo.businessName}</strong>{" "}
              {isVideoLink ? "sent your edited video" : "sent a work plan"}
              {planInfo.clientBusinessName && (
                <>
                  {" "}for <strong>{planInfo.clientBusinessName}</strong>
                </>
              )}
              . Create your account (or log in) to {isVideoLink ? "watch it" : "review it"}.
            </>
          ) : isVideoLink ? (
            "Create your account (or log in) to see your edited video."
          ) : (
            "Create your account (or log in) to review your plan."
          )}
        </div>
      )}
      {/* Login option at the top, for people who already have an account */}
      <div className="flex items-center justify-between gap-3 bg-blue-50 border border-blue-100 rounded px-4 py-3 mb-6 text-sm">
        <span className="text-gray-700">Already have an account?</span>
        <Link
          to={"/login" + planQuery}
          state={{ from: from, role: role }}
          className="px-4 py-1.5 rounded bg-white border border-blue-600 text-blue-600 font-medium hover:bg-blue-600 hover:text-white"
        >
          Log in
        </Link>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <RolePicker
          only={onlyRoles}
          value={role}
          onChange={(newRole) => {
            setRole(newRole);
            setErrors({});
            setTopError("");
          }}
        />

        {/* ===== Shooter, Editor, Social Media, Client: join with the code ===== */}
        {!isOwner && (
          <>
            {!fromPlanLink && (
            <>
            <InputField
              label="Business Join Code"
              name="joinCode"
              value={form.joinCode}
              onChange={handleChange}
              error={errors.joinCode}
              placeholder="e.g. K7QM-3XRA"
              required
            />
            <p className="text-xs text-gray-500 -mt-3 mb-4">
              Ask the business owner for it. They find it on their Team tab.
            </p>
            </>
            )}
            <InputField label="Your Name" name="name" value={form.name} onChange={handleChange} error={errors.name} placeholder="e.g. Rushi Patel" required />
            {role === "client" && !fromPlanLink && (
              <InputField label="Your Business Name" name="clientBusinessName" value={form.clientBusinessName} onChange={handleChange} error={errors.clientBusinessName} placeholder="e.g. Sharma Sweets" required />
            )}
            <InputField label="Phone No." name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} placeholder="10-digit mobile number" required />
            <InputField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} placeholder="e.g. rushi@example.com" required />
            <p className="text-xs text-gray-500 -mt-3 mb-4">You'll use this email to log in.</p>
          </>
        )}

        {/* ===== Business Owner: create a new business ===== */}
        {isOwner && (
        <>
        {/* Business logo */}
        <div className="mb-4">
          <span className="block text-sm font-medium text-gray-700 mb-1">Business Logo</span>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 shrink-0">
              {logo ? (
                <img src={logo} alt="Your business logo" className="w-full h-full object-contain" />
              ) : (
                <span className="text-xs text-gray-400 text-center px-1">No logo</span>
              )}
            </div>
            <div>
              <label
                htmlFor="logo"
                className="inline-block cursor-pointer px-3 py-2 rounded border border-gray-300 text-sm text-gray-700 hover:bg-gray-50"
              >
                {logo ? "Change logo" : "Upload logo"}
              </label>
              <input id="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogo} className="sr-only" />
              {logo && (
                <button type="button" onClick={() => setLogo("")} className="ml-2 text-sm text-gray-500 hover:text-red-600">
                  Remove
                </button>
              )}
              <p className="text-xs text-gray-500 mt-1">PNG, JPG or WEBP, up to {LOGO_MAX_MB} MB.</p>
            </div>
          </div>
          {errors.logo && <p className="text-red-500 text-sm mt-1">{errors.logo}</p>}
        </div>

        <InputField label="Business Name" name="businessName" value={form.businessName} onChange={handleChange} error={errors.businessName} placeholder="e.g. Lion Consultant" required />

        {/* Business category */}
        <div className="mb-4">
          <label htmlFor="businessCategory" className="block text-sm font-medium text-gray-700 mb-1">
            Business Category<span className="text-red-500"> *</span>
          </label>
          <select
            id="businessCategory"
            name="businessCategory"
            value={form.businessCategory}
            onChange={handleChange}
            className={
              "w-full border rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 " +
              (errors.businessCategory ? "border-red-500" : "border-gray-300")
            }
          >
            <option value="">Choose a category</option>
            {BUSINESS_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.businessCategory && <p className="text-red-500 text-sm mt-1">{errors.businessCategory}</p>}
        </div>
        {form.businessCategory === "Other" && (
          <InputField label="Your Business Category" name="otherCategory" value={form.otherCategory} onChange={handleChange} error={errors.otherCategory} placeholder="e.g. Interior Design" required />
        )}

        <InputField label="Business Owner Name" name="ownerName" value={form.ownerName} onChange={handleChange} error={errors.ownerName} placeholder="e.g. Rahul Sharma" required />
        <InputField label="Business / Owner Phone No." name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} placeholder="10-digit mobile number" required />
        <InputField label="Business Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} placeholder="e.g. info@lionconsultant.com" required />
        <p className="text-xs text-gray-500 -mt-3 mb-4">
          Use your business email (your own domain). Personal emails like Gmail or Yahoo are not accepted.
        </p>
        </>
        )}

        {/* Password */}
        <div className="mb-4">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
            Create Password<span className="text-red-500"> *</span>
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              className={
                "w-full border rounded px-3 py-2 pr-16 focus:outline-none focus:ring-2 focus:ring-blue-500 " +
                (errors.password ? "border-red-500" : "border-gray-300")
              }
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-600 hover:underline"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}

          {/* The rules, ticked live while typing */}
          <ul className="mt-2 text-xs space-y-0.5">
            {PASSWORD_RULES.map((rule) => {
              const ok = rule.test(form.password);
              return (
                <li key={rule.label} className={ok ? "text-green-700" : "text-gray-500"}>
                  {ok ? "✓" : "○"} {rule.label}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mb-4">
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
            Confirm Password<span className="text-red-500"> *</span>
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            className={
              "w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 " +
              (errors.confirmPassword ? "border-red-500" : "border-gray-300")
            }
          />
          {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
        </div>

        {/* Puzzle */}
        <div className="mb-4">
          <span className="block text-sm font-medium text-gray-700 mb-1">
            Security Check<span className="text-red-500"> *</span>
          </span>
          <SliderCaptcha
            key={captchaKey}
            onChange={(solved) => {
              setCaptchaOk(solved);
              if (solved) setErrors((prev) => ({ ...prev, captcha: "" }));
            }}
          />
          {errors.captcha && <p className="text-red-500 text-sm mt-1">{errors.captcha}</p>}
        </div>

        {topError && <p className="text-red-500 text-sm mb-3">{topError}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full px-5 py-3 rounded bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Creating account..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-gray-600 mt-4">
          Already have an account?{" "}
          <Link to={"/login" + planQuery} state={{ from: from, role: role }} className="text-blue-600 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthFrame>
  );
}

export default CreateAccountPage;
