import { Link } from "wouter";
import { BrandLogo } from "@/components/brand";

export function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { label: "Features", href: "/features", isRoute: true },
      { label: "Pricing", href: "/pricing", isRoute: true },
      { label: "Live demo", href: "/demo" },
    ],
    company: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Blog", href: "/blog" },
    ],
    legal: [
      { label: "Privacy Policy", href: "/privacy", isRoute: true },
      { label: "Terms of Service", href: "/terms", isRoute: true },
      { label: "Refund Policy", href: "/refund", isRoute: true },
    ],
  };

  const linkClass =
    "text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer";

  const renderLinks = (
    links: { label: string; href: string; isRoute?: boolean }[]
  ) => (
    <ul className="space-y-2.5">
      {links.map((link) => (
        <li key={link.href}>
          {link.isRoute ? (
            <Link href={link.href}>
              <span className={linkClass}>{link.label}</span>
            </Link>
          ) : (
            <a href={link.href} className={linkClass}>
              {link.label}
            </a>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-6xl px-5 md:px-8 py-14 md:py-16">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-8 gap-y-10">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-6 max-w-sm">
            <Link href="/">
              <span className="cursor-pointer text-foreground">
                <BrandLogo />
              </span>
            </Link>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              QR menus and table ordering for local cafes and restaurants.
              Built in India for owners outside the big metros.
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-foreground mb-4">
              Product
            </h4>
            {renderLinks(footerLinks.product)}
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-foreground mb-4">
              Company
            </h4>
            {renderLinks(footerLinks.company)}
          </div>

          <div className="col-span-2 md:col-span-2">
            <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-foreground mb-4">
              Legal
            </h4>
            {renderLinks(footerLinks.legal)}
          </div>
        </div>

        <div className="mt-14 pt-6 border-t flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            © {currentYear} Make a Brand. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/auth">
              <span className={linkClass}>Sign In</span>
            </Link>
            <Link href="/auth?mode=register">
              <span className={linkClass}>Get Started</span>
            </Link>
            <Link href="/dashboard">
              <span className={linkClass}>Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
