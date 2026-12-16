import { Icon } from "./Icons";

export function FloatingDecor({ items, tone = "accent" }) {
  const colorClass = tone === "light" ? "text-[rgba(255,255,255,0.34)]" : "text-[rgba(255,90,31,0.32)]";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {items.map((item, idx) => {
        const style = {
          left: item.left,
          top: item.top,
          "--r": item.rotate,
          "--d": item.duration,
          "--dl": item.delay,
        };
        return item.icon ? (
          <Icon
            key={idx}
            name={item.icon}
            className={`fx fx-icon ${colorClass}`}
            style={{ ...style, width: item.size, height: item.size }}
          />
        ) : (
          <span key={idx} className={`fx fx-code ${colorClass}`} style={style}>
            {item.text}
          </span>
        );
      })}
    </div>
  );
}
