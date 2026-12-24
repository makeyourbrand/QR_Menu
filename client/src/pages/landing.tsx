import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import "./landing.css";

/* ------------------------------------------------------------------ */
/* Prices: the same constants and formula as pages/pricing.tsx         */
/* ------------------------------------------------------------------ */

const MONTHLY_PRICE = 199;
const GROWTH_MONTHLY_PRICE = 499;
const SCALE_MONTHLY_PRICE = 2899;
const ULTRA_PRO_MONTHLY_PRICE = 10000; // monthly billing only
const YEARLY_DISCOUNT = 20;
const YEARLY_PRICE = Math.round(MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100));
const GROWTH_YEARLY_PRICE = Math.round(GROWTH_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100));
const SCALE_YEARLY_PRICE = Math.round(SCALE_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100));

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const perDay = (monthly: number) => Math.round(monthly / 30);
const perDayYearly = (yearly: number) => Math.round(yearly / 365);

const SIGN_UP = "/auth?mode=register";
const img = (name: string) => `${import.meta.env.BASE_URL}landing/${name}.webp`;

/* ------------------------------------------------------------------ */
/* Content                                                            */
/* ------------------------------------------------------------------ */

type Row = [string, string, "" | "r" | "y"];
type Feature = { t: string; tag?: "Growth" | "Ultra Pro"; h: string; p: string; l: string[]; cap: string; m: Row[] };

const FEATURES: Feature[] = [
  {
    t: "QR menu",
    h: "A menu guests enjoy browsing",
    p: "Each table gets its own QR code. Guests see photos, prices and veg / non-veg marks, with nothing to download.",
    l: ["Works with any phone camera", "Mark a dish sold out in one tap", "Download all your table QR codes at once"],
    cap: "Your menu",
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
  ["How do guests pay?", "Guests order from the table and pay at the counter. You mark each order as paid from your order screen."],
  ["What does the AI assistant do?", "It is part of Ultra Pro. It writes a daily brief from your orders, suggests what to promote, re-price or remove, writes menu descriptions in English, Hindi or Bengali, and answers questions about your sales. A fair-use monthly limit applies."],
  ["What happens after the free month?", "Your first month is free and you don't need a card to start. To keep going, pick a plan from your dashboard. You can cancel anytime."],
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** In-page link that scrolls without touching the URL hash (safe with hash routing). */
function Jump({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(to);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };
  return (
    <a href={`#${to}`} className={className} onClick={onClick}>
      {children}
    </a>
  );
}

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
      if (el) setTimeout(() => el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" }), 50);
    }
  }, []);

  return (
    <div className="mab">
      <Nav />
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
      <Foot />
      <Link href="/contact" className="wa" aria-label="Talk to us">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.3A8.5 8.5 0 1 1 21 12z" />
          <path d="M8.5 10.5h7M8.5 14h4.5" />
        </svg>
        <span>Talk to us</span>
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Nav                                                                */
/* ------------------------------------------------------------------ */

function Logo({ to = "top" }: { to?: string }) {
  return (
    <Jump to={to} className="logo">
      <i>m</i>Make a Brand
    </Jump>
  );
}

function Nav() {
  return (
    <header className="nav">
      <div className="wrap">
        <div className="bar">
          <Logo />
          <nav className="links" aria-label="Main">
            <Jump to="features">Features</Jump>
            <Jump to="pricing">Pricing</Jump>
            <Jump to="faq">FAQ</Jump>
            <Link href="/demo">Live demo</Link>
          </nav>
          <Link href="/auth" className="signin">
            Sign in
          </Link>
          <Link href={SIGN_UP} className="btn p">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}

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
          The simplest way for cafes to take orders{" "}
          <span className="ic" style={{ background: "var(--g-200)" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <rect x="4" y="4" width="6" height="6" />
              <rect x="14" y="4" width="6" height="6" />
              <rect x="4" y="14" width="6" height="6" />
              <path d="M14 14h2v2h-2zM18 18h2v2h-2z" />
            </svg>
          </span>{" "}
          by QR,{" "}
          <span className="m">
            send every guest their token on WhatsApp{" "}
            <span className="ic" style={{ background: "var(--g-300)" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M5 12l4 4 10-10" />
              </svg>
            </span>{" "}
            and change the menu without reprinting it.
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
              <h3>A daily brief, written for you.</h3>
              <p>Yesterday's and today's orders, revenue and three things to do today. Ask it about your sales in plain words.</p>
            </div>
            <div className="brief" aria-hidden="true">
              <div className="bq">What sold most this week?</div>
              <div className="ba">
                <b>AI assistant</b>Cold coffee led your orders. Try it as a combo with the brownie.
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
            <div className="mini">
              <div><span className="code">T-03</span><span className="st r">Missing</span></div>
              <div><span className="code">T-05</span><span className="st r">Wrong item</span></div>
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
            <div className="mini">
              <div><span>Menu reprint</span><span className="st r">Again</span></div>
              <div><span>Counter queue</span><span className="st r">Growing</span></div>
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
            <div className="screen" aria-hidden="true">
              <div className="cap">{f.cap}</div>
              {f.m.map((r) => (
                <div className="row" key={r[0]}>
                  <span>{codeify(r[0])}</span>
                  <span className={`st ${r[2]}`}>{r[1]}</span>
                </div>
              ))}
            </div>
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
  { src: "food1", alt: "Pav bhaji with buttered buns", cls: "t" },
  { src: "food5", alt: "Samosas with green chutney", lab: "Samosa · ₹40" },
  { src: "food3", alt: "Curry with rice in steel bowls", cls: "w" },
  { src: "food6", alt: "Raspberry cream cake slice", cls: "t", lab: "Cake · ₹180" },
  { src: "food7", alt: "Idli on a banana leaf" },
  { src: "food4", alt: "French toast with berries and banana" },
  { src: "food8", alt: "Double cheeseburger", cls: "w", lab: "Burger · ₹260" },
  { src: "fork", alt: "Spaghetti in tomato sauce on a fork", cls: "t" },
  { src: "food9", alt: "Fresh salad bowl" },
  { src: "food10", alt: "Pancake stack with syrup" },
  { src: "food11", alt: "Pizza on a wooden board", cls: "w", lab: "Pizza · ₹320" },
  { src: "food12", alt: "Sprinkle donuts", cls: "w" },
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
          <div className="core">m</div>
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

function Pricing() {
  const [yearly, setYearly] = useState(false);

  const plans = [
    {
      name: "Starter",
      for: "Your digital QR menu",
      price: yearly ? YEARLY_PRICE : MONTHLY_PRICE,
      was: yearly ? MONTHLY_PRICE * 12 : undefined,
      period: yearly ? "/year" : "/month",
      day: yearly ? perDayYearly(YEARLY_PRICE) : perDay(MONTHLY_PRICE),
      features: ["1 QR code menu", "Edit items anytime", "Add food photos", "Availability toggles", "Unlimited products", "First month free"],
      missing: ["Multiple QR codes", "Custom themes", "Table ordering", "Takeout options"],
      cta: "Start free month",
    },
    {
      name: "Growth",
      for: "Menu plus table ordering",
      price: yearly ? GROWTH_YEARLY_PRICE : GROWTH_MONTHLY_PRICE,
      was: yearly ? GROWTH_MONTHLY_PRICE * 12 : undefined,
      period: yearly ? "/year" : "/month",
      day: yearly ? perDayYearly(GROWTH_YEARLY_PRICE) : perDay(GROWTH_MONTHLY_PRICE),
      features: [
        "Everything in Starter",
        "Order management dashboard",
        "Real-time order notifications",
        "Table number support",
        "Unique order tokens",
        "WhatsApp notifications",
        "Custom themes",
        "Analytics dashboard",
      ],
      missing: [] as string[],
      cta: "Start free month",
      hl: true,
    },
    {
      name: "Scale",
      for: "For busier cafes and restaurants",
      price: yearly ? SCALE_YEARLY_PRICE : SCALE_MONTHLY_PRICE,
      was: yearly ? SCALE_MONTHLY_PRICE * 12 : undefined,
      period: yearly ? "/year" : "/month",
      day: yearly ? perDayYearly(SCALE_YEARLY_PRICE) : perDay(SCALE_MONTHLY_PRICE),
      features: ["Everything in Growth", "Priority support"],
      missing: [] as string[],
      cta: "Get started",
    },
  ];

  return (
    <section className="band tint" id="pricing">
      <div className="wrap">
        <div className="ph">
          <div>
            <p className="eyb">Pricing</p>
            <h2>
              Simple plans. <em className="s">No surprises.</em>
            </h2>
            <p className="lead">Your first month is free. Pay monthly, or save {YEARLY_DISCOUNT}% on Starter, Growth and Scale with a yearly plan.</p>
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

        <div className="plans">
          {plans.map((p) => (
            <div className={`plan${p.hl ? " hl" : ""}`} key={p.name}>
              {p.hl && <span className="badge">Most popular</span>}
              <div>
                <h3>{p.name}</h3>
                <p className="for">{p.for}</p>
              </div>
              <div className="price" aria-live="polite">
                {inr(p.price)}
                <small>{p.period}</small>
                {p.was && <s>{inr(p.was)}</s>}
              </div>
              <div className="day">About ₹{p.day} a day</div>
              <ul className="chk">
                {p.features.map((x) => (
                  <li key={x}>{x}</li>
                ))}
                {p.missing.map((x) => (
                  <li key={x} className="no">
                    {x}
                  </li>
                ))}
              </ul>
              <Link href={SIGN_UP} className={`btn ${p.hl ? "p" : "o"}`}>
                {p.cta}
              </Link>
            </div>
          ))}

          <div className="plan up">
            <div>
              <h3>
                Ultra Pro <span className="tagp u">✦ AI</span>
              </h3>
              <p className="for">Scale plus an AI assistant</p>
            </div>
            <div className="price">
              {inr(ULTRA_PRO_MONTHLY_PRICE)}
              <small>/month</small>
            </div>
            <div className="day">Monthly billing only</div>
            <ul className="chk">
              <li>Everything in Scale</li>
              <li>AI Daily Brief: yesterday &amp; today's orders, revenue and 3 things to do today</li>
              <li>AI Menu Insights: what to promote, re-price or remove</li>
              <li>AI menu descriptions in English, Hindi or Bengali</li>
              <li>Ask AI questions about your sales</li>
              <li>Fair-use monthly AI limit</li>
            </ul>
            <Link href={SIGN_UP} className="btn o">
              Get started
            </Link>
          </div>
        </div>

        <p className="plans-note">
          Prices in Indian rupees. <Link href="/pricing">Compare plans in detail</Link>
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
            <Link href="/demo" className="btn o">
              See a live demo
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

function Foot() {
  return (
    <footer>
      <div className="wrap">
        <div>
          <Logo />
          <p style={{ marginTop: 12, maxWidth: "32ch" }}>QR menus and table ordering for local cafes and restaurants across India.</p>
        </div>
        <div>
          <h4>Product</h4>
          <Link href="/features">Features</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/demo">Live demo</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </div>
        <div>
          <h4>Legal</h4>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/refund">Refunds</Link>
        </div>
        <p className="copy">© {new Date().getFullYear()} Make a Brand. All rights reserved.</p>
      </div>
    </footer>
  );
}
