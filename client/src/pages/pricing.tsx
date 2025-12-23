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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
};

export default function PricingPage() {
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
          </motion.div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto mb-28">
            {/* Basic Plan */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <PricingCard
                title="Basic"
                icon={<Zap className="h-5 w-5" />}
                price="₹199"
                period="/month"
                description="Perfect for small cafes getting started with digital menus."
                buttonText="Get Started Free"
                highlighted={false}
                comingSoon={false}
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

            {/* Standard Plan */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <PricingCard
                title="Standard"
                icon={<Star className="h-5 w-5" />}
                price="₹250"
                period="/month"
                description="For growing restaurants needing more control and features."
                buttonText="Coming Soon"
                highlighted={true}
                comingSoon={true}
                features={[
                  "Everything in Basic",
                  "Multiple QR Menus",
                  "Custom Restaurant Theme",
                  "Table Number Support",
                  "Order Functionality",
                  "Takeout Options",
                ]}
                missingFeatures={[
                  "Dedicated Account Manager",
                  "Custom API Access",
                ]}
              />
            </motion.div>

            {/* Pro Plan */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <PricingCard
                title="Pro"
                icon={<Crown className="h-5 w-5" />}
                price="₹499"
                period="/month"
                description="Complete solution for established venues and chains."
                buttonText="Coming Soon"
                highlighted={false}
                comingSoon={true}
                features={[
                  "Everything in Standard",
                  "Custom options for specific needs",
                  "Priority Support",
                  "Analytics Dashboard",
                  "Dedicated Account Manager",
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
                question="Is the Basic plan really free?"
                answer="Yes! The Basic plan comes with the first month completely free. After that, it's just ₹199/month to keep your digital menu running."
              />
              <FAQItem
                question="When will Standard and Pro plans be available?"
                answer="We're working hard to bring you these features. Standard and Pro plans will be available soon with exciting new features like custom themes, table ordering, and analytics!"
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
  period,
  description,
  buttonText,
  highlighted,
  comingSoon,
  features,
  missingFeatures,
}: {
  title: string;
  icon: React.ReactNode;
  price: string;
  period: string;
  description: string;
  buttonText: string;
  highlighted: boolean;
  comingSoon: boolean;
  features: string[];
  missingFeatures: string[];
}) {
  return (
    <div
      className={`relative rounded-2xl p-8 flex flex-col h-full transition-all duration-300 hover:-translate-y-1 ${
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
      <div className="mb-8">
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

        <div className="flex items-baseline gap-1 mb-3">
          <span className="text-5xl font-bold tracking-tight">{price}</span>
          {period && (
            <span
              className={`text-base ${
                highlighted ? "text-stone-400" : "text-stone-500"
              }`}
            >
              {period}
            </span>
          )}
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
