import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function PrivacyPage() {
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
                <Shield className="h-6 w-6 text-[#2C5F2D]" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-stone-900">
                  Privacy Policy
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
                    What We Collect
                  </h2>
                  <p className="text-stone-600 leading-relaxed mb-3">
                    We collect only what's needed to provide our service:
                  </p>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>
                      <strong>Account info:</strong> Your name, email, and
                      restaurant name
                    </li>
                    <li>
                      <strong>Menu data:</strong> Items, prices, photos you
                      upload
                    </li>
                    <li>
                      <strong>Payment info:</strong> Processed securely by
                      Razorpay (we don't store card details)
                    </li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    How We Use Your Data
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>To create and display your digital menu</li>
                    <li>To process your subscription payments</li>
                    <li>To send important updates about your account</li>
                    <li>To improve our service</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    What We Don't Do
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>We don't sell your data to anyone</li>
                    <li>We don't send spam or marketing emails</li>
                    <li>We don't track your customers who view menus</li>
                    <li>We don't share your info with advertisers</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Data Storage
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    Your data is stored securely on Supabase servers. Images are
                    stored on Cloudinary. Both use industry-standard encryption
                    and security practices.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Cookies
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    We use essential cookies only - to keep you logged in and
                    remember your preferences. No tracking cookies or ads.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Your Rights
                  </h2>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>
                      <strong>Access:</strong> You can view all your data in
                      your dashboard
                    </li>
                    <li>
                      <strong>Update:</strong> Edit your info anytime from
                      settings
                    </li>
                    <li>
                      <strong>Delete:</strong> Contact us to delete your account
                      and all data
                    </li>
                    <li>
                      <strong>Export:</strong> Request a copy of your data via
                      email
                    </li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Third-Party Services
                  </h2>
                  <p className="text-stone-600 leading-relaxed mb-3">
                    We use these trusted services:
                  </p>
                  <ul className="list-disc list-inside text-stone-600 space-y-2">
                    <li>
                      <strong>Supabase:</strong> Database and authentication
                    </li>
                    <li>
                      <strong>Cloudinary:</strong> Image storage and
                      optimization
                    </li>
                    <li>
                      <strong>Razorpay:</strong> Payment processing
                    </li>
                    <li>
                      <strong>Resend:</strong> Email delivery for OTP
                    </li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Children
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    Make a Brand is for business use. You must be 18 or older to
                    create an account.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Changes
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    We'll email you if we make significant changes to this
                    policy.
                  </p>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-stone-900 mb-3">
                    Contact
                  </h2>
                  <p className="text-stone-600 leading-relaxed">
                    Privacy questions? Email us at privacy@makeabrand.in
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
