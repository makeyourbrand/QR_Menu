import { SitePage, CloseCta } from "@/components/site";
import { Pricing } from "@/pages/landing";
import { Link } from "wouter";

const FAQS: [string, string][] = [
  ["Can I change plans later?", "Yes. You can upgrade or switch plans at any time from your dashboard. Changes take effect straight away."],
  [
    "Is the first month really free?",
    "Yes. Every new cafe gets its first month free, no card needed. After that, pick Starter (₹199/month), Growth (₹499/month), Scale (₹2,899/month) or Ultra Pro (₹10,000/month).",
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
