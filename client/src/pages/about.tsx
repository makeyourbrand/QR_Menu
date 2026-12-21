import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  Target,
  Eye,
  Sparkles,
  ArrowRight,
  Zap,
  Globe,
  Shield,
  Heart,
  TrendingUp,
  Users,
  QrCode,
  ChefHat,
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useScrollTop } from "@/hooks/use-scroll-top";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
};

const staggerContainer = {
  initial: {},
  whileInView: { transition: { staggerChildren: 0.1 } },
  viewport: { once: true },
};

export default function AboutPage() {
  useScrollTop();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background font-sans text-foreground flex flex-col overflow-hidden">
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        {/* Background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-40 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute top-80 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-40 left-1/3 w-72 h-72 bg-primary/3 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 relative">
          {/* Hero Header */}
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6"
            >
              <Sparkles className="h-4 w-4" />
              <span>Our Story</span>
            </motion.div>

            <h1 className="text-4xl md:text-6xl font-heading font-bold text-foreground mb-6 leading-tight">
              Modernizing Dining,
              <br />
              <span className="bg-gradient-to-r from-primary via-primary to-primary bg-clip-text text-transparent">
                One Menu at a Time
              </span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Makeabrand is a modern SaaS platform designed for cafés and
              restaurants to streamline their ordering process through QR menus,
              online billing, and real-time order management.
            </p>
          </motion.div>

          {/* The Problem Section */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-24"
          >
            <div className="relative bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 rounded-2xl p-8 md:p-12 text-white overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div
                  className="absolute top-0 left-0 w-full h-full"
                  style={{
                    backgroundImage: `radial-gradient(circle at 20% 30%, rgba(255,255,255,0.15) 0%, transparent 50%),
                                     radial-gradient(circle at 80% 70%, rgba(255,255,255,0.1) 0%, transparent 50%)`,
                  }}
                />
              </div>
              <div className="relative">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                    <Zap className="h-5 w-5 text-amber-400" />
                  </div>
                  <h2 className="text-2xl md:text-3xl font-heading font-bold">
                    The Challenge
                  </h2>
                </div>
                <p className="text-stone-300 text-lg leading-relaxed">
                  In today's fast-paced dining environment, traditional menus and
                  waiter-dependent ordering systems often lead to delays,
                  miscommunication, and inconsistent customer experiences.
                  Restaurants—especially during peak hours—struggle to maintain
                  service quality, not because of lack of intent, but because of{" "}
                  <span className="text-white font-semibold">
                    operational limitations
                  </span>
                  .
                </p>
              </div>
            </div>
          </motion.div>

          {/* The Solution */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-24"
          >
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                Our Solution
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
                How Makeabrand Solves This
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
                We enable a seamless, contactless ordering experience. Customers
                can browse menus, place orders, and interact with the system
                directly—reducing wait times and improving overall efficiency.
              </p>
            </div>

            <motion.div
              {...staggerContainer}
              className="grid md:grid-cols-2 gap-6"
            >
              {[
                {
                  icon: QrCode,
                  title: "QR-Powered Menus",
                  description:
                    "One scan opens your full digital menu. No app downloads, no waiting, no complexity.",
                  color: "bg-primary",
                },
                {
                  icon: Globe,
                  title: "Accessible to All",
                  description:
                    "Built to be affordable for businesses of all sizes—especially those priced out of digital transformation.",
                  color: "bg-blue-600",
                },
                {
                  icon: Zap,
                  title: "Instant & Simple",
                  description:
                    "Set up in minutes, not days. Our intuitive interface means no tech skills required.",
                  color: "bg-amber-500",
                },
                {
                  icon: ChefHat,
                  title: "Real-Time Orders",
                  description:
                    "Orders flow directly to your kitchen dashboard with live notifications and table tracking.",
                  color: "bg-purple-600",
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="group relative bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  <div
                    className={`h-12 w-12 rounded-xl ${item.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
                  >
                    <item.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    {item.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* What Sets Us Apart */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-24"
          >
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl border border-primary/15 p-8 md:p-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Heart className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground">
                  What Sets Us Apart
                </h2>
              </div>
              <p className="text-muted-foreground text-lg leading-relaxed">
                While many solutions in the market are overpriced and complex,
                Makeabrand is built with a focus on{" "}
                <span className="font-semibold text-primary">
                  simplicity and affordability
                </span>
                . We believe that every café and restaurant—regardless of
                size—deserves access to modern tools that deliver the kind of
                experience today's customers expect:{" "}
                <span className="font-semibold text-foreground">
                  fast, smooth, and intuitive
                </span>
                .
              </p>
            </div>
          </motion.div>

          {/* Mission & Vision */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-24"
          >
            <div className="grid md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="bg-card rounded-2xl p-8 border border-border shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-primary flex items-center justify-center mb-6">
                  <Target className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-3 font-heading">
                  Our Mission
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  To modernize cafés and restaurants by delivering the kind of
                  experience today's customers expect—fast, smooth, and
                  intuitive. We believe technology should empower businesses, not
                  complicate them.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="bg-card rounded-2xl p-8 border border-border shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mb-6">
                  <Eye className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-3 font-heading">
                  Our Vision
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  To evolve into a complete management ecosystem for hotels,
                  cafés, and restaurants—bringing together all essential
                  operations into one unified platform that makes running a
                  dining business effortless.
                </p>
              </motion.div>
            </div>
          </motion.div>

          {/* Core Values */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-24"
          >
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full bg-muted text-muted-foreground text-sm font-medium mb-4">
                Our Core Values
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
                What Drives Us Every Day
              </h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  icon: Shield,
                  title: "Simplicity",
                  description:
                    "Every feature is designed to be intuitive. No manuals needed, no steep learning curves.",
                  gradient: "from-primary to-primary",
                },
                {
                  icon: TrendingUp,
                  title: "Affordability",
                  description:
                    "Premium tools don't have to come with premium prices. We keep costs fair and transparent.",
                  gradient: "from-blue-600 to-blue-500",
                },
                {
                  icon: Users,
                  title: "Reliability",
                  description:
                    "Your restaurant never sleeps, and neither does our platform. Uptime and consistency are non-negotiable.",
                  gradient: "from-purple-600 to-purple-500",
                },
              ].map((value, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                  className="text-center group"
                >
                  <div
                    className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${value.gradient} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg`}
                  >
                    <value.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    {value.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {value.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* At Its Core */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto mb-16"
          >
            <div className="bg-gradient-to-br from-primary to-primary rounded-2xl p-8 md:p-12 text-center relative overflow-hidden">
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
                  Great Businesses Deserve Great Tools
                </h3>
                <p className="text-white/80 mb-8 max-w-xl mx-auto text-lg">
                  At its core, Makeabrand exists to ensure that great businesses
                  are never held back by outdated systems.
                </p>
                <Link href="/auth?mode=register">
                  <Button
                    size="lg"
                    className="h-14 px-10 text-lg bg-card text-primary hover:bg-muted rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 group"
                  >
                    Start Your Free Trial
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
