import { scrollToEl } from "@/lib/smooth-scroll";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./landing.css";
import { assets } from "@/assets/assets";
import { PLAN_CARDS, PLAN_LABELS, type PlanKey } from "@/lib/plan-features";
import { Jump, SiteNav, SiteFooter, TalkButton, SIGN_UP, prefersReducedMotion } from "@/components/site";
import { LeadPopup } from "@/components/lead-popup";

/* ------------------------------------------------------------------ */
/* Prices: the same constants and formula as pages/pricing.tsx         */
/* ------------------------------------------------------------------ */

const MONTHLY_PRICE = 199;
const GROWTH_MONTHLY_PRICE = 499;
const SCALE_MONTHLY_PRICE = 2899;
const ULTRA_PRO_MONTHLY_PRICE = 9999;
const ULTRA_PRO_YEARLY_PRICE = 99999;
const YEARLY_DISCOUNT = 10;
const YEARLY_PRICE = Math.round(MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100));
const GROWTH_YEARLY_PRICE = Math.round(GROWTH_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100));
const SCALE_YEARLY_PRICE = Math.round(SCALE_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100));

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const perDay = (monthly: number) => Math.round(monthly / 30);
const perDayYearly = (yearly: number) => Math.round(yearly / 365);

const img = (name: string) => `${import.meta.env.BASE_URL}landing/${name}.webp`;

/* ------------------------------------------------------------------ */
/* Content                                                            */
/* ------------------------------------------------------------------ */

type Row = [string, string, "" | "r" | "y"];
type Feature = { t: string; tag?: "Growth" | "Ultra Pro"; h: string; p: string; l: string[]; cap: string; m: Row[]; view?: "menu" | "tickets" | "bills" };

const FEATURES: Feature[] = [
  {
    t: "QR menu",
    h: "A menu guests enjoy browsing",
    p: "Each table gets its own QR code. Guests see photos, prices and veg / non-veg marks, with nothing to download.",
    l: ["Works with any phone camera", "Mark a dish sold out in one tap", "Download all your table QR codes at once"],
    cap: "Your menu",
    view: "menu",
    m: [
      ["Pesto pasta · ₹240", "Available", ""],
      ["Cold coffee · ₹90", "Available", ""],
      ["Brownie · ₹120", "Sold out", "r"],
    ],
  },
  {
    t: "Order board",
    tag: "Growth",
    h: "Every order on one calm screen",
    p: "Table and takeaway orders arrive in real time with a sound alert, on your phone, a tablet or a laptop.",
    l: ["Table number and a unique token on every order", "Move orders from confirmed to preparing to done", "Mark each order paid when the guest settles up"],
    cap: "Live orders",
    view: "tickets",
    m: [
      ["T-04 · 3 items", "Preparing", "y"],
      ["#027 · takeaway", "Done", ""],
      ["T-07 · 1 item", "New", "r"],
    ],
  },
  {
    t: "Quick bills",
    tag: "Growth",
    h: "Bill a walk-in guest in seconds",
    p: "Add a counter order yourself, mark it paid and print a simple receipt straight from your browser.",
    l: ["No POS machine to buy", "Print a receipt only when you need one", "See paid and unpaid orders at a glance"],
    cap: "Counter",
    view: "bills",
    m: [
      ["Quick bill · ₹420", "Paid", ""],
      ["Takeaway · ₹180", "Paid", ""],
      ["T-05 · ₹260", "Unpaid", "r"],
    ],
  },
  {
    t: "WhatsApp updates",
    tag: "Growth",
    h: "Order details on WhatsApp",
    p: "When a guest orders and leaves their number, they get a WhatsApp message with their order token, table and total.",
    l: ["Sent automatically, no typing", "A token guests show at the counter", "Your cafe's name in every message"],
    cap: "WhatsApp",
    m: [
      ["Token K9W2 · Table 4", "Sent ✓", ""],
      ["Token B7XQ · Table 2", "Sent ✓", ""],
      ["Token M3TZ · Takeaway", "Sent ✓", ""],
    ],
  },
  {
    t: "AI assistant",
    tag: "Ultra Pro",
    h: "An assistant that reads your sales",
    p: "Ultra Pro adds an AI assistant that works from your own orders and menu, so daily decisions take less guesswork.",
    l: [
      "Daily brief: yesterday's and today's orders, revenue and 3 things to do today",
      "Menu insights: what to promote, re-price or remove",
      "Menu descriptions in English, Hindi or Bengali",
      "Ask questions about your sales",
    ],
    cap: "AI assistant",
    m: [
      ["Daily brief", "Ready", ""],
      ["Promote: Cold coffee", "Insight", "y"],
      ["Describe: Paneer wrap", "Hindi", ""],
    ],
  },
];

const FAQS: [string, string][] = [
  ["Do my customers need an app?", "No. They scan the QR code with their phone camera and your menu opens in the browser. It works on any smartphone."],
  ["Do I need a computer or a printer?", "No. You can set up your menu, download QR codes and manage orders from your smartphone. A tablet, laptop or printer is optional."],
  ["If I change a price, do I need new QR codes?", "No. Your QR codes keep working. Change a price, add a dish or mark something sold out, and guests see it right away."],
  ["Can I use the menu I already have?", "Yes. Type it in, or fill in our Excel template and import every dish at once. You can add photos to each dish later."],
  ["Which plan do I need for table ordering?", "Table ordering, the live order board, quick bills and WhatsApp updates come with Growth, Scale and Ultra Pro. Starter gives you the digital QR menu."],
  ["How do guests pay?", "Guests can pay at the counter as usual, and you mark the order as paid on your order screen. On Growth and above you can also let them pay online by UPI or card from their phone; that money goes straight to your own Razorpay account, not to us."],
  ["What does the AI assistant do?", "It is part of Ultra Pro. It writes a daily brief from your orders, suggests what to promote, re-price or remove, writes menu descriptions in English, Hindi or Bengali, and answers questions about your sales. A fair-use monthly limit applies."],
  ["What happens after the free month?", "Your first month is free and you don't need a card to start. To keep going, pick a plan from your dashboard. You can cancel anytime."],
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const codeify = (s: string) =>
  s.split(/(T-\d+|#\d+|K9W2|B7XQ|M3TZ)/g).map((part, i) =>
    /^(T-\d+|#\d+|K9W2|B7XQ|M3TZ)$/.test(part) ? (
      <span className="code" key={i}>
        {part}
      </span>
    ) : (
      part
    ),
  );

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    // If the user is logged in and the URL hash contains auth tokens, redirect to dashboard
    if (user && (window.location.hash.includes("access_token") || window.location.hash.includes("id_token"))) {
      setLocation("/dashboard");
    }
  }, [user, setLocation]);

  // Support in-page anchors such as /#features or /#faq
  useEffect(() => {
    const id = window.location.hash.replace("#", "");
    if (id && /^[a-z-]+$/.test(id)) {
      const el = document.getElementById(id);
      if (el) setTimeout(() => scrollToEl(el), 50);
    }
  }, []);

  return (
    <div className="mab">
      <SiteNav home />
      <main>
        <Hero />
        <Marquee />
        <Why />
        <Problems />
        <Features />
        <Collage />
        <WorksWith />
        <Pricing />
        <Faq />
        <Closing />
      </main>
      <SiteFooter home />
      <TalkButton />
      <LeadPopup />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Nav                                                                */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Hero                                                               */
/* ------------------------------------------------------------------ */

const v = (o: Record<string, string>) => o as CSSProperties;

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="floats" aria-hidden="true">
        <span className="fl w r hm" style={v({ left: "4%", top: "43%", "--rt": "5deg", "--d": "-3s", "--t": "8s" })}>Cold coffee</span>
        <span className="fl w r hm" style={v({ right: "4%", top: "43%", "--rt": "-6deg", "--d": "-4s" })}>Paneer wrap</span>
        <span className="fl hm" style={v({ left: "20%", top: "16%", "--rt": "-12deg", "--d": "-2s" })}><span className="stk y">☕ Brew &amp; Bloom</span></span>
        <span className="fl hm" style={v({ right: "21%", top: "13%", "--rt": "9deg", "--d": "-4s", "--t": "9s" })}><span className="stk r">Chai Corner</span></span>
        <span className="fl hs" style={v({ left: "19%", top: "70%", "--rt": "6deg", "--d": "-1s" })}><span className="stk gn">Table 04</span></span>
        <span className="fl hm" style={v({ right: "13%", top: "63%", "--rt": "-5deg", "--d": "-3s" })}><span className="stk wt">Little Basil Cafe</span></span>
        <span className="fl hs" style={v({ left: "9%", top: "30%", "--rt": "-10deg", "--d": "-5s", "--t": "9s" })}>
          <svg className="qr" viewBox="0 0 21 21" shapeRendering="crispEdges">
            <path fill="var(--g-950)" d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3zM0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2zM9 0h2v2H9zM8 3h3v2H8zM9 6h1v3H9zM12 8h2v2h-2zM8 10h3v1H8zM0 9h2v2H0zM3 8h3v2H3zM15 9h3v2h-3zM19 8h2v3h-2zM9 13h2v3H9zM12 12h3v2h-3zM16 13h2v2h-2zM19 14h2v3h-2zM12 16h2v3h-2zM15 17h3v1h-3zM9 18h2v3H9zM17 19h4v2h-4z" />
          </svg>
        </span>
        <span className="fl hs" style={v({ right: "9%", top: "30%", "--rt": "8deg", "--d": "-2s" })}><span className="add">+</span></span>
        <span className="fl hm" style={v({ right: "4%", top: "76%", "--rt": "-6deg", "--d": "-1s", "--t": "8s" })}>
          <span className="tkt"><small>New order</small><b><span className="code">T-07</span> · ₹420</b></span>
        </span>
        <span className="fl hm" style={v({ left: "5%", top: "67%", "--rt": "5deg", "--d": "-4s" })}>
          <svg className="seal" viewBox="0 0 124 124">
            <defs>
              <path id="mab-cp" d="M62 62 m-48 0 a48 48 0 1 1 96 0 a48 48 0 1 1 -96 0" />
            </defs>
            <circle cx="62" cy="62" r="60" fill="var(--y-400)" />
            <text><textPath href="#mab-cp">FIRST MONTH FREE ✦ NO APP FOR GUESTS ✦</textPath></text>
            <text x="62" y="70" textAnchor="middle" style={{ font: "italic 500 26px var(--serif)", letterSpacing: 0 }}>₹0</text>
          </svg>
        </span>
      </div>

      <div className="wrap">
        <Jump to="features" className="chip">
          <b>New</b>AI assistant on Ultra Pro
        </Jump>
        <h1>
          Run your cafe from
          <br />
          <em className="s">one phone.</em>
          <svg className="squig" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
            <path d="M60 14 C110 2,150 22,200 12 S300 4,340 14" fill="none" stroke="var(--r-500)" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </h1>
        <p className="lead">
          QR menus, table orders, quick bills and WhatsApp order updates in one simple app. No POS machine, no app for your guests.
        </p>
        <div className="btns">
          <Link href={SIGN_UP} className="btn p">
            Start free<span className="long">, first month on us</span>
          </Link>
          <Link href="/demo" className="btn o">
            See a live demo
          </Link>
        </div>
        <p className="micro">First month free · No card to start · Plans from {inr(MONTHLY_PRICE)} a month</p>
      </div>

      <div className="fan" role="img" aria-label="Product cards: menu photo, live orders, WhatsApp order update and today's sales">
        <div className="fc red" style={v({ "--r": "-27deg", "--d": ".05s" })}>
          <img src={img("fork")} alt="" />
        </div>
        <div className="fc yel" style={v({ "--r": "-18deg", "--d": ".1s" })}>
          <small>Your menu</small>
          <div className="big">Excel → QR</div>
          <small>Upload your dishes from a sheet, then print a code for every table.</small>
        </div>
        <div className="fc" style={v({ "--r": "-9deg", "--d": ".15s", "--y": "-6px" })}>
          <small>Live orders</small>
          <div className="ln"><span className="code">T-04</span><span className="st y">Preparing</span></div>
          <div className="ln"><span className="code">#027</span><span className="st">Done</span></div>
          <div className="ln"><span className="code">T-07</span><span className="st r">New</span></div>
          <div className="ln"><span className="code">#028</span><span className="st">Done</span></div>
        </div>
        <div className="fc photo" style={v({ "--r": "0deg", "--d": ".2s", "--y": "-14px" })}>
          <img src={img("pesto")} alt="Pesto pasta on a digital menu" />
          <div className="tagc">
            <b>Pesto pasta</b>
            <div className="ln" style={{ border: 0, padding: "2px 0 0" }}>
              <small>Veg · Available</small>
              <b>₹240</b>
            </div>
          </div>
        </div>
        <div className="fc ink" style={v({ "--r": "9deg", "--d": ".25s", "--y": "-6px" })}>
          <small>WhatsApp · just now</small>
          <div className="big" style={{ fontSize: 22 }}>“Order confirmed!”</div>
          <small>
            Token <span className="code">K9W2</span>, Table 4, ₹230
          </small>
          <span className="pillok">✓ Sent</span>
        </div>
        <div className="fc" style={v({ "--r": "18deg", "--d": ".3s" })}>
          <small>Today</small>
          <div className="big">₹11,240</div>
          <small>68 orders</small>
          <div className="bars">
            <i style={{ height: "40%" }} />
            <i style={{ height: "62%" }} />
            <i style={{ height: "48%" }} />
            <i className="on" style={{ height: "92%" }} />
            <i style={{ height: "70%" }} />
          </div>
        </div>
        <div className="fc rd" style={v({ "--r": "27deg", "--d": ".35s" })}>
          <small>Guests need</small>
          <div className="big">
            <span className="code" style={{ fontSize: "1em" }}>0</span> apps
          </div>
          <small>Just the phone camera.</small>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee                                                            */
/* ------------------------------------------------------------------ */

const PLACES = ["Cafes", "Tea stalls", "Bakeries", "Family restaurants", "Food trucks", "Juice bars", "Dessert parlours"];

function Marquee() {
  return (
    <div className="marqw">
      <div className="marq" role="img" aria-label={`Made for ${PLACES.join(", ").toLowerCase()}`}>
        <div className="track" aria-hidden="true">
          {[...PLACES, ...PLACES].map((p, i) => (
            <span key={i}>{p}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Statement + bento                                                  */
/* ------------------------------------------------------------------ */

function Why() {
  return (
    <section className="band">
      <div className="wrap">
        <p className="eyb">Why Make a Brand</p>
        <p className="state">
          <span className="l1">
            The simplest way to take orders by QR{" "}
            <span className="ic" style={{ background: "var(--g-200)" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <rect x="4" y="4" width="6" height="6" />
                <rect x="14" y="4" width="6" height="6" />
                <rect x="4" y="14" width="6" height="6" />
                <path d="M14 14h2v2h-2zM18 18h2v2h-2z" />
              </svg>
            </span>
          </span>
          <span className="l2 m">
            keep guests updated{" "}
            <span className="ic" style={{ background: "var(--g-300)" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M5 12l4 4 10-10" />
              </svg>
            </span>{" "}
            and change the menu without reprinting.
          </span>
        </p>

        <div className="bento">
          <div className="tile ph">
            <img src={img("pesto")} alt="Pesto pasta in a white bowl" loading="lazy" />
            <div className="ov">
              <b>A photo on every dish</b>
              <p style={{ marginTop: 4 }}>Guests order what they can see. Upload a photo and crop it right in the app.</p>
            </div>
          </div>
          <div className="tile dk">
            <div className="n">₹{perDay(GROWTH_MONTHLY_PRICE)}</div>
            <p>
              a day on the Growth plan ({inr(GROWTH_MONTHLY_PRICE)} a month). One extra order a day covers it.
            </p>
          </div>
          <div className="tile lt">
            <div className="n">3</div>
            <p>ways orders come in: from the table, for takeaway and at the counter. All on one board.</p>
          </div>
          <div className="tile ai">
            <div>
              <span className="tagp u">✦ Ultra Pro</span>
              <h3>Real-time inventory, with alerts before you run out.</h3>
              <p>Stock goes down as orders come in. When an item runs low, you get an alert telling you what to reorder, before guests hear “sorry, it's finished”.</p>
            </div>
            <div className="alerts" aria-hidden="true">
              <div className="al warn">
                <i>!</i>
                <div>
                  <b>Mushrooms running low</b>
                  <span>Only 2 portions left (about 400 g). Reorder 2 kg today.</span>
                </div>
                <em>Now</em>
              </div>
              <div className="al">
                <i>↓</i>
                <div>
                  <b>Cold coffee mix</b>
                  <span>At today's pace this runs out tomorrow evening.</span>
                </div>
                <em>2 min ago</em>
              </div>
              <div className="al ok">
                <i>✓</i>
                <div>
                  <b>Paneer · 18 portions</b>
                  <span>Stock is fine for the weekend.</span>
                </div>
                <em>Today</em>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Problems                                                           */
/* ------------------------------------------------------------------ */

function Problems() {
  return (
    <section className="band white">
      <div className="wrap">
        <p className="eyb">The problem</p>
        <h2>
          Paper orders cost you <em className="s">more than you think.</em>
        </h2>
        <p className="lead">Every busy cafe hits the same walls. Make a Brand takes them down.</p>
        <div className="probs">
          <div className="pc">
            <h3>Lost chits, wrong tables</h3>
            <p>A slip falls behind the counter and a guest waits twenty minutes.</p>
            <div className="chits" role="img" aria-label="Messy handwritten order slips: a crossed-out order, an unclear table number and a missing slip">
              <div className="chit c1">
                <b>T-3</b>
                <span>2 masala chai</span>
                <span><s>1 veg sandwich</s> grilled?</span>
                <span>1 samosa</span>
              </div>
              <div className="chit c2">
                <b>T-5 or T-6 ??</b>
                <span>cold coffee x2</span>
                <span>no sugar (1)</span>
                <span className="stain" />
              </div>
              <div className="chit c3 gone">
                <b>T-8</b>
                <span>paneer wrap</span>
                <span>…</span>
              </div>
              <span className="tag t1">Missing</span>
              <span className="tag t2">Wrong table</span>
            </div>
          </div>
          <div className="pc hl">
            <h3>One live order board</h3>
            <p>Every table and takeaway order lands on one screen with a sound alert, its table number and a token.</p>
            <div className="mini">
              <div><span className="code">T-04</span><span>Preparing</span></div>
              <div><span className="code">T-07</span><span>New</span></div>
              <div><span className="code">#028</span><span>Done</span></div>
            </div>
          </div>
          <div className="pc">
            <h3>Menu reprints, counter crowds</h3>
            <p>Prices change, menus get reprinted, and guests queue at the counter just to order.</p>
            <div className="reprint" role="img" aria-label="A printed menu with old prices crossed out and new ones scribbled in, on top of a stack of older menus">
              <div className="pm back b2" />
              <div className="pm back b1" />
              <div className="pm">
                <div className="pmh">
                  <b>MENU</b>
                  <small>v4 · reprinted</small>
                </div>
                <div className="pmr"><span>Masala chai</span><span><s>₹20</s> <em>₹25</em></span></div>
                <div className="pmr"><span>Cold coffee</span><span><s>₹80</s> <em>₹90</em></span></div>
                <div className="pmr"><span>Veg sandwich</span><span><s>₹60</s> <em>₹70</em></span></div>
                <div className="pmr off"><span>Brownie</span><em>not today</em></div>
                <div className="pmr"><span>Paneer wrap</span><span><s>₹110</s> <em>₹120</em></span></div>
              </div>
              <span className="tag t3">Reprint #4</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Features (tabs)                                                    */
/* ------------------------------------------------------------------ */

const MENU_DEMO = [
  { src: "pesto", name: "Pesto pasta", desc: "Basil pesto, parmesan, cherry tomatoes", price: 240, veg: true },
  { src: "food2", name: "Cappuccino", desc: "Double shot, steamed milk, latte art", price: 140, veg: true },
  { src: "food8", name: "Double cheeseburger", desc: "Two patties, cheddar, house sauce", price: 260, veg: false },
  { src: "food6", name: "Raspberry cream cake", desc: "Fresh cream, raspberry compote", price: 180, veg: true, out: true },
];

function MenuView() {
  return (
    <div className="mv" aria-hidden="true">
      <div className="mvh">
        <b>Brew &amp; Bloom</b>
        <span>Table 4 · Mains &amp; drinks</span>
      </div>
      {MENU_DEMO.map((d) => (
        <div className={`mi${d.out ? " out" : ""}`} key={d.name}>
          <img src={img(d.src)} alt="" />
          <div className="mt">
            <b>
              <i className={d.veg ? "veg" : "nv"} />
              {d.name}
            </b>
            <small>{d.desc}</small>
            <span className="pr">{inr(d.price)}</span>
          </div>
          {d.out ? <span className="so">Sold out</span> : <span className="addb">+ ADD</span>}
        </div>
      ))}
    </div>
  );
}

const TICKETS = [
  { head: "Table #4", time: "7:42 pm", token: "K9W2", phone: "98•••••210", items: [["2x Masala chai", 50], ["1x Paneer wrap", 120], ["1x Samosa", 40]], total: 210, paid: false },
  { head: "Takeaway", time: "7:38 pm", token: "B7XQ", phone: "70•••••392", items: [["1x Cold coffee", 90], ["1x Brownie", 120]], total: 230, paid: true },
] as const;

function TicketsView() {
  return (
    <div className="tv" aria-hidden="true">
      {TICKETS.map((t) => (
        <div className="tk" key={t.token}>
          <div className="tkh">
            <b>{t.head}</b>
            <span>◷ {t.time}</span>
          </div>
          <div className="tkb">
            <div className="tktok">
              <b>{t.token}</b>
              <span>☏ {t.phone}</span>
            </div>
            <hr />
            <p className="tki">Items</p>
            {t.items.map(([n, a]) => (
              <div className="tkr" key={n}>
                <span>{n}</span>
                <span>₹{a}</span>
              </div>
            ))}
            <hr />
            <div className="tkf">
              <div>
                <small>Total</small>
                <b>₹{t.total}</b>
              </div>
              {t.paid ? <span className="pd">Paid</span> : <span className="up">Unpaid</span>}
            </div>
          </div>
          <div className="tka">
            {!t.paid && <span className="cc">✓ Collect Cash</span>}
            <span className="ib">⎙</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const BILLS = [
  { token: "K9W2", table: "#4", phone: "9800000210", items: [["2x Masala chai", 50], ["1x Paneer wrap", 120], ["1x Samosa", 40]], pack: false, total: 210, paid: "PAID" },
  { token: "B7XQ", table: "Counter", phone: "-", items: [["1x Cold coffee", 90], ["1x Brownie", 120]], pack: true, total: 230, paid: "PAID" },
] as const;

function BillsView() {
  return (
    <div className="bv" aria-hidden="true">
      {BILLS.map((b, i) => (
        <div className={`rc r${i}`} key={b.token}>
          <div className="c">
            <b className="hd">Brew &amp; Bloom</b>
            <div>Order Receipt</div>
          </div>
          <div className="ln" />
          <div className="rw"><span>Token:</span><b>{b.token}</b></div>
          <div className="rw"><span>Table:</span><span>{b.table}</span></div>
          <div className="rw"><span>Date:</span><span>24 Dec 2026</span></div>
          <div className="rw"><span>Time:</span><span>{i ? "07:38 pm" : "07:42 pm"}</span></div>
          <div className="rw"><span>Phone:</span><span>{b.phone}</span></div>
          <div className="ln" />
          <div className="rw"><b>Item</b><b>Amt</b></div>
          {b.items.map(([n, a]) => (
            <div className="rw" key={n}><span>{n}</span><span>₹{a}</span></div>
          ))}
          <div className="ln" />
          {b.pack && (
            <>
              <div className="rw"><span>Packaging Fee</span><span>₹20</span></div>
              <div className="ln" />
            </>
          )}
          <div className="rw tot"><span>TOTAL</span><span>₹{b.total + (b.pack ? 20 : 0)}</span></div>
          <div className="rw"><span>Payment:</span><span>{b.paid}</span></div>
          <div className="ln" />
          <div className="c ty">Thank you for your visit!</div>
        </div>
      ))}
    </div>
  );
}

function Features() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const f = FEATURES[active];

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (active + (e.key === "ArrowRight" ? 1 : FEATURES.length - 1)) % FEATURES.length;
    setActive(n);
    tabRefs.current[n]?.focus();
  };

  return (
    <section className="band" id="features">
      <div className="wrap">
        <p className="eyb">Features</p>
        <h2>
          Everything a busy counter needs. <em className="s">Nothing it doesn’t.</em>
        </h2>
        <div className="feat">
          <div className="tabs" role="tablist" aria-label="Features" onKeyDown={onKey}>
            {FEATURES.map((x, i) => (
              <button
                key={x.t}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                role="tab"
                id={`mab-tab-${i}`}
                aria-selected={i === active}
                aria-controls="mab-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
              >
                {x.t}
              </button>
            ))}
          </div>
          <div className="panel" role="tabpanel" id="mab-panel" aria-labelledby={`mab-tab-${active}`}>
            <div>
              {f.tag ? <span className={`tagp${f.tag === "Ultra Pro" ? " u" : ""}`}>{f.tag} plan</span> : <span className="tagp">All plans</span>}
              <h3>{f.h}</h3>
              <p className="lead">{f.p}</p>
              <ul className="chk">
                {f.l.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            {f.view === "menu" ? (
              <MenuView />
            ) : f.view === "tickets" ? (
              <TicketsView />
            ) : f.view === "bills" ? (
              <BillsView />
            ) : (
              <div className="screen" aria-hidden="true">
                <div className="cap">{f.cap}</div>
                {f.m.map((r) => (
                  <div className="row" key={r[0]}>
                    <span>{codeify(r[0])}</span>
                    <span className={`st ${r[2]}`}>{r[1]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Food collage                                                       */
/* ------------------------------------------------------------------ */

const PHOTOS: { src: string; alt: string; cls?: string; lab?: string }[] = [
  { src: "pesto", alt: "Pesto pasta", cls: "b", lab: "Pesto pasta · ₹240" },
  { src: "food2", alt: "Latte art coffee", lab: "Cappuccino · ₹140" },
  { src: "food1", alt: "Pav bhaji with buttered buns", cls: "t", lab: "Pav bhaji · ₹120" },
  { src: "food5", alt: "Samosas with green chutney", lab: "Samosa · ₹40" },
  { src: "food3", alt: "Curry with rice in steel bowls", cls: "w", lab: "Veg thali · ₹180" },
  { src: "food6", alt: "Raspberry cream cake slice", cls: "t", lab: "Cake · ₹180" },
  { src: "food7", alt: "Idli on a banana leaf", lab: "Idli sambar · ₹60" },
  { src: "food4", alt: "French toast with berries and banana", lab: "French toast · ₹150" },
  { src: "food8", alt: "Double cheeseburger", cls: "w", lab: "Burger · ₹260" },
  { src: "fork", alt: "Spaghetti in tomato sauce on a fork", cls: "t", lab: "Spaghetti · ₹220" },
  { src: "food9", alt: "Fresh salad bowl", lab: "Garden salad · ₹160" },
  { src: "food10", alt: "Pancake stack with syrup", lab: "Pancakes · ₹170" },
  { src: "food11", alt: "Pizza on a wooden board", cls: "w", lab: "Pizza · ₹320" },
  { src: "food12", alt: "Sprinkle donuts", cls: "w", lab: "Donuts · ₹70" },
];

function Collage() {
  return (
    <section className="band notop">
      <div className="wrap">
        <p className="eyb">Your menu</p>
        <h2>
          Food that <em className="s">sells itself.</em>
        </h2>
        <p className="lead">Unlimited dishes and a photo for each one. Change a price from your phone and every table sees it right away.</p>
        <div className="col">
          {PHOTOS.map((p) => (
            <figure key={p.src + p.alt} className={p.cls}>
              <img src={img(p.src)} alt={p.alt} loading="lazy" />
              {p.lab && <span className="lab">{p.lab}</span>}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Works with what you have                                           */
/* ------------------------------------------------------------------ */

const SATS = ["WhatsApp", "Any phone", "Excel", "Laptop", "Your printer", "Print shop"];

function WorksWith() {
  return (
    <section className="band white">
      <div className="wrap orbitw">
        <div>
          <p className="eyb">Works with what you have</p>
          <h2>
            No new hardware. <em className="s">Just your phone.</em>
          </h2>
          <p className="lead">
            Make a Brand runs in the browser on the devices your cafe already has. Import your menu from Excel, print table QR codes at any local print shop, and send order updates on WhatsApp.
          </p>
          <div className="btns" style={{ marginTop: 32 }}>
            <Link href={SIGN_UP} className="btn p">
              Start free
            </Link>
            <Link href="/features" className="btn o">
              All features
            </Link>
          </div>
        </div>
        <div className="orb" role="img" aria-label={`Works with ${SATS.join(", ")}`}>
          <div className="orb-ring" />
          <div className="orb-ring in" />
          <div className="core">
            <img src={assets.logoMark} alt="Make a Brand" />
          </div>
          <div className="spin" aria-hidden="true">
            {SATS.map((s, i) => (
              <div className="sat" key={s} style={v({ "--a": `${i * 60}deg` })}>
                <b>
                  <span>{s}</span>
                </b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pricing                                                            */
/* ------------------------------------------------------------------ */

export function Pricing({ asPage = false }: { asPage?: boolean } = {}) {
  const Heading = asPage ? "h1" : "h2";
  const [yearly, setYearly] = useState(false);

  type Card = { key: PlanKey; price: number; was?: number; period: string; day: string; cta: string; cls?: string; badge?: string };
  const paid = (key: PlanKey, monthly: number, year: number, cta: string, extra: Partial<Card> = {}): Card => ({
    key,
    price: yearly ? year : monthly,
    was: yearly ? monthly * 12 : undefined,
    period: yearly ? "/year" : "/month",
    day: `About ₹${yearly ? perDayYearly(year) : perDay(monthly)} a day`,
    cta,
    ...extra,
  });
  const cards: Card[] = [
    paid("starter", MONTHLY_PRICE, YEARLY_PRICE, "Start free month"),
    paid("growth", GROWTH_MONTHLY_PRICE, GROWTH_YEARLY_PRICE, "Start free month", { cls: "hl", badge: "Most popular" }),
    paid("scale", SCALE_MONTHLY_PRICE, SCALE_YEARLY_PRICE, "Get started"),
    paid("ultra", ULTRA_PRO_MONTHLY_PRICE, ULTRA_PRO_YEARLY_PRICE, "Get started", { cls: "up" }),
  ];

  return (
    <section className={asPage ? "band tint pg-top" : "band tint"} id="pricing">
      <div className="wrap">
        <div className="ph">
          <div>
            <p className="eyb">Pricing</p>
            <Heading>
              Simple plans. <em className="s">No surprises.</em>
            </Heading>
            <p className="lead">Your first month is free. Pay monthly, or save with a yearly plan.</p>
          </div>
          <div className="tog" role="group" aria-label="Billing period">
            <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
              Monthly
            </button>
            <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
              Yearly <em>· save {YEARLY_DISCOUNT}%</em>
            </button>
          </div>
        </div>

        <div className="plans" role="list">
          {cards.map((c) => {
            const info = PLAN_CARDS[c.key];
            return (
              <div className={`plan${c.cls ? " " + c.cls : ""}`} key={c.key} role="listitem">
                {c.badge && <span className="badge">{c.badge}</span>}
                <div>
                  <h3>
                    {PLAN_LABELS[c.key]} {c.key === "ultra" && <span className="tagp u">✦ AI</span>}
                  </h3>
                  <p className="for">{info.tagline}</p>
                </div>
                <div className="price" aria-live="polite">
                  {inr(c.price)}
                  <small>{c.period}</small>
                  {c.was && <s>{inr(c.was)}</s>}
                </div>
                <div className="day">{c.day}</div>
                {info.heading && <p className="inc">{info.heading}</p>}
                <ul className="chk">
                  {info.includes.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                {info.missing.length > 0 && (
                  <>
                    <p className="inc no">Not included</p>
                    <ul className="chk">
                      {info.missing.map((x) => (
                        <li key={x} className="no">
                          {x}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <Link href={SIGN_UP} className={`btn ${c.cls === "hl" ? "p" : "o"}`}>
                  {c.cta}
                </Link>
              </div>
            );
          })}
        </div>
        <p className="plans-swipe" aria-hidden="true">
          Swipe to see all plans →
        </p>

        <CustomPlanCard asPage={asPage} />

        <p className="plans-note">
          Prices in Indian rupees. {asPage ? <Jump to="compare">Compare every feature below</Jump> : <Link href="/pricing">Compare plans in detail</Link>}
        </p>

        <div className="gs">
          <div className="g">
            <i>₹0</i>
            <div>
              <b>First month free</b>
              <p>No card to start. Your free month begins when you sign up.</p>
            </div>
          </div>
          <div className="g">
            <i>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <path d="M4 10h16M10 4v16" />
              </svg>
            </i>
            <div>
              <b>Bring your menu</b>
              <p>Fill in our Excel template and import every dish at once.</p>
            </div>
          </div>
          <div className="g">
            <i>✓</i>
            <div>
              <b>Cancel anytime</b>
              <p>No contracts and no hardware to return.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Custom" plan: for anyone whose needs don't fit the four plans. */
export function CustomPlanCard({ asPage = false }: { asPage?: boolean }) {
  const cta = asPage ? (
    <Jump to="custom" className="btn p">
      Ask for a custom price
    </Jump>
  ) : (
    <Link href="/pricing#custom" className="btn p">
      Ask for a custom price
    </Link>
  );
  return (
    <div className="custom-plan">
      <div>
        <h3>
          Custom <span className="tagp">Made for you</span>
        </h3>
        <p className="for">Need something the plans above don't cover? Tell us what you need and we'll build a plan, and a price, around it.</p>
        <ul className="chk">
          <li>Many outlets, a chain or a franchise</li>
          <li>Your own branded app or website</li>
          <li>Connect your billing or POS software</li>
          <li>More WhatsApp messages or campaigns</li>
          <li>A feature built just for your business</li>
          <li>Setup and staff training at your place</li>
        </ul>
      </div>
      <div className="cp-side">
        <div className="price">
          Your price
          <small>based on what you need</small>
        </div>
        {cta}
        <p className="micro">We reply within one working day.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                */
/* ------------------------------------------------------------------ */

function Faq() {
  return (
    <section className="band notop" id="faq" style={{ paddingTop: "clamp(72px, 10vw, 128px)" }}>
      <div className="wrap fq">
        <div>
          <p className="eyb">FAQ</p>
          <h2>
            Questions, <em className="s">answered.</em>
          </h2>
          <div className="contact">
            <p>Still unsure? Talk to a real person.</p>
            <Link href="/contact" className="btn o">
              Talk to us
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
  );
}

/* ------------------------------------------------------------------ */
/* Closing band                                                       */
/* ------------------------------------------------------------------ */

function Closing() {
  return (
    <section className="closew">
      <div className="wrap">
        <div className="close">
          <h2>
            Set it up tonight. <em className="s">Take QR orders at breakfast.</em>
          </h2>
          <p className="lead">Your first month is free, and every evening you wait is another rush hour on paper.</p>
          <div className="btns">
            <Link href={SIGN_UP} className="btn p">
              Start free<span className="long">, first month on us</span>
            </Link>
            <Link href="/contact?call=1" className="btn o">
              Book a call with our team
            </Link>
          </div>
          <p className="micro">No card to start · Cancel anytime</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Footer                                                             */
/* ------------------------------------------------------------------ */
