import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  Check,
  X,
  Clock,
  Sparkles,
  ArrowRight,
  Crown,
  Zap,
  Star,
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
const ULTRA_PRO_MONTHLY_PRICE = 10000; // monthly billing only
const YEARLY_DISCOUNT = 20;
const YEARLY_PRICE = Math.round(
  MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100)
);
const GROWTH_YEARLY_PRICE = Math.round(
  GROWTH_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT / 100)
);

export default function PricingPage() {
  useScrollTop();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "monthly"
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-stone-50/30 to-white font-sans text-stone-800 flex flex-col overflow-hidden">
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        {/* Background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-40 left-1/4 w-96 h-96 bg-[#2C5F2D]/5 rounded-full blur-3xl" />
          <div className="absolute top-60 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 relative">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-20"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C5F2D]/10 border border-[#2C5F2D]/20 text-[#2C5F2D] text-sm font-medium mb-6"
            >
              <Sparkles className="h-4 w-4" />
              <span>Simple, transparent pricing</span>
            </motion.div>

            <h1 className="text-4xl md:text-6xl font-heading font-bold text-stone-900 mb-6 leading-tight">
              Choose Your
              <br />
              <span className="bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D] bg-clip-text text-transparent">
                Perfect Plan
              </span>
            </h1>
            <p className="text-xl text-stone-500">
              Start for free, upgrade as you grow. No hidden fees, cancel
              anytime.
            </p>

            {/* Billing Cycle Toggle */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex items-center justify-center mt-8"
            >
              <div className="flex items-center p-1.5 bg-stone-100 rounded-full">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                    billingCycle === "monthly"
                      ? "bg-white text-stone-900 shadow-md"
                      : "text-stone-500 hover:text-stone-700"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                    billingCycle === "yearly"
                      ? "bg-[#2C5F2D] text-white shadow-md"
                      : "text-stone-500 hover:text-stone-700"
                  }`}
                >
                  Yearly
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      billingCycle === "yearly"
                        ? "bg-white/20 text-white"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    Save 20%
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto mb-28">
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

            {/* Ultra Pro Plan (replaces Scale; stored as plan_type 'pro') */}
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
                description="Everything in Growth, plus an AI assistant that helps you make daily decisions from your own sales data."
                buttonText="Get Started"
                highlighted={false}
                comingSoon={false}
                billingCycle="monthly"
                features={[
                  "Everything in Growth",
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
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-28"
          >
            <div className="bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] rounded-2xl p-8 md:p-12 text-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div
                  className="absolute top-0 left-0 w-full h-full"
                  style={{
                    backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.2) 0%, transparent 50%),
                                   radial-gradient(circle at 80% 50%, rgba(255,255,255,0.2) 0%, transparent 50%)`,
                  }}
                />
              </div>
              <div className="relative">
                <h3 className="text-2xl md:text-3xl font-heading font-bold text-white mb-4">
                  Not sure which plan is right for you?
                </h3>
                <p className="text-white/80 mb-8 max-w-xl mx-auto">
                  Start with our free trial and upgrade anytime. All plans
                  include our core features.
                </p>
                <Link href="/auth?mode=register">
                  <Button
                    size="lg"
                    className="h-14 px-10 text-lg bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 group"
                  >
                    Start Free Trial
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>

          {/* FAQ Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto"
          >
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full bg-stone-100 text-stone-600 text-sm font-medium mb-4">
                FAQ
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-stone-900">
                Frequently Asked Questions
              </h2>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-4">
              <FAQItem
                question="Can I change plans later?"
                answer="Yes, you can upgrade or downgrade your plan at any time from your dashboard once the paid plans are available. Changes take effect immediately."
              />
              <FAQItem
                question="Is the Starter plan really free?"
                answer="Yes! The Starter plan comes with the first month completely free. After that, it's just ₹199/month to keep your digital menu running."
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
      className={`relative rounded-2xl p-6 md:p-8 flex flex-col h-full transition-all duration-300 hover:-translate-y-1 ${
        highlighted
          ? "bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 text-white shadow-2xl shadow-stone-900/30 scale-[1.02] border border-stone-700"
          : "bg-white text-stone-800 border border-stone-200 shadow-lg hover:shadow-xl"
      }`}
    >
      {/* Badge */}
      {highlighted && !comingSoon && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
          <div className="bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wide shadow-lg shadow-[#2C5F2D]/30 flex items-center gap-1.5">
            <Star className="h-3 w-3 fill-white" />
            Most Popular
          </div>
        </div>
      )}
      {comingSoon && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wide shadow-lg shadow-amber-500/30 flex items-center gap-1.5">
            <Clock className="h-3 w-3" />
            Coming Soon
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 md:mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center ${
              highlighted ? "bg-white/10" : "bg-[#2C5F2D]/10"
            }`}
          >
            <span className={highlighted ? "text-white" : "text-[#2C5F2D]"}>
              {icon}
            </span>
          </div>
          <h3 className="text-xl font-bold font-heading">{title}</h3>
        </div>

        <div className="flex flex-col items-start gap-1 mb-3">
          <div className="flex items-baseline gap-2">
            {originalPrice && (
              <span
                className={`text-lg line-through ${
                  highlighted ? "text-stone-500" : "text-stone-400"
                }`}
              >
                {originalPrice}
              </span>
            )}
            <span className="text-4xl md:text-5xl font-bold tracking-tight">
              {price}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-sm ${
                highlighted ? "text-stone-400" : "text-stone-500"
              }`}
            >
              {period}
            </span>
            {billingCycle === "yearly" && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  highlighted
                    ? "bg-green-500/20 text-green-300"
                    : "bg-green-100 text-green-700"
                }`}
              >
                Save 20%
              </span>
            )}
          </div>
        </div>
        <p
          className={`text-sm leading-relaxed ${
            highlighted ? "text-stone-300" : "text-stone-500"
          }`}
        >
          {description}
        </p>
      </div>

      {/* Features */}
      <div className="flex-1 space-y-4 mb-8">
        {features.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <div
              className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                highlighted ? "bg-[#2C5F2D]" : "bg-[#2C5F2D]/10"
              }`}
            >
              <Check
                className={`h-3 w-3 ${
                  highlighted ? "text-white" : "text-[#2C5F2D]"
                }`}
              />
            </div>
            <span className="text-sm">{feature}</span>
          </div>
        ))}
        {missingFeatures.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-3 opacity-40">
            <div
              className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                highlighted ? "bg-white/10" : "bg-stone-100"
              }`}
            >
              <X className="h-3 w-3" />
            </div>
            <span className="text-sm">{feature}</span>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      {comingSoon ? (
        <Button
          disabled
          className={`w-full h-14 text-base font-bold rounded-xl transition-all duration-300 ${
            highlighted
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              : "bg-amber-50 text-amber-600 border border-amber-200"
          } cursor-not-allowed`}
        >
          <Clock className="mr-2 h-4 w-4" />
          {buttonText}
        </Button>
      ) : (
        <Link href="/auth?mode=register">
          <Button
            className={`w-full h-14 text-base font-bold rounded-xl transition-all duration-300 group ${
              highlighted
                ? "bg-white text-stone-900 hover:bg-stone-100 shadow-lg"
                : "bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white shadow-lg shadow-[#2C5F2D]/20"
            }`}
          >
            {buttonText}
            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Button>
        </Link>
      )}
    </div>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <AccordionItem
      value={question}
      className="border border-stone-200 bg-white rounded-xl px-6 shadow-sm hover:shadow-md transition-shadow"
    >
      <AccordionTrigger className="text-lg font-semibold text-stone-900 hover:text-[#2C5F2D] text-left py-5">
        {question}
      </AccordionTrigger>
      <AccordionContent className="text-stone-600 leading-relaxed text-base pb-5">
        {answer}
      </AccordionContent>
    </AccordionItem>
  );
}
