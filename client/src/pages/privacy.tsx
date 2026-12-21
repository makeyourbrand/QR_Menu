import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function PrivacyPage() {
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
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
                  Privacy Policy
                </h1>
                <p className="text-muted-foreground text-sm">
                  Last updated: March 2026
                </p>
              </div>
            </div>

            <div className="prose prose-stone max-w-none">
              <div className="space-y-8">
                {/* I. Applicability and Scope */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    I. Applicability and Scope
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    This Privacy Policy ("Policy") describes how Make a Brand ("Company", "we", "us", or "our") collects, uses, shares, protects, and processes your personal data through our platform at makeabrand.in ("Platform"), including our website, mobile applications, and any related services or tools.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    By accessing or using the Platform, you consent to the collection, storage, and use of your personal information as described in this Policy. If you do not agree with this Policy, please do not use our Platform.
                  </p>
                </section>

                {/* II. Information We Collect */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    II. Information We Collect
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    We collect the following types of information when you use our Platform:
                  </p>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-foreground mb-2">
                        a) Information You Provide to Us
                      </h3>
                      <ul className="list-disc list-inside text-muted-foreground space-y-2">
                        <li>
                          <strong>Account Information:</strong> Name, email address, phone number, and password when you register an account.
                        </li>
                        <li>
                          <strong>Restaurant Information:</strong> Restaurant name, address, type of cuisine, business details, operating hours, and descriptions.
                        </li>
                        <li>
                          <strong>Menu Content:</strong> Menu item names, descriptions, prices, images, categories, and availability status.
                        </li>
                        <li>
                          <strong>Payment Information:</strong> Billing details processed securely through Razorpay. We do not store your credit/debit card numbers or UPI details on our servers.
                        </li>
                        <li>
                          <strong>Communications:</strong> Any messages, feedback, or correspondence you send to us through email or chat.
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-foreground mb-2">
                        b) Information We Collect Automatically
                      </h3>
                      <ul className="list-disc list-inside text-muted-foreground space-y-2">
                        <li>
                          <strong>Device Information:</strong> Browser type, operating system, device identifiers, and screen resolution.
                        </li>
                        <li>
                          <strong>Usage Data:</strong> Pages visited, features used, time spent on the Platform, and interaction patterns.
                        </li>
                        <li>
                          <strong>QR Code Analytics:</strong> Scan counts, scan locations (approximate), and scan timestamps for menu QR codes.
                        </li>
                        <li>
                          <strong>Log Data:</strong> IP address, access times, referring URLs, and error logs.
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-foreground mb-2">
                        c) Information from End Customers
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">
                        When customers scan your QR code to view your digital menu, we collect minimal data such as approximate scan location and device type for analytics purposes. We do not require end customers to create an account or provide personal information to view menus.
                      </p>
                    </div>
                  </div>
                </section>

                {/* III. How We Use Your Information */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    III. How We Use Your Information
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    We use the information we collect for the following purposes:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>To create, maintain, and manage your account and digital menu.</li>
                    <li>To process subscription payments and manage billing cycles.</li>
                    <li>To generate QR codes and provide menu hosting services.</li>
                    <li>To provide order management functionality (for Growth plan users).</li>
                    <li>To send transactional communications including OTP verification, payment confirmations, and subscription reminders.</li>
                    <li>To provide analytics insights on QR scans, orders, and menu performance.</li>
                    <li>To improve our Platform, develop new features, and fix bugs.</li>
                    <li>To detect and prevent fraud, security threats, and abuse.</li>
                    <li>To comply with legal obligations and enforce our Terms of Service.</li>
                  </ul>
                </section>

                {/* IV. How We Share Your Information */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    IV. How We Share Your Information
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    We do not sell your personal information. We may share your information in the following circumstances:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Service Providers:</strong> We share data with trusted third-party services necessary to operate our Platform, including Supabase (database & authentication), Cloudinary (image storage), Razorpay (payments), and MSG91 (SMS/OTP).
                    </li>
                    <li>
                      <strong>Public Menu Display:</strong> Your restaurant name, menu items, descriptions, prices, and images are publicly accessible through your QR code link as this is the core function of our service.
                    </li>
                    <li>
                      <strong>Legal Requirements:</strong> We may disclose information if required by law, regulation, legal process, or governmental request.
                    </li>
                    <li>
                      <strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets, your data may be transferred as part of the transaction.
                    </li>
                  </ul>
                </section>

                {/* V. Data Storage and Security */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    V. Data Storage and Security
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    Your data is stored securely using industry-standard practices:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Database:</strong> All account and menu data is stored on Supabase (PostgreSQL) with row-level security and encrypted connections.
                    </li>
                    <li>
                      <strong>Images:</strong> Food photos and restaurant images are stored on Cloudinary with optimized delivery and secure access controls.
                    </li>
                    <li>
                      <strong>Payments:</strong> All payment data is handled by Razorpay, which is PCI-DSS compliant. We never store card details on our servers.
                    </li>
                    <li>
                      <strong>Authentication:</strong> Passwords are hashed and salted. We use secure OTP-based verification for account access.
                    </li>
                  </ul>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                    While we take reasonable measures to protect your data, no method of electronic storage is 100% secure. We encourage you to use strong, unique passwords for your account.
                  </p>
                </section>

                {/* VI. Cookies and Tracking */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VI. Cookies and Tracking Technologies
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    We use the following types of cookies:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Essential Cookies:</strong> Required to keep you logged in and remember your session preferences. These cannot be disabled.
                    </li>
                    <li>
                      <strong>Analytics Cookies:</strong> Help us understand how users interact with our Platform to improve performance and usability.
                    </li>
                  </ul>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                    We do not use advertising or third-party tracking cookies. Your browsing activity on our Platform is not shared with any advertising networks.
                  </p>
                </section>

                {/* VII. Your Rights */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VII. Your Rights and Choices
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    You have the following rights regarding your personal data:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Access:</strong> You can view and access all your data through your dashboard at any time.
                    </li>
                    <li>
                      <strong>Correction:</strong> You can update or correct your account information, restaurant details, and menu content through your dashboard.
                    </li>
                    <li>
                      <strong>Deletion:</strong> You can request deletion of your account and all associated data by contacting us at support@makeabrand.in. We will process your request within 30 days.
                    </li>
                    <li>
                      <strong>Data Portability:</strong> You can request a copy of your data in a machine-readable format by emailing us.
                    </li>
                    <li>
                      <strong>Withdrawal of Consent:</strong> You may withdraw consent for data processing at any time by deleting your account or contacting us.
                    </li>
                  </ul>
                </section>

                {/* VIII. Data Retention */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    VIII. Data Retention
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    We retain your personal data for as long as your account is active or as needed to provide our services. If you delete your account, we will remove your data within 30 days, except where we are required to retain it for legal, accounting, or tax purposes. Payment records and transaction history may be retained for up to 7 years as required by applicable laws.
                  </p>
                </section>

                {/* IX. Children's Privacy */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    IX. Children's Privacy
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Our Platform is designed for business use and is not intended for individuals under the age of 18. We do not knowingly collect personal information from children. If you become aware that a child has provided us with personal data, please contact us so we can take steps to remove such information.
                  </p>
                </section>

                {/* X. Third-Party Services */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    X. Third-Party Services
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    We integrate with the following third-party services, each with their own privacy policies:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      <strong>Supabase:</strong> Database hosting and user authentication
                    </li>
                    <li>
                      <strong>Cloudinary:</strong> Image storage, optimization, and CDN delivery
                    </li>
                    <li>
                      <strong>Razorpay:</strong> Secure payment processing (PCI-DSS compliant)
                    </li>
                    <li>
                      <strong>MSG91:</strong> SMS and OTP delivery services
                    </li>
                  </ul>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                    We recommend reviewing the privacy policies of these services for details on how they handle your data.
                  </p>
                </section>

                {/* XI. Changes to this Policy */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XI. Changes to This Policy
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    We may update this Privacy Policy from time to time. When we make significant changes, we will notify you via email or through a prominent notice on our Platform. The "Last updated" date at the top of this Policy indicates when it was last revised. Your continued use of the Platform after any changes constitutes your acceptance of the updated Policy.
                  </p>
                </section>

                {/* XII. Grievance Officer */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XII. Grievance Officer
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    In accordance with the Information Technology Act, 2000 and the rules made thereunder, the name and contact details of the Grievance Officer are:
                  </p>
                  <div className="p-4 bg-muted/50 rounded-xl border border-border">
                    <p className="text-foreground/80 font-medium">Make a Brand Support</p>
                    <p className="text-muted-foreground text-sm mt-1">Email: support@makeabrand.in</p>
                    <p className="text-muted-foreground text-sm">Response time: Within 48 hours on business days</p>
                  </div>
                </section>

                {/* XIII. Contact Us */}
                <section>
                  <h2 className="text-xl font-semibold text-foreground mb-3">
                    XIII. Contact Us
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    If you have any questions, concerns, or requests regarding this Privacy Policy or the handling of your personal data, please contact us at:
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
