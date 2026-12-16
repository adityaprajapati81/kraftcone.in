import { useEffect, useRef, useState } from "react";
import { DIGITAL_MARKETING_DATA } from "../data/siteData";
import { Icon } from "./Icons";

const { results } = DIGITAL_MARKETING_DATA;
const ITEMS = results.items;
const MAX = results.chartMax;
const TICKS = [0, 1, 2, 3, 4, 5, 6].map((n) => (MAX / 6) * n);
const TOP_INDEX = ITEMS.reduce((best, item, i) => (item.value > ITEMS[best].value ? i : best), 0);
const CYCLE_MS = 3200;

const GRADIENTS = {
  sunset: "var(--g-sunset)",
  ocean: "var(--g-ocean)",
  mint: "var(--g-mint)",
  violet: "var(--g-violet)",
  amber: "var(--g-amber)",
  berry: "linear-gradient(135deg, #ff2e7e 0%, #7a3cff 100%)",
};

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const STAGGER_MS = 140; // delay between bars
const GROW_MS = 1200; // time for one bar to grow
const TOTAL_MS = STAGGER_MS * (ITEMS.length - 1) + GROW_MS;

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
// small overshoot so the bars "boing" into place
const easeOutBack = (t) => {
  const c1 = 1.6;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// Plays every time the chart enters the screen (half visible) and resets once it has fully left.
function useGrowOnEnter() {
  const ref = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let running = false;

    const play = () => {
      if (running) return;
      running = true;
      setPlayed(true);
      if (reducedMotion()) {
        setElapsed(TOTAL_MS);
        return;
      }
      const start = performance.now();
      const tick = (now) => {
        const t = now - start;
        setElapsed(Math.min(t, TOTAL_MS));
        if (t < TOTAL_MS) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const reset = () => {
      cancelAnimationFrame(raf);
      running = false;
      setElapsed(0);
    };

    if (!("IntersectionObserver" in window)) {
      play();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) play();
        else if (!entry.isIntersecting) reset();
      },
      { threshold: [0, 0.5] }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return [ref, elapsed, played];
}

function barProgress(elapsed, index) {
  return clamp01((elapsed - index * STAGGER_MS) / GROW_MS);
}

export function DmResultsChart() {
  const [ref, elapsed, played] = useGrowOnEnter();
  const done = elapsed >= TOTAL_MS;
  const [selected, setSelected] = useState(TOP_INDEX);
  const [autoPlay, setAutoPlay] = useState(true);
  const [popKey, setPopKey] = useState(0);

  // Gently cycle through the industries until the visitor interacts
  useEffect(() => {
    if (!done || !autoPlay || reducedMotion()) return;
    const id = setInterval(() => {
      setSelected((i) => (i + 1) % ITEMS.length);
      setPopKey((k) => k + 1);
    }, CYCLE_MS);
    return () => clearInterval(id);
  }, [done, autoPlay]);

  const pick = (i) => {
    setAutoPlay(false);
    if (i !== selected) setPopKey((k) => k + 1);
    setSelected(i);
  };

  const item = ITEMS[selected];
  const gradient = GRADIENTS[item.color] || GRADIENTS.sunset;

  return (
    <div className={`dmr${played ? " is-in" : ""}${done ? " is-done" : ""}`}>
      <div className="dmr-chart-card">
        <div className="dmr-chart-head">
          <p className="dmr-chart-label">
            <Icon name="trend" style={{ width: 18, height: 18 }} />
            {results.chartLabel}
          </p>
          <p className="dmr-hint">{results.hint}</p>
        </div>

        <div ref={ref} className="dmr-plot">
          <div className="dmr-axis" aria-hidden="true">
            {TICKS.map((t) => (
              <span key={t} className="dmr-tick" style={{ "--p": t / MAX }}>
                <em>{t}%</em>
              </span>
            ))}
          </div>

          <ul className="dmr-bars" aria-label={results.chartLabel}>
            {ITEMS.map((it, i) => {
              const isSel = i === selected;
              const p = barProgress(elapsed, i);
              const grow = easeOutBack(p); // bar height (0 → value, with a little bounce)
              const count = Math.round(it.value * easeOutCubic(p)); // number riding on the bar
              return (
                <li
                  key={it.industry}
                  className={`dmr-col${isSel ? " is-selected" : ""}`}
                  style={{
                    "--v": it.value / MAX,
                    "--h": (it.value / MAX) * grow,
                    "--g": GRADIENTS[it.color] || GRADIENTS.sunset,
                    "--i": i,
                    "--o": clamp01(p * 4),
                  }}
                >
                  <button
                    type="button"
                    className="dmr-hit"
                    aria-pressed={isSel}
                    aria-label={`${it.industry}: ${it.value}% growth. ${it.text}`}
                    onClick={() => pick(i)}
                    onMouseEnter={() => pick(i)}
                    onFocus={() => pick(i)}
                  >
                    <span className="dmr-track">
                      <span className="dmr-bar">
                        <span className="dmr-value">
                          +{count}%
                        </span>
                        {i === TOP_INDEX && (
                          <span className="dmr-badge">
                            <Icon name="sparkle" style={{ width: 12, height: 12 }} />
                            {results.topBadge}
                          </span>
                        )}
                        <span className="dmr-fill">
                          <span className="dmr-stripes" />
                          <span className="dmr-shine" />
                        </span>
                      </span>
                    </span>
                    <span className="dmr-name">
                      <span className="dmr-icon">
                        <Icon name={it.icon} style={{ width: 16, height: 16, color: "#fff" }} />
                      </span>
                      <span className="dmr-name-text">{it.industry}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <aside className="dmr-detail" aria-live="polite" style={{ "--g": gradient }}>
        <div key={popKey} className="dmr-detail-inner">
          <span className="dmr-detail-icon">
            <Icon name={item.icon} style={{ width: 26, height: 26, color: "#fff" }} />
          </span>
          <p className="dmr-detail-industry">{item.industry}</p>
          <p className="dmr-detail-value">+{item.value}%</p>
          <p className="dmr-detail-text">{item.text}</p>
        </div>
        <div className="dmr-dots" role="group" aria-label="Choose an industry">
          {ITEMS.map((it, i) => (
            <button
              key={it.industry}
              type="button"
              aria-label={it.industry}
              aria-pressed={i === selected}
              className={`dmr-dot${i === selected ? " is-active" : ""}`}
              onClick={() => pick(i)}
            />
          ))}
        </div>
      </aside>
    </div>
  );
}
