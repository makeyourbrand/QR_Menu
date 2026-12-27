// Ultra Pro: on the public QR menu, invite guests to join the restaurant's guest list for an offer.
import { useEffect, useState } from "react";
import { Gift, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cleanPhone, guestCard, guestJoin } from "@/lib/ultra";

const storeKey = (rid: string) => `mab_guest_${rid}`;
export function rememberedGuestPhone(restaurantId: string): string {
  try {
    const v = JSON.parse(localStorage.getItem(storeKey(restaurantId)) || "{}");
    return v.phone || "";
  } catch {
    return "";
  }
}

export function GuestJoin({ restaurantId, restaurantName }: { restaurantId: string; restaurantName: string }) {
  const [card, setCard] = useState<Awaited<ReturnType<typeof guestCard>> | null>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", dob: "", optIn: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<null | { pct?: number; from?: string; until?: string; returning: boolean }>(null);

  useEffect(() => {
    let state: any = {};
    try {
      state = JSON.parse(localStorage.getItem(storeKey(restaurantId)) || "{}");
    } catch {}
    if (state.joined || (state.dismissed && Date.now() - state.dismissed < 7 * 86400_000)) return;
    let t: ReturnType<typeof setTimeout>;
    guestCard(restaurantId).then((c) => {
      setCard(c);
      if (c.enabled) t = setTimeout(() => setOpen(true), 2500);
    });
    return () => clearTimeout(t);
  }, [restaurantId]);

  const save = (v: object) => {
    try {
      localStorage.setItem(storeKey(restaurantId), JSON.stringify(v));
    } catch {}
  };
  const dismiss = () => {
    save({ dismissed: Date.now() });
    setOpen(false);
  };
  const submit = async () => {
    setError("");
    if (!f.name.trim()) return setError("Please enter your name.");
    if (!cleanPhone(f.phone)) return setError("Please enter a 10-digit WhatsApp number.");
    setBusy(true);
    try {
      const r = await guestJoin(restaurantId, { name: f.name, phone: f.phone, dob: f.dob || null, optIn: f.optIn });
      if (!r.ok) {
        setError(r.error === "bad_dob" ? "Please check your date of birth." : r.error === "bad_phone" ? "Please enter a 10-digit WhatsApp number." : "Sorry, this isn't available right now.");
        return;
      }
      save({ joined: true, phone: cleanPhone(f.phone) });
      setDone({ pct: r.welcome_pct, from: r.valid_from, until: r.valid_until, returning: !r.new });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!card?.enabled) return null;
  const fmt = (d?: string) => (d ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");
  const today = new Date().toISOString().slice(0, 10);
  const nextVisit = card.welcome_next_visit;

  return (
    <>
      {!open && !done && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed left-3 bottom-24 z-40 flex items-center gap-1.5 rounded-full bg-white/95 shadow-lg border px-3.5 py-2 text-sm font-semibold text-gray-900"
        >
          <Gift className="h-4 w-4" style={{ color: "var(--theme-primary, #2C5F2D)" }} /> {card.welcome_pct}% off
        </button>
      )}
      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : done ? setOpen(false) : dismiss())}>
        <DialogContent className="max-w-sm rounded-2xl">
          {done ? (
            <div className="text-center py-2">
              <div className="mx-auto h-14 w-14 rounded-full bg-green-100 grid place-items-center"><Gift className="h-7 w-7 text-green-700" /></div>
              <h2 className="mt-3 text-lg font-bold">{done.returning ? "Welcome back!" : "You're in!"}</h2>
              {done.pct ? (
                <p className="mt-1 text-sm text-gray-600">
                  {done.pct}% off is saved on your number {done.from && done.from > today ? `from your next visit (${fmt(done.from)})` : "for your next order"}
                  {done.until ? `, till ${fmt(done.until)}` : ""}. Just order with this WhatsApp number.
                </p>
              ) : (
                <p className="mt-1 text-sm text-gray-600">Your details are updated. Order with this number to use your offers.</p>
              )}
              <Button className="mt-4 w-full" onClick={() => setOpen(false)} style={{ backgroundColor: "var(--theme-primary, #2C5F2D)" }}>Back to the menu</Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Gift className="h-5 w-5" style={{ color: "var(--theme-primary, #2C5F2D)" }} /> Get {card.welcome_pct}% off {nextVisit ? "your next visit" : "your order"}</DialogTitle>
                <DialogDescription>Join {restaurantName}'s guest list{card.birthday_pct ? ` and get ${card.birthday_pct}% off on your birthday` : ""}.</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1"><Label htmlFor="gj-name">Name</Label><Input id="gj-name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="gj-phone">WhatsApp number</Label><Input id="gj-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="gj-dob">Date of birth <span className="text-gray-400 font-normal">(for your birthday treat)</span></Label><Input id="gj-dob" type="date" max={today} value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} /></div>
                <label className="flex items-start gap-2.5 text-sm">
                  <Checkbox checked={f.optIn} onCheckedChange={(v) => setF({ ...f, optIn: v === true })} className="mt-0.5" />
                  <span>Send me offers and birthday wishes from {restaurantName} on WhatsApp. I can reply STOP any time.</span>
                </label>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button className="w-full h-11" disabled={busy} onClick={submit} style={{ backgroundColor: "var(--theme-primary, #2C5F2D)" }}>
                  {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Join and save my offer
                </Button>
                <button type="button" onClick={dismiss} className="w-full text-sm text-gray-500 flex items-center justify-center gap-1"><X className="h-3.5 w-3.5" /> No thanks</button>
                <p className="text-[11px] text-gray-400 leading-snug">Your details go only to {restaurantName} and are used for your offers. Make a Brand stores them for the restaurant.</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
