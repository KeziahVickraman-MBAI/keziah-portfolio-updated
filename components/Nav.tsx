import Link from "next/link";
import { GithubMenu } from "@/components/GithubMenu";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_LINKS = [
  { label: "Work", href: "/projects" },
  { label: "AI", href: "/ai" },
  { label: "Templates", href: "/templates" },
  { label: "R", href: "/r" },
  { label: "Python", href: "/python" },
  { label: "Contact", href: "/contact" },
] as const;

export function Nav() {
  return (
    <nav
      aria-label="Main navigation"
      className="portfolio-nav"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px 48px",
        borderBottom: "1px solid var(--border)",
        background: "var(--nav-bg)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
    >
      {/* Logo / Name */}
      <Link
        href="/"
        style={{
          fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
          fontSize: "14px",
          fontWeight: 600,
          color: "var(--accent)",
          textDecoration: "none",
          letterSpacing: "1px",
        }}
      >
        Home
      </Link>

      {/* Nav links */}
      <ul
        style={{
          display: "flex",
          gap: "24px",
          alignItems: "center",
          listStyle: "none",
          margin: 0,
          padding: 0,
        }}
      >
        {NAV_LINKS.map(({ label, href }) => (
          <li key={href}>
            <Link href={href} className="nav-link">
              {label}
            </Link>
          </li>
        ))}
        <li>
          <GithubMenu />
        </li>
        <li>
          <ThemeToggle />
        </li>
      </ul>

      <style>{`
        .nav-link {
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 12px;
          letter-spacing: 1px;
          text-transform: uppercase;
          text-decoration: none;
          color: var(--subtle);
          transition: color 0.2s ease;
        }
        .nav-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 5px; }
        @media (max-width: 760px) {
          .portfolio-nav { position: sticky !important; flex-wrap: wrap; gap: 10px; padding: 12px 20px !important; }
          .portfolio-nav > ul { width: 100%; gap: 8px 16px !important; flex-wrap: wrap; }
          .portfolio-nav .nav-link { font-size: 11px; letter-spacing: .4px; min-height: 30px; display: inline-flex; align-items: center; }
          .portfolio-nav .gh-list { position: fixed; top: 130px; right: auto; left: 20px; min-width: min(260px, calc(100vw - 40px)); }
        }
        .nav-link:hover {
          color: var(--accent);
        }
        button.nav-link {
          background: none;
          border: none;
          padding: 0;
          cursor: inherit;
        }
        .theme-toggle {
          border: 1px solid var(--border) !important;
          border-radius: 3px;
          padding: 4px 10px !important;
        }
        .gh-menu { position: relative; }
        .gh-list {
          position: absolute;
          top: calc(100% + 14px);
          right: 0;
          min-width: 260px;
          list-style: none;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 6px;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
        }
        .gh-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 10px 12px;
          border-radius: 4px;
          border-left: 2px solid transparent;
          text-decoration: none;
          transition: background 0.2s ease, border-color 0.2s ease;
        }
        .gh-item:hover {
          background: var(--panel);
          border-left-color: var(--accent2);
        }
        .gh-item-label {
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--subtle);
        }
        .gh-item-note { text-transform: none; letter-spacing: 0.5px; }
        .gh-item-handle {
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 13px;
          color: var(--accent);
        }
      `}</style>
    </nav>
  );
}
