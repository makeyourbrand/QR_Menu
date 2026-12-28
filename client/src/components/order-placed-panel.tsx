// QR menu: what the guest sees right after ordering.
//  - 30-second window: add more items to the same ticket (one ticket, one bill) or send it now.
//  - Optional details: name, WhatsApp number (bill goes there), birthday, offers only if ticked.
import { useEffect, useRef, useState } from "react";
import { Check, Clock, CreditCard, Gift, Loader2, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export type PlacedOrder = {
  id: string;
  token: string;
  total: number;
  table: number;
  confirmAt: string | null; // null = no window (sent straight away)
  saved?: number;
  pct?: number;
  paid?: boolean;
};

export type GuestDetails = { name: string; phone: string; dob: string; optIn: boolean };

export function useSecondsLeft(confirmAt: string | null) {
  // Worked out on every render, so a new order never shows a stale "0" for a moment.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!confirmAt) return;
    const t = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [confirmAt]);
  return confirmAt ? Math.max(0, Math.ceil((new Date(confirmAt).getTime() - Date.now()) / 1000)) : 0;
}

const fmtTime = (s: number) => `0:${String(s).padStart(2, "0")}`;

export function OrderPlacedPanel({
  order,
  restaurantName,
  windowSeconds,
  offersEnabled,
  welcomePct,
  initial,
  onAddMore,
  onSendNow,
  onSaveDetails,
  payAvailable = false,
  onRedeem,
  onPay,
  onDone,
}: {
  order: PlacedOrder;
  restaurantName: string;
  windowSeconds: number;
  offersEnabled: boolean; // Ultra Pro restaurants send offers
  welcomePct?: number;
  initial: Partial<GuestDetails>;
  onAddMore: () => void;
  onSendNow: () => Promise<void> | void;
  onSaveDetails: (d: GuestDetails) => Promise<string | null>; // returns an error message or null
  payAvailable?: boolean;
  onRedeem?: (code: string) => Promise<string | null>; // error message or null
  onPay?: () => Promise<string | null>; // error message or null
  onDone: () => void;
}) {
  const left = useSecondsLeft(order.confirmAt);
  const open = !!order.confirmAt && left > 0;
  const [sending, setSending] = useState(false);
  const [f, setF] = useState<GuestDetails>({ name: initial.name || "", phone: initial.phone || "", dob: initial.dob || "", optIn: !!initial.optIn });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [detailsState, setDetailsState] = useState<"form" | "saved" | "skipped">("form");
  const savedPhone = useRef("");
  const pctLeft = windowSeconds ? (left / windowSeconds) * 100 : 0;
  const today = new Date().toISOString().slice(0, 10);
  const [code, setCode] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeMsg, setCodeMsg] = useState("");
  const [paying, setPaying] = useState(false);
  const [payMsg, setPayMsg] = useState("");
  const applyCode = async () => {
    if (!code.trim() || !onRedeem) return;
    setCodeBusy(true);
    setCodeMsg("");
    const err = await onRedeem(code.trim());
    setCodeBusy(false);
    if (err) setCodeMsg(err);
    else setCode("");
  };

  const save = async () => {
    setError("");
    const digits = f.phone.replace(/\D/g, "");
    if (f.phone.trim() && !(digits.length === 10 || (digits.length === 12 && digits.startsWith("91")))) {
      setError("Please check the WhatsApp number: 10 digits, or leave it blank.");
      return;
    }
    if (!f.name.trim() && !f.phone.trim() && !f.dob) {
      setDetailsState("skipped");
      return;
    }
    setBusy(true);
    const err = await onSaveDetails({ ...f, optIn: f.optIn && !!f.phone.trim() });
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    savedPhone.current = f.phone.trim() ? digits.slice(-10) : "";
    setDetailsState("saved");
  };

  return (
    <div className="flex-1 overflow-y-auto py-4 px-1 space-y-4" data-testid="order-placed">
      <div className="text-center">
        <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
          <Check className="w-7 h-7 text-green-600" />
        </div>
        <h3 className="text-xl font-bold">Order placed!</h3>
        <div className="mt-3 inline-block bg-primary/10 rounded-lg px-6 py-3">
          <p className="text-xs text-muted-foreground">Your order token</p>
          <p className="text-3xl font-bold tracking-widest text-primary">{order.token}</p>
        </div>
        <p className="mt-2 text-sm">
          Total <span className="font-semibold">₹{Number(order.total).toFixed(0)}</span>
          {!!order.saved && (
            <span className="ml-2 text-green-700">
              ({order.pct}% off, saved ₹{Number(order.saved).toFixed(0)})
            </span>
          )}
        </p>
      </div>

      {/* 30-second window */}
      {order.confirmAt && (
        <div className="rounded-xl border p-3">
          {open ? (
            <>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="h-4 w-4 text-amber-600" /> Kitchen gets your ticket in
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-amber-700" data-testid="window-timer">
                  {fmtTime(left)}
                </span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-amber-500 transition-[width] duration-200" style={{ width: `${pctLeft}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Forgot something? Add it now. It goes on the same ticket and the same bill.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={onAddMore} className="gap-1.5">
                  <Plus className="h-4 w-4" /> Add more items
                </Button>
                <Button
                  disabled={sending}
                  onClick={async () => {
                    setSending(true);
                    await onSendNow();
                    setSending(false);
                  }}
                  className="gap-1.5"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send now
                </Button>
              </div>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium text-green-700">
              <Check className="h-4 w-4" /> Sent to the kitchen
            </p>
          )}
        </div>
      )}

      {/* Offer code + payment */}
      <div className="rounded-xl border p-3 space-y-3" data-testid="pay-card">
        {order.paid ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-green-700" data-testid="paid">
            <Check className="h-4 w-4" /> Paid ₹{Number(order.total).toFixed(0)} online. Thank you!
          </p>
        ) : (
          <>
            {!order.pct && onRedeem && (
              <div className="space-y-1.5">
                <Label htmlFor="offer-code" className="text-xs flex items-center gap-1.5"><Gift className="h-3.5 w-3.5" /> Have an offer code? (birthday, welcome or festival offer)</Label>
                <div className="flex gap-2">
                  <Input id="offer-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. BDAY-7KQ3MX" autoCapitalize="characters" className="uppercase" />
                  <Button variant="outline" onClick={applyCode} disabled={!code.trim() || codeBusy}>
                    {codeBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
                  </Button>
                </div>
                {codeMsg && <p className="text-xs text-destructive">{codeMsg}</p>}
              </div>
            )}
            {!!order.pct && (
              <p className="text-sm text-green-700 flex items-center gap-1.5"><Gift className="h-4 w-4" /> {order.pct}% offer applied. You saved ₹{Number(order.saved || 0).toFixed(0)}.</p>
            )}
            {payAvailable && onPay ? (
              <>
                <Button
                  className="w-full gap-2"
                  disabled={open || paying}
                  data-testid="pay-online"
                  onClick={async () => {
                    setPaying(true);
                    setPayMsg("");
                    const err = await onPay();
                    setPaying(false);
                    if (err) setPayMsg(err);
                  }}
                >
                  {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {open ? `Pay online when the timer ends (${fmtTime(left)})` : `Pay ₹${Number(order.total).toFixed(0)} online (UPI / card)`}
                </Button>
                {payMsg && <p className="text-xs text-destructive">{payMsg}</p>}
                <p className="text-center text-xs text-muted-foreground">Or pay at the counter.</p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Pay at the counter. Show your token.</p>
            )}
          </>
        )}
      </div>

      {/* Optional details */}
      {detailsState === "form" && (
        <div className="rounded-xl border p-3 space-y-3" data-testid="guest-details">
          <div>
            <p className="font-semibold text-sm">Get your bill on WhatsApp</p>
            <p className="text-xs text-muted-foreground">
              Optional. Fill in any of these, or skip.
              {offersEnabled && welcomePct ? ` Share your number and get ${welcomePct}% off your next visit.` : ""}
            </p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="gd-name" className="text-xs">Name</Label>
            <Input id="gd-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" autoComplete="name" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="gd-phone" className="text-xs">WhatsApp number</Label>
            <Input
              id="gd-phone"
              type="tel"
              inputMode="numeric"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
              placeholder="10-digit WhatsApp number"
              autoComplete="tel"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="gd-dob" className="text-xs">Birthday</Label>
            <Input id="gd-dob" type="date" max={today} value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} />
          </div>
          {offersEnabled && (
            <label className={`flex items-start gap-2 text-sm ${f.phone.trim() ? "" : "opacity-50"}`}>
              <Checkbox
                checked={f.optIn && !!f.phone.trim()}
                disabled={!f.phone.trim()}
                onCheckedChange={(v) => setF({ ...f, optIn: !!v })}
                className="mt-0.5"
              />
              <span>Send me offers from {restaurantName} on WhatsApp</span>
            </label>
          )}
          <div className="rounded-lg bg-muted/60 p-2.5 text-[11px] leading-relaxed text-muted-foreground" data-testid="guest-terms">
            <p className="font-semibold text-foreground/80 mb-0.5">Terms</p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>All fields are optional. You can order without giving any of them.</li>
              <li>If you give a WhatsApp number, your bill for this order will be sent to it on WhatsApp.</li>
              {offersEnabled ? (
                <li>
                  Offers (like a birthday treat) are sent to this number only if you tick the box above. Reply STOP any time to stop them.
                </li>
              ) : (
                <li>We won't send you promotional messages.</li>
              )}
              <li>{restaurantName} keeps these details only for orders and offers. They are never sold.</li>
            </ul>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => setDetailsState("skipped")}>
              Skip
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
            </Button>
          </div>
        </div>
      )}
      {detailsState === "saved" && (
        <p className="rounded-lg bg-green-50 text-green-800 px-3 py-2 text-sm">
          {savedPhone.current
            ? open
              ? `Thanks! Your bill will come on WhatsApp to ${savedPhone.current} once the order is final.`
              : `Thanks! Your bill is on its way to ${savedPhone.current} on WhatsApp.`
            : "Thanks! Saved."}
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground">Show your token at the counter when paying.</p>
      <Button onClick={onDone} variant={open ? "outline" : "default"} className="w-full">
        Done
      </Button>
    </div>
  );
}
