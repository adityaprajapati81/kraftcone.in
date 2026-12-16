import { TICKER_ITEMS } from "../data/siteData";

export function Ticker() {
  const repeated = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div aria-hidden="true" className="overflow-hidden border-y border-[#1f1f1f] bg-[#0a0a0a] py-5 text-white">
      <div className="ticker-track">
        {repeated.map((label, idx) => (
          <span key={idx} className="flex items-center">
            <span className="whitespace-nowrap px-[22px] font-display text-xl font-semibold tracking-[-0.01em]">
              {label}
            </span>
            <span className="bg-sunset bg-clip-text text-base text-transparent">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
