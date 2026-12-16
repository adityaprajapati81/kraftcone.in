// STEP 1: Admin registers a new client, or edits an existing one.
//
// The same page is used for both:
//   /clients/new        → empty form, "Register Client" button   (ADD mode)
//   /clients/123/edit   → form filled with client 123's details  (EDIT mode)
// We know which mode we're in by checking if the URL has an id.
//
// How this page works:
//   1. "form" holds what the admin types in each box
//   2. "errors" holds the error message for each box (if any)
//   3. On submit we check the form (validateForm). If it's OK we save
//      (add or update) and go back to the clients list.
//
// To add a new field:
//   1. Add it to emptyForm below (e.g.  website: "")
//   2. Add an <InputField name="website" ... /> in the form
//   3. (Optional) add a check for it in validateForm
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";

import InputField from "../components/InputField";
import {
  addClient,
  updateClient,
  getClientById,
  isBusinessNameTaken,
} from "../services/clientService";
import { addNotification } from "../services/notificationService";

// The starting (empty) values of the form
const emptyForm = {
  businessName: "",
  businessType: "",
  contactPerson: "",
  phone: "",
  email: "",
  city: "",
  address: "",
  notes: "",
};

function ClientFormPage() {
  const { id } = useParams(); // the id from the URL, or undefined on /clients/new
  const isEditMode = Boolean(id);

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const navigate = useNavigate();

  // In EDIT mode: load the client's saved details into the form
  useEffect(() => {
    if (!isEditMode) return;

    async function loadClient() {
      const client = await getClientById(id);
      if (!client) {
        setNotFound(true);
        return;
      }
      // Only copy the form fields (not id, status, createdAt)
      const filled = {};
      for (const key in emptyForm) {
        filled[key] = client[key] || "";
      }
      setForm(filled);
    }

    loadClient();
  }, [id, isEditMode]);

  // Runs every time the admin types in any box.
  // e.target.name tells us which box, e.target.value is the new text.
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" }); // hide this box's error while typing
  }

  // Checks the form and returns an object of error messages.
  // An empty object means everything is fine.
  async function validateForm() {
    const newErrors = {};

    if (form.businessName.trim() === "") {
      newErrors.businessName = "Business name is required";
    } else if (await isBusinessNameTaken(form.businessName, id)) {
      newErrors.businessName = "This business is already registered";
    }

    if (form.contactPerson.trim() === "") {
      newErrors.contactPerson = "Contact person is required";
    }

    // Phone must be exactly 10 digits
    if (form.phone.trim() === "") {
      newErrors.phone = "Phone number is required";
    } else if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      newErrors.phone = "Enter a 10-digit phone number";
    }

    // Email is optional, but if filled it must look like an email
    if (form.email.trim() !== "" && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address";
    }

    return newErrors;
  }

  // Runs when the admin clicks the submit button
  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page

    const formErrors = await validateForm();
    setErrors(formErrors);

    // If there is at least one error, stop here
    if (Object.keys(formErrors).length > 0) return;

    setSaving(true);
    try {
      if (isEditMode) {
        await updateClient(id, form);
      } else {
        await addClient(form);
        await addNotification(`New client registered: ${form.businessName.trim()}`, "/clients");
      }
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    navigate("/clients"); // go back to the list
  }

  // If the id in the URL doesn't match any client
  if (notFound) {
    return (
      <div>
        <p className="text-gray-600 mb-4">Client not found.</p>
        <Link to="/clients" className="text-blue-600 hover:underline">
          ← Back to clients
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      {/* Page title */}
      <div className="mb-6">
        <Link to="/clients" className="text-sm text-blue-600 hover:underline">
          ← Back to clients
        </Link>
        <h2 className="text-2xl font-bold text-gray-800 mt-2">
          {isEditMode ? "Edit Client" : "Register New Client"}
        </h2>
        <p className="text-gray-500">
          {isEditMode
            ? "Update the client's business details."
            : "Step 1: Add the client's business details."}
        </p>
      </div>

      {/* The form */}
      {/* noValidate: use our own error messages instead of the browser's pop-ups */}
      <form onSubmit={handleSubmit} noValidate className="bg-white rounded-lg shadow p-6">
        <h3 className="font-semibold text-gray-700 mb-4">Business Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <InputField
            label="Business Name"
            name="businessName"
            value={form.businessName}
            onChange={handleChange}
            error={errors.businessName}
            placeholder="e.g. Sharma Sweets"
            required
          />
          <InputField
            label="Business Type"
            name="businessType"
            value={form.businessType}
            onChange={handleChange}
            placeholder="e.g. Restaurant, Clothing store"
          />
        </div>

        <h3 className="font-semibold text-gray-700 mb-4 mt-2">Contact Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <InputField
            label="Contact Person"
            name="contactPerson"
            value={form.contactPerson}
            onChange={handleChange}
            error={errors.contactPerson}
            placeholder="e.g. Rahul Sharma"
            required
          />
          <InputField
            label="Phone Number"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
            placeholder="10-digit mobile number"
            required
          />
          <InputField
            label="Email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            placeholder="name@example.com"
          />
          <InputField
            label="City"
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="e.g. Mumbai"
          />
        </div>

        <InputField
          label="Address"
          name="address"
          type="textarea"
          value={form.address}
          onChange={handleChange}
        />
        <InputField
          label="Notes"
          name="notes"
          type="textarea"
          value={form.notes}
          onChange={handleChange}
          placeholder="Anything the team should know about this client"
        />

        {/* Buttons */}
        <div className="flex justify-end gap-3 mt-2">
          <Link
            to="/clients"
            className="px-4 py-2 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : isEditMode ? "Save Changes" : "Register Client"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ClientFormPage;
