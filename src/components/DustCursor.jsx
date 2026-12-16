import { useEffect } from "react";

const DUST_COLORS = ["#FF5A1F", "#FFB020", "#FF2E7E", "#00C2FF", "#00E0A0", "#7A3CFF"];
const MAX_PARTICLES = 90;

export function DustCursor() {
  useEffect(() => {
    const coarse = window.matchMedia?.("(pointer: coarse)").matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (coarse || reduced) return;

    const layer = document.createElement("div");
    layer.className = "dust-layer";
    document.body.appendChild(layer);

    let lastSpawn = 0;
    let activeCount = 0;

    const emitParticle = (x, y) => {
      if (activeCount > MAX_PARTICLES) return;
      activeCount += 1;

      const dot = document.createElement("span");
      const size = 1 + Math.random() * 1.6;
      const color = DUST_COLORS[Math.floor(Math.random() * DUST_COLORS.length)];
      const dx = (Math.random() - 0.5) * 70;
      const dy = -(12 + Math.random() * 40);
      const lifetime = 900 + Math.random() * 800;
      const spin = (Math.random() - 0.5) * 360;

      dot.className = "dust";
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.background = color;
      dot.style.boxShadow = `0 0 4px ${color}`;
      layer.appendChild(dot);

      const birth = performance.now();
      const frame = (now) => {
        const t = (now - birth) / lifetime;
        if (t >= 1) {
          dot.remove();
          activeCount -= 1;
          return;
        }
        const fall = 36 * t * t;
        dot.style.transform = `translate(${dx * t}px, ${dy * t + fall}px) rotate(${spin * t}deg) scale(${1 - t * 0.6})`;
        dot.style.opacity = String(1 - t);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };

    const handleMove = (e) => {
      const now = performance.now();
      if (now - lastSpawn < 30) return;
      lastSpawn = now;
      for (let i = 0; i < 2; i += 1) {
        emitParticle(e.clientX + (Math.random() - 0.5) * 6, e.clientY + (Math.random() - 0.5) * 6);
      }
    };

    document.addEventListener("mousemove", handleMove, { passive: true });
    return () => {
      document.removeEventListener("mousemove", handleMove);
      layer.remove();
    };
  }, []);

  return null;
}
