import { Link } from "wouter";
import { assets } from "@/assets/assets";

export function Footer() {
  return (
    <footer className="py-8 bg-white border-t border-stone-100">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-stone-500">
          <img src={assets.logo} alt="Logo" className="h-12 w-auto" />

          <div className="flex items-center gap-6">
            <Link href="/pricing" className="hover:text-stone-900">
              Pricing
            </Link>
            <Link href="/dashboard" className="hover:text-stone-900">
              Dashboard
            </Link>
          </div>

          <span>© {new Date().getFullYear()} All Rights Reserved</span>
        </div>
      </div>
    </footer>
  );
}
