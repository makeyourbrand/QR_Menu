import { Link } from "wouter";

export function Footer() {
  return (
    <footer className="py-8 bg-white border-t border-stone-100">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-stone-500">
          <span className="font-heading font-semibold text-stone-900">QRMaker</span>
          
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="hover:text-stone-900">Pricing</Link>
            <Link href="/dashboard" className="hover:text-stone-900">Dashboard</Link>
          </div>
          
          <span>© {new Date().getFullYear()} QRMaker</span>
        </div>
      </div>
    </footer>
  );
}
