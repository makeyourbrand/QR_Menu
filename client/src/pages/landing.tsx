import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  Check,
  X,
  Smartphone,
  Sparkles,
  ArrowRight,
  Star,
  Zap,
  Shield,
  ScanLine,
  Menu,
  Eye,
  ChefHat,
  Coffee,
  UtensilsCrossed,
  TrendingUp,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: "easeOut" },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    // If the user is logged in and the URL hash contains auth tokens, redirect to dashboard
    if (user && (window.location.hash.includes("access_token") || window.location.hash.includes("id_token"))) {
      setLocation("/dashboard");
    }
  }, [user, setLocation]);

  // ROI Calculator states
  const [dailyOrders, setDailyOrders] = useState(50);
  const [ticketSize, setTicketSize] = useState(150);

  const incrementalRevenue = Math.round(dailyOrders * 30 * ticketSize * 0.15);
  const totalSavings = incrementalRevenue;
  const annualSavings = totalSavings * 12;

  return (
    <div className="min-h-screen bg-background font-sans text-foreground overflow-hidden bg-gradient-to-b from-background via-muted/5 to-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-36 pb-24 px-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-[#2C5F2D]/5 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto max-w-5xl relative">
          <div className="text-center space-y-8">
            {/* Value Proposition Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 border border-[#2C5F2D]/20 text-[#2C5F2D] text-xs font-semibold"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
              <span>Sleek Cafe System: QR Menu, Orders & Alerts</span>
            </motion.div>

            {/* Direct Problem-Solution Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold tracking-tight text-foreground leading-[1.1] max-w-3xl mx-auto"
            >
              The Easy Cafe Order
              <br />
              <span className="relative">
                <span className="bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D] bg-clip-text text-transparent">
                  & QR Menu System.
                </span>
                <svg
                  className="absolute -bottom-2 left-0 w-full"
                  viewBox="0 0 300 12"
                  fill="none"
                >
                  <path
                    d="M2 10C50 4 150 2 298 8"
                    stroke="#2C5F2D"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.3"
                  />
                </svg>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed"
            >
              Track table & counter orders, display your digital menu, and send WhatsApp alerts. Designed to make order management simple and affordable for local cafes and eateries. No complex hardware required.
            </motion.p>

            {/* Minimalist CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2"
            >
              <Link href="/auth?mode=register">
                <Button className="h-12 px-8 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl font-bold transition-all shadow-md group border-none cursor-pointer">
                  Create Your Cafe Menu
                  <ArrowRight className="ml-1.5 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/demo">
                <Button variant="outline" className="h-12 px-8 border border-border hover:bg-muted/80 rounded-xl font-semibold transition-all cursor-pointer">
                  View Live Demo
                </Button>
              </Link>
            </motion.div>

            {/* Risk-Reversal Subtext & Social Proof */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex flex-col items-center gap-2 pt-2"
            >
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Check className="h-3.5 w-3.5 text-[#2C5F2D]" />
                <span>Starts at ₹199/month. Setup in 10 minutes. No credit card required.</span>
              </div>
              <p className="text-xs text-muted-foreground/80 font-medium flex items-center gap-1 mt-1">
                <span className="text-amber-500">★</span>
                <span>Loved by 1,200+ cafes & local eateries</span>
              </p>
            </motion.div>
          </div>

          {/* Animated Showcase */}
          <HeroShowcase />
        </div>
      </section>

      {/* Trust & Metric Bar */}
      <section className="py-12 border-y border-border bg-gradient-to-r from-muted/10 via-background to-muted/10">
        <div className="container mx-auto px-4">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 max-w-5xl mx-auto"
          >
            {[
              {
                icon: Smartphone,
                text: "Instant Kiosk Setup",
                subtext: "Ready in under 10 minutes. Add items from your smartphone. No complex setups or installations.",
              },
              {
                icon: Zap,
                text: "Simplified Orders",
                subtext: "Track table, takeaway, and counter orders in real time on a clean, single-screen dashboard.",
              },
              {
                icon: TrendingUp,
                text: "WhatsApp Alerts",
                subtext: "Automatically notify customers via WhatsApp when their coffee or food order is ready.",
              },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                variants={fadeInUp}
                className="flex items-start gap-4 group"
              >
                <div className="h-10 w-10 rounded-lg bg-[#2C5F2D]/10 flex items-center justify-center shrink-0 group-hover:bg-[#2C5F2D]/20 transition-colors">
                  <item.icon className="h-5 w-5 text-[#2C5F2D]" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm leading-tight">{item.text}</h3>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.subtext}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Key Benefits Grid (Decluttered Showcase) */}
      <section className="py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/5 to-background pointer-events-none" />
        <div className="container mx-auto px-4 max-w-5xl relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-semibold mb-3">
              Features
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-3 tracking-tight">
              Everything your cafe needs, simplified.
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto">
              Manage daily orders, QR menus, and customer communication without expensive computer setups or POS devices.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: "QR Table Menus",
                desc: "Let customers view items, photos, and descriptions instantly by scanning table-specific QR codes.",
                icon: Smartphone,
              },
              {
                title: "Live Order Board",
                desc: "Track incoming orders from tables or takeaways in real-time, preventing kitchen confusion.",
                icon: Zap,
              },
              {
                title: "Quick Bill Generator",
                desc: "Generate instant bills for counter customers and print receipts easily when needed.",
                icon: Sparkles,
              },
              {
                title: "WhatsApp Status Alerts",
                desc: "Send automatic WhatsApp notifications when food is ready, perfect for self-service setups.",
                icon: ChefHat,
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                className="bg-card p-6 rounded-xl border border-border shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow"
              >
                <div className="h-10 w-10 rounded-lg bg-[#2C5F2D]/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-[#2C5F2D]" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-base mb-1">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic ROI Calculator Section */}
      <section className="py-20 relative overflow-hidden bg-muted/10 border-y border-border">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-0 w-72 h-72 bg-[#2C5F2D]/5 rounded-full blur-3xl" />
          <div className="absolute top-1/2 right-0 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl" />
        </div>
        
        <div className="container mx-auto px-4 max-w-5xl relative">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-xs font-semibold mb-3">
              Calculator
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-3">
              Estimate Your Cafe Savings & Growth
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto">
              See how digital order management and visual QR menus increase order frequency and sizes.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-8 items-stretch">
            {/* Sliders Panel */}
            <div className="md:col-span-7 bg-card p-6 md:p-8 rounded-2xl border border-border shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                {/* Slider 1 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground font-medium">Average Daily Orders</span>
                    <span className="text-primary bg-primary/10 px-2 py-0.5 rounded text-xs font-semibold">{dailyOrders} orders</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="500"
                    step="5"
                    value={dailyOrders}
                    onChange={(e) => setDailyOrders(Number(e.target.value))}
                    className="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#2C5F2D]"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground/60">
                    <span>10</span>
                    <span>250</span>
                    <span>500</span>
                  </div>
                </div>

                {/* Slider 2 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground font-medium">Average Order Value (AOV)</span>
                    <span className="text-primary bg-primary/10 px-2 py-0.5 rounded text-xs font-semibold">₹{ticketSize}</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="1000"
                    step="10"
                    value={ticketSize}
                    onChange={(e) => setTicketSize(Number(e.target.value))}
                    className="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#2C5F2D]"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground/60">
                    <span>₹50</span>
                    <span>₹500</span>
                    <span>₹1,000</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border text-[11px] text-muted-foreground/80 leading-normal flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  * Assumes a conservative 15% billing size growth using photographic upselling and customer self-service.
                </span>
              </div>
            </div>

            {/* Results Panel */}
            <div className="md:col-span-5 bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] text-white p-8 rounded-2xl shadow-xl flex flex-col justify-between">
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b border-white/20 pb-3">Monthly Business Growth</h3>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-white/70 text-xs uppercase tracking-wider font-semibold">Estimated Monthly Increase</p>
                    <p className="text-4xl font-black text-white mt-1">₹{incrementalRevenue.toLocaleString("en-IN")}</p>
                  </div>
                  
                  <div className="bg-white/10 rounded-xl p-3 border border-white/10 text-center">
                    <span className="text-white/80 text-[11px] block uppercase font-medium">Estimated Annual Boost</span>
                    <span className="text-lg font-bold text-amber-400">₹{annualSavings.toLocaleString("en-IN")} / yr</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setLocation("/auth?mode=register")}
                className="w-full h-11 bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl font-bold transition-all shadow-md group border-none mt-6 cursor-pointer"
              >
                Boost Cafe Business
                <ArrowRight className="ml-1.5 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gradient-to-b from-muted/5 to-background">
        <div className="container mx-auto px-4 max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-xs font-semibold mb-3">
              How It Works
            </span>
            <h2 className="text-3xl font-heading font-bold text-foreground">
              Three Simple Steps
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 relative">
            <div className="hidden md:block absolute top-12 left-1/6 right-1/6 h-0.5 bg-border pointer-events-none" />

            {[
              {
                num: "1",
                title: "Setup Your Menu",
                desc: "Upload dishes, pricing, and high-res photos to your dashboard.",
              },
              {
                num: "2",
                title: "Place Table QRs",
                desc: "Download and print automatically formatted table QR codes.",
              },
              {
                num: "3",
                title: "Receive Orders",
                desc: "Diners scan the table QR code to browse and order instantly.",
              },
            ].map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="relative text-center bg-card p-6 rounded-xl border border-border shadow-sm"
              >
                <div className="h-10 w-10 rounded-full bg-[#2C5F2D] text-white font-bold text-sm flex items-center justify-center mx-auto mb-4">
                  {step.num}
                </div>
                <h3 className="text-base font-bold text-foreground mb-1.5">
                  {step.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed px-2">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/5 to-background pointer-events-none" />
        <div className="container mx-auto px-4 max-w-5xl relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-xs font-semibold mb-3">
              Pricing
            </span>
            <h2 className="text-3xl font-heading font-bold text-foreground mb-2">
              Simple, Transparent Plans
            </h2>
            <p className="text-xs text-muted-foreground">
              Start free today, upgrade anytime.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* Starter */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="bg-card p-6 rounded-xl border border-border shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="h-4.5 w-4.5 text-[#2C5F2D]" />
                  <h3 className="text-lg font-bold text-foreground">Starter</h3>
                </div>
                <div className="mb-4">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-bold text-foreground">₹199</span>
                    <span className="text-xs text-muted-foreground">/mo</span>
                  </div>
                  <p className="text-[10px] text-[#2C5F2D] font-bold mt-0.5 uppercase tracking-wider">For Kiosks & Tea Stalls</p>
                </div>
                <ul className="space-y-2 mb-6">
                  {[
                    "1 QR Code Menu",
                    "Unlimited dishes & categories",
                    "HD food picture uploads",
                  ].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-muted-foreground text-xs">
                      <Check className="h-3.5 w-3.5 text-[#2C5F2D] shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=register">
                <Button className="w-full h-10 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl text-xs font-semibold cursor-pointer">
                  Get Started Free
                </Button>
              </Link>
            </motion.div>

            {/* Growth */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="relative bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] p-6 rounded-xl shadow-md flex flex-col justify-between text-white"
            >
              <div className="absolute top-3 right-3">
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[9px] font-semibold uppercase">
                  Popular
                </span>
              </div>
              
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Star className="h-4.5 w-4.5 text-white" />
                  <h3 className="text-lg font-bold text-white">Growth</h3>
                </div>
                <div className="mb-4">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-bold text-white">₹499</span>
                    <span className="text-xs text-white/70">/mo</span>
                  </div>
                  <p className="text-[10px] text-amber-300 font-bold mt-0.5 uppercase tracking-wider">For Mid-Range Cafes</p>
                </div>
                <ul className="space-y-2 mb-6">
                  {[
                    "Table QR ordering & status tracking",
                    "Live orders & kitchen display screen",
                    "WhatsApp receipt & pickup alerts",
                  ].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-white/90 text-xs">
                      <Check className="h-3.5 w-3.5 text-white shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=register">
                <Button className="w-full h-10 bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl text-xs font-bold border-none cursor-pointer">
                  Start Trial
                </Button>
              </Link>
            </motion.div>

            {/* Scale */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="relative bg-card p-6 rounded-xl border border-border shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-4.5 w-4.5 text-[#2C5F2D]" />
                  <h3 className="text-lg font-bold text-foreground">Scale</h3>
                </div>
                <div className="mb-4">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-bold text-foreground">Custom</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-bold mt-0.5 uppercase tracking-wider">For Multi-outlet Cafes</p>
                </div>
                <ul className="space-y-2 mb-6">
                  {[
                    "Custom domain white-labeling",
                    "Advanced multi-store analytics",
                    "Dedicated support team",
                  ].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-muted-foreground text-xs">
                      <Check className="h-3.5 w-3.5 text-[#2C5F2D] shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=register">
                <Button className="w-full h-10 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl text-xs font-semibold cursor-pointer">
                  Contact Us
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Pricing CTA */}
      <section className="py-16 relative overflow-hidden bg-[#2C5F2D] text-white">
        <div className="container mx-auto px-4 text-center max-w-2xl relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <h2 className="text-2xl md:text-3xl font-heading font-bold">
              Upgrade Your Cafe Operations Today
            </h2>
            <p className="text-sm text-white/80 max-w-md mx-auto">
              Get started in minutes. Setup table QRs, track counter or takeaway orders, and alert customers instantly.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link href="/auth?mode=register">
                <Button className="h-11 px-8 bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl text-xs font-bold border-none cursor-pointer">
                  Create Free Account
                </Button>
              </Link>
              <Link href="/demo">
                <Button variant="outline" className="h-11 px-8 border border-white/30 text-white hover:bg-white/10 rounded-xl text-xs font-semibold cursor-pointer">
                  View Demo Menu
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-semibold mb-3">
              FAQ
            </span>
            <h2 className="text-2xl font-heading font-bold text-foreground">
              Frequently Asked Questions
            </h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.05 }}
          >
            <Accordion type="single" collapsible className="w-full space-y-3">
              <FAQItem
                question="Do customers need an app?"
                answer="No. Diners simply scan the QR code with their default camera and view the menu immediately in their browser."
              />
              <FAQItem
                question="Do I need a computer or thermal printer?"
                answer="No. You can manage everything—menus, orders, and counter billing—directly from any smartphone or tablet."
              />
              <FAQItem
                question="Does this support takeaway and self-service?"
                answer="Yes! You can record takeaway orders and use WhatsApp alerts to notify customers automatically when their order is ready for pickup."
              />
            </Accordion>
          </motion.div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 border-t border-border bg-gradient-to-b from-background to-muted/10">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            <h2 className="text-2xl font-heading font-bold text-foreground">
              Ready to go digital?
            </h2>
            <Link href="/auth?mode=register">
              <Button
                size="lg"
                className="h-12 px-8 bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Create Your Cafe Menu
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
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
      className="border border-border bg-card rounded-xl px-6 shadow-sm hover:shadow-md transition-shadow"
    >
      <AccordionTrigger className="text-lg font-semibold text-foreground hover:text-[#2C5F2D] text-left py-5">
        {question}
      </AccordionTrigger>
      <AccordionContent className="text-muted-foreground text-base pb-5 leading-relaxed">
        {answer}
      </AccordionContent>
    </AccordionItem>
  );
}

// Interactive Hero Showcase Component
function HeroShowcase() {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      id: 0,
      label: "Scan QR",
      icon: ScanLine,
      description: "Customer scans code",
    },
    {
      id: 1,
      label: "Browse Menu",
      icon: Menu,
      description: "View digital menu",
    },
    {
      id: 2,
      label: "View Details",
      icon: Eye,
      description: "See photos & prices",
    },
  ];

  const menuItems = [
    {
      name: "Grilled Salmon",
      price: "₹450",
      category: "Main Course",
      icon: UtensilsCrossed,
      color: "from-orange-400 to-red-500",
    },
    {
      name: "Caesar Salad",
      price: "₹220",
      category: "Starters",
      icon: ChefHat,
      color: "from-green-400 to-emerald-500",
    },
    {
      name: "Cappuccino",
      price: "₹150",
      category: "Beverages",
      icon: Coffee,
      color: "from-amber-400 to-orange-500",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.4 }}
      className="mt-20 relative"
    >
      {/* Step Indicators */}
      <div className="flex justify-center gap-4 mb-8">
        {steps.map((step, idx) => (
          <button
            key={step.id}
            onClick={() => setActiveStep(idx)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 ${
              activeStep === idx
                ? "bg-[#2C5F2D] text-white shadow-lg shadow-[#2C5F2D]/30"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <step.icon className="h-4 w-4" />
            <span className="text-sm font-medium hidden sm:inline">
              {step.label}
            </span>
          </button>
        ))}
      </div>

      {/* Main Showcase Area */}
      <div className="relative bg-gradient-to-br from-muted/50 to-muted/20 rounded-3xl p-8 md:p-12 border border-border shadow-2xl overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, #2C5F2D 1px, transparent 0)`,
              backgroundSize: "32px 32px",
            }}
          />
        </div>

        <div className="relative flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-16">
          {/* Phone Mockup */}
          <div className="relative">
            <div className="w-64 h-[500px] bg-stone-950 rounded-[3rem] p-3 shadow-2xl border border-stone-800">
              <div className="w-full h-full bg-card rounded-[2.5rem] overflow-hidden relative">
                {/* Phone Notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-stone-950 rounded-b-2xl z-10" />

                {/* Screen Content */}
                <div className="pt-10 px-4 h-full bg-gradient-to-b from-muted/20 to-card">
                  <AnimatePresence mode="wait">
                    {activeStep === 0 && (
                      <motion.div
                        key="scan"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.3 }}
                        className="h-full flex flex-col items-center justify-center"
                      >
                        <div className="relative">
                          <div className="w-40 h-40 border-4 border-[#2C5F2D] rounded-2xl flex items-center justify-center">
                            <motion.div
                              animate={{ scale: [1, 1.1, 1] }}
                              transition={{
                                duration: 1.5,
                                repeat: Infinity,
                              }}
                              className="w-32 h-32 bg-gradient-to-br from-[#2C5F2D] to-[#3d7a3e] rounded-xl flex items-center justify-center"
                            >
                              <div className="grid grid-cols-3 gap-1">
                                {[...Array(9)].map((_, i) => (
                                  <div
                                    key={i}
                                    className="w-3 h-3 bg-white rounded-sm"
                                  />
                                ))}
                              </div>
                            </motion.div>
                          </div>
                          <motion.div
                            animate={{ y: [0, 100, 0] }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                            className="absolute left-0 right-0 h-1 bg-[#2C5F2D]/50 rounded-full"
                          />
                        </div>
                        <p className="mt-6 text-muted-foreground text-sm">
                          Scanning QR Code...
                        </p>
                      </motion.div>
                    )}

                    {activeStep === 1 && (
                      <motion.div
                        key="menu"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-3"
                      >
                        <div className="text-center mb-4">
                          <h4 className="font-bold text-foreground">
                            The Garden Cafe
                          </h4>
                          <p className="text-xs text-muted-foreground">Digital Menu</p>
                        </div>
                        {menuItems.map((item, idx) => {
                          const isVeg = item.name !== "Grilled Salmon"; // Mock: Salmon is non-veg, Caesar Salad & Cappuccino are veg
                          const isBeverage = item.category === "Beverages";
                          const rating = item.name === "Grilled Salmon" ? "4.7" : item.name === "Caesar Salad" ? "4.5" : "4.4";
                          const reviews = item.name === "Grilled Salmon" ? "120" : item.name === "Caesar Salad" ? "85" : "150";

                          return (
                            <motion.div
                              key={item.name}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.1 }}
                              className="bg-card rounded-2xl p-3 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-border flex gap-3 text-left relative"
                            >
                              {/* Left side: Image/Icon thumbnail */}
                              <div className="relative flex-shrink-0">
                                <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center`}>
                                  <item.icon className="h-7 w-7 text-white" />
                                </div>
                              </div>

                              {/* Right side: Details */}
                              <div className="flex-1 flex flex-col justify-between min-w-0">
                                <div>
                                  {/* Title with Veg Indicator */}
                                  <div className="flex items-center gap-1.5 mb-0.5">
                                    <div
                                      className={`w-3.5 h-3.5 border flex items-center justify-center rounded-sm ${
                                        isBeverage ? "border-blue-500" : isVeg ? "border-green-600" : "border-red-600"
                                      }`}
                                    >
                                      <div
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          isBeverage ? "bg-blue-500" : isVeg ? "bg-green-600" : "bg-red-600"
                                        }`}
                                      />
                                    </div>
                                    <p className="font-bold text-foreground text-xs truncate leading-tight">
                                      {item.name}
                                    </p>
                                  </div>

                                  {/* Price */}
                                  <p className="font-bold text-[11px] text-[#2C5F2D] mb-0.5">
                                    {item.price}
                                  </p>
                                </div>

                                {/* Bottom row: Rating and ADD button */}
                                <div className="flex justify-between items-center mt-1">
                                  {/* Rating */}
                                  <div className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400 animate-none" />
                                    <span className="font-bold text-foreground/80">{rating}</span>
                                    <span>({reviews})</span>
                                  </div>

                                  {/* Add Button Mock */}
                                  <div className="h-6 flex items-center justify-center px-2 py-0.5 rounded-lg border border-[#2C5F2D] bg-white text-[10px] font-bold text-[#2C5F2D] shadow-sm">
                                    + ADD
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </motion.div>
                    )}

                    {activeStep === 2 && (
                      <motion.div
                        key="detail"
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-4 text-left pt-2"
                      >
                        {/* Mock Image Header */}
                        <div className="w-full h-32 bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl flex items-center justify-center relative overflow-hidden shadow-sm">
                          <UtensilsCrossed className="h-12 w-12 text-white" />
                          <div className="absolute top-2.5 right-2.5 bg-white p-1 rounded-sm shadow-sm">
                            <div className="w-3.5 h-3.5 border-2 border-red-600 flex items-center justify-center">
                              <div className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            </div>
                          </div>
                        </div>

                        {/* Title & Rating */}
                        <div className="px-1">
                          <div className="flex justify-between items-start">
                            <h4 className="font-bold text-foreground text-base">
                              Grilled Salmon
                            </h4>
                            <span className="font-bold text-sm text-[#2C5F2D]">
                              ₹450
                            </span>
                          </div>
                          
                          {/* Rating & Review info */}
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span className="font-bold text-foreground/80">4.7</span>
                            <span>(120 reviews)</span>
                          </div>

                          <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                            Fresh Atlantic salmon marinated with rich herbs and grilled to perfection.
                          </p>
                        </div>

                        {/* Badges */}
                        <div className="flex gap-2 px-1">
                          <span className="px-2 py-0.5 bg-green-500/10 text-green-600 text-[10px] font-bold rounded-full">
                            Available
                          </span>
                          <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 text-[10px] font-bold rounded-full">
                            Popular
                          </span>
                        </div>

                        {/* ADD button */}
                        <Button
                          size="sm"
                          className="w-full h-9 bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer"
                        >
                          Add to Order - ₹450
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Floating Badge */}
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -right-4 top-20 bg-card rounded-xl shadow-xl p-3 border border-border"
            >
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-green-500/10 flex items-center justify-center">
                  <Check className="h-4 w-4 text-[#2C5F2D]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    No App Needed
                  </p>
                  <p className="text-[10px] text-muted-foreground">Works instantly</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Info Panel */}
          <div className="max-w-sm text-center lg:text-left">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-medium mb-4">
                  <span>Step {activeStep + 1}</span>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">
                  {steps[activeStep].label}
                </h3>
                <p className="text-muted-foreground mb-6">
                  {activeStep === 0 &&
                    "Customers simply point their camera at the QR code. No app download required."}
                  {activeStep === 1 &&
                    "Your beautiful digital menu loads instantly with all categories and items."}
                  {activeStep === 2 &&
                    "High-quality photos and detailed descriptions help customers decide."}
                </p>
                <div className="flex items-center justify-center lg:justify-start gap-2">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === activeStep
                          ? "w-8 bg-[#2C5F2D]"
                          : "w-2 bg-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
