// makeabrand.in: for visitors without an account, a short "our team will call you" form.
// Shows once, after 15 seconds or halfway down the page; "Not now" hides it for 7 days.
import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

const KEY = "mab_lead";
const SKIP_PATHS = ["/contact", "/auth", "/download"];

function seenRecently() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v.done || (v.dismissed && Date.now() - v.dismissed < 7 * 86_400_000);
  } catch {
    return false;
  }
}

export function LeadPopup() {
  const { user, isLocalMode } = useAuth() as any;
  const [path] = useLocation();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", business: "", phone: "" });
  const [state, setState] = useState<"form" | "sending" | "done">("form");
  const [error, setError] = useState("");
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user || isLocalMode || SKIP_PATHS.includes(path) || seenRecently()) return;
    let shown = false;
    const show = () => {
      if (shown || seenRecently()) return;
      shown = true;
      setOpen(true);
    };
    const t = setTimeout(show, 15_000);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max > 0 && scrollY / max > 0.45) show();
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(t);
      removeEventListener("scroll", onScroll);
    };
  }, [user, isLocalMode, path]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => first.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const remember = (v: object) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  };
  const close = () => {
    if (state !== "done") remember({ dismissed: Date.now() });
    setOpen(false);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const digits = f.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!f.name.trim() || !f.business.trim()) return setError("Please fill in your name and business name.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Please enter a 10-digit mobile number.");
    setState("sending");
    try {
      const { data, error } = await (supabase as any).rpc("submit_sales_lead", { p_name: f.name, p_business: f.business, p_phone: digits, p_page: path });
      if (error || !data?.ok) throw new Error(data?.error === "busy" ? "busy" : "failed");
      remember({ done: true });
      setState("done");
    } catch (err: any) {
      setState("form");
      setError(err?.message === "busy" ? "We're getting a lot of requests. Please try again in a minute." : "Couldn't send. Please try again, or use the Contact page.");
    }
  };

  if (!open) return null;
  return (
    <div className="leadpop" role="dialog" aria-modal="true" aria-labelledby="leadpop-title" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="leadpop-card">
        <button type="button" className="leadpop-x" onClick={close} aria-label="Close">×</button>
        {state === "done" ? (
          <div className="leadpop-done">
            <div className="leadpop-tick" aria-hidden="true">✓</div>
            <h2 id="leadpop-title">Thanks, {f.name.split(" ")[0]}!</h2>
            <p>Our team will call you on {f.phone} within one working day to set up {f.business}.</p>
            <button type="button" className="btn p" onClick={() => setOpen(false)}>Back to the site</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="eyb">Free setup call</p>
            <h2 id="leadpop-title">Want us to set it up for you?</h2>
            <p className="leadpop-sub">Leave your number and someone from our team will call you, show you the app and put your menu online. No charge for the call.</p>
            <label>
              Your name
              <input ref={first} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </label>
            <label>
              Business name
              <input autoComplete="organization" placeholder="e.g. Brew & Bloom Cafe" value={f.business} onChange={(e) => setF({ ...f, business: e.target.value })} />
            </label>
            <label>
              Phone number
              <input type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </label>
            {error && <p className="leadpop-err" role="alert">{error}</p>}
            <button type="submit" className="btn p" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Call me"}</button>
            <button type="button" className="leadpop-skip" onClick={close}>Not now</button>
            <p className="leadpop-fine">We'll only use your number to call you about Make a Brand.</p>
          </form>
        )}
      </div>
    </div>
  );
}
