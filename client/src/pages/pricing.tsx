import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { Send, MessageCircle, Phone } from "lucide-react";
import { SitePage, CloseCta, Jump } from "@/components/site";
import { Pricing } from "@/pages/landing";
import { COMPARE, PLAN_LABELS, PLAN_ORDER, type Cell, type PlanKey } from "@/lib/plan-features";
import { PLAN_PRICES } from "@/lib/plans";
import { supabase } from "@/lib/supabase";
import { scrollToEl } from "@/lib/smooth-scroll";
import { SALES_PHONE, SALES_PHONE_DISPLAY } from "@/components/sales-contact";

const PRICE_LINE: Record<PlanKey, string> = {
  starter: `₹${PLAN_PRICES.basic.monthly}/mo`,
  growth: `₹${PLAN_PRICES.standard.monthly}/mo`,
  scale: `₹${PLAN_PRICES.scale.monthly.toLocaleString("en-IN")}/mo`,
  ultra: `₹${PLAN_PRICES.pro.monthly.toLocaleString("en-IN")}/mo`,
};

/* ------------------------------------------------------------------ */
/* Which plan fits you?                                               */
/* ------------------------------------------------------------------ */

const CHOOSER: { plan: PlanKey | "custom"; you: string; get: string }[] = [
  { plan: "starter", you: "“I just want my menu on my guests' phones.”", get: "A QR code on the table opens your menu. You change prices and dishes from your phone, any time." },
  { plan: "growth", you: "“I want guests to order from the table.”", get: "Guests order from their phone. The order pops up on your screen with the table number. No shouting, no lost slips." },
  { plan: "scale", you: "“My cafe is busy all day.”", get: "Everything in Growth, plus daily sales reports, offer codes, guest ratings and help from us first when you need it." },
  { plan: "ultra", you: "“I have a kitchen team, or more than one outlet.”", get: "Staff logins, a kitchen screen, stock that counts itself, guest offers on WhatsApp and an AI helper." },
  { plan: "custom", you: "“None of these fit me.”", get: "Tell us what you need. We'll make a plan and a price for you." },
];

function Chooser() {
  return (
    <section className="band white" id="choose">
      <div className="wrap">
        <div className="sec-h">
          <p className="eyb">Not sure?</p>
          <h2>
            Which plan <em className="s">fits you?</em>
          </h2>
          <p className="lead">Find the sentence that sounds like you. That's your plan. You can switch any time, and your QR codes keep working.</p>
        </div>
        <div className="chooser">
          {CHOOSER.map((c) => (
            <div className={`card${c.plan === "growth" ? " dk" : ""}`} key={c.plan}>
              <p className="you">{c.you}</p>
              <p>{c.get}</p>
              <p className="pick">
                {c.plan === "custom" ? (
                  <Jump to="custom">Custom plan →</Jump>
                ) : (
                  <Jump to={`ex-${c.plan}`}>
                    {PLAN_LABELS[c.plan]} · {PRICE_LINE[c.plan]} →
                  </Jump>
                )}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Every feature, in plain words                                      */
/* ------------------------------------------------------------------ */

type Ex = { name: string; what: string; why: string; note?: string };
const EXPLAINED: { plan: PlanKey; title: string; intro: string; items: Ex[] }[] = [
  {
    plan: "starter",
    title: "Your menu on every phone",
    intro: "The basics. Your menu lives online and guests open it with their phone camera.",
    items: [
      {
        name: "QR code menu",
        what: "A small square code that you print and keep on the table. Guests point their phone camera at it and your menu opens. Nothing to download.",
        why: "No more reprinting menus when a price changes, and no greasy menu cards passed hand to hand.",
      },
      {
        name: "Change your menu any time",
        what: "Add a dish, change a price or fix a spelling from your phone. It changes on every table at once.",
        why: "Your menu is always right, even if you change it ten minutes before opening.",
      },
      {
        name: "Food photos",
        what: "Put a photo next to each dish. Use your own, or pick one from our photo library.",
        why: "People order more when they can see the food.",
      },
      {
        name: "Sold-out switch",
        what: "One tap marks a dish as finished. Guests see it as unavailable.",
        why: "No disappointed guests asking for something you don't have.",
      },
    ],
  },
  {
    plan: "growth",
    title: "Guests order from the table",
    intro: "Everything in Starter, plus ordering. This is where most cafes save time.",
    items: [
      {
        name: "A QR code for every table",
        what: "Each table gets its own code, so you always know which table ordered.",
        why: "Food goes to the right table the first time.",
      },
      {
        name: "Table ordering",
        what: "Guests choose dishes on their phone and press Order. The order appears on your order screen with the table number and a ringing alert.",
        why: "Fewer trips for your staff, no mistakes in writing orders, and guests don't wait to catch a waiter's eye.",
      },
      {
        name: "Takeaway orders",
        what: "Guests can order food to pick up, from the same menu.",
        why: "More orders without more tables.",
      },
      {
        name: "Order screen and tokens",
        what: "Every order gets its own number, like a token at a counter. You see new, cooking and ready orders in one place.",
        why: "Nothing gets forgotten when it's busy.",
      },
      {
        name: "Bill on WhatsApp",
        what: "If the guest gives their number, they get their order details on WhatsApp right after ordering.",
        why: "Guests feel looked after, and they have your name in their WhatsApp for next time.",
      },
      {
        name: "Online payment",
        what: "Guests can pay by UPI or card from their phone. The money goes to your own Razorpay account, not to us.",
        why: "Faster table turns and no waiting for change.",
        note: "Needs a free Razorpay account. We help you connect it.",
      },
      {
        name: "Your colours and themes",
        what: "Choose how your menu looks so it matches your cafe.",
        why: "Your menu feels like yours, not like a template.",
      },
      {
        name: "Sales charts",
        what: "Simple charts of what sells most and when you are busiest.",
        why: "Know which dishes to push and when to have more staff.",
      },
    ],
  },
  {
    plan: "scale",
    title: "Tools for a busy counter",
    intro: "Everything in Growth, plus the extras busy places ask for.",
    items: [
      {
        name: "Counter-only items",
        what: "Things you sell at the counter, like cigarettes or bottled water, can go on the bill without showing on the guest menu.",
        why: "One bill for everything the guest bought.",
      },
      {
        name: "Daily sales report",
        what: "A clear report of each day's sales that you can download as an Excel file.",
        why: "Easy to share with your accountant or partner.",
      },
      {
        name: "Discounts and offer codes",
        what: "Make codes like FRIDAY10 that guests type in to get money off.",
        why: "Fill quiet hours and reward regulars.",
      },
      {
        name: "Guest ratings",
        what: "Guests can rate their visit and leave a short note.",
        why: "Hear about problems from guests before they write a bad review online.",
      },
      {
        name: "Priority support",
        what: "Your calls and messages to us are answered first.",
        why: "A problem on a Saturday night gets sorted fast.",
      },
    ],
  },
  {
    plan: "ultra",
    title: "Run the whole business",
    intro: "Everything in Scale, plus tools for a kitchen team, more outlets and repeat guests.",
    items: [
      {
        name: "Staff logins",
        what: "Give your manager, cashier and kitchen their own login. Each person only sees what their job needs.",
        why: "Staff can work without your password, and you stay in control.",
      },
      {
        name: "Kitchen screen that talks",
        what: "A screen in the kitchen shows new orders and reads them out loud.",
        why: "Cooks don't need to look up from the stove.",
      },
      {
        name: "Stock that counts itself",
        what: "Tell us what goes into each dish. When a dish is sold, the ingredients are taken off your stock. You can even say your stock list out loud and the AI writes it down.",
        why: "Know what is running out before it runs out.",
      },
      {
        name: "Low-stock alerts and supplier orders",
        what: "You get a message when something is low, and can send the order to your supplier on WhatsApp in one tap.",
        why: "No more “sorry, that's finished” at 8 pm.",
      },
      {
        name: "More than one outlet",
        what: "Run several cafes from one login, and see their sales together or one by one.",
        why: "One place to check the whole business.",
      },
      {
        name: "Guest list and birthday offers",
        what: "Guests who agree are saved with their name and birthday. They get a welcome offer, and a birthday wish with an offer code on their day.",
        why: "Regulars come back, and birthdays become bookings.",
      },
      {
        name: "WhatsApp offer campaigns",
        what: "Send a festival offer (Diwali, Durga Puja, New Year) to all your guests. The AI can write the message for you.",
        why: "Busy days, on purpose.",
      },
      {
        name: "Alerts on your own WhatsApp",
        what: "Get new orders, payments, low stock and a short daily summary on your WhatsApp. Turn each one on or off.",
        why: "Know what's happening even when you're not at the cafe.",
      },
      {
        name: "AI assistant",
        what: "Ask questions in plain words, like “what sold best this week?”. It answers from your own sales, writes menu descriptions in English, Hindi or Bengali, and suggests what to promote.",
        why: "Like having a business helper who never sleeps.",
      },
    ],
  },
];

function Explained() {
  return (
    <section className="band" id="explained">
      <div className="wrap">
        <div className="sec-h">
          <p className="eyb">In plain words</p>
          <h2>
            What every feature <em className="s">actually does.</em>
          </h2>
          <p className="lead">No tech words. Each plan includes everything in the plan before it.</p>
        </div>
        {EXPLAINED.map((g) => (
          <div className="exg" key={g.plan} id={`ex-${g.plan}`}>
            <div className="exg-h">
              <span className={`tagp${g.plan === "ultra" ? " u" : ""}`}>
                {PLAN_LABELS[g.plan]} · {PRICE_LINE[g.plan]}
              </span>
              <h3>{g.title}</h3>
              <p>{g.intro}</p>
            </div>
            <div className="exl">
              {g.items.map((x) => (
                <div className="ex" key={x.name}>
                  <h4>{x.name}</h4>
                  <p>{x.what}</p>
                  <p className="why">
                    <b>Why it helps:</b> {x.why}
                  </p>
                  {x.note && <p className="note">{x.note}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Comparison table                                                   */
/* ------------------------------------------------------------------ */

function Mark({ v }: { v: Cell }) {
  if (typeof v === "string") return <span className="val">{v}</span>;
  return v ? (
    <span className="yes" aria-label="Included">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <path d="M5.5 10.5l3 3 6-6.5" />
      </svg>
    </span>
  ) : (
    <span className="nope" aria-label="Not included">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" />
      </svg>
    </span>
  );
}

function Compare() {
  return (
    <section className="band white" id="compare">
      <div className="wrap">
        <div className="sec-h">
          <p className="eyb">Compare plans</p>
          <h2>
            Side by side, <em className="s">plan by plan.</em>
          </h2>
          <p className="lead">A tick means it's included. A cross means it isn't. On a phone, swipe the table sideways.</p>
        </div>
        <div className="cmpw">
          <table className="cmp">
            <thead>
              <tr>
                <th scope="col">Feature</th>
                {PLAN_ORDER.map((k) => (
                  <th scope="col" key={k} className={k === "growth" ? "hl" : undefined}>
                    {PLAN_LABELS[k]}
                    <small>{PRICE_LINE[k]}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((g) => [
                <tr className="grp" key={g.group}>
                  <td colSpan={5}>{g.group}</td>
                </tr>,
                ...g.rows.map((r) => (
                  <tr key={g.group + r.label}>
                    <th scope="row" style={{ fontWeight: 500 }}>
                      {r.label}
                    </th>
                    {PLAN_ORDER.map((k) => (
                      <td key={k} className={k === "growth" ? "hl" : undefined}>
                        <Mark v={r.cells[k]} />
                      </td>
                    ))}
                  </tr>
                )),
              ])}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Custom plan request                                                */
/* ------------------------------------------------------------------ */

const NEEDS = [
  "Many outlets or a franchise",
  "My own branded app",
  "My own website",
  "Connect my billing / POS software",
  "More WhatsApp messages",
  "A feature made for me",
  "Setup and training at my place",
];

function CustomRequest() {
  const [f, setF] = useState({ name: "", phone: "", business: "", outlets: "", email: "", needs: "" });
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const toggle = (n: string) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));

  const fullNeeds = [picked.length ? `Wants: ${picked.join(", ")}` : "", f.needs.trim()].filter(Boolean).join("\n");
  const waText = `Hi, I'd like a custom plan on Make a Brand.\nName: ${f.name}\nBusiness: ${f.business}\nOutlets: ${f.outlets || "-"}\n${fullNeeds}`;
  const waHref = `https://wa.me/${SALES_PHONE.replace("+", "")}?text=${encodeURIComponent(waText)}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    const digits = f.phone.replace(/\D/g, "").slice(-10);
    if (!f.name.trim() || !f.business.trim()) return setErr("Please add your name and your business name.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setErr("Please enter a 10-digit mobile number.");
    if (!fullNeeds) return setErr("Tell us what you need: tap an option above or write a line.");
    setState("sending");
    const { data, error } = await (supabase as any).rpc("submit_custom_plan", {
      p_name: f.name,
      p_business: f.business,
      p_phone: digits,
      p_needs: fullNeeds,
      p_outlets: f.outlets ? Math.max(1, parseInt(f.outlets, 10) || 1) : null,
      p_email: f.email || null,
      p_page: "/pricing#custom",
    });
    if (error || !data?.ok) {
      setState("idle");
      const code = data?.error;
      if (code === "bad_phone") return setErr("Please enter a 10-digit mobile number.");
      if (code === "bad_email") return setErr("That email doesn't look right. You can also leave it empty.");
      // Couldn't save it: send it on WhatsApp instead so the request isn't lost.
      window.open(waHref, "_blank", "noopener");
      return setErr("We couldn't save the form just now, so we opened WhatsApp with your request. Just press send.");
    }
    setState("done");
  };

  return (
    <section className="band tint" id="custom">
      <div className="wrap custom-req">
        <div>
          <p className="eyb">Custom plan</p>
          <h2>
            Tell us what you need. <em className="s">We'll price it.</em>
          </h2>
          <p className="lead">
            Big chain, small kiosk or something in between: if the plans above don't fit, describe your business and we'll come back with a plan and a price made for you. No obligation.
          </p>
          <ul className="chk">
            <li>A person from our team calls you within one working day</li>
            <li>We suggest the setup that fits, and a clear monthly price</li>
            <li>You pay only for what you use</li>
          </ul>
          <div className="cr-contact">
            <p>Rather talk now?</p>
            <a href={`tel:${SALES_PHONE}`} className="btn o">
              <Phone style={{ width: 18, height: 18 }} /> {SALES_PHONE_DISPLAY}
            </a>
            <a href={`https://wa.me/${SALES_PHONE.replace("+", "")}?text=${encodeURIComponent("Hi, I'd like a custom plan on Make a Brand.")}`} target="_blank" rel="noreferrer" className="btn o">
              <MessageCircle style={{ width: 18, height: 18 }} /> WhatsApp
            </a>
          </div>
        </div>

        {state === "done" ? (
          <div className="form done" role="status">
            <h2>Thank you, {f.name.split(" ")[0]}!</h2>
            <p>We've got your request. Someone from our team will call you on {f.phone} within one working day.</p>
            <p>
              Want to speed it up?{" "}
              <a href={waHref} target="_blank" rel="noreferrer">
                Send it on WhatsApp too
              </a>
              .
            </p>
          </div>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            <div>
              <h2>Ask for a custom price</h2>
              <p style={{ color: "var(--mute)", marginTop: 6 }}>Takes a minute. Fields with * are needed.</p>
            </div>
            <div className="row2">
              <label>
                Your name *
                <input value={f.name} onChange={set("name")} placeholder="Full name" autoComplete="name" />
              </label>
              <label>
                Mobile (WhatsApp) *
                <input type="tel" inputMode="numeric" value={f.phone} onChange={set("phone")} placeholder="10-digit number" autoComplete="tel" />
              </label>
            </div>
            <div className="row2">
              <label>
                Business name *
                <input value={f.business} onChange={set("business")} placeholder="Your cafe or restaurant" autoComplete="organization" />
              </label>
              <label>
                How many outlets?
                <input type="number" min={1} inputMode="numeric" value={f.outlets} onChange={set("outlets")} placeholder="1" />
              </label>
            </div>
            <fieldset className="needs">
              <legend>What do you need? Tap all that apply</legend>
              <div>
                {NEEDS.map((n) => (
                  <button type="button" key={n} aria-pressed={picked.includes(n)} onClick={() => toggle(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              Tell us more
              <textarea value={f.needs} onChange={set("needs")} placeholder="For example: 6 outlets in Siliguri, one kitchen screen each, and our own app with our logo." />
            </label>
            <label>
              Email (optional)
              <input type="email" value={f.email} onChange={set("email")} placeholder="you@restaurant.com" autoComplete="email" />
            </label>
            {err && (
              <p className="ferr" role="alert">
                {err}
              </p>
            )}
            <button type="submit" className="btn p" disabled={state === "sending"}>
              <Send style={{ width: 18, height: 18 }} />
              {state === "sending" ? "Sending…" : "Send my request"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                */
/* ------------------------------------------------------------------ */

const FAQS: [string, string][] = [
  [
    "Is the first month really free?",
    `Yes. Every new cafe gets its first month free, and you don't need a card to start. After that, pick Starter (₹${PLAN_PRICES.basic.monthly}/month), Growth (₹${PLAN_PRICES.standard.monthly}/month), Scale (₹${PLAN_PRICES.scale.monthly.toLocaleString("en-IN")}/month) or Ultra Pro (₹${PLAN_PRICES.pro.monthly.toLocaleString("en-IN")}/month, or ₹${(PLAN_PRICES.pro.yearly ?? 0).toLocaleString("en-IN")}/year). Starter, Growth and Scale are 10% cheaper when paid yearly.`,
  ],
  ["What do I need to get started?", "Just a smartphone and an internet connection. You can set up your menu and print your QR codes at any print shop. A tablet or laptop for the order screen is nice, but not needed."],
  ["Do my guests need to download an app?", "No. They open your menu with their phone camera, in the browser. It works on any smartphone."],
  ["Can I change plans later?", "Yes. Upgrade or switch any time from your dashboard. The change is instant."],
  ["Do I need new QR codes if I change plans or prices?", "No. Your QR codes keep working. Print them once and update your menu as often as you like."],
  [
    "How do my guests pay?",
    "At the counter, as usual, and you mark the order as paid. On Growth and above you can also let guests pay online by UPI or card. That money goes straight to your own Razorpay account; we never hold it.",
  ],
  ["How do I pay for my plan?", "By UPI, debit card or credit card, from your dashboard. Payments are handled securely by Razorpay."],
  ["What does the AI in Ultra Pro do?", "It reads your own orders and menu, gives you a short daily summary, suggests what to promote, writes menu descriptions, turns a spoken stock list into rows, writes festival offer messages and answers your questions in simple words."],
  ["What is a custom plan?", "If you need something the four plans don't cover (many outlets, your own app, a link to your billing software, a special feature), we make a plan and a price just for you. Fill in the form above or call us."],
  ["Can I cancel?", "Yes, any time. There's no contract and no hardware to return."],
];

export default function PricingPage() {
  // Arriving from /pricing#custom (or any other section link) lands on that section.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) scrollToEl(el);
    }, 120);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <SitePage>
      <Pricing asPage />
      <Chooser />
      <Explained />
      <Compare />
      <CustomRequest />

      <section className="band" id="faq">
        <div className="wrap fq">
          <div>
            <p className="eyb">FAQ</p>
            <h2>
              Pricing <em className="s">questions.</em>
            </h2>
            <div className="contact">
              <p>Still not sure which plan is right?</p>
              <Link href="/contact?call=1" className="btn o">
                Book a free call
              </Link>
            </div>
          </div>
          <div>
            {FAQS.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CloseCta title="Start with a" em="free month." lead="Pick a plan later. Set up your menu tonight and see how it works at your tables." />
    </SitePage>
  );
}
