import { useEffect, useRef, useState } from "react";

// Words that roll upwards, one at a time, inside a one-line window.
// `index` is controlled by the parent so other parts (the service chips) can follow along.
export function RollingWords({ words, index, srText }) {
  const [pos, setPos] = useState(index); // position in the list (can be words.length = copy of the first word)
  const [animate, setAnimate] = useState(true);
  const prev = useRef(index);

  useEffect(() => {
    const from = prev.current;
    prev.current = index;
    if (index === from) return;
    setAnimate(true);
    // wrapping from the last word to the first keeps rolling up (onto the copy at the end)
    setPos(from === words.length - 1 && index === 0 ? words.length : index);
  }, [index, words.length]);

  // after landing on the copy of the first word, jump back to the real one without animation
  const onTransitionEnd = () => {
    if (pos === words.length) {
      setAnimate(false);
      setPos(0);
    }
  };

  const list = [...words, words[0]];

  return (
    <span className="roll">
      <span className="roll-sr">{srText}</span>
      <span className="roll-window" aria-hidden="true">
        <span
          className={`roll-list${animate ? "" : " no-anim"}`}
          style={{ transform: `translateY(${-pos * 100 / list.length}%)` }}
          onTransitionEnd={onTransitionEnd}
        >
          {list.map((word, i) => (
            <span key={i} className={`roll-word${i === pos ? " is-current" : ""}`}>
              {word}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
