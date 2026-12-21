import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function TermsPage() {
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
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
                  Terms &amp; Conditions
                </h1>
                <p className="text-muted-foreground text-sm">
                  Last updated: March 2026
                </p>
              </div>
            </div>

            <div className="prose prose-stone max-w-none">
              <div className="space-y-8">
                {/* I. Acceptance of Terms */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    I. Acceptance of Terms
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>
                      These Terms of Service ("Terms") govern your access to and use of the Make a Brand platform at makeabrand.in ("Platform"), including all related services, features, and tools provided by Make a Brand ("Company", "we", "us", or "our").
                    </li>
                    <li>
                      By creating an account or using our Platform, you agree to be bound by these Terms. If you do not agree, you must not access or use the Platform.
                    </li>
                    <li>
                      We reserve the right to modify these Terms at any time. Changes will be effective upon posting to the Platform. Your continued use constitutes acceptance of any modified Terms.
                    </li>
                  </ol>
                </section>

                {/* II. Definitions */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    II. Definitions
                  </h2>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>"User" or "You"</strong> refers to any individual or entity that registers for and uses the Platform to create and manage digital menus.
                    </li>
                    <li>
                      <strong>"Customer"</strong> refers to the end-user — a patron of the restaurant — who scans the QR code and views the digital menu.
                    </li>
                    <li>
                      <strong>"Content"</strong> refers to all text, images, menu items, descriptions, logos, and other material uploaded or created by the User on the Platform.
                    </li>
                    <li>
                      <strong>"Services"</strong> refers to all features provided by the Platform, including digital menu creation, QR code generation, order management, analytics, and subscription management.
                    </li>
                    <li>
                      <strong>"Subscription"</strong> refers to the paid plan (Starter, Growth, or Ultra Pro) that grants access to specific features on the Platform.
                    </li>
                  </ul>
                </section>

                {/* III. Eligibility */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    III. Eligibility
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>You must be at least 18 years of age to use the Platform.</li>
                    <li>You must have the legal authority to enter into a binding agreement on behalf of yourself or the business entity you represent.</li>
                    <li>You must provide accurate, current, and complete information when creating an account.</li>
                    <li>One restaurant is permitted per Starter plan account. Growth and Ultra Pro plans may offer multi-location support.</li>
                  </ol>
                </section>

                {/* IV. Account Registration and Security */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    IV. Account Registration and Security
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>You are responsible for maintaining the confidentiality of your account credentials, including your password and OTP access.</li>
                    <li>You agree to notify us immediately of any unauthorized access to or use of your account.</li>
                    <li>We are not liable for any loss or damage arising from your failure to protect your account information.</li>
                    <li>You may not share, transfer, or assign your account to another individual or entity without our prior written consent.</li>
                  </ol>
                </section>

                {/* V. Services and Features */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    V. Services and Features
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    Make a Brand provides the following services based on your subscription plan:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Starter Plan:</strong> Digital menu creation, QR code generation, unlimited menu items, food photo uploads, veg/non-veg indicators, and availability toggles.
                    </li>
                    <li>
                      <strong>Growth Plan:</strong> All Starter features plus order management dashboard, real-time order notifications, table-wise ordering, unique order tokens, WhatsApp notifications, payment tracking, and sound alerts.
                    </li>
                    <li>
                      <strong>Ultra Pro Plan:</strong> All Growth features plus an AI assistant (daily brief, menu insights, menu item descriptions and answers to questions about your own sales data), subject to a fair-use monthly limit. Billed monthly.
                    </li>
                  </ul>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                    We reserve the right to modify, update, or discontinue any features or services at any time, with reasonable notice where possible.
                  </p>
                </section>

                {/* VI. User Content and Responsibilities */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VI. User Content and Responsibilities
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>You retain ownership of all Content you upload to the Platform, including menu items, photos, and restaurant information.</li>
                    <li>By uploading Content, you grant us a non-exclusive, worldwide license to display, host, and distribute your Content solely for the purpose of providing our Services.</li>
                    <li>You are solely responsible for ensuring that your Content is accurate, lawful, and does not infringe upon the intellectual property rights of any third party.</li>
                    <li>You must not upload Content that is defamatory, obscene, fraudulent, or otherwise objectionable.</li>
                    <li>We reserve the right to remove any Content that violates these Terms or applicable laws, without prior notice.</li>
                    <li>Menu prices, item descriptions, and availability information must accurately reflect your actual offerings.</li>
                  </ol>
                </section>

                {/* VII. Prohibited Activities */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VII. Prohibited Activities
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    You agree not to engage in any of the following:
                  </p>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>Using the Platform for any unlawful purpose or in violation of any applicable laws or regulations.</li>
                    <li>Attempting to gain unauthorized access to our systems, networks, or other user accounts.</li>
                    <li>Reverse engineering, decompiling, or disassembling any part of the Platform.</li>
                    <li>Reselling, sublicensing, or redistributing our Services without prior authorization.</li>
                    <li>Uploading malicious code, viruses, or any material intended to disrupt the Platform.</li>
                    <li>Impersonating another person or entity or misrepresenting your affiliation with any person or entity.</li>
                    <li>Using automated tools, bots, or scrapers to extract data from the Platform.</li>
                    <li>Interfering with the proper functioning of the Platform or imposing an unreasonable load on our infrastructure.</li>
                  </ol>
                </section>

                {/* VIII. Payment and Subscription Terms */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VIII. Payment and Subscription Terms
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Free Trial:</strong> New users receive a complimentary one-month free trial with full access to Starter plan features. No payment information is required to start the trial.
                    </li>
                    <li>
                      <strong>Subscription Plans:</strong> After the trial period, continued access requires a paid subscription. Plans are available on monthly or yearly billing cycles, with a 20% discount for yearly subscriptions.
                    </li>
                    <li>
                      <strong>Pricing:</strong> Current pricing is displayed on the Platform. We reserve the right to change prices with a minimum of 30 days written notice.
                    </li>
                    <li>
                      <strong>Payment Processing:</strong> All payments are processed securely through Razorpay. We accept credit cards, debit cards, and UPI payments.
                    </li>
                    <li>
                      <strong>Renewal:</strong> Subscriptions can be renewed manually from your dashboard before or after expiry. We do not auto-charge recurring payments.
                    </li>
                    <li>
                      <strong>Plan Upgrades:</strong> You can upgrade from Starter to Growth at any time. Remaining days on your current plan may be forfeited upon upgrade.
                    </li>
                    <li>
                      <strong>Taxes:</strong> All prices are inclusive of applicable taxes unless stated otherwise.
                    </li>
                  </ol>
                </section>

                {/* IX. Cancellation and Refund Policy */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    IX. Cancellation and Refund Policy
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>You may cancel your subscription at any time from your dashboard.</li>
                    <li>Upon cancellation, your account and menu will remain active until the end of the current paid period.</li>
                    <li>No further charges will be made after cancellation.</li>
                    <li>Since we provide a full one-month free trial, we generally do not offer refunds on paid subscriptions.</li>
                    <li>Exceptions may be considered for accidental duplicate payments or technical issues on our end that prevent service usage. Such requests will be reviewed on a case-by-case basis.</li>
                    <li>For refund-related queries, please refer to our <a href="/refund" className="text-primary hover:underline font-medium">Refund Policy</a> page.</li>
                  </ol>
                </section>

                {/* X. Intellectual Property */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    X. Intellectual Property
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>The Platform, including its design, code, logos, and branding, is the intellectual property of Make a Brand and is protected by applicable copyright and trademark laws.</li>
                    <li>You may not copy, reproduce, or create derivative works based on our Platform without our express written consent.</li>
                    <li>The QR codes generated through our Platform are for use solely in connection with your restaurant's digital menu on our Platform.</li>
                  </ol>
                </section>

                {/* XI. Service Availability and Disclaimers */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XI. Service Availability and Disclaimers
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>We strive to maintain 99.9% uptime but do not guarantee uninterrupted availability. Scheduled maintenance will be communicated in advance where possible.</li>
                    <li>The Platform is provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied.</li>
                    <li>We are not responsible for any losses resulting from temporary downtime, service interruptions, data loss, or issues beyond our reasonable control.</li>
                    <li>We do not guarantee that the Platform will be free of errors, bugs, or security vulnerabilities at all times.</li>
                  </ol>
                </section>

                {/* XII. Limitation of Liability */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XII. Limitation of Liability
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>To the maximum extent permitted by law, Make a Brand shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform.</li>
                    <li>Our total liability for any claims arising from or related to these Terms shall not exceed the amount paid by you for the Services during the twelve (12) months preceding the claim.</li>
                    <li>We are not liable for any issues arising from third-party services integrated with our Platform, including payment processors and cloud infrastructure providers.</li>
                  </ol>
                </section>

                {/* XIII. Termination */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XIII. Termination
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>We reserve the right to suspend or terminate your account at any time if we determine that you have violated these Terms or engaged in activities harmful to the Platform or other users.</li>
                    <li>Upon termination, your right to access the Platform will immediately cease. Your Content may be deleted within 30 days of termination.</li>
                    <li>You may request account deletion at any time by contacting us at support@makeabrand.in.</li>
                    <li>Provisions of these Terms that by their nature should survive termination shall continue in full force, including but not limited to intellectual property, limitation of liability, and dispute resolution.</li>
                  </ol>
                </section>

                {/* XIV. Governing Law and Dispute Resolution */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XIV. Governing Law and Dispute Resolution
                  </h2>
                  <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                    <li>These Terms shall be governed by and construed in accordance with the laws of India.</li>
                    <li>Any disputes arising from these Terms or your use of the Platform shall first be attempted to be resolved through good faith negotiations.</li>
                    <li>If negotiations are unsuccessful, disputes shall be subject to the exclusive jurisdiction of the courts located in India.</li>
                  </ol>
                </section>

                {/* XV. Contact */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XV. Contact Us
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    If you have any questions regarding these Terms of Service, please contact us:
                  </p>
                  <div className="p-4 bg-muted/50 rounded-xl border border-border mt-3">
                    <p className="text-foreground/80 font-medium">Make a Brand</p>
                    <p className="text-muted-foreground text-sm mt-1">Email: support@makeabrand.in</p>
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
