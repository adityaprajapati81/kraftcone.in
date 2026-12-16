// A reusable dropdown: a label, a <select> box and an error message.
//
// "options" is a list of { value, label } objects.
//
// Example:
//   <SelectField
//     label="Work Type"
//     name="workType"
//     value={form.workType}
//     onChange={handleChange}
//     options={[
//       { value: "Reels", label: "Reels" },
//       { value: "Photo Shoot", label: "Photo Shoot" },
//     ]}
//     error={errors.workType}
//     required
//   />

function SelectField({
  label,
  name,
  value,
  onChange,
  options,
  error,
  placeholder = "-- Select --",
  required = false,
}) {
  return (
    <div className="mb-4">
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>

      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        className={
          "w-full border rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 " +
          (error ? "border-red-500" : "border-gray-300")
        }
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
}

export default SelectField;
