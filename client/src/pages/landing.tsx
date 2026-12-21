import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Check,
  QrCode,
  MessageCircle,
  FileSpreadsheet,
  Palette,
  ReceiptIndianRupee,
  BarChart3,
  Smartphone,
  IndianRupee,
  Languages,
  Bell,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { motion, useReducedMotion } from "framer-motion";
import { Reveal, Section, SectionHeading, GrowthTag } from "@/components/marketing";
import { useEffect, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/* ------------------------------------------------------------------ */
/* Content                                                            */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    title: "Add your menu",
    desc: "Type in your dishes from your phone, or upload them from an Excel sheet. Add photos, prices and veg / non-veg marks.",
  },
  {
    title: "Put a QR code on each table",
    desc: "Download a code for every table and print them at any local print shop. You won't need to reprint them when the menu changes.",
  },
  {
    title: "Take orders",
    desc: "Customers scan, browse and order from their table. Each order shows up on your screen with its table number and token.",
  },
];

const FEATURES: {
  icon: typeof QrCode;
  title: string;
  desc: string;
  growth?: boolean;
}[] = [
  {
    icon: QrCode,
    title: "A QR code for every table",
    desc: "Each table gets its own code, so you always know where an order came from. Download them all in one go.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp order updates",
    desc: "After ordering, customers get their order details and token number on WhatsApp.",
    growth: true,
  },
  {
    icon: FileSpreadsheet,
    title: "Import from Excel",
    desc: "Already have your menu in a spreadsheet? Upload it with our template instead of typing everything again.",
  },
  {
    icon: Palette,
    title: "Your colours, your brand",
    desc: "Pick a ready-made theme or use your own colours, logo and cover photo so the menu feels like your place.",
    growth: true,
  },
  {
    icon: ReceiptIndianRupee,
    title: "Counter and takeaway orders",
    desc: "Add walk-in and takeaway orders yourself, track them with table orders, and print a simple bill.",
    growth: true,
  },
  {
    icon: BarChart3,
    title: "See what sells",
    desc: "Check menu scans, your most popular items and how orders change over the week.",
    growth: true,
  },
];

const FAQS = [
  {
    q: "Do my customers need to download an app?",
    a: "No. They point their phone camera at the QR code and your menu opens in the browser. It works on any smartphone.",
  },
  {
    q: "Do I need a computer or any special hardware?",
    a: "No. You can set up your menu, download QR codes and manage orders from your smartphone. A tablet or laptop works too if you have one.",
  },
  {
    q: "If I change a price, do I need new QR codes?",
    a: "No. Your QR codes keep working. Change a price, add a dish or mark something sold out, and customers see it right away.",
  },
  {
    q: "Can I use the menu I already have?",
    a: "Yes. Type it in, or fill in our Excel template and import everything at once. You can add photos to each dish later.",
  },
  {
    q: "Which plan do I need for table ordering?",
    a: "Table ordering, the live order screen and WhatsApp updates are part of the Growth plan. The Starter plan gives you the digital QR menu.",
  },
  {
    q: "How do customers pay?",
    a: "Customers order from the table and pay at the counter. You mark each order as paid from your order screen.",
  },
];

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
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main>
        <Hero />
        <WhyWeBuild />
        <HowItWorks />
        <Features />
        <PricingTeaser />
        <FAQ />
        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                    */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Hero                                                               */
/* ------------------------------------------------------------------ */

function Hero() {
  const reduce = useReducedMotion();
  const fade = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section className="relative overflow-hidden">
      {/* Quiet grid texture, faded out towards the bottom */}
      <div
        aria-hidden
        className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black_30%,transparent_75%)] opacity-60 pointer-events-none"
      />

      <div className="relative mx-auto max-w-6xl px-5 md:px-8 pt-28 md:pt-36 pb-16 md:pb-24 grid lg:grid-cols-12 gap-14 lg:gap-10 items-center">
        <div className="lg:col-span-7">
          <motion.p {...fade(0)} className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            For local cafes and restaurants
          </motion.p>

          <motion.h1
            {...fade(0.05)}
            className="mt-5 text-[40px] leading-[1.04] sm:text-6xl md:text-[68px] md:leading-[1.02] font-semibold tracking-[-0.035em]"
          >
            Your menu on every table.{" "}
            <span className="text-primary">Every order on your screen.</span>
          </motion.h1>

          <motion.p
            {...fade(0.1)}
            className="mt-6 text-lg md:text-xl text-muted-foreground leading-relaxed max-w-xl"
          >
            A QR menu and table-ordering system made for local cafes and
            restaurants, not big chains. Set it up from your phone, change
            prices any time, and stop reprinting menus.
          </motion.p>

          <motion.div
            {...fade(0.15)}
            className="mt-9 flex flex-col sm:flex-row gap-3"
          >
            <Link href="/auth?mode=register">
              <Button size="lg" className="w-full sm:w-auto h-12 px-6 text-base group">
                Start free
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
            <Link href="/demo">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-12 px-6 text-base"
              >
                See a live demo
              </Button>
            </Link>
          </motion.div>

          <motion.p {...fade(0.2)} className="mt-5 text-sm text-muted-foreground">
            First month free. Plans from ₹199 a month.
          </motion.p>
        </div>

        <motion.div
          className="lg:col-span-5"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeroVisual />
        </motion.div>
      </div>
    </section>
  );
}

/** Static, illustrative product mock: customer menu + incoming order. */
function HeroVisual() {
  const items = [
    { name: "Masala Chai", price: 30, veg: true },
    { name: "Veg Momos", price: 80, veg: true, added: true },
    { name: "Chicken Roll", price: 110, veg: false },
    { name: "Cold Coffee", price: 90, veg: true },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[400px] lg:max-w-[460px] pb-[76px] lg:pb-0">
      {/* Phone */}
      <div className="relative mx-auto lg:mr-0 w-[264px] sm:w-[280px] rounded-[2.4rem] bg-foreground p-2.5 shadow-2xl">
        <div className="rounded-[1.9rem] overflow-hidden bg-card">
          {/* Status bar */}
          <div className="h-7 flex items-center justify-center">
            <div className="h-1.5 w-16 rounded-full bg-foreground/15" />
          </div>
          {/* Menu header */}
          <div className="px-4 pt-2 pb-3 border-b">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Table 4
            </p>
            <p className="font-heading text-lg font-semibold tracking-tight">Corner Cafe</p>
            <div className="mt-3 flex gap-1.5 text-[11px]">
              <span className="px-2.5 py-1 rounded-full bg-foreground text-background font-medium">
                All
              </span>
              <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground">Chai</span>
              <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground">Snacks</span>
              <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground">Rolls</span>
            </div>
          </div>
          {/* Items */}
          <ul className="divide-y">
            {items.map((item) => (
              <li key={item.name} className="flex items-center gap-3 px-4 py-3">
                <div className="h-11 w-11 rounded-lg bg-secondary shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <VegMark veg={item.veg} />
                    <p className="text-[13px] font-medium truncate">{item.name}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">₹{item.price}</p>
                </div>
                {item.added ? (
                  <span className="text-[11px] font-semibold rounded-md bg-primary text-primary-foreground px-2 py-1">
                    Added
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold rounded-md border border-primary/40 text-primary px-2 py-1">
                    Add
                  </span>
                )}
              </li>
            ))}
          </ul>
          {/* Cart bar */}
          <div className="p-3">
            <div className="rounded-lg bg-primary text-primary-foreground px-3.5 py-2.5 flex items-center justify-between text-[13px] font-medium">
              <span>3 items · ₹230</span>
              <span className="flex items-center gap-1">
                Place order <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* WhatsApp confirmation (desktop) */}
      <div className="hidden lg:flex absolute lg:-left-8 top-12 w-[196px] items-start gap-2.5 rounded-xl border bg-card p-3 shadow-lg">
        <span className="h-6 w-6 rounded-full bg-success/10 text-success flex items-center justify-center shrink-0">
          <MessageCircle className="h-3.5 w-3.5" />
        </span>
        <p className="text-[11px] leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">WhatsApp: order confirmed.</span>{" "}
          Token K9W2, Table 4, ₹230.
        </p>
      </div>

      {/* Incoming order card */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-0 lg:-left-8 lg:translate-x-0 lg:bottom-20 w-[220px] lg:w-[208px] rounded-xl border bg-card p-3.5 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
            <Bell className="h-3 w-3" /> New order
          </span>
          <span className="text-[11px] text-muted-foreground">just now</span>
        </div>
        <p className="mt-2 font-heading text-[15px] font-semibold">Table 4 · 3 items</p>
        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Token <span className="font-mono font-semibold text-foreground">K9W2</span>
          </span>
          <span className="font-medium text-foreground">₹230</span>
        </div>
      </div>
    </div>
  );
}

function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      className={`h-3 w-3 shrink-0 rounded-[3px] border flex items-center justify-center ${
        veg ? "border-green-700" : "border-red-700"
      }`}
      aria-label={veg ? "Veg" : "Non-veg"}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${veg ? "bg-green-700" : "bg-red-700"}`} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Why we build                                                       */
/* ------------------------------------------------------------------ */

function WhyWeBuild() {
  const points = [
    {
      icon: Smartphone,
      title: "Runs on the phone you have",
      desc: "No tablets, POS machines or printers to buy. Your customers use their own phones too.",
    },
    {
      icon: IndianRupee,
      title: "Priced for a small business",
      desc: "Plans start at ₹199 a month, and your first month is free.",
    },
    {
      icon: Languages,
      title: "Plain language, no jargon",
      desc: "Every screen is written for owners and staff, not for IT teams.",
    },
  ];

  return (
    <Section className="bg-card/50">
      <div className="grid lg:grid-cols-12 gap-12 lg:gap-10">
        <Reveal className="lg:col-span-7">
          <p className="eyebrow">Why we built this</p>
          <p className="mt-5 font-heading text-[26px] leading-[1.25] md:text-[34px] md:leading-[1.2] font-medium tracking-[-0.02em]">
            Most restaurant software is made for big-city chains: priced for
            them, designed for them and explained in their jargon.{" "}
            <span className="text-muted-foreground">
              The chai stall, the family restaurant and the new cafe near the
              college deserve tools that are just as good. That's who we build
              for.
            </span>
          </p>
        </Reveal>

        <div className="lg:col-span-5 lg:pl-6 space-y-7 lg:pt-10">
          {points.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.05} className="flex gap-4">
              <span className="h-9 w-9 rounded-lg border bg-card flex items-center justify-center shrink-0">
                <p.icon className="h-4 w-4 text-primary" />
              </span>
              <div>
                <h3 className="text-base font-semibold">{p.title}</h3>
                <p className="mt-1 text-[15px] text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                       */
/* ------------------------------------------------------------------ */

function HowItWorks() {
  return (
    <Section id="how-it-works">
      <SectionHeading
        eyebrow="How it works"
        title="Up and running in three steps."
        sub="No installation and no training. If you can use WhatsApp, you can set this up."
      />

      <ol className="mt-14 grid md:grid-cols-3 gap-px rounded-xl border bg-border overflow-hidden">
        {STEPS.map((step, i) => (
          <li key={step.title} className="bg-card p-6 md:p-8">
            <Reveal delay={i * 0.06}>
              <span className="font-mono text-sm text-primary">0{i + 1}</span>
              <h3 className="mt-6 text-lg md:text-xl font-semibold tracking-tight">
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] text-muted-foreground leading-relaxed">
                {step.desc}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Features                                                           */
/* ------------------------------------------------------------------ */

function Features() {
  return (
    <Section id="features" className="bg-card/50">
      <SectionHeading
        eyebrow="Features"
        title="Everything your cafe needs. Nothing it doesn't."
      />

      {/* Two headline features with small product mocks */}
      <div className="mt-14 grid lg:grid-cols-2 gap-5">
        <Reveal>
          <FeatureCard
            title="Change your menu in seconds"
            desc="Out of paneer? Switch the dish off and customers see it straight away. Update prices, add specials and upload photos whenever you like."
          >
            <MenuEditorMock />
          </FeatureCard>
        </Reveal>
        <Reveal delay={0.06}>
          <FeatureCard
            title="Every order, live"
            desc="New orders appear with a sound alert, the table number and a token. Move them from confirmed to preparing to done, and mark them paid."
            growth
          >
            <OrderBoardMock />
          </FeatureCard>
        </Reveal>
      </div>

      {/* Supporting features */}
      <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-px rounded-xl border bg-border overflow-hidden">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-card p-6 md:p-7">
            <div className="flex h-6 items-center justify-between">
              <f.icon className="h-5 w-5 text-primary" />
              {f.growth && <GrowthTag />}
            </div>
            <h3 className="mt-5 text-base font-semibold">{f.title}</h3>
            <p className="mt-1.5 text-[15px] text-muted-foreground leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>

      <Reveal className="mt-10">
        <Link href="/features">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4 cursor-pointer">
            See all features <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </Reveal>
    </Section>
  );
}

function FeatureCard({
  title,
  desc,
  growth,
  children,
}: {
  title: string;
  desc: string;
  growth?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="h-full rounded-xl border bg-card overflow-hidden flex flex-col">
      <div className="p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-xl md:text-2xl font-semibold tracking-tight">{title}</h3>
          {growth && <GrowthTag />}
        </div>
        <p className="mt-2 text-[15px] text-muted-foreground leading-relaxed max-w-md">{desc}</p>
      </div>
      <div className="mt-auto border-t bg-background/60 p-5 md:p-8">{children}</div>
    </div>
  );
}

function MenuEditorMock() {
  const rows = [
    { name: "Paneer Tikka Roll", price: 120, on: false },
    { name: "Veg Momos (8 pcs)", price: 80, on: true },
    { name: "Masala Chai", price: 30, on: true },
  ];
  return (
    <div className="rounded-lg border bg-card shadow-sm divide-y">
      {rows.map((r) => (
        <div key={r.name} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-medium truncate ${r.on ? "" : "text-muted-foreground line-through decoration-muted-foreground/40"}`}>
              {r.name}
            </p>
            <p className="text-xs text-muted-foreground">₹{r.price}</p>
          </div>
          <span className={`text-xs ${r.on ? "text-muted-foreground" : "text-warning font-medium"}`}>
            {r.on ? "Available" : "Sold out"}
          </span>
          <span
            aria-hidden
            className={`h-5 w-9 rounded-full p-0.5 flex transition-colors ${r.on ? "bg-primary justify-end" : "bg-input justify-start"}`}
          >
            <span className="h-4 w-4 rounded-full bg-card shadow-sm" />
          </span>
        </div>
      ))}
    </div>
  );
}

function OrderBoardMock() {
  const orders = [
    { token: "K9W2", table: "Table 4", total: 230, status: "New", tone: "bg-primary text-primary-foreground" },
    { token: "B7XQ", table: "Table 2", total: 170, status: "Preparing", tone: "bg-warning/15 text-warning" },
    { token: "M3TZ", table: "Takeaway", total: 320, status: "Done", tone: "bg-muted text-muted-foreground" },
  ];
  return (
    <div className="rounded-lg border bg-card shadow-sm divide-y">
      {orders.map((o) => (
        <div key={o.token} className="flex items-center gap-3 px-4 py-3">
          <span className="font-mono text-xs font-semibold rounded-md bg-secondary px-2 py-1">{o.token}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{o.table}</p>
            <p className="text-xs text-muted-foreground">₹{o.total} · Cash</p>
          </div>
          <span className={`text-[11px] font-medium rounded-full px-2 py-0.5 ${o.tone}`}>{o.status}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pricing teaser                                                     */
/* ------------------------------------------------------------------ */

function PricingTeaser() {
  const plans = [
    {
      name: "Starter",
      price: "₹199",
      for: "Your digital QR menu",
      features: [
        "QR code menu",
        "Unlimited dishes and categories",
        "Food photos",
        "Sold-out switches",
      ],
    },
    {
      name: "Growth",
      price: "₹499",
      for: "Menu plus table ordering",
      highlight: true,
      features: [
        "Everything in Starter",
        "Table ordering with order tokens",
        "Live order screen",
        "WhatsApp order updates",
        "Custom themes and analytics",
      ],
    },
  ];

  return (
    <Section id="pricing">
      <div className="grid lg:grid-cols-12 gap-12 lg:gap-10">
        <div className="lg:col-span-5">
          <SectionHeading
            eyebrow="Pricing"
            title="Simple pricing. Your first month is free."
            sub="Pay monthly or save 20% with a yearly plan. Upgrade or switch whenever you need to."
          />
          <Reveal className="mt-8">
            <Link href="/pricing">
              <Button variant="outline" className="h-11 px-5 group">
                Compare plans
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </Reveal>
        </div>

        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          {plans.map((plan, i) => (
            <Reveal key={plan.name} delay={i * 0.06}>
              <div
                className={`h-full rounded-xl border p-6 md:p-7 flex flex-col ${
                  plan.highlight ? "bg-card border-primary/40 ring-1 ring-primary/20 shadow-md" : "bg-card"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">{plan.name}</h3>
                  {plan.highlight && (
                    <span className="text-[11px] font-medium rounded-full bg-primary/10 text-primary px-2 py-0.5">
                      Most popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{plan.for}</p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span className="font-heading text-4xl font-semibold tracking-tight">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </p>
                <ul className="mt-6 space-y-2.5 text-[15px]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <Link href="/auth?mode=register">
                    <Button
                      variant={plan.highlight ? "default" : "outline"}
                      className="w-full h-11"
                    >
                      Start free month
                    </Button>
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                */
/* ------------------------------------------------------------------ */

function FAQ() {
  return (
    <Section id="faq" className="bg-card/50">
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <SectionHeading eyebrow="FAQ" title="Questions owners ask us." />
          <Reveal>
            <p className="mt-5 text-[15px] text-muted-foreground leading-relaxed">
              Something else on your mind?{" "}
              <a href="/contact" className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-foreground">
                Get in touch
              </a>
              .
            </p>
          </Reveal>
        </div>
        <Reveal className="lg:col-span-8">
          <Accordion type="single" collapsible className="w-full border-t">
            {FAQS.map((f) => (
              <AccordionItem key={f.q} value={f.q} className="border-b">
                <AccordionTrigger className="py-5 text-left text-base md:text-[17px] font-medium hover:no-underline hover:text-primary">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 pr-8 text-[15px] text-muted-foreground leading-relaxed">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Final CTA                                                          */
/* ------------------------------------------------------------------ */

function FinalCTA() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-6xl px-5 md:px-8 py-16 md:py-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl bg-ink text-ink-foreground px-6 py-14 md:px-16 md:py-20">
            <div
              aria-hidden
              className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:18px_18px]"
            />
            <div className="relative grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8 max-w-2xl">
              <h2 className="text-[32px] leading-[1.1] md:text-5xl md:leading-[1.05] font-semibold tracking-[-0.025em]">
                Good tools aren't only for big chains.
              </h2>
              <p className="mt-5 text-base md:text-lg text-ink-foreground/70 leading-relaxed">
                Put your menu online today and see how it feels at your tables.
                Your first month is on us.
              </p>
              <div className="mt-9 flex flex-col sm:flex-row gap-3">
                <Link href="/auth?mode=register">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto h-12 px-6 text-base bg-ink-foreground text-ink border-ink-foreground hover:bg-ink-foreground/90 group"
                  >
                    Start free
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link href="/demo">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto h-12 px-6 text-base bg-transparent text-ink-foreground [border-color:hsl(var(--ink-foreground)/0.25)] hover:bg-ink-foreground/10 hover:text-ink-foreground"
                  >
                    See a live demo
                  </Button>
                </Link>
              </div>
            </div>
            <div className="hidden lg:flex lg:col-span-4 justify-end">
              <DemoQR />
            </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** Lets desktop visitors open the live demo menu on their own phone. */
function DemoQR() {
  const url =
    typeof window !== "undefined" ? `${window.location.origin}/demo` : "/demo";
  return (
    <div className="text-center">
      <div className="rounded-xl bg-white p-4 inline-block">
        <QRCodeSVG value={url} size={132} bgColor="#ffffff" fgColor="#1c1915" level="M" />
      </div>
      <p className="mt-3 text-sm text-ink-foreground/70">
        Scan to try the demo menu
        <br />
        on your phone
      </p>
    </div>
  );
}
