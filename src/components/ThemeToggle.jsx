const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function toggleTheme(e) {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const rect = e.currentTarget.getBoundingClientRect();
  root.style.setProperty("--x", `${rect.left + rect.width / 2}px`);
  root.style.setProperty("--y", `${rect.top + rect.height / 2}px`);
  const apply = () => {
    root.dataset.theme = next;
  };
  const reduced = window.matchMedia?.(REDUCED_MOTION).matches;
  if (typeof document.startViewTransition === "function" && !reduced) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

export function ThemeToggle({ labelled = false, className = "" }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={labelled ? undefined : "Switch theme"}
      className={`${
        labelled
          ? "flex w-full items-center justify-center gap-2.5 rounded-full p-3.5 text-[15px] font-semibold"
          : "grid h-11 w-11 place-items-center rounded-full"
      } cursor-pointer border-[1.5px] border-ink bg-transparent text-ink transition-[transform,background-color,color] duration-300 ease-out hover:rotate-[25deg] hover:border-transparent hover:bg-sunset hover:text-white focus-visible:outline-[3px] focus-visible:outline-solid focus-visible:outline-accent focus-visible:outline-offset-[3px] ${className}`}
    >
      <svg
        className="block h-[18px] w-[18px] shrink-0 dark:hidden"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        className="hidden h-[18px] w-[18px] shrink-0 dark:block"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      {labelled && <span>Switch theme</span>}
    </button>
  );
}
