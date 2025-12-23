import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Check, X, Smartphone, Clock, QrCode } from "lucide-react";
import heroImage from "@assets/generated_images/warm_restaurant_table_hero.png";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { assets } from "@/assets/assets";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-stone-800">
      <Navbar />

      {/* Hero - Clean & Minimal */}
      <section className="pt-28 pb-16 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center space-y-6">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-4xl md:text-6xl font-heading font-bold tracking-tight text-stone-900 leading-tight"
            >
              Digital Menus <br className="hidden md:block" />
              <span className="text-[#2C5F2D]">Made Simple.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-lg md:text-xl text-stone-500 max-w-2xl mx-auto"
            >
              Create a QR code menu for your restaurant in minutes. Update
              anytime, no printing required.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
            >
              <Link href="/auth?mode=register">
                <Button
                  size="lg"
                  className="h-12 px-8 text-base bg-stone-900 hover:bg-stone-800 text-white rounded-lg"
                >
                  Get Started Free
                </Button>
              </Link>
              <Link href="/menu/demo">
                <Button
                  variant="ghost"
                  size="lg"
                  className="h-12 px-8 text-base text-stone-600"
                >
                  View Demo
                </Button>
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-16"
          >
            <div className="rounded-xl overflow-hidden shadow-2xl border border-stone-200">
              <img
                src={heroImage}
                alt="QR Menu in restaurant"
                className="w-full h-auto"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust Bar - Simplified */}
      <section className="py-12 border-y border-stone-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-12 text-stone-500 text-sm">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              <span>Works on any phone</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>Update anytime</span>
            </div>
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              <span>No app needed</span>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Section - Fixed Alignment */}
      <section className="py-20 bg-stone-50">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-heading font-bold text-center text-stone-900 mb-4">
            Managing Menus Shouldn't Be This Hard
          </h2>
          <p className="text-stone-500 text-center mb-12">
            See the difference between the old way and the new way.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {/* The Old Way */}
            <div className="bg-white p-6 rounded-xl border border-stone-200">
              <div className="flex items-center gap-2 mb-6">
                <div className="h-8 w-8 rounded-full bg-red-50 flex items-center justify-center">
                  <X className="h-4 w-4 text-red-500" />
                </div>
                <h3 className="font-semibold text-stone-900">The Old Way</h3>
              </div>

              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <X className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                  <span>Reprinting menus for every price change</span>
                </li>
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <X className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                  <span>Staff explaining sold-out items repeatedly</span>
                </li>
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <X className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                  <span>Worn-out, sticky menus customers avoid</span>
                </li>
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <X className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                  <span>Low-quality photos that don't sell</span>
                </li>
              </ul>
            </div>

            {/* The New Way */}
            <div className="bg-white p-6 rounded-xl border-2 border-[#2C5F2D]">
              <div className="flex items-center gap-2 mb-6">
                <div className="h-8 w-8 rounded-full bg-green-50 flex items-center justify-center">
                  <Check className="h-4 w-4 text-[#2C5F2D]" />
                </div>
                <img src={assets.logo} alt="Logo" className="h-8 w-auto" />
              </div>

              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <Check className="h-4 w-4 text-[#2C5F2D] mt-0.5 shrink-0" />
                  <span>Update prices instantly, no reprinting</span>
                </li>
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <Check className="h-4 w-4 text-[#2C5F2D] mt-0.5 shrink-0" />
                  <span>Hide sold-out items with one click</span>
                </li>
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <Check className="h-4 w-4 text-[#2C5F2D] mt-0.5 shrink-0" />
                  <span>Contactless, always clean and hygienic</span>
                </li>
                <li className="flex items-start gap-3 text-stone-600 text-sm">
                  <Check className="h-4 w-4 text-[#2C5F2D] mt-0.5 shrink-0" />
                  <span>Beautiful photos that increase orders</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - Minimal */}
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-heading font-bold text-center text-stone-900 mb-12">
            Three Simple Steps
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="h-12 w-12 rounded-full bg-stone-100 text-stone-900 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                1
              </div>
              <h3 className="font-semibold mb-2">Add your items</h3>
              <p className="text-stone-500 text-sm">
                Upload photos, descriptions, and prices.
              </p>
            </div>
            <div className="text-center">
              <div className="h-12 w-12 rounded-full bg-stone-100 text-stone-900 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                2
              </div>
              <h3 className="font-semibold mb-2">Print your QR</h3>
              <p className="text-stone-500 text-sm">
                Download and place on your tables.
              </p>
            </div>
            <div className="text-center">
              <div className="h-12 w-12 rounded-full bg-stone-100 text-stone-900 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                3
              </div>
              <h3 className="font-semibold mb-2">Customers scan</h3>
              <p className="text-stone-500 text-sm">
                No app download required.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing CTA - Clean */}
      <section className="py-20 bg-stone-50">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-3xl font-heading font-bold text-stone-900 mb-4">
            Start for free
          </h2>
          <p className="text-stone-500 mb-8">
            Get your first QR menu free for 30 days. No credit card required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth?mode=register">
              <Button
                size="lg"
                className="h-12 px-8 text-base bg-stone-900 hover:bg-stone-800 text-white rounded-lg"
              >
                Get Started Free
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                variant="outline"
                size="lg"
                className="h-12 px-8 text-base rounded-lg"
              >
                View Pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ - Simplified */}
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-2xl">
          <h2 className="text-3xl font-heading font-bold text-center text-stone-900 mb-12">
            Questions?
          </h2>
          <Accordion type="single" collapsible className="w-full space-y-3">
            <FAQItem
              question="Do customers need an app?"
              answer="No. They scan with their camera and view the menu in their browser."
            />
            <FAQItem
              question="Can I edit my menu anytime?"
              answer="Yes. Changes appear instantly on all devices."
            />
            <FAQItem
              question="Does it work on all phones?"
              answer="Yes, any smartphone with a camera and browser."
            />
            <FAQItem
              question="How long does setup take?"
              answer="Most restaurants are live in under 15 minutes."
            />
          </Accordion>
        </div>
      </section>

      {/* Final CTA - Minimal */}
      <section className="py-16 border-t border-stone-100">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-heading font-bold text-stone-900 mb-4">
            Ready to go digital?
          </h2>
          <Link href="/auth?mode=register">
            <Button
              size="lg"
              className="h-12 px-8 text-base bg-[#2C5F2D] hover:bg-[#1f4420] text-white rounded-lg"
            >
              Create Your Menu
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <AccordionItem
      value={question}
      className="border border-stone-200 bg-white rounded-lg px-4"
    >
      <AccordionTrigger className="text-base font-medium text-stone-900 hover:text-stone-600 text-left py-4">
        {question}
      </AccordionTrigger>
      <AccordionContent className="text-stone-500 text-sm pb-4">
        {answer}
      </AccordionContent>
    </AccordionItem>
  );
}
