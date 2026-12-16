// A reusable form field: a label, an input box and an error message.
// Use it in any form instead of writing the same HTML again and again.
//
// Example:
//   <InputField
//     label="Business Name"
//     name="businessName"
//     value={form.businessName}
//     onChange={handleChange}
//     error={errors.businessName}
//     required
//   />
//
// Set type="textarea" to get a big multi-line box instead of a single line.
// "rows" sets how tall the textarea is (default 3).
// For dates, use type="date". "min" stops earlier dates being picked
// (e.g. min="2026-12-10").

function InputField({
  label,
  name,
  value,
  onChange,
  error,
  type = "text",
  placeholder = "",
  required = false,
  min,
  rows = 3,
}) {
  // Red border when there is an error, grey border otherwise
  const boxStyle =
    "w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 " +
    (error ? "border-red-500" : "border-gray-300");

  return (
    <div className="mb-4">
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>

      {type === "textarea" ? (
        <textarea
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={rows}
          className={boxStyle}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          min={min}
          className={boxStyle}
        />
      )}

      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
}

export default InputField;
