import { FOOTER_DATA, LOGO_FOOTER, CONTACT_DATA } from "../data/siteData";

function FooterLinkList({ title, links }) {
  return (
    <div>
      <h3 className="kc-footer-title">{title}</h3>
      <ul className="kc-footer-list">
        {links.map((link) => (
          <li key={`${link.label}-${link.href}`}>
            <a href={link.href} className="kc-footer-link">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer({ isHome = true }) {
  return (
    <footer className="kc-footer">
      <div className="kc-footer-inner">
        <div className="kc-footer-grid">
          <div className="kc-footer-brand">
            <a href={isHome ? "#home" : "/"} aria-label={isHome ? "Back to top" : "Kraftcone home"}>
              <img src={LOGO_FOOTER} alt="Kraftcone logo" className="block h-[30px] w-auto" />
            </a>
            <p>{FOOTER_DATA.tagline}</p>
          </div>

          <FooterLinkList title="Quick Links" links={FOOTER_DATA.quickLinks} />
          <FooterLinkList title="Services" links={FOOTER_DATA.serviceLinks} />

          <div>
            <h3 className="kc-footer-title">Contact</h3>
            <ul className="kc-footer-list kc-footer-contact">
              {CONTACT_DATA.lines.map((line) => (
                <li key={line.label}>
                  <span className="kc-footer-label">{line.label}</span>
                  {line.href ? (
                    <a
                      href={line.href}
                      className="kc-footer-link"
                      {...(line.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {line.value}
                    </a>
                  ) : (
                    <span>{line.value}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="kc-footer-bottom">
          <span>{FOOTER_DATA.copyright}</span>
          <span className="kc-footer-legal">
            {FOOTER_DATA.legalLinks.map((link, i) => (
              <span key={link.label}>
                {i > 0 && <span aria-hidden="true"> · </span>}
                {link.href ? (
                  <a href={link.href} className="kc-footer-link">
                    {link.label}
                  </a>
                ) : (
                  link.label
                )}
              </span>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
