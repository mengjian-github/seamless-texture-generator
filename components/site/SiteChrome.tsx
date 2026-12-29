"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import { SiteEvents } from "@/components/SiteEvents";
import { AnalyticsLoader } from "@/components/site/AnalyticsLoader";

type FooterGroup = { title: string; links: { label: string; href: string }[] };
type Config = Omit<SiteConfig, "brandLogo"> & { brandLogo?: string | null; footerNote?: string | null };

const fallbackName = "Seamless Texture Generator";

/** The brand mark: four graphite tiles meeting on one mint diamond. */
function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="11" height="11" rx="2.5" fill="#c9d3cd" />
      <rect x="16" y="1" width="11" height="11" rx="2.5" fill="#eef1ee" />
      <rect x="1" y="16" width="11" height="11" rx="2.5" fill="#eef1ee" />
      <rect x="16" y="16" width="11" height="11" rx="2.5" fill="#c9d3cd" />
      <rect x="12" y="12" width="4" height="4" transform="rotate(45 14 14)" fill="#0d6b54" />
    </svg>
  );
}

export function SiteHeader({ config, currentPath }: { config: Config; currentPath?: string }) {
  const [open, setOpen] = useState(false);
  const routePath = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const compact = window.matchMedia("(max-width: 760px)");
    const sync = () => { if (!compact.matches) setOpen(false); };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setOpen(false);
      toggle.current?.focus();
    };
    sync();
    compact.addEventListener("change", sync);
    document.addEventListener("keydown", dismiss);
    return () => {
      compact.removeEventListener("change", sync);
      document.removeEventListener("keydown", dismiss);
    };
  }, [open]);
  const pathname = currentPath ?? routePath;
  const links = config.nav.length > 0 ? config.nav : [{ label: "Texture Generator", href: "/" }];
  const logo = config.brandLogo;
  const name = (config as unknown as { brandName?: string }).brandName ?? fallbackName;

  return (
    <header className="site-header">
      <SiteEvents />
      <AnalyticsLoader />
      <div className="wrap bar">
        <a className="brand" href="/" aria-label={`${name} — home`}>
          {logo ? (
            <img src={logo} className="brand-logo" width={28} height={28} alt="" />
          ) : (
            <BrandMark />
          )}
          <span className="brand-name">{name}</span>
        </a>
        <nav className="site-nav" aria-label="Site">
          {config.nav.map((link) => (
            <a
              key={link.href}
              className="nav-link"
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="header-end">
          <button
            type="button"
            ref={toggle}
            className="menu-btn"
            aria-expanded={open}
            aria-controls="site-drawer"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              {open ? (
                <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
              )}
            </svg>
            <span>{open ? "Close" : "Menu"}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav id="site-drawer" className="drawer" aria-label="All pages" onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
        }}>
          {links.map((link) => (
            <a key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </a>
          ))}
          {(config.footerGroups ?? []).map((group: FooterGroup) => ({
            ...group,
            links: group.links.filter((item) => !links.some((link) => link.href === item.href)),
          })).filter((group) => group.links.length).map((group) => (
            <div key={group.title}>
              <p className="drawer-group">{group.title}</p>
              {group.links.map((link) => (
                <a key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
                  {link.label}
                </a>
              ))}
            </div>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter({ config }: { config: Config }) {
  const logo = config.brandLogo;
  const name = (config as unknown as { brandName?: string }).brandName ?? fallbackName;
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <a className="brand" href="/">
              {logo ? (
                <img src={logo} className="brand-logo" width={28} height={28} alt="" />
              ) : (
                <BrandMark />
              )}
              <span className="brand-name">{name}</span>
            </a>
            <p>{config.footerNote ?? "Free, no sign-up, nothing uploaded."}</p>
          </div>
          {(config.footerGroups ?? []).map((group: FooterGroup) => (
            <div className="footer-col" key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="footer-note">
          © {new Date().getFullYear()} {name}. Processed entirely in your browser.
        </p>
      </div>
    </footer>
  );
}
