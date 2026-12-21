import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function RefundPage() {
  useScrollTop();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background font-sans text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        <div className="container mx-auto px-4 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <RotateCcw className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
                  Cancellation &amp; Refund Policy
                </h1>
                <p className="text-muted-foreground text-sm">
                  Last updated: March 2026
                </p>
              </div>
            </div>

            <div className="prose prose-stone max-w-none">
              <div className="space-y-8">
                {/* I. Overview */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    I. Overview
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    This Cancellation and Refund Policy ("Policy") outlines the terms regarding cancellations, refunds, and subscription management on the Make a Brand platform ("Platform"). By subscribing to any of our plans, you agree to the terms described below. This Policy should be read in conjunction with our <a href="/terms" className="text-primary hover:underline font-medium">Terms & Conditions</a>.
                  </p>
                </section>

                {/* II. Free Trial */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    II. Free Trial Period
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>All new users are eligible for a <strong>complimentary one-month (30-day) free trial</strong> upon registration, with full access to Starter plan features.</li>
                    <li>No payment information is required to start the free trial.</li>
                    <li>The free trial is designed to give you sufficient time to explore and evaluate all features of the Platform before committing to a paid subscription.</li>
                    <li>The free trial is available only once per account. Creating multiple accounts to avail of additional free trials is prohibited.</li>
                    <li>At the end of the free trial, your account will remain accessible but certain features (menu management, QR codes, restaurant profile) will be locked until a paid subscription is activated.</li>
                  </ol>
                </section>

                {/* III. Subscription Plans and Billing */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    III. Subscription Plans and Billing
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>Make a Brand offers the following subscription plans: <strong>Starter</strong>, <strong>Growth</strong>, and <strong>Ultra Pro</strong>.</li>
                    <li>Subscriptions are available on <strong>monthly</strong> or <strong>yearly</strong> billing cycles. Yearly plans receive a 20% discount.</li>
                    <li>All payments are processed securely through <strong>Razorpay</strong>. We accept credit cards, debit cards, and UPI payments.</li>
                    <li>Subscriptions are <strong>not auto-renewed</strong>. You must manually renew your plan from the dashboard before or after your current period expires.</li>
                    <li>All prices displayed on the Platform are in Indian Rupees (₹) and are inclusive of applicable taxes unless stated otherwise.</li>
                  </ol>
                </section>

                {/* IV. Cancellation Policy */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    IV. Cancellation Policy
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>You may choose not to renew your subscription at any time. Since plans are not auto-renewed, simply not purchasing a renewal constitutes cancellation.</li>
                    <li>Upon cancellation (non-renewal), your digital menu and all associated features will remain <strong>fully active until the end of your current paid period</strong>.</li>
                    <li>After the paid period expires:
                      <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                        <li>Your menu will no longer be publicly accessible to customers.</li>
                        <li>Access to menu management, QR codes, and restaurant profile editing will be locked.</li>
                        <li>Your account and data will be preserved — you can resubscribe at any time to restore full access.</li>
                      </ul>
                    </li>
                    <li>We do not delete your data upon plan expiry. Your data is retained and can be reactivated upon resubscription.</li>
                  </ol>
                </section>

                {/* V. Refund Policy */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    V. Refund Policy
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>General Policy:</strong> Since we provide a comprehensive one-month free trial with full access to all features, <strong>we do not offer refunds</strong> on paid subscriptions as a general policy. The free trial gives you adequate time to evaluate the Platform before making a financial commitment.
                    </li>
                    <li>
                      <strong>No Partial Refunds:</strong> If you choose not to use the Platform for the remainder of a billing period, no refund or credit will be provided for the unused portion.
                    </li>
                    <li>
                      <strong>Plan Upgrades:</strong> When upgrading from Starter to Growth, the remaining days on your Starter plan are forfeited. No refund or pro-rated credit is provided for the unused Starter period.
                    </li>
                  </ol>
                </section>

                {/* VI. Exceptions */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VI. Exceptions and Special Circumstances
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    We may, at our sole discretion, consider refund requests in the following exceptional circumstances:
                  </p>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Duplicate Payments:</strong> If you are charged more than once for the same billing period due to a payment processing error, we will refund the duplicate amount in full.
                    </li>
                    <li>
                      <strong>Technical Failures:</strong> If a sustained technical issue on our end prevents you from using the Platform for a significant portion of your billing period, and we are unable to resolve it in a reasonable timeframe, a pro-rated refund may be considered.
                    </li>
                    <li>
                      <strong>Unauthorized Transactions:</strong> If you believe an unauthorized payment was made from your account, contact us immediately. We will investigate and process a refund if the claim is verified.
                    </li>
                  </ol>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                    All exception-based refund requests are reviewed on a case-by-case basis and the decision of Make a Brand shall be final.
                  </p>
                </section>

                {/* VII. Refund Process */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VII. Refund Process
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>To request a refund under the exceptions listed above, email us at <strong>support@makeabrand.in</strong> with your registered email, payment details (transaction ID or Razorpay payment ID), and a description of the issue.</li>
                    <li>Refund requests must be submitted <strong>within 7 days</strong> of the disputed transaction.</li>
                    <li>We will acknowledge your request within <strong>48 hours</strong> and provide a resolution within <strong>7 business days</strong> of acknowledgment.</li>
                    <li>Approved refunds will be processed to the <strong>original payment method</strong> (credit card, debit card, or UPI) used for the transaction.</li>
                    <li>Refund processing times may vary depending on your bank or payment provider, typically taking <strong>5–10 business days</strong> to reflect in your account.</li>
                  </ol>
                </section>

                {/* VIII. Price Changes */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VIII. Price Changes
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>We reserve the right to modify subscription pricing at any time.</li>
                    <li>Any price changes will take effect at the start of the next billing cycle after <strong>30 days written notice</strong> via email.</li>
                    <li>If a price change occurs during your active subscription, your current plan will not be affected until renewal.</li>
                    <li>If you do not agree with the revised pricing, you may choose not to renew your subscription.</li>
                  </ol>
                </section>

                {/* IX. Contact */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    IX. Contact Us
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    For any questions, concerns, or requests regarding cancellations and refunds, please contact us:
                  </p>
                  <div className="p-4 bg-muted/50 rounded-xl border border-border mt-3">
                    <p className="text-foreground/80 font-medium">Make a Brand</p>
                    <p className="text-muted-foreground text-sm mt-1">Email: support@makeabrand.in</p>
                    <p className="text-muted-foreground text-sm">Response time: Within 48 hours on business days</p>
                  </div>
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
