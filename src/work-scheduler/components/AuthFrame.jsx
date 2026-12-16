// The frame of the Create Account and Login pages: a grey background, the
// "Work Scheduler" logo and heading at the top, and a white card in the middle.
//
// Example:
//   <AuthFrame title="Create your account" subtitle="Set up Work Scheduler for your business">
//     ...the form...
//   </AuthFrame>

function AuthFrame({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-lg mx-auto">
        {/* Logo + name */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center shadow">
            {/* A simple calendar-with-tick mark */}
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
              <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
              <path d="M8.5 14.5l2.2 2.2 4.8-4.7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mt-3">Work Scheduler</h1>
        </div>

        <div className="bg-white rounded-lg shadow p-6 md:p-8">
          {title && <h2 className="text-xl font-bold text-gray-800">{title}</h2>}
          {subtitle && <p className="text-gray-500 text-sm mt-1 mb-6">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthFrame;
