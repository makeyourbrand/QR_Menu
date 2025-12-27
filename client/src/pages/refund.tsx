import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { motion } from "framer-motion";
import { RotateCcw, Gift, XCircle } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function RefundPage() {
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
                <RotateCcw className="h-6 w-6 text-[#2C5F2D]" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-stone-900">
                  Refund Policy
                </h1>
                <p className="text-stone-500 text-sm">
                  Last updated: December 2025
                </p>
              </div>
            </div>

            <div className="prose prose-stone max-w-none">
              <div className="space-y-8">
                <section className="p-6 bg-[#2C5F2D]/5 rounded-xl border border-[#2C5F2D]/10">
                  <div className="flex items-center gap-3 mb-3">
                    <Gift className="h-6 w-6 text-[#2C5F2D]" />
                    <h2 className="text-xl font-semibold text-[#2C5F2D]">
                      Free Trial - No Risk
                    </h2>
                  </div>
                  <p className="text-stone-700 leading-relaxed">
                    We offer a <strong>full one-month free trial</strong> so you
                    can test all features of Make a Brand before making any
                    payment. This gives you enough time to explore the platform
                    and decide if it's right for your restaurant.
                  </p>
                </section>

                <section className="p-6 bg-amber-50 rounded-xl border border-amber-200">
                  <div className="flex items-center gap-3 mb-3">
                    <XCircle className="h-6 w-6 text-amber-600" />
                    <h2 className="text-xl font-semibold text-amber-800">
                      No Refunds Policy
                    </h2>
                  </div>
                  <p className="text-amber-900 leading-relaxed">
                    Since we provide a complete one-month free trial with full
                    access to all features,{" "}
                    <strong>we do not offer refunds</strong> on paid
                    subscriptions. The free trial period is designed to help you
                    make an informed decision before subscribing.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Why No Refunds?
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>
                      You get <strong>30 days free</strong> to test everything
                    </li>
                    <li>
                      Full access to all features during trial - no limitations
                    </li>
                    <li>No payment information required to start the trial</li>
                    <li>
                      You only pay after you've decided the service works for
                      you
                    </li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Cancellation
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    You can cancel your subscription anytime from your
                    dashboard. After cancellation:
                  </p>
                  <ul className="list-disc list-inside text-stone-600 space-y-2 mt-3">
                    <li>
                      Your menu stays active until the end of your paid period
                    </li>
                    <li>No further charges will be made</li>
                    <li>You can resubscribe anytime</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Exceptions
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    In rare cases, we may consider exceptions for:
                  </p>
                  <ul className="list-disc list-inside text-stone-600 space-y-2 mt-3">
                    <li>Accidental duplicate payments</li>
                    <li>
                      Technical issues on our end that prevent service usage
                    </li>
                  </ul>
                  <p className="text-stone-600 leading-relaxed mt-3">
                    These are reviewed on a case-by-case basis.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Contact
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    Questions about billing? Email us at support@makeabrand.in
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
