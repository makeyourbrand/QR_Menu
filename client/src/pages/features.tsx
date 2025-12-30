import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  QrCode,
  Smartphone,
  Sparkles,
  ArrowRight,
  Zap,
  Shield,
  Clock,
  Image,
  ToggleRight,
  Palette,
  Globe,
  RefreshCw,
  Camera,
  Leaf,
  Share2,
  BarChart3,
  Users,
  Check,
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useScrollTop } from "@/hooks/use-scroll-top";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const features = [
  {
    icon: QrCode,
    title: "Dynamic QR Codes",
    description:
      "Generate beautiful QR codes that link directly to your digital menu. Print once, update forever.",
    color: "from-[#2C5F2D] to-[#3d7a3e]",
  },
  {
    icon: RefreshCw,
    title: "Real-Time Updates",
    description:
      "Change prices, add items, or mark dishes as sold out instantly. No reprinting needed.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: Camera,
    title: "Beautiful Food Photos",
    description:
      "Upload high-quality images that make your dishes irresistible. Optimized for fast loading.",
    color: "from-orange-500 to-red-500",
  },
  {
    icon: ToggleRight,
    title: "Availability Toggle",
    description:
      "Out of an ingredient? Hide items with one click. Bring them back when you're restocked.",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: Smartphone,
    title: "Mobile Optimized",
    description:
      "Menus look stunning on any device. No app download required for your customers.",
    color: "from-emerald-500 to-teal-500",
  },
  {
    icon: Leaf,
    title: "Veg/Non-Veg Labels",
    description:
      "Clear dietary indicators help customers quickly find dishes that match their preferences.",
    color: "from-green-500 to-lime-500",
  },
];

const advancedFeatures = [
  {
    icon: Globe,
    title: "Works Everywhere",
    description:
      "Your menu is accessible from any smartphone browser. No special apps needed.",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description:
      "99.9% uptime guarantee. Your menu is always available when customers need it.",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description:
      "Optimized for speed. Menus load in under 2 seconds on any connection.",
  },
  {
    icon: Palette,
    title: "Category Organization",
    description:
      "Organize your menu into categories for easy navigation. Starters, mains, desserts, and more.",
  },
];

const comingSoonFeatures = [
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    description: "Track menu views, popular items, and customer engagement.",
  },
  {
    icon: Users,
    title: "Table Ordering",
    description:
      "Let customers order directly from their table via the QR menu.",
  },
  {
    icon: Share2,
    title: "Social Sharing",
    description: "Customers can share your menu on social media with one tap.",
  },
];

export default function FeaturesPage() {
  useScrollTop();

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
              <span>Powerful Features</span>
            </motion.div>

            <h1 className="text-4xl md:text-6xl font-heading font-bold text-stone-900 mb-6 leading-tight">
              Everything You Need
              <br />
              <span className="bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D] bg-clip-text text-transparent">
                To Go Digital
              </span>
            </h1>
            <p className="text-xl text-stone-500">
              Simple yet powerful tools to create, manage, and share your
              digital menu with ease.
            </p>
          </motion.div>

          {/* Main Features Grid */}
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto mb-28"
          >
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                variants={fadeInUp}
                className="group bg-white p-8 rounded-2xl border border-stone-200 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div
                  className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform`}
                >
                  <feature.icon className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-stone-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-stone-500 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </motion.div>

          {/* How It Works Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-5xl mx-auto mb-28"
          >
            <div className="text-center mb-16">
              <span className="inline-block px-4 py-1.5 rounded-full bg-stone-100 text-stone-600 text-sm font-medium mb-4">
                Simple Process
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-stone-900">
                Up and Running in Minutes
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8 relative">
              {/* Connection line */}
              <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-[#2C5F2D]/20 via-[#2C5F2D]/40 to-[#2C5F2D]/20" />

              {[
                {
                  num: "1",
                  title: "Create Your Menu",
                  desc: "Add categories, items, photos, and prices through our intuitive dashboard.",
                },
                {
                  num: "2",
                  title: "Generate QR Code",
                  desc: "Get your unique QR code instantly. Download in multiple formats.",
                },
                {
                  num: "3",
                  title: "Share & Update",
                  desc: "Print your QR code and update your menu anytime from anywhere.",
                },
              ].map((step, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: idx * 0.1 }}
                  className="relative text-center group"
                >
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#2C5F2D] to-[#3d7a3e] text-white font-bold text-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[#2C5F2D]/20 group-hover:scale-110 transition-transform">
                    {step.num}
                  </div>
                  <h3 className="text-xl font-bold text-stone-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-stone-500">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Additional Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-5xl mx-auto mb-28"
          >
            <div className="bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 rounded-3xl p-8 md:p-12 relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                    backgroundSize: "32px 32px",
                  }}
                />
              </div>

              <div className="relative">
                <div className="text-center mb-12">
                  <span className="inline-block px-4 py-1.5 rounded-full bg-white/10 text-white text-sm font-medium mb-4">
                    Built for Reliability
                  </span>
                  <h2 className="text-3xl md:text-4xl font-heading font-bold text-white">
                    Enterprise-Grade Features
                  </h2>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {advancedFeatures.map((feature, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: idx * 0.1 }}
                      className="text-center"
                    >
                      <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center mx-auto mb-4">
                        <feature.icon className="h-6 w-6 text-white" />
                      </div>
                      <h3 className="text-lg font-bold text-white mb-2">
                        {feature.title}
                      </h3>
                      <p className="text-white/60 text-sm leading-relaxed">
                        {feature.description}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Coming Soon Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-28"
          >
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full bg-amber-100 text-amber-700 text-sm font-medium mb-4">
                <Clock className="h-3.5 w-3.5 inline mr-1.5" />
                Coming Soon
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-stone-900">
                More Features on the Way
              </h2>
              <p className="text-stone-500 mt-4 max-w-xl mx-auto">
                We're constantly improving. Here's what's coming next.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {comingSoonFeatures.map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="bg-gradient-to-br from-amber-50 to-orange-50 p-6 rounded-2xl border border-amber-200"
                >
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-4 shadow-lg shadow-amber-500/20">
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-stone-600 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Feature Comparison */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto mb-28"
          >
            <div className="bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] p-6 text-center">
                <h3 className="text-2xl font-bold text-white">
                  What's Included
                </h3>
                <p className="text-white/80 mt-1">
                  Everything you need to digitize your menu
                </p>
              </div>
              <div className="p-6 md:p-8">
                <div className="grid gap-4">
                  {[
                    "Unlimited menu items",
                    "High-quality image uploads",
                    "Real-time menu updates",
                    "Dynamic QR code generation",
                    "Mobile-optimized menu display",
                    "Category organization",
                    "Veg/Non-veg indicators",
                    "Item availability toggle",
                    "Social media links",
                    "Restaurant branding",
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-stone-50 transition-colors"
                    >
                      <div className="h-6 w-6 rounded-full bg-[#2C5F2D]/10 flex items-center justify-center shrink-0">
                        <Check className="h-3.5 w-3.5 text-[#2C5F2D]" />
                      </div>
                      <span className="text-stone-700">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* CTA Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto"
          >
            <div className="bg-gradient-to-br from-[#2C5F2D] via-[#234a24] to-[#1a3a1b] rounded-3xl p-8 md:p-12 text-center relative overflow-hidden">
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
                <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
                  Ready to Transform Your Menu?
                </h2>
                <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
                  Join hundreds of restaurants already using Make a Brand. Start
                  your free trial today.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link href="/auth?mode=register">
                    <Button
                      size="lg"
                      className="h-14 px-10 text-lg bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 group"
                    >
                      Get Started Free
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link href="/pricing">
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-14 px-10 text-lg text-white border-2 border-white/30 hover:bg-white/10 rounded-xl transition-all duration-300"
                    >
                      View Pricing
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
