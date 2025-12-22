import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Check, X, Clock } from "lucide-react";
import { Link } from "wouter";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#FDFBF7] font-sans text-stone-800 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-20">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-stone-900 mb-6">
              Simple Pricing for Every Stage
            </h1>
            <p className="text-xl text-stone-600">
              Start for free, upgrade as you grow. No hidden fees.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-24">
            {/* Basic Plan */}
            <PricingCard
              title="Basic"
              price="₹199"
              period="/month"
              description="Perfect for small cafes getting started."
              buttonText="Get Started Free"
              highlighted={true}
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

            {/* Standard Plan */}
            <PricingCard
              title="Standard"
              price="₹250"
              period="/month"
              description="For growing restaurants needing more control."
              buttonText="Coming Soon"
              highlighted={false}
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

            {/* Pro Plan */}
            <PricingCard
              title="Pro"
              price="₹499"
              period="/month"
              description="Complete solution for established venues."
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
          </div>

          {/* FAQ Section */}
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-heading font-bold text-center text-stone-900 mb-12">
              Frequently Asked Questions
            </h2>
            <Accordion type="single" collapsible className="w-full space-y-4">
              <FAQItem
                question="Can I change plans later?"
                answer="Yes, you can upgrade or downgrade your plan at any time from your dashboard once the paid plans are available."
              />
              <FAQItem
                question="Is the Basic plan really free?"
                answer="Yes! The Basic plan comes with the first month completely free. After that, it's just ₹199/month to keep your digital menu running."
              />
              <FAQItem
                question="When will Standard and Pro plans be available?"
                answer="We're working hard to bring you these features. Standard and Pro plans will be available soon with exciting new features!"
              />
              <FAQItem
                question="Do I need to print new QR codes if I change plans?"
                answer="No! Your QR codes are dynamic and will continue to work even if you switch plans or update your menu."
              />
            </Accordion>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function PricingCard({
  title,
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
      className={`relative rounded-2xl p-8 flex flex-col ${
        highlighted
          ? "bg-stone-900 text-white shadow-2xl scale-105 border-2 border-[#2C5F2D]"
          : "bg-white text-stone-800 border border-stone-200 shadow-lg"
      }`}
    >
      {highlighted && !comingSoon && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-[#2C5F2D] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
          Recommended
        </div>
      )}
      {comingSoon && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Coming Soon
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-xl font-bold font-heading mb-2">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold">{price}</span>
          {period && (
            <span
              className={`text-sm ${
                highlighted ? "text-stone-400" : "text-stone-500"
              }`}
            >
              {period}
            </span>
          )}
        </div>
        <p
          className={`text-sm mt-3 ${
            highlighted ? "text-stone-300" : "text-stone-500"
          }`}
        >
          {description}
        </p>
      </div>

      <div className="flex-1 space-y-4 mb-8">
        {features.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-3 text-sm">
            <Check
              className={`h-5 w-5 shrink-0 ${
                highlighted ? "text-[#2C5F2D]" : "text-green-600"
              }`}
            />
            <span>{feature}</span>
          </div>
        ))}
        {missingFeatures.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-3 text-sm opacity-50">
            <X className="h-5 w-5 shrink-0" />
            <span>{feature}</span>
          </div>
        ))}
      </div>

      {comingSoon ? (
        <Button
          disabled
          className="w-full h-12 text-base font-bold rounded-xl bg-amber-100 text-amber-700 border-2 border-amber-300 cursor-not-allowed hover:bg-amber-100"
        >
          <Clock className="mr-2 h-4 w-4" />
          {buttonText}
        </Button>
      ) : (
        <Link href="/auth?mode=register">
          <Button
            className={`w-full h-12 text-base font-bold rounded-xl ${
              highlighted
                ? "bg-white text-stone-900 hover:bg-stone-100"
                : "bg-stone-900 text-white hover:bg-stone-800"
            }`}
          >
            {buttonText}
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
      className="border border-stone-200 bg-white rounded-xl px-6"
    >
      <AccordionTrigger className="text-lg font-medium text-stone-900 hover:text-[#2C5F2D] text-left">
        {question}
      </AccordionTrigger>
      <AccordionContent className="text-stone-600 leading-relaxed text-base pb-6">
        {answer}
      </AccordionContent>
    </AccordionItem>
  );
}
