import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  Check,
  X,
  Clock,
  ArrowRight,
  Crown,
  Zap,
  Star,
  TrendingUp,
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useScrollTop } from "@/hooks/use-scroll-top";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
};

const MONTHLY_PRICE = 199;
const GROWTH_MONTHLY_PRICE = 499;
const SCALE_MONTHLY_PRICE = 2899;
const ULTRA_PRO_MONTHLY_PRICE = 10000; // monthly billing only
const YEARLY_DISCOUNT = 20;
const YEARLY_PRICE = Math.round(
  MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100)
);
const GROWTH_YEARLY_PRICE = Math.round(
  GROWTH_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100)
);
const SCALE_YEARLY_PRICE = Math.round(
  SCALE_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100)
);

export default function PricingPage() {
  useScrollTop();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "monthly"
  );

  return (
    <div className="min-h-screen bg-background font-sans text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 pt-28 md:pt-36 pb-20 md:pb-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl mb-12 md:mb-16"
          >
            <p className="eyebrow">Pricing</p>
            <h1 className="mt-4 text-[40px] leading-[1.05] md:text-6xl font-semibold tracking-[-0.03em]">
              Simple plans for every kind of cafe.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
              Start for free, upgrade as you grow. No hidden fees, cancel
              anytime.
            </p>

            {/* Billing Cycle Toggle */}
            <div className="mt-8 inline-flex items-center p-1 bg-secondary rounded-lg border">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  billingCycle === "monthly"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle("yearly")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
                  billingCycle === "yearly"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Yearly
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                  Save 20%
                </span>
              </button>
            </div>
          </motion.div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5 mb-20 md:mb-28">
            {/* Starter Plan */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <PricingCard
                title="Starter"
                icon={<Zap className="h-5 w-5" />}
                price={
                  billingCycle === "yearly"
                    ? `₹${YEARLY_PRICE}`
                    : `₹${MONTHLY_PRICE}`
                }
                originalPrice={
                  billingCycle === "yearly"
                    ? `₹${MONTHLY_PRICE * 12}`
                    : undefined
                }
                period={billingCycle === "yearly" ? "/year" : "/month"}
                description="Perfect for small cafes getting started with digital menus."
                buttonText="Get Started Free"
                highlighted={false}
                comingSoon={false}
                billingCycle={billingCycle}
                features={[
                  "1 QR Code Menu",
                  "Edit items anytime",
                  "Add food photos",
                  "Availability toggles",
                  "Unlimited products",
                  "First month FREE",
                ]}
                missingFeatures={[
                  "Multiple QR Codes",
                  "Custom Themes",
                  "Table Ordering",
                  "Takeout Options",
                ]}
              />
            </motion.div>

            {/* Growth Plan */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <PricingCard
                title="Growth"
                icon={<Star className="h-5 w-5" />}
                price={
                  billingCycle === "yearly"
                    ? `₹${GROWTH_YEARLY_PRICE}`
                    : `₹${GROWTH_MONTHLY_PRICE}`
                }
                originalPrice={
                  billingCycle === "yearly" ? `₹${GROWTH_MONTHLY_PRICE * 12}` : undefined
                }
                period={billingCycle === "yearly" ? "/year" : "/month"}
                description="For growing restaurants with order management needs."
                buttonText="Get Started"
                highlighted={true}
                comingSoon={false}
                billingCycle={billingCycle}
                features={[
                  "Everything in Starter",
                  "Order Management Dashboard",
                  "Real-time Order Notifications",
                  "Table Number Support",
                  "Unique Order Tokens",
                  "WhatsApp Notifications",
                  "Custom Themes",
                  "Analytics Dashboard",
                ]}
                missingFeatures={[
                  
                ]}
              />
            </motion.div>

            {/* Scale Plan (plan_type 'scale') */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
            >
              <PricingCard
                title="Scale"
                icon={<TrendingUp className="h-5 w-5" />}
                price={
                  billingCycle === "yearly"
                    ? `₹${SCALE_YEARLY_PRICE.toLocaleString("en-IN")}`
                    : `₹${SCALE_MONTHLY_PRICE.toLocaleString("en-IN")}`
                }
                originalPrice={
                  billingCycle === "yearly" ? `₹${(SCALE_MONTHLY_PRICE * 12).toLocaleString("en-IN")}` : undefined
                }
                period={billingCycle === "yearly" ? "/year" : "/month"}
                description="For busier cafes and restaurants."
                buttonText="Get Started"
                highlighted={false}
                comingSoon={false}
                billingCycle={billingCycle}
                features={["Everything in Growth", "Priority support"]}
                missingFeatures={[]}
              />
            </motion.div>

            {/* Ultra Pro Plan (plan_type 'pro') */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <PricingCard
                title="Ultra Pro"
                icon={<Crown className="h-5 w-5" />}
                price={`₹${ULTRA_PRO_MONTHLY_PRICE.toLocaleString("en-IN")}`}
                period="/month (monthly billing)"
                description="Everything in Scale, plus an AI assistant that helps you make daily decisions from your own sales data."
                buttonText="Get Started"
                highlighted={false}
                comingSoon={false}
                billingCycle="monthly"
                features={[
                  "Everything in Scale",
                  "AI Daily Brief: yesterday & today's orders, revenue and 3 things to do today",
                  "AI Menu Insights: what to promote, re-price or remove",
                  "AI menu descriptions in English, Hindi or Bengali",
                  "Ask AI questions about your sales",
                  "Fair-use monthly AI limit",
                ]}
                missingFeatures={[]}
              />
            </motion.div>
          </div>

          {/* Features Comparison Banner */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-20 md:mb-28"
          >
            <div className="rounded-2xl bg-ink text-ink-foreground px-6 py-12 md:px-14 md:py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
              <div className="max-w-xl">
                <h3 className="text-2xl md:text-3xl font-semibold tracking-tight">
                  Not sure which plan is right for you?
                </h3>
                <p className="mt-3 text-ink-foreground/70 leading-relaxed">
                  Start with our free trial and upgrade anytime. All plans
                  include our core features.
                </p>
              </div>
              <Link href="/auth?mode=register">
                <Button
                  size="lg"
                  className="h-12 px-6 text-base bg-ink-foreground text-ink border-ink-foreground hover:bg-ink-foreground/90 group shrink-0"
                >
                  Start Free Trial
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* FAQ Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="grid lg:grid-cols-12 gap-10"
          >
            <div className="lg:col-span-4">
              <p className="eyebrow">FAQ</p>
              <h2 className="mt-4 text-3xl md:text-4xl font-semibold tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>

            <Accordion type="single" collapsible className="lg:col-span-8 w-full border-t">
              <FAQItem
                question="Can I change plans later?"
                answer="Yes, you can upgrade or downgrade your plan at any time from your dashboard once the paid plans are available. Changes take effect immediately."
              />
              <FAQItem
                question="Is the first month really free?"
                answer="Yes. Every new cafe gets its first month free with full Growth features, no card needed. After that, pick Starter at ₹199/month or Growth at ₹499/month."
              />
              <FAQItem
                question="What does the AI in Ultra Pro do?"
                answer="Ultra Pro adds an AI assistant to your dashboard. It reads your own QR menu orders, menu items and menu scans and gives you a short daily brief, menu suggestions, menu item descriptions and answers to your questions in simple English. It only uses your data and tells you when there isn't enough data to answer."
              />
              <FAQItem
                question="Do I need to print new QR codes if I change plans?"
                answer="No! Your QR codes are dynamic and will continue to work even if you switch plans or update your menu. Print once, update forever."
              />
              <FAQItem
                question="What payment methods do you accept?"
                answer="We accept all major credit cards, debit cards, and UPI payments. All transactions are secure and encrypted."
              />
            </Accordion>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function PricingCard({
  title,
  icon,
  price,
  originalPrice,
  period,
  description,
  buttonText,
  highlighted,
  comingSoon,
  billingCycle,
  features,
  missingFeatures,
}: {
  title: string;
  icon: React.ReactNode;
  price: string;
  originalPrice?: string;
  period: string;
  description: string;
  buttonText: string;
  highlighted: boolean;
  comingSoon: boolean;
  billingCycle: "monthly" | "yearly";
  features: string[];
  missingFeatures: string[];
}) {
  return (
    <div
      className={`relative rounded-xl p-6 md:p-7 flex flex-col h-full border bg-card ${
        highlighted
          ? "border-primary/40 ring-1 ring-primary/20 shadow-lg"
          : "shadow-xs"
      }`}
    >
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-md border bg-background flex items-center justify-center text-primary [&_svg]:h-4 [&_svg]:w-4">
              {icon}
            </span>
            <h3 className="text-lg font-semibold">{title}</h3>
          </div>
          {highlighted && !comingSoon && (
            <span className="text-[11px] font-medium rounded-full bg-primary/10 text-primary px-2 py-0.5">
              Most Popular
            </span>
          )}
          {comingSoon && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium rounded-full border px-2 py-0.5 text-muted-foreground">
              <Clock className="h-3 w-3" />
              Coming Soon
            </span>
          )}
        </div>

        <p className="mt-4 text-sm text-muted-foreground leading-relaxed min-h-[40px]">
          {description}
        </p>

        <div className="mt-6 flex items-baseline gap-2 flex-wrap">
          {originalPrice && (
            <span className="text-base line-through text-muted-foreground/70">
              {originalPrice}
            </span>
          )}
          <span className="font-heading text-4xl md:text-[44px] font-semibold tracking-tight">
            {price}
          </span>
          <span className="text-sm text-muted-foreground">{period}</span>
        </div>
        {billingCycle === "yearly" && !comingSoon && (
          <span className="mt-2 inline-block text-[11px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary">
            Save 20%
          </span>
        )}
      </div>

      {/* CTA Button */}
      {comingSoon ? (
        <Button disabled variant="outline" className="w-full h-11 cursor-not-allowed">
          <Clock className="h-4 w-4" />
          {buttonText}
        </Button>
      ) : (
        <Link href="/auth?mode=register">
          <Button
            variant={highlighted ? "default" : "outline"}
            className="w-full h-11 group"
          >
            {buttonText}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </Link>
      )}

      {/* Features */}
      <div className="mt-7 pt-6 border-t flex-1 space-y-3">
        {features.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-2.5 text-[15px]">
            <Check className="h-4 w-4 mt-0.5 text-primary shrink-0" />
            <span>{feature}</span>
          </div>
        ))}
        {missingFeatures.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-2.5 text-[15px] text-muted-foreground/70">
            <X className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{feature}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <AccordionItem value={question} className="border-b">
      <AccordionTrigger className="py-5 text-left text-base md:text-[17px] font-medium hover:no-underline hover:text-primary">
        {question}
      </AccordionTrigger>
      <AccordionContent className="pb-5 pr-8 text-[15px] text-muted-foreground leading-relaxed">
        {answer}
      </AccordionContent>
    </AccordionItem>
  );
}
