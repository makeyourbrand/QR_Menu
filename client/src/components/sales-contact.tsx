// "Talk to sales" strip for the payment page. Same number as the Contact page.
import { MessageCircle, Phone } from "lucide-react";

export const SALES_PHONE = "+917029715392";
export const SALES_PHONE_DISPLAY = "+91 70297 15392";

export function SalesContact({ plan = "Ultra Pro", compact = false }: { plan?: string; compact?: boolean }) {
  const wa = `https://wa.me/${SALES_PHONE.replace("+", "")}?text=${encodeURIComponent(`Hi, I'd like to know more about the ${plan} plan on Make a Brand.`)}`;
  return (
    <div className={`rounded-lg border bg-muted/40 ${compact ? "p-3" : "p-4"} flex flex-col sm:flex-row sm:items-center gap-3`}>
      <div className="flex-1">
        <p className="text-sm font-medium">Questions before you pay?</p>
        <p className="text-xs text-muted-foreground">Talk to our sales team on {SALES_PHONE_DISPLAY}, by call or WhatsApp.</p>
      </div>
      <div className="flex gap-2">
        <a href={`tel:${SALES_PHONE}`} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border bg-background text-sm font-medium hover:bg-muted">
          <Phone className="h-4 w-4" /> Call
        </a>
        <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
      </div>
    </div>
  );
}
