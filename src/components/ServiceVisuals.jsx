const delayStyle = (sec) => ({ "--dl": `${sec}s` });

export function MarketingVisual() {
  const bars = [60, 95, 80, 130, 115, 170];
  const pills = [
    { x: 40, y: 22, t: "SEO", c: "#00c48c" },
    { x: 140, y: 14, t: "Paid Ads", c: "#2e5bff" },
    { x: 262, y: 28, t: "Social", c: "#7a3cff" },
  ];

  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="svMk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5a1f" />
          <stop offset="1" stopColor="#ff2e7e" />
        </linearGradient>
      </defs>

      <g stroke="rgba(128,128,128,0.22)" strokeWidth="1">
        {[70, 120, 170, 220].map((y) => (
          <line key={y} x1="40" x2="360" y1={y} y2={y} />
        ))}
      </g>

      {bars.map((h, idx) => (
        <rect
          key={idx}
          className="sv-rise"
          style={delayStyle(0.15 * idx)}
          x={52 + idx * 52}
          y={250 - h}
          width="30"
          height={h}
          rx="6"
          fill="url(#svMk)"
          opacity="0.9"
        />
      ))}

      <path
        className="sv-draw"
        style={delayStyle(0.9)}
        pathLength="1"
        d="M67 190 L119 150 L171 165 L223 110 L275 125 L327 62"
        fill="none"
        stroke="#ffb020"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="sv-pop" style={delayStyle(1.9)} cx="327" cy="62" r="8" fill="#ffb020" />

      <g className="sv-float">
        {pills.map((pill, idx) => (
          <g key={pill.t} className="sv-pop" style={delayStyle(1.1 + idx * 0.25)}>
            <rect x={pill.x} y={pill.y} width="96" height="26" rx="13" fill="var(--paper)" stroke={pill.c} strokeWidth="1.5" />
            <circle cx={pill.x + 14} cy={pill.y + 13} r="4" fill={pill.c} />
            <text x={pill.x + 25} y={pill.y + 17.5} fontSize="12" fontWeight="600" fill="var(--ink)">
              {pill.t}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

export function WebVisual() {
  const cardColors = ["#ff5a1f", "#7a3cff", "#00c48c"];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <rect x="35" y="30" width="330" height="240" rx="14" fill="var(--paper)" stroke="rgba(128,128,128,0.4)" strokeWidth="1.5" />
      <path d="M35 44a14 14 0 0 1 14-14h302a14 14 0 0 1 14 14v18H35z" fill="rgba(128,128,128,0.14)" />
      {["#ff5f57", "#febc2e", "#28c840"].map((c, idx) => (
        <circle key={c} cx={55 + idx * 16} cy="46" r="4.5" fill={c} />
      ))}
      <rect x="128" y="39" width="190" height="14" rx="7" fill="rgba(128,128,128,0.2)" />

      <rect className="sv-grow-x" style={delayStyle(0.2)} x="52" y="78" width="120" height="14" rx="5" fill="#2e5bff" />
      <rect className="sv-grow-x" style={delayStyle(0.4)} x="52" y="100" width="200" height="8" rx="4" fill="rgba(128,128,128,0.35)" />
      <rect className="sv-grow-x" style={delayStyle(0.5)} x="52" y="116" width="170" height="8" rx="4" fill="rgba(128,128,128,0.25)" />
      <rect className="sv-pop" style={delayStyle(0.8)} x="52" y="138" width="70" height="24" rx="12" fill="#00c2ff" />
      <rect className="sv-pop" style={delayStyle(0.9)} x="272" y="76" width="75" height="88" rx="10" fill="url(#svWebImg)" />

      <defs>
        <linearGradient id="svWebImg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2e5bff" />
          <stop offset="1" stopColor="#00c2ff" />
        </linearGradient>
      </defs>

      {[0, 1, 2].map((idx) => (
        <g key={idx} className="sv-up" style={delayStyle(1.1 + idx * 0.2)}>
          <rect x={52 + idx * 104} y="184" width="94" height="70" rx="10" fill="rgba(128,128,128,0.1)" stroke="rgba(128,128,128,0.3)" />
          <circle cx={70 + idx * 104} cy="204" r="8" fill={cardColors[idx]} />
          <rect x={60 + idx * 104} y="223" width="60" height="6" rx="3" fill="rgba(128,128,128,0.4)" />
          <rect x={60 + idx * 104} y="236" width="40" height="6" rx="3" fill="rgba(128,128,128,0.25)" />
        </g>
      ))}

      <path className="sv-cursor" d="M0 0l14 8-6 1.5L5.5 16z" fill="var(--ink)" stroke="var(--paper)" strokeWidth="1.2" />
    </svg>
  );
}

export function AnalyticsVisual() {
  const bars = [40, 62, 48, 78, 58, 90, 70];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <rect x="30" y="30" width="340" height="240" rx="16" fill="var(--paper)" stroke="rgba(128,128,128,0.35)" />

      <g className="sv-fade" style={delayStyle(0.1)}>
        <rect x="48" y="48" width="96" height="48" rx="10" fill="rgba(0,196,140,0.12)" />
        <text x="60" y="68" fontSize="10" fill="var(--muted)">
          REVENUE
        </text>
        <text x="60" y="87" fontSize="17" fontWeight="700" fill="#00c48c">
          +24.6%
        </text>

        <rect x="152" y="48" width="96" height="48" rx="10" fill="rgba(46,91,255,0.12)" />
        <text x="164" y="68" fontSize="10" fill="var(--muted)">
          USERS
        </text>
        <text x="164" y="87" fontSize="17" fontWeight="700" fill="#2e5bff">
          12.4K
        </text>

        <rect x="256" y="48" width="96" height="48" rx="10" fill="rgba(255,90,31,0.12)" />
        <text x="268" y="68" fontSize="10" fill="var(--muted)">
          CONVERSION
        </text>
        <text x="268" y="87" fontSize="17" fontWeight="700" fill="#ff5a1f">
          4.2%
        </text>
      </g>

      <g transform="rotate(-90 100 180)">
        <circle cx="100" cy="180" r="42" fill="none" stroke="rgba(128,128,128,0.2)" strokeWidth="14" />
        <circle
          className="sv-ring"
          style={delayStyle(0.4)}
          cx="100"
          cy="180"
          r="42"
          fill="none"
          stroke="#00c48c"
          strokeWidth="14"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1"
        />
      </g>
      <text x="100" y="185" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ink)">
        72%
      </text>

      {bars.map((h, idx) => (
        <rect
          key={idx}
          className="sv-rise"
          style={delayStyle(0.5 + idx * 0.1)}
          x={190 + idx * 24}
          y={240 - h}
          width="14"
          height={h}
          rx="4"
          fill={idx === 5 ? "#00c48c" : "rgba(46,91,255,0.55)"}
        />
      ))}

      <path
        className="sv-draw"
        style={delayStyle(1.3)}
        pathLength="1"
        d="M197 190 L221 172 L245 184 L269 156 L293 170 L317 138 L341 160"
        fill="none"
        stroke="#ffb020"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppVisual() {
  const rowColors = ["#7a3cff", "#ff5ac4", "#ffb020"];
  const platforms = [
    { x: 28, y: 70, t: "iOS" },
    { x: 28, y: 190, t: "Android" },
    { x: 290, y: 130, t: "Web" },
  ];

  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <g className="sv-float">
        <rect x="140" y="12" width="120" height="276" rx="22" fill="var(--paper)" stroke="rgba(128,128,128,0.55)" strokeWidth="2.5" />
        <rect x="178" y="20" width="44" height="7" rx="3.5" fill="rgba(128,128,128,0.4)" />
        <rect className="sv-grow-x" style={delayStyle(0.1)} x="154" y="40" width="92" height="30" rx="8" fill="url(#svApp)" />

        {[0, 1, 2].map((idx) => (
          <g key={idx} className="sv-up" style={delayStyle(0.4 + idx * 0.25)}>
            <rect x="154" y={82 + idx * 54} width="92" height="46" rx="10" fill="rgba(128,128,128,0.1)" stroke="rgba(128,128,128,0.28)" />
            <circle cx="172" cy={105 + idx * 54} r="9" fill={rowColors[idx]} />
            <rect x="188" y={96 + idx * 54} width="46" height="6" rx="3" fill="rgba(128,128,128,0.45)" />
            <rect x="188" y={108 + idx * 54} width="30" height="6" rx="3" fill="rgba(128,128,128,0.25)" />
          </g>
        ))}

        <rect x="170" y="258" width="60" height="5" rx="2.5" fill="rgba(128,128,128,0.45)" />
      </g>

      <defs>
        <linearGradient id="svApp" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a3cff" />
          <stop offset="1" stopColor="#ff5ac4" />
        </linearGradient>
      </defs>

      {platforms.map((plat, idx) => (
        <g key={plat.t} className="sv-pop" style={delayStyle(1 + idx * 0.25)}>
          <rect x={plat.x} y={plat.y} width="82" height="32" rx="16" fill="var(--paper)" stroke="#7a3cff" strokeWidth="1.5" />
          <text x={plat.x + 41} y={plat.y + 21} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">
            {plat.t}
          </text>
        </g>
      ))}

      <g className="sv-pop" style={delayStyle(1.6)}>
        <circle cx="262" cy="46" r="12" fill="#ff2e7e" />
        <text x="262" y="51" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
          3
        </text>
      </g>
    </svg>
  );
}

const NN_LAYERS = [
  [
    { x: 60, y: 90 },
    { x: 60, y: 150 },
    { x: 60, y: 210 },
  ],
  [
    { x: 150, y: 60 },
    { x: 150, y: 120 },
    { x: 150, y: 180 },
    { x: 150, y: 240 },
  ],
  [
    { x: 240, y: 90 },
    { x: 240, y: 150 },
    { x: 240, y: 210 },
  ],
];

export function AiVisual() {
  const edges = [];
  NN_LAYERS.forEach((layer, lIdx) => {
    if (lIdx === NN_LAYERS.length - 1) return;
    layer.forEach((a, aIdx) => {
      NN_LAYERS[lIdx + 1].forEach((b, bIdx) => {
        edges.push({ a, b, key: `${lIdx}-${aIdx}-${bIdx}`, weight: aIdx + bIdx });
      });
    });
  });

  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      {edges.map((edge) => (
        <line
          key={edge.key}
          className="sv-link"
          style={delayStyle(0.1 + (edge.weight % 5) * 0.12)}
          x1={edge.a.x}
          y1={edge.a.y}
          x2={edge.b.x}
          y2={edge.b.y}
          stroke="#ffb020"
          strokeWidth="1.5"
        />
      ))}

      {NN_LAYERS.flat().map((pt, idx) => (
        <circle
          key={idx}
          className="sv-pop"
          style={delayStyle(0.1 * idx)}
          cx={pt.x}
          cy={pt.y}
          r="11"
          fill="var(--paper)"
          stroke="#ff5a1f"
          strokeWidth="2.5"
        />
      ))}

      <circle className="sv-pop" style={delayStyle(1.2)} cx="240" cy="150" r="14" fill="#ffb020" />
      <circle className="sv-ping" cx="240" cy="150" r="14" fill="none" stroke="#ffb020" strokeWidth="2" />

      <g className="sv-pop" style={delayStyle(1.4)}>
        <rect x="278" y="92" width="100" height="74" rx="14" fill="var(--paper)" stroke="#ffb020" strokeWidth="1.8" />
        <path d="M290 166l-8 14 20-14z" fill="var(--paper)" stroke="#ffb020" strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="288" y="104" width="62" height="6" rx="3" fill="rgba(128,128,128,0.45)" />
        <rect x="288" y="118" width="80" height="6" rx="3" fill="rgba(128,128,128,0.3)" />
        <circle className="sv-dot" cx="292" cy="146" r="3.5" fill="#ff5a1f" />
        <circle className="sv-dot" style={delayStyle(0.2)} cx="304" cy="146" r="3.5" fill="#ff5a1f" />
        <circle className="sv-dot" style={delayStyle(0.4)} cx="316" cy="146" r="3.5" fill="#ff5a1f" />
      </g>

      <text className="sv-fade" style={delayStyle(0.8)} x="60" y="278" fontSize="11" fontWeight="600" fill="var(--muted)" letterSpacing="1.5">
        INPUT
      </text>
      <text className="sv-fade" style={delayStyle(0.8)} x="240" y="278" fontSize="11" fontWeight="600" fill="var(--muted)" letterSpacing="1.5" textAnchor="middle">
        MODEL
      </text>
    </svg>
  );
}

export function ConsultingVisual() {
  const milestones = [
    { x: 60, y: 220, t: "Audit" },
    { x: 140, y: 150, t: "Plan" },
    { x: 230, y: 175, t: "Build" },
    { x: 330, y: 85, t: "Goal" },
  ];

  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="svCn" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8a8a8a" />
          <stop offset="1" stopColor="#ff5a1f" />
        </linearGradient>
      </defs>

      <path
        d="M60 220 C100 220 100 150 140 150 S190 175 230 175 S290 85 330 85"
        fill="none"
        stroke="rgba(128,128,128,0.25)"
        strokeWidth="3"
        strokeDasharray="2 8"
        strokeLinecap="round"
      />
      <path
        className="sv-draw sv-draw-slow"
        pathLength="1"
        d="M60 220 C100 220 100 150 140 150 S190 175 230 175 S290 85 330 85"
        fill="none"
        stroke="url(#svCn)"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {milestones.map((m, idx) => (
        <g key={m.t} className="sv-pop" style={delayStyle(0.35 + idx * 0.6)}>
          <circle cx={m.x} cy={m.y} r={idx === 3 ? 13 : 10} fill="var(--paper)" stroke={idx === 3 ? "#ff5a1f" : "var(--ink)"} strokeWidth="3" />
          <text x={m.x} y={m.y + 32} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink)">
            {m.t}
          </text>
        </g>
      ))}

      <g className="sv-pop" style={delayStyle(2.4)}>
        <line x1="330" y1="72" x2="330" y2="30" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
        <path className="sv-flag" d="M330 30h34l-8 10 8 10h-34z" fill="#ff5a1f" />
      </g>

      <g className="sv-fade" style={delayStyle(1.6)}>
        <rect x="40" y="40" width="108" height="46" rx="12" fill="var(--paper)" stroke="rgba(128,128,128,0.35)" />
        <text x="54" y="59" fontSize="10" fill="var(--muted)">
          GROWTH PLAN
        </text>
        <text x="54" y="77" fontSize="15" fontWeight="700" fill="var(--ink)">
          12 months
        </text>
      </g>
    </svg>
  );
}

const SERVICE_VISUALS = {
  marketing: MarketingVisual,
  web: WebVisual,
  analytics: AnalyticsVisual,
  app: AppVisual,
  ai: AiVisual,
  consulting: ConsultingVisual,
};

export function ServiceVisual({ name, active, gradient }) {
  const VisualComp = SERVICE_VISUALS[name] || MarketingVisual;
  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-[28px] border border-[rgba(128,128,128,0.3)] bg-paper ${
        active ? "sv-on" : ""
      }`}
      style={{ boxShadow: "0 30px 80px -40px rgba(0,0,0,0.35)" }}
    >
      <div aria-hidden="true" className="absolute inset-0 opacity-[0.14]" style={{ background: gradient }} />
      <div className="relative h-full w-full p-4 lg:p-6">
        <VisualComp />
      </div>
    </div>
  );
}
