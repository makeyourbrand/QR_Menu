import { Link } from "wouter";
import { assets } from "@/assets/assets";

export function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { label: "Features", href: "/#features" },
      { label: "Pricing", href: "/pricing", isRoute: true },
      { label: "Demo", href: "/menu/demo" },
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

  return (
    <footer className="bg-stone-900 text-white">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-1">
            <img
              src={assets.logo}
              alt="Logo"
              className="h-26 w-auto brightness-0 invert mb-4"
            />
            <p className="text-stone-400 text-sm leading-relaxed">
              Create beautiful digital menus for your restaurant with QR codes.
            </p>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="font-semibold text-white mb-4">Product</h4>
            <ul className="space-y-3">
              {footerLinks.product.map((link) =>
                link.isRoute ? (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span className="text-stone-400 hover:text-white text-sm cursor-pointer transition-colors">
                        {link.label}
                      </span>
                    </Link>
                  </li>
                ) : (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-stone-400 hover:text-white text-sm transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-stone-400 hover:text-white text-sm transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="font-semibold text-white mb-4">Legal</h4>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) =>
                link.isRoute ? (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span className="text-stone-400 hover:text-white text-sm cursor-pointer transition-colors">
                        {link.label}
                      </span>
                    </Link>
                  </li>
                ) : (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-stone-400 hover:text-white text-sm transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                )
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-stone-800">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-stone-500 text-sm">
              © {currentYear} QR Menu. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link href="/auth">
                <span className="text-stone-400 hover:text-white text-sm cursor-pointer transition-colors">
                  Sign In
                </span>
              </Link>
              <Link href="/auth?mode=register">
                <span className="text-stone-400 hover:text-white text-sm cursor-pointer transition-colors">
                  Get Started
                </span>
              </Link>
              <Link href="/dashboard">
                <span className="text-stone-400 hover:text-white text-sm cursor-pointer transition-colors">
                  Dashboard
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
