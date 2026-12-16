import { ABOUT_DATA } from "../data/siteData";
import { AnimatedCounter } from "./AnimatedCounter";

const RADAR_BLIPS = [
  { x: 120, y: 90, tag: "Lead" },
  { x: 262, y: 108, tag: "Trend +38%" },
  { x: 300, y: 205, tag: "Market" },
  { x: 150, y: 232, tag: "New lead" },
  { x: 228, y: 62, tag: "Trend" },
];

export function RadarVisual() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <defs>
        <filter id="radarGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g fill="none" stroke="rgba(128,128,128,0.25)" strokeWidth="1">
        <circle cx="200" cy="150" r="50" />
        <circle cx="200" cy="150" r="100" />
        <circle cx="200" cy="150" r="140" />
        <line x1="60" y1="150" x2="340" y2="150" />
        <line x1="200" y1="10" x2="200" y2="290" />
      </g>

      {[0, 1.2].map((delay) => (
        <circle
          key={delay}
          cx="200"
          cy="150"
          r="12"
          fill="none"
          stroke="#FF5A1F"
          strokeWidth="2"
          className="radar-ping"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}

      <g className="radar-sweep" filter="url(#radarGlow)">
        <path d="M200 150 L200 10 A140 140 0 0 1 299 51 Z" fill="rgba(255,90,31,0.3)" />
      </g>

      {RADAR_BLIPS.map((blip, idx) => (
        <g key={blip.tag}>
          <circle
            cx={blip.x}
            cy={blip.y}
            r="5"
            fill="#FF5A1F"
            className="radar-dot"
            style={{ animationDelay: `${0.6 + idx * 0.35}s` }}
          />
          <g className="radar-tag" style={{ animationDelay: `${0.9 + idx * 0.35}s` }}>
            <rect x={blip.x + 10} y={blip.y - 26} width="78" height="20" rx="10" fill="rgba(10,10,10,0.88)" />
            <text x={blip.x + 49} y={blip.y - 12} textAnchor="middle" fontSize="10" fontWeight="600" fill="#ffffff">
              {blip.tag}
            </text>
          </g>
        </g>
      ))}

      <circle cx="200" cy="150" r="7" fill="#FF5A1F" />
    </svg>
  );
}

const FLOW_NODES = [
  { label: "Market", x: 24, y: 130 },
  { label: "Plan", x: 155, y: 50 },
  { label: "Channels", x: 155, y: 210 },
  { label: "Goal", x: 286, y: 130 },
];

const FLOW_PATHS = [
  "M114 150 C135 150 135 70 155 70",
  "M114 150 C135 150 135 230 155 230",
  "M245 70 C265 70 265 150 286 150",
  "M245 230 C265 230 265 150 286 150",
];

export function FlowVisual() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke="rgba(128,128,128,0.35)" strokeWidth="2">
        {FLOW_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      <g fill="none" stroke="#FF5A1F" strokeWidth="2">
        {FLOW_PATHS.map((d) => (
          <path key={d} d={d} className="flow-dash" />
        ))}
      </g>

      {FLOW_PATHS.flatMap((d, pathIdx) =>
        [0, 1.2].map((offset) => (
          <circle key={`${pathIdx}-${offset}`} r="4" fill="#FFB020" className="flow-particle">
            <animateMotion dur="2.4s" repeatCount="indefinite" begin={`${pathIdx * 0.5 + offset}s`} path={d} />
          </circle>
        ))
      )}

      <circle cx="331" cy="150" r="30" fill="none" stroke="#FF5A1F" strokeWidth="2" className="flow-goal-ring" />

      {FLOW_NODES.map((node, idx) => (
        <g key={node.label} className="flow-node" style={{ animationDelay: `${idx * 0.45}s` }}>
          <rect x={node.x} y={node.y} width="90" height="40" rx="10" fill="rgba(128,128,128,0.08)" stroke="rgba(128,128,128,0.35)" />
          <text x={node.x + 45} y={node.y + 25} textAnchor="middle" fontSize="13" fontWeight="600" fill="currentColor">
            {node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function BuildVisual() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <rect x="30" y="30" width="340" height="240" rx="14" fill="rgba(128,128,128,0.04)" stroke="rgba(128,128,128,0.3)" />
      <circle cx="50" cy="50" r="4" fill="#FF5A1F" />
      <circle cx="64" cy="50" r="4" fill="#FFB020" />
      <circle cx="78" cy="50" r="4" fill="#00C48C" />
      <line x1="30" y1="66" x2="370" y2="66" stroke="rgba(128,128,128,0.25)" />

      <text x="352" y="56" textAnchor="end" fontSize="11" fontWeight="600" fill="currentColor" className="status-building">
        Building…
      </text>
      <text x="352" y="56" textAnchor="end" fontSize="11" fontWeight="600" fill="#00C48C" className="status-live">
        Live ✓
      </text>

      <rect x="44" y="82" width="60" height="190" rx="8" fill="rgba(128,128,128,0.06)" />
      <rect x="52" y="94" width="44" height="8" rx="4" fill="rgba(128,128,128,0.35)" className="build-bar" style={{ animationDelay: "0.1s" }} />
      <rect x="52" y="110" width="36" height="8" rx="4" fill="rgba(128,128,128,0.35)" className="build-bar" style={{ animationDelay: "0.25s" }} />
      <rect x="52" y="126" width="40" height="8" rx="4" fill="rgba(128,128,128,0.35)" className="build-bar" style={{ animationDelay: "0.4s" }} />

      <rect x="120" y="88" width="170" height="12" rx="6" fill="rgba(128,128,128,0.35)" className="build-bar" style={{ animationDelay: "0.5s" }} />
      <rect x="120" y="112" width="230" height="12" rx="6" fill="rgba(128,128,128,0.35)" className="build-bar" style={{ animationDelay: "0.7s" }} />
      <rect x="120" y="136" width="150" height="12" rx="6" fill="rgba(128,128,128,0.35)" className="build-bar" style={{ animationDelay: "0.9s" }} />
      <rect x="276" y="132" width="2" height="20" fill="currentColor" className="build-cursor" />

      <rect x="120" y="162" width="108" height="60" rx="8" fill="#FF5A1F" className="build-block" style={{ animationDelay: "1.1s" }} />
      <rect x="240" y="162" width="110" height="60" rx="8" fill="#2E5BFF" className="build-block" style={{ animationDelay: "1.35s" }} />

      <rect x="120" y="240" width="230" height="8" rx="4" fill="rgba(128,128,128,0.15)" />
      <rect x="120" y="240" width="230" height="8" rx="4" fill="#FF5A1F" className="progress-fill" />
    </svg>
  );
}

const GROW_BARS = [60, 95, 130, 170, 215];
const GROW_POINTS = "80,165 140,125 200,90 260,55 320,22";

export function GrowVisual({ active }) {
  const pathD = `M${GROW_POINTS.split(" ").join(" L")}`;
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="growGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFB020" />
          <stop offset="1" stopColor="#FF2E7E" />
        </linearGradient>
        <filter id="growGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <line x1="40" y1="250" x2="360" y2="250" stroke="rgba(128,128,128,0.35)" />

      {GROW_BARS.map((height, idx) => (
        <rect
          key={idx}
          x={62 + idx * 60}
          y={250 - height}
          width="36"
          height={height}
          rx="6"
          fill="url(#growGradient)"
          className="grow-bar"
          style={{ animationDelay: `${idx * 0.15}s` }}
        />
      ))}

      <polyline
        points={GROW_POINTS}
        fill="none"
        stroke="#FF5A1F"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="100"
        filter="url(#growGlow)"
        className="grow-line"
      />

      <circle r="6" fill="#ffffff" stroke="#FF5A1F" strokeWidth="3" className="grow-dot">
        <animateMotion dur="2.4s" repeatCount="indefinite" begin="1.2s" path={pathD} />
      </circle>

      <g className="grow-chip" style={{ animationDelay: "1s" }}>
        <rect x="236" y="88" width="84" height="24" rx="12" fill="#00C48C" />
        <text x="278" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0A0A0A">
          +38% reach
        </text>
      </g>

      <g className="grow-chip" style={{ animationDelay: "1.3s" }}>
        <rect x="40" y="118" width="100" height="24" rx="12" fill="#2E5BFF" />
        <text x="90" y="134" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
          +120 leads
        </text>
      </g>

      <text x="40" y="72" fontSize="44" fontWeight="700" fill="currentColor">
        <AnimatedCounter to={ABOUT_DATA.processStatValue} suffix="X" start={active} duration={1400} />
      </text>
    </svg>
  );
}

const STEP_VISUALS = {
  radar: RadarVisual,
  flow: FlowVisual,
  build: BuildVisual,
  grow: GrowVisual,
};

export function ProcessVisual({ name, active }) {
  const VisualComp = STEP_VISUALS[name] ?? RadarVisual;
  return (
    <div
      className={`step-visual relative aspect-[4/3] w-full max-w-[520px] overflow-hidden rounded-[24px] border border-line bg-paper text-ink ${
        active ? "is-active" : ""
      }`}
    >
      <VisualComp active={active} />
    </div>
  );
}
