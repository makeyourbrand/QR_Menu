import { supabase } from "@/lib/supabase";
import { scrollToEl } from "@/lib/smooth-scroll";
import { SitePage, PageHead, SIGN_UP } from "@/components/site";
import { Link } from "wouter";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useToast } from "@/hooks/use-toast";
import { Mail, Phone, Clock, MessageSquare, Headphones, Sparkles, Send } from "lucide-react";

const REASONS = [
  "Get clarity on how QR ordering fits your setup",
  "Understand pricing and which plan suits you",
  "Resolve technical or account issues",
  "Explore how to improve your guests' experience",
];

export default function ContactPage() {
  const { toast } = useToast();
  const wantsCall = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("call") === "1";
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    when: "",
    business: "",
    inquiryType: wantsCall ? "call" : "general",
    message: "",
  });
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (wantsCall) setTimeout(() => formRef.current && scrollToEl(formRef.current), 150);
  }, [wantsCall]);
  const isCall = form.inquiryType === "call";
  const [sending, setSending] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || (isCall ? !form.phone : !form.message)) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setSending(true);
    // Save call requests as a sales lead too, so they reach the admin panel even if
    // the visitor has no email app set up on this phone.
    const digits = form.phone.replace(/\D/g, "").slice(-10);
    if (isCall && /^[6-9]\d{9}$/.test(digits)) {
      (supabase as any)
        .rpc("submit_sales_lead", { p_name: form.name, p_business: form.business || "(not given)", p_phone: digits, p_page: `/contact · call ${form.when || "any time"}` })
        .then(() => {}, () => {});
    }
    const subject = encodeURIComponent(
      isCall ? `[CALL REQUEST] ${form.name} – ${form.business || "cafe"}` : `[${form.inquiryType.toUpperCase()}] Inquiry from ${form.name}`,
    );
    const body = encodeURIComponent(
      `Name: ${form.name}\nEmail: ${form.email}\nPhone: ${form.phone || "-"}\nBusiness: ${form.business}\nType: ${form.inquiryType}` +
        (isCall ? `\nPreferred time for the call: ${form.when || "Any time"}` : "") +
        `\n\nMessage:\n${form.message || "-"}`,
    );
    window.open(`mailto:contact@makeabrand.in?subject=${subject}&body=${body}`);
    setTimeout(() => {
      setSending(false);
      toast({ title: "Opening email client", description: "Your message details have been pre-filled. Just hit send!" });
    }, 500);
  };

  return (
    <SitePage talk={false}>
      <PageHead
        eyebrow="Get in touch"
        title="Talk to"
        em="a real person."
        lead="Want to modernise your cafe, need help with your account, or just want to see how Make a Brand fits your business? We're here to help."
      />

      <section className="band notop">
        <div className="wrap">
          <div className="cards" style={{ marginTop: 0 }}>
            <div className="card">
              <span className="ico">
                <MessageSquare />
              </span>
              <h3>Talk to us</h3>
              <p>Questions about features, pricing or setup? Our team will help you get started.</p>
              <div className="more">
                <a href="mailto:contact@makeabrand.in">
                  <Mail /> contact@makeabrand.in
                </a>
                <a href="tel:+917029715392">
                  <Phone /> +91 7029715392
                </a>
                <a href="/contact?call=1" onClick={(e) => { e.preventDefault(); setForm((f) => ({ ...f, inquiryType: "call" })); if (formRef.current) scrollToEl(formRef.current); }}>
                  <Clock /> Book a call
                </a>
              </div>
            </div>
            <div className="card y">
              <span className="ico">
                <Headphones />
              </span>
              <h3>Customer support</h3>
              <p>Already using Make a Brand and need a hand? We'll help keep your service running smoothly.</p>
              <div className="more">
                <a href="mailto:contact@makeabrand.in">
                  <Mail /> contact@makeabrand.in
                </a>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--mute)" }}>
                  <Clock style={{ width: 18, height: 18 }} /> Reply within 24 hours, often sooner
                </span>
              </div>
            </div>
            <div className="card dk">
              <span className="ico">
                <Sparkles />
              </span>
              <h3>Start your free month</h3>
              <p>Set up from your phone tonight and take QR orders tomorrow. No card needed.</p>
              <Link href={SIGN_UP} className="btn p">
                Start free
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap split">
          <div>
            <p className="eyb">Why reach out</p>
            <h2>
              We'll help you <em className="s">get it right.</em>
            </h2>
            <ul className="chk">
              {REASONS.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <div className="note">
              <b>Our commitment</b>
              <p>Simple, affordable and reliable. Every message matters, and we aim to give clear, useful answers without delays.</p>
            </div>
          </div>

          <form className="form" onSubmit={handleSubmit} ref={formRef} id="book" style={{ scrollMarginTop: 110 }}>
            <div>
              <h2>{isCall ? "Book a call with our team" : "Send us a message"}</h2>
              <p style={{ color: "var(--mute)", marginTop: 6 }}>
                {isCall
                  ? "Tell us when suits you. Someone from our team will call you, walk you through the app and help you set up your menu."
                  : "We'll get back to you shortly."}
              </p>
            </div>
            <div className="row2">
              <label>
                Name *
                <input value={form.name} onChange={set("name")} placeholder="Your full name" autoComplete="name" />
              </label>
              <label>
                Email *
                <input type="email" value={form.email} onChange={set("email")} placeholder="you@restaurant.com" autoComplete="email" />
              </label>
            </div>
            {isCall && (
              <div className="row2">
                <label>
                  Phone number *
                  <input type="tel" value={form.phone} onChange={set("phone")} placeholder="+91" autoComplete="tel" />
                </label>
                <label>
                  Best time to call
                  <select value={form.when} onChange={set("when")}>
                    <option value="">Any time</option>
                    <option>Morning (10 am – 1 pm)</option>
                    <option>Afternoon (1 pm – 5 pm)</option>
                    <option>Evening (5 pm – 8 pm)</option>
                  </select>
                </label>
              </div>
            )}
            <label>
              Business / restaurant name
              <input value={form.business} onChange={set("business")} placeholder="Your cafe or restaurant" autoComplete="organization" />
            </label>
            <label>
              Type of enquiry
              <select value={form.inquiryType} onChange={set("inquiryType")}>
                <option value="call">Book a call with our team</option>
                <option value="general">General enquiry</option>
                <option value="sales">Sales &amp; demo</option>
                <option value="support">Technical support</option>
              </select>
            </label>
            <label>
              {isCall ? "Anything we should know? (optional)" : "Message *"}
              <textarea value={form.message} onChange={set("message")} placeholder="How can we help you?" />
            </label>
            <button type="submit" className="btn p" disabled={sending}>
              <Send style={{ width: 18, height: 18 }} />
              {sending ? "Opening…" : isCall ? "Request a call" : "Send message"}
            </button>
          </form>
        </div>
      </section>
    </SitePage>
  );
}
