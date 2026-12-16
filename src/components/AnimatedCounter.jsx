import { useState, useEffect } from "react";

function formatValue(val, { decimals, suffix, commas }) {
  let str = val.toFixed(decimals);
  if (commas) {
    str = Number(str).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return str + suffix;
}

export function AnimatedCounter({
  to,
  decimals = 0,
  suffix = "",
  commas = false,
  duration = 1600,
  loop = false,
  start = true,
  pauseAfter = 4200,
}) {
  const opts = { decimals, suffix, commas };
  const [display, setDisplay] = useState(formatValue(to, opts));

  useEffect(() => {
    if (!start) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(formatValue(to, opts));
      return;
    }
    let rafId;
    let timerId;
    const run = () => {
      const startTime = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(formatValue(to * eased, opts));
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else if (loop) {
          timerId = setTimeout(run, pauseAfter);
        }
      };
      rafId = requestAnimationFrame(tick);
    };
    run();
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [to, decimals, suffix, commas, duration, loop, start, pauseAfter]);

  return <>{display}</>;
}
