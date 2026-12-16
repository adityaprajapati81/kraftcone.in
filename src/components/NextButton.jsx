export function NextButton({ href, children, dark = false, arrow = "→" }) {
  return (
    <a href={href} className={dark ? "btn-next btn-next-dark" : "btn-next"}>
      {children}
      <span className="btn-next-arrow" aria-hidden="true">
        {arrow}
      </span>
    </a>
  );
}
