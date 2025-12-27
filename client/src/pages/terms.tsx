import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function TermsPage() {
  useScrollTop();

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-stone-50/30 to-white font-sans text-stone-800 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        <div className="container mx-auto px-4 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-xl bg-[#2C5F2D]/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-[#2C5F2D]" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-stone-900">
                  Terms & Conditions
                </h1>
                <p className="text-stone-500 text-sm">
                  Last updated: December 2025
                </p>
              </div>
            </div>

            <div className="prose prose-stone max-w-none">
              <div className="space-y-8">
                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    1. Agreement
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    By using Make a Brand, you agree to these terms. If you
                    don't agree, please don't use our service.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    2. What We Provide
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    Make a Brand is a digital menu platform for restaurants. We
                    help you create QR code menus that your customers can scan
                    and view on their phones.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    3. Your Account
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>
                      You must provide accurate information when signing up
                    </li>
                    <li>
                      Keep your login details safe - you're responsible for your
                      account
                    </li>
                    <li>One restaurant per Basic plan account</li>
                    <li>You must be 18 or older to use this service</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    4. Your Content
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>
                      You own your menu items, photos, and restaurant
                      information
                    </li>
                    <li>
                      Don't upload illegal, offensive, or copyrighted content
                    </li>
                    <li>We may remove content that violates these terms</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    5. Payment
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>First month is free for new users</li>
                    <li>
                      After trial, subscription is ₹199/month or ₹1,912/year
                    </li>
                    <li>Payments are processed securely through Razorpay</li>
                    <li>Prices may change with 30 days notice</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    6. What You Can't Do
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>Use the service for illegal purposes</li>
                    <li>Try to hack or disrupt our systems</li>
                    <li>Share your account with others</li>
                    <li>Resell or redistribute our service</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    7. Service Availability
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    We try to keep Make a Brand running 24/7, but sometimes we
                    need maintenance. We're not responsible for temporary
                    downtime or issues beyond our control.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    8. Cancellation
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    You can cancel anytime from your dashboard. Your menu will
                    stay active until the end of your paid period. We may also
                    terminate accounts that violate these terms.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    9. Changes to Terms
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    We may update these terms. We'll notify you of major changes
                    via email. Continued use means you accept the new terms.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    10. Contact
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    Questions? Email us at support@makeabrand.in
                  </p>
                </section>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
