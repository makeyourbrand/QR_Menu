// Shared shell for the public marketing site (landing look): nav, footer, page header.
import { Link, useLocation } from "wouter";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import "@/pages/landing.css";
import { assets } from "@/assets/assets";

const Mark = () => <img className="mark" src={assets.logoMark} alt="" aria-hidden="true" />;

export const SIGN_UP = "/auth?mode=register";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** In-page link that scrolls without touching the URL hash (safe with hash routing). */
export function Jump({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(to);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };
  return (
    <a href={`#${to}`} className={className} onClick={onClick}>
      {children}
    </a>
  );
}

function Logo({ home }: { home?: boolean }) {
  return home ? (
    <Jump to="top" className="logo">
      <Mark />Make a Brand
    </Jump>
  ) : (
    <Link href="/" className="logo">
      <Mark />Make a Brand
    </Link>
  );
}

/** Top navigation.
 * Desktop: links + Sign in + Start free.
 * Mobile (≤820px): one "Get the app" button and a ⋮ menu holding everything else.
 * Home page: hidden while the hero is on screen, fades in once you scroll past it. */
export function SiteNav({ home }: { home?: boolean }) {
  const [path] = useLocation();
  const cur = (p: string) => (path === p ? ({ "aria-current": "page" } as const) : {});
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(!!home);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fade in after the hero (home page only).
  useEffect(() => {
    if (!home) return;
    const hero = document.getElementById("top");
    if (!hero || typeof IntersectionObserver === "undefined") {
      setHidden(false);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => setHidden(e.isIntersecting),
      { rootMargin: "-88px 0px 0px 0px", threshold: 0 },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, [home]);

  // Close the ⋮ menu on outside tap, Escape, or navigation.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (hidden) setOpen(false);
  }, [hidden]);

  const close = () => setOpen(false);
  const sectionLinks = home ? (
    <>
      <Jump to="features">Features</Jump>
      <Jump to="pricing">Pricing</Jump>
      <Jump to="faq">FAQ</Jump>
    </>
  ) : (
    <>
      <Link href="/features" {...cur("/features")}>Features</Link>
      <Link href="/pricing" {...cur("/pricing")}>Pricing</Link>
      <Link href="/about" {...cur("/about")}>About</Link>
    </>
  );

  return (
    <header className={`nav${hidden ? " is-hidden" : ""}`} aria-hidden={hidden || undefined}>
      <div className="wrap">
        <div className="bar">
          <Logo home={home} />
          <nav className="links" aria-label="Main">
            {sectionLinks}
            <Link href="/demo">Live demo</Link>
            <Link href="/contact" {...cur("/contact")}>Contact</Link>
            <Link href="/download" {...cur("/download")}>Get the app</Link>
          </nav>
          <Link href="/auth" className="signin">
            Sign in
          </Link>
          <Link href={SIGN_UP} className="btn p desk-only">
            Start free
          </Link>

          {/* Mobile */}
          <Link href="/download" className="btn p mob-only">
            Get the app
          </Link>
          <div className="more mob-only" ref={menuRef}>
            <button
              type="button"
              className="dots"
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="5" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
              </svg>
            </button>
            {open && (
              <div className="menu" role="menu" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
                {sectionLinks}
                {home && <Link href="/about">About</Link>}
                <Link href="/demo">Live demo</Link>
                <Link href="/contact" {...cur("/contact")}>Contact</Link>
                <hr />
                <Link href="/auth">Sign in</Link>
                <Link href={SIGN_UP} className="strong">
                  Start free
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ home }: { home?: boolean }) {
  return (
    <footer>
      <div className="wrap">
        <div>
          <Logo home={home} />
          <p style={{ marginTop: 12, maxWidth: "32ch" }}>QR menus and table ordering for local cafes and restaurants across India.</p>
        </div>
        <div>
          <h4>Product</h4>
          <Link href="/features">Features</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/demo">Live demo</Link>
          <Link href="/download">Get the app</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </div>
        <div>
          <h4>Legal</h4>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/refund">Refunds</Link>
        </div>
        <p className="copy">© {new Date().getFullYear()} Make a Brand. All rights reserved.</p>
      </div>
    </footer>
  );
}

export function TalkButton() {
  return (
    <Link href="/contact" className="wa" aria-label="Talk to us">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.3A8.5 8.5 0 1 1 21 12z" />
        <path d="M8.5 10.5h7M8.5 14h4.5" />
      </svg>
      <span>Talk to us</span>
    </Link>
  );
}

/** Whole page wrapper for inner pages (About, Contact, legal…). */
export function SitePage({ children, talk = true }: { children: ReactNode; talk?: boolean }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="mab" id="top">
      <SiteNav />
      <main>{children}</main>
      <SiteFooter />
      {talk && <TalkButton />}
    </div>
  );
}

/** Page header band: eyebrow chip, big title (with an optional serif-italic part), lead and actions. */
export function PageHead({
  eyebrow,
  title,
  em,
  lead,
  children,
  center,
}: {
  eyebrow: string;
  title: ReactNode;
  em?: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  center?: boolean;
}) {
  return (
    <section className={`pg-head${center ? " c" : ""}`}>
      <div className="wrap">
        <p className="eyb">{eyebrow}</p>
        <h1>
          {title}
          {em && (
            <>
              {" "}
              <em className="s">{em}</em>
            </>
          )}
        </h1>
        {lead && <p className="lead">{lead}</p>}
        {children && <div className="btns">{children}</div>}
      </div>
    </section>
  );
}

/** Dark closing call to action, same as the home page. */
export function CloseCta({ title, em, lead }: { title: ReactNode; em?: ReactNode; lead: ReactNode }) {
  return (
    <section className="closew">
      <div className="wrap">
        <div className="close">
          <h2>
            {title} {em && <em className="s">{em}</em>}
          </h2>
          <p className="lead">{lead}</p>
          <div className="btns">
            <Link href={SIGN_UP} className="btn p">
              Start free, first month on us
            </Link>
            <Link href="/contact?call=1" className="btn o">
              Book a call with our team
            </Link>
          </div>
          <p className="micro">No card to start · Cancel anytime</p>
        </div>
      </div>
    </section>
  );
}
