import { useRef, useState, useEffect, useCallback } from "react";

const WHEEL_THROTTLE_MS = 150;
const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

export function useScrollSteps(totalPanels, scrollMs = 900) {
  const wrapperRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const currentIdxRef = useRef(0);
  const lockUntilRef = useRef(0);
  const programScrollingRef = useRef(false);
  const releaseTimerRef = useRef(null);
  const jumpRef = useRef(() => {});

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const maxIdx = totalPanels - 1;
    let lastWheel = 0;
    let touchStartY = null;

    const isPinned = () => {
      const rect = wrapper.getBoundingClientRect();
      return rect.top <= 1 && rect.bottom >= window.innerHeight - 1;
    };

    const setIdx = (idx) => {
      currentIdxRef.current = idx;
      setActiveIndex(idx);
    };

    const goTo = (idx) => {
      const top = wrapper.getBoundingClientRect().top + window.scrollY;
      const scrollable = wrapper.offsetHeight - window.innerHeight;
      programScrollingRef.current = true;
      clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = setTimeout(() => {
        programScrollingRef.current = false;
      }, scrollMs + 300);
      lockUntilRef.current = performance.now() + scrollMs;
      setIdx(idx);
      window.scrollTo({
        top: top + (idx / maxIdx) * scrollable,
        behavior: reduced ? "auto" : "smooth",
      });
    };

    jumpRef.current = goTo;

    const onScroll = () => {
      const scrollable = wrapper.offsetHeight - window.innerHeight;
      const scrolled = -wrapper.getBoundingClientRect().top;
      const p = clamp(scrolled / scrollable, 0, 1);
      setProgress(p * maxIdx);
      if (!programScrollingRef.current) {
        setIdx(Math.round(p * maxIdx));
      }
    };

    const onWheel = (e) => {
      if (!isPinned()) return;
      const dir = Math.sign(e.deltaY);
      if (!dir) return;
      const now = performance.now();
      const throttled = now - lastWheel > WHEEL_THROTTLE_MS;
      lastWheel = now;
      const next = currentIdxRef.current + dir;
      if (next < 0 || next > maxIdx) return;
      e.preventDefault();
      if (throttled && now >= lockUntilRef.current) {
        goTo(next);
      }
    };

    const onTouchStart = (e) => {
      touchStartY = e.touches[0].clientY;
    };

    const onTouchMove = (e) => {
      if (touchStartY === null || !isPinned()) return;
      const deltaY = touchStartY - e.touches[0].clientY;
      const next = currentIdxRef.current + Math.sign(deltaY);
      if (deltaY !== 0 && next >= 0 && next <= maxIdx) {
        e.preventDefault();
      }
    };

    const onTouchEnd = (e) => {
      if (touchStartY === null) return;
      const deltaY = touchStartY - e.changedTouches[0].clientY;
      touchStartY = null;
      if (Math.abs(deltaY) < 40 || !isPinned()) return;
      const next = currentIdxRef.current + Math.sign(deltaY);
      if (next >= 0 && next <= maxIdx && performance.now() >= lockUntilRef.current) {
        goTo(next);
      }
    };

    const onKeyDown = (e) => {
      const keyMap = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
      if (!(e.key in keyMap) || !isPinned()) return;
      const next = currentIdxRef.current + keyMap[e.key];
      if (next < 0 || next > maxIdx) return;
      e.preventDefault();
      if (performance.now() >= lockUntilRef.current) {
        goTo(next);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(releaseTimerRef.current);
    };
  }, [totalPanels, scrollMs]);

  const goTo = useCallback((idx) => jumpRef.current(idx), []);
  return { wrapperRef, progress, activeIndex, goTo };
}
