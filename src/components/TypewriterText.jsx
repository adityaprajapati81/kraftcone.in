import { useState, useEffect } from "react";

export function TypewriterText({ text, ...props }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    let idx = 0;
    let timerId;
    const step = () => {
      setShown(text.slice(0, idx));
      idx += 1;
      if (idx <= text.length) {
        timerId = setTimeout(step, 70);
      } else {
        timerId = setTimeout(() => {
          idx = 0;
          timerId = setTimeout(step, 900);
        }, 2600);
      }
    };
    step();
    return () => clearTimeout(timerId);
  }, [text]);

  return <text {...props}>{shown}</text>;
}
