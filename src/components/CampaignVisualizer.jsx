import { useState, useEffect } from "react";
import { CAMPAIGN_INTRO, SERVICES_DATA } from "../data/siteData";
import { AnimatedCounter } from "./AnimatedCounter";
import { TypewriterText } from "./TypewriterText";
import { EngineTypewriter } from "./EngineTypewriter";

const CYCLES = [
  { title: CAMPAIGN_INTRO.introTitle, items: CAMPAIGN_INTRO.introItems },
  ...SERVICES_DATA.items.map((s) => ({ title: s.title, items: s.details })),
];

const LEFT_NODES = [
  { y: 150, colour: "orange", dur: 2.6, delay: 1.3 },
  { y: 245, colour: "cyan", dur: 3.0, delay: 1.5 },
  { y: 340, colour: "orange", dur: 3.4, delay: 1.7 },
];

const HUB_THEMES = {
  Campaign: { start: "#FFB020", end: "#FF5A1F", stroke: "#ffd08a" },
  "Digital Marketing": { start: "#FF7A45", end: "#E11D48", stroke: "#ffb499" },
  "Website Development": { start: "#38BDF8", end: "#0284C7", stroke: "#bae6fd" },
  "Data Analytics": { start: "#34D399", end: "#059669", stroke: "#a7f3d0" },
  "Application Development": { start: "#C084FC", end: "#7C3AED", stroke: "#e9d5ff" },
  "AI-Based Development": { start: "#FFB020", end: "#FF5A1F", stroke: "#ffd08a" },
  "Business Consulting": { start: "#94A3B8", end: "#334155", stroke: "#e2e8f0" },
};

const DEFAULT_HUB_THEME = { start: "#FFB020", end: "#FF5A1F", stroke: "#ffd08a" };

const RIGHT_NODES = [
  { y: 150, colour: "cyan", dur: 2.8, delay: 1.4 },
  { y: 245, colour: "orange", dur: 3.2, delay: 1.6 },
  { y: 340, colour: "cyan", dur: 3.6, delay: 1.8 },
];

const ALL_NODES = [...LEFT_NODES, ...RIGHT_NODES];

const METRIC_SLOTS = [
  { x: 70, colour: "fill-[#FFB020]" },
  { x: 170, colour: "fill-[#3EE6FF]" },
  { x: 270, colour: "fill-[#00E0A0]" },
  { x: 370, colour: "fill-[#F5F5F2]" },
];

// Demo stats for each cycle (intro + every service). Keyed by the cycle title.
const METRICS_BY_CYCLE = {
  Campaign: [
    { value: 128, decimals: 0, suffix: "K", label: "REACH" },
    { value: 4.2, decimals: 1, suffix: "%", label: "CTR" },
    { value: 1240, decimals: 0, suffix: "", commas: true, label: "LEADS" },
    { value: 3.8, decimals: 1, suffix: "x", label: "ROAS" },
  ],
  "Digital Marketing": [
    { value: 312, decimals: 0, suffix: "K", label: "IMPRESSIONS" },
    { value: 5.6, decimals: 1, suffix: "%", label: "CTR" },
    { value: 2860, decimals: 0, suffix: "", commas: true, label: "LEADS" },
    { value: 4.7, decimals: 1, suffix: "x", label: "ROAS" },
  ],
  "Website Development": [
    { value: 1.2, decimals: 1, suffix: "s", label: "LOAD TIME" },
    { value: 96, decimals: 0, suffix: "", label: "SEO SCORE" },
    { value: 99.9, decimals: 1, suffix: "%", label: "UPTIME" },
    { value: 48, decimals: 0, suffix: "K", label: "VISITS" },
  ],
  "Data Analytics": [
    { value: 2.4, decimals: 1, suffix: "M", label: "DATA POINTS" },
    { value: 36, decimals: 0, suffix: "", label: "DASHBOARDS" },
    { value: 98.5, decimals: 1, suffix: "%", label: "ACCURACY" },
    { value: 1450, decimals: 0, suffix: "", commas: true, label: "INSIGHTS" },
  ],
  "Application Development": [
    { value: 52, decimals: 0, suffix: "K", label: "DOWNLOADS" },
    { value: 4.8, decimals: 1, suffix: "", label: "RATING" },
    { value: 99.7, decimals: 1, suffix: "%", label: "CRASH-FREE" },
    { value: 18, decimals: 0, suffix: "K", label: "USERS" },
  ],
  "AI-Based Development": [
    { value: 82, decimals: 0, suffix: "%", label: "AUTOMATED" },
    { value: 94.6, decimals: 1, suffix: "%", label: "ACCURACY" },
    { value: 1200, decimals: 0, suffix: "", commas: true, label: "HRS SAVED" },
    { value: 0.8, decimals: 1, suffix: "s", label: "RESPONSE" },
  ],
  "Business Consulting": [
    { value: 38, decimals: 0, suffix: "%", label: "GROWTH" },
    { value: 24, decimals: 0, suffix: "%", label: "COST SAVED" },
    { value: 140, decimals: 0, suffix: "", label: "PROJECTS" },
    { value: 72, decimals: 0, suffix: "", label: "CLIENT NPS" },
  ],
};

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const packetColourClass = (colour) =>
  colour === "orange" ? "text-[#FF8A4C] fill-[#FF8A4C]" : "text-[#3EE6FF] fill-[#3EE6FF]";

function useActiveNodeIndex() {
  const [active, setActive] = useState(1);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % ALL_NODES.length);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  return active;
}

export function CampaignVisualizer() {
  const activeNode = useActiveNodeIndex();
  const [cycleIndex, setCycleIndex] = useState(0);
  const currentCycle = CYCLES[cycleIndex];
  const advanceCycle = () => setCycleIndex((prev) => (prev + 1) % CYCLES.length);
  const hubTheme = HUB_THEMES[currentCycle.title] ?? DEFAULT_HUB_THEME;
  const metrics = METRICS_BY_CYCLE[currentCycle.title] ?? METRICS_BY_CYCLE.Campaign;

  return (
    <div className="relative mx-auto w-full max-w-[560px]" aria-hidden="true">
      <div className="live-campaign-badge inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F5F2]">
        <span className="live-dot h-2 w-2 rounded-full bg-[#00E0A0]" />
        Live campaign
      </div>

      <div className="relative overflow-hidden">
        <svg viewBox="0 0 460 476" className="block h-auto w-full overflow-visible font-sans">
          <defs>
            <linearGradient id="hubGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={hubTheme.start} style={{ transition: "stop-color 450ms ease" }} />
              <stop offset="1" stopColor={hubTheme.end} style={{ transition: "stop-color 450ms ease" }} />
            </linearGradient>
          </defs>

          <g className="viz-audience" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6">
            <circle cx="200" cy="26" r="7" />
            <path d="M190 52 a10 10 0 0 1 20 0" />
            <circle cx="230" cy="24" r="7" />
            <path d="M220 50 a10 10 0 0 1 20 0" />
            <circle cx="260" cy="26" r="7" />
            <path d="M250 52 a10 10 0 0 1 20 0" />
          </g>

          <TypewriterText text="INCOMING AUDIENCE" x={230} y={76} textAnchor="middle" className="viz-caption" />

          <path d="M230 92 L230 158" className="viz-edge viz-flow" />
          <circle r="3" className={`viz-packet ${packetColourClass("orange")}`}>
            <animateMotion dur="2.2s" repeatCount="indefinite" path="M230 92 L230 158" />
          </circle>

          <circle cx="230" cy="210" r="62" className="viz-ring" />
          <circle cx="230" cy="210" r="78" className="viz-ring" style={{ animationDelay: "1.6s" }} />

          {ALL_NODES.map((node, idx) => {
            const isLeft = idx < LEFT_NODES.length;
            const yMid = node.y + 19;
            const pathD = isLeft
              ? `M186.7 210 C 170 210, 170 ${yMid} 158 ${yMid}`
              : `M273.3 210 C 290 210, 290 ${yMid} 302 ${yMid}`;

            return (
              <g key={idx}>
                <path d={pathD} className="viz-edge" />
                <circle r="3.2" className={`viz-packet ${packetColourClass(node.colour)}`}>
                  <animateMotion dur={`${node.dur}s`} repeatCount="indefinite" path={pathD} />
                </circle>
                <circle r="3.2" className={`viz-packet ${packetColourClass(node.colour)}`}>
                  <animateMotion dur={`${node.dur}s`} begin={`${node.delay}s`} repeatCount="indefinite" path={pathD} />
                </circle>
              </g>
            );
          })}

          <polygon
            points="230,160 273.3,185 273.3,235 230,260 186.7,235 186.7,185"
            stroke={hubTheme.stroke}
            style={{ transition: "stroke 450ms ease" }}
            className="viz-hub"
          />
          <EngineTypewriter
            key={cycleIndex}
            text={currentCycle.title}
            onCycleEnd={advanceCycle}
            x={230}
            y={204}
            className="font-sans text-[11px] font-extrabold fill-[#0A0A0A]"
          />
          <text
            x="230"
            y="236"
            textAnchor="middle"
            className="font-sans text-[9px] font-semibold tracking-[0.2em] fill-[#0A0A0A] opacity-75"
          >
            ENGINE
          </text>

          <TypewriterText text="INCLUDES" x={93} y={134} textAnchor="middle" className="viz-caption" />
          <TypewriterText text="DELIVERS" x={367} y={134} textAnchor="middle" className="viz-caption" />

          <g key={cycleIndex} className="viz-swap">
            {ALL_NODES.map((node, idx) => {
              const x = idx < LEFT_NODES.length ? 28 : 302;
              return (
                <g key={idx} className={idx === activeNode ? "viz-node viz-node-live" : "viz-node"}>
                  <rect x={x} y={node.y} width="130" height="38" rx="7" />
                  <circle cx={x + 14} cy={node.y + 19} r="3" />
                  <text x={x + 26} y={node.y + 23}>
                    {currentCycle.items[idx]}
                  </text>
                </g>
              );
            })}
          </g>

          <rect x="10" y="412" width="440" height="52" rx="8" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.14)" />
          <g key={`stats-${cycleIndex}`} className="viz-swap">
            {metrics.map((metric, i) => {
              const slot = METRIC_SLOTS[i];
              return (
                <g key={metric.label} className="viz-stat">
                  <text x={slot.x} y="436" textAnchor="middle" className={`text-[16px] font-extrabold tabular-nums ${slot.colour}`}>
                    <AnimatedCounter
                      to={metric.value}
                      decimals={metric.decimals}
                      suffix={metric.suffix}
                      commas={metric.commas}
                      loop
                    />
                  </text>
                  <text x={slot.x} y="452" textAnchor="middle" className="viz-label">
                    {metric.label}
                  </text>
                </g>
              );
            })}
          </g>

        </svg>
        <div className="scan-line" />
      </div>
    </div>
  );
}
