import { SitePage, CloseCta } from "@/components/site";
import { Pricing } from "@/pages/landing";
import { Link } from "wouter";
import { COMPARE, PLAN_LABELS, PLAN_ORDER, type Cell } from "@/lib/plan-features";
import { PLAN_PRICES } from "@/lib/plans";

const PRICE_LINE: Record<string, string> = {
  starter: `₹${PLAN_PRICES.basic.monthly}/mo`,
  growth: `₹${PLAN_PRICES.standard.monthly}/mo`,
  scale: `₹${PLAN_PRICES.scale.monthly.toLocaleString("en-IN")}/mo`,
  ultra: `₹${PLAN_PRICES.pro.monthly.toLocaleString("en-IN")}/mo`,
};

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
            What you get, <em className="s">plan by plan.</em>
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

const FAQS: [string, string][] = [
  ["Can I change plans later?", "Yes. You can upgrade or switch plans at any time from your dashboard. Changes take effect straight away."],
  [
    "Is the first month really free?",
    "Yes. Every new cafe gets its first month free, no card needed. After that, pick Starter (₹199/month), Growth (₹499/month), Scale (₹2,899/month) or Ultra Pro (₹9,999/month or ₹99,999/year). Starter, Growth and Scale are 10% cheaper when paid yearly.",
  ],
  [
    "What does the AI in Ultra Pro do?",
    "Ultra Pro adds an AI assistant to your dashboard. It reads your own orders, menu items and menu scans, and gives you a short daily brief, menu suggestions, menu descriptions and answers to your questions in simple words. It only uses your data and tells you when there isn't enough data to answer.",
  ],
  [
    "Do I need to print new QR codes if I change plans?",
    "No. Your QR codes keep working when you switch plans or update your menu. Print once, update forever.",
  ],
  ["What payment methods do you accept?", "Cards, debit cards and UPI. All payments are processed securely."],
];

export default function PricingPage() {
  return (
    <SitePage>
      <Pricing asPage />
      <Compare />

      <section className="band" id="faq">
        <div className="wrap fq">
          <div>
            <p className="eyb">FAQ</p>
            <h2>
              Pricing <em className="s">questions.</em>
            </h2>
            <div className="contact">
              <p>Not sure which plan is right for you?</p>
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

      <CloseCta
        title="Start with a"
        em="free month."
        lead="Pick a plan later. Set up your menu tonight and see how it works at your tables."
      />
    </SitePage>
  );
}
