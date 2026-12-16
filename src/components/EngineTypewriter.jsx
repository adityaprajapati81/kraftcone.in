import { useState, useEffect, useRef } from "react";

export function EngineTypewriter({ text, onCycleEnd, holdMs = 2400, x = 230, y = 206, className = "" }) {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const onEndRef = useRef(onCycleEnd);
  onEndRef.current = onCycleEnd;

  const [typed, setTyped] = useState(reduced ? text : "");
  const [phase, setPhase] = useState("typing");

  useEffect(() => {
    if (reduced) return;
    let timerId;
    if (phase === "typing") {
      if (typed.length < text.length) {
        timerId = setTimeout(() => setTyped(text.slice(0, typed.length + 1)), 70);
      } else {
        setPhase("hold");
      }
    } else if (phase === "hold") {
      timerId = setTimeout(() => setPhase("erasing"), holdMs);
    } else if (typed.length > 0) {
      timerId = setTimeout(() => setTyped(typed.slice(0, -1)), 35);
    } else {
      onEndRef.current?.();
    }
    return () => clearTimeout(timerId);
  }, [typed, phase, text, holdMs, reduced]);

  const spaceIdx = typed.indexOf(" ");
  const line1 = spaceIdx < 0 ? typed : typed.slice(0, spaceIdx);
  const line2 = spaceIdx < 0 ? "" : typed.slice(spaceIdx + 1);

  return (
    <text textAnchor="middle" className={className}>
      <tspan x={x} y={y}>
        {line1}
      </tspan>
      <tspan x={x} y={y + 12}>
        {line2}
      </tspan>
    </text>
  );
}
