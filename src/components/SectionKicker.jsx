export function SectionKicker({ number, children, className = "text-accent" }) {
  return (
    <div className={`mb-5 flex items-center gap-3.5 font-script text-[22px] font-medium leading-none ${className}`}>
      <b className="inline-grid h-[34px] w-[34px] place-items-center rounded-full bg-sunset font-sans text-sm font-bold text-white">
        {number}
      </b>
      {children}
    </div>
  );
}
