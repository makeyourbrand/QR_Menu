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
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [quickRestaurantName, setQuickRestaurantName] = useState("");

  // ROI Calculator states
  const [orders, setOrders] = useState(1500);
  const [ticketSize, setTicketSize] = useState(350);
  const [printCost, setPrintCost] = useState(2000);

  const incrementalRevenue = Math.round(orders * ticketSize * 0.18);
  const totalSavings = incrementalRevenue + printCost;
  const annualSavings = totalSavings * 12;

  return (
    <div className="min-h-screen bg-background font-sans text-foreground overflow-hidden bg-gradient-to-b from-background via-muted/5 to-background">
      <Navbar />

      {/* Hero - Sales Funnel Hook */}
      <section className="relative pt-32 pb-24 px-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-[#2C5F2D]/5 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto max-w-6xl relative">
          <div className="text-center space-y-8">
            {/* Value Proposition Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C5F2D]/10 border border-[#2C5F2D]/20 text-[#2C5F2D] text-sm font-semibold"
            >
              <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
              <span>Start Free - Create Your Menu in 5 Minutes</span>
            </motion.div>

            {/* Direct Problem-Solution Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl md:text-7xl font-heading font-bold tracking-tight text-foreground leading-[1.1] max-w-4xl mx-auto"
            >
              The Smart QR Menu
              <br />
              <span className="relative">
                <span className="bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D] bg-clip-text text-transparent">
                  That Pays For Itself.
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
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
            >
              Increase average ticket size by <span className="text-[#2C5F2D] font-bold">18%</span> using visual food upselling, cut printing costs to zero, and free up your staff. No credit card required.
            </motion.p>

            {/* Onboarding Friction Reducer (Micro-Commitment) */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="max-w-md mx-auto bg-card p-2 rounded-2xl shadow-xl border border-border flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <UtensilsCrossed className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  placeholder="Enter Restaurant Name..."
                  value={quickRestaurantName}
                  onChange={e => setQuickRestaurantName(e.target.value)}
                  className="w-full pl-10 pr-4 h-12 text-sm text-foreground bg-transparent rounded-xl focus:outline-none focus:ring-0 border-none placeholder:text-muted-foreground/60"
                />
              </div>
              <Button
                onClick={() => {
                  if (!quickRestaurantName.trim()) {
                    toast({
                      title: "Please enter a name",
                      description: "Enter your restaurant name to generate your menu template.",
                      variant: "destructive"
                    });
                    return;
                  }
                  setLocation("/auth?mode=register&restaurant=" + encodeURIComponent(quickRestaurantName.trim()));
                }}
                className="h-12 px-6 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl font-bold transition-all shadow-md group shrink-0"
              >
                Generate My QR Menu
                <ArrowRight className="ml-1.5 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </motion.div>

            {/* Risk-Reversal Subtext */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex items-center justify-center gap-6 text-xs text-muted-foreground font-medium"
            >
              <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-green-600" /> No credit card required</span>
              <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-green-600" /> Setup in 5 minutes</span>
              <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-green-600" /> Cancel in 1-click</span>
            </motion.div>

            {/* Social Proof Avatars */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex items-center justify-center gap-2 pt-2"
            >
              <div className="flex flex-wrap items-center justify-center p-1 px-4 rounded-full bg-card border border-border text-sm shadow-sm gap-2">
                <div className="flex items-center">
                  <img
                    className="w-7 h-7 rounded-full border-2 border-white object-cover"
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=60&h=60&auto=format&fit=crop"
                    alt="Restaurateur 1"
                  />
                  <img
                    className="w-7 h-7 rounded-full border-2 border-white -translate-x-2 object-cover"
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=60&h=60&auto=format&fit=crop"
                    alt="Restaurateur 2"
                  />
                  <img
                    className="w-7 h-7 rounded-full border-2 border-white -translate-x-4 object-cover"
                    src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=60&h=60&auto=format&fit=crop"
                    alt="Restaurateur 3"
                  />
                </div>
                <div className="flex items-center gap-1 -translate-x-2 text-xs font-semibold text-muted-foreground">
                  <div className="flex text-amber-500">
                    <Star className="h-3 w-3 fill-current" />
                    <Star className="h-3 w-3 fill-current" />
                    <Star className="h-3 w-3 fill-current" />
                    <Star className="h-3 w-3 fill-current" />
                    <Star className="h-3 w-3 fill-current" />
                  </div>
                  <span>Trusted by 1,200+ Restaurateurs</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Animated Showcase */}
          <HeroShowcase />
        </div>
      </section>

      {/* Trust & Metric Bar */}
      <section className="py-16 border-y border-border bg-gradient-to-r from-muted/20 via-background to-muted/20">
        <div className="container mx-auto px-4">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-16 max-w-5xl mx-auto"
          >
            {[
              {
                icon: Smartphone,
                text: "Instant Client Loading",
                subtext: "No app downloads. Customers scan & order directly from Chrome, Safari, or Samsung browser.",
              },
              {
                icon: Zap,
                text: "Real-Time Menu Sync",
                subtext: "Out of stock items? Edit pricing or hide dishes instantly from your admin dashboard.",
              },
              {
                icon: TrendingUp,
                text: "+22% Upselling Rate",
                subtext: "Beautiful high-res food images and prompt layouts tempt clients to order appetizers and desserts.",
              },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                variants={fadeInUp}
                className="flex items-start gap-4 group"
              >
                <div className="h-12 w-12 rounded-xl bg-[#2C5F2D]/10 flex items-center justify-center shrink-0 group-hover:bg-[#2C5F2D]/20 transition-colors">
                  <item.icon className="h-6 w-6 text-[#2C5F2D]" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-base">{item.text}</h3>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{item.subtext}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Pain Points vs relief (Agitation Section) */}
      <section className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/5 to-background" />
        <div className="container mx-auto px-4 max-w-5xl relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-stone-100 text-stone-600 text-sm font-semibold mb-4">
              Why Switch?
            </span>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-stone-900 mb-4 leading-tight">
              Running a Restaurant is Hard.
              <br />
              <span className="text-muted-foreground/60">Your Menu Shouldn't Make It Harder.</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto mt-2">
              Every month, restaurants throw away thousands on printing and lose even more in uncompleted upsells. Let's look at the difference.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* The Old Way - Friction & Loss */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-card p-8 rounded-2xl border border-border shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-8">
                  <div className="h-12 w-12 rounded-xl bg-red-50 flex items-center justify-center">
                    <X className="h-6 w-6 text-red-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground">The Expensive Paper Way</h3>
                    <p className="text-sm text-muted-foreground">Outdated & high maintenance</p>
                  </div>
                </div>

                <ul className="space-y-4">
                  {[
                    "Changing menu prices requires reprinting all booklets (Cost: ₹2,000 - ₹5,000 each time).",
                    "Staff must explain that specific dishes are 'out of stock' repeatedly, upsetting diners.",
                    "Sticky, worn-out paper menus feel unhygienic and hurt your brand's reputation.",
                    "No room for high-quality food photos, reducing visual appetites and impulse purchases.",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-muted-foreground">
                      <div className="h-5 w-5 rounded-full bg-red-50 flex items-center justify-center shrink-0 mt-0.5 border border-red-100">
                        <X className="h-3 text-red-500" />
                      </div>
                      <span className="text-sm leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="border-t pt-6 mt-8 text-center text-xs font-semibold text-red-500 bg-red-50/50 rounded-xl p-3 border-red-100">
                Hidden Cost: Lose up to ₹8,000/month in print and updates
              </div>
            </motion.div>

            {/* The New Way - Value & Profit */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] p-8 rounded-2xl shadow-xl shadow-[#2C5F2D]/20 flex flex-col justify-between"
            >
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold">
                  Recommended
                </span>
              </div>
              
              <div>
                <div className="flex items-center gap-3 mb-8">
                  <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center">
                    <Check className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">The Smart QR Menu Way</h3>
                    <p className="text-sm text-white/70 font-medium">Automatic, visual & profitable</p>
                  </div>
                </div>

                <ul className="space-y-4">
                  {[
                    "Update prices instantly from your dashboard, with zero reprinting costs.",
                    "Hide sold-out items with a single tap to manage kitchen orders cleanly.",
                    "Contactless QR code is always clean, fresh, and scanned from table seats.",
                    "Upload appetizing HD pictures that boost side and dessert orders by 18% - 30%.",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-white/90">
                      <div className="h-5 w-5 rounded-full bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="h-3 text-white" />
                      </div>
                      <span className="text-sm leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-white/20 pt-6 mt-8 text-center text-xs font-bold text-amber-300 bg-white/10 rounded-xl p-3">
                Net Result: Save print budget and increase average bill sizes!
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Dynamic ROI Calculator Section (Psychological Greed/Logic Trigger) */}
      <section className="py-24 relative overflow-hidden bg-muted/10 border-y border-border">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-0 w-72 h-72 bg-[#2C5F2D]/5 rounded-full blur-3xl" />
          <div className="absolute top-1/2 right-0 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl" />
        </div>
        
        <div className="container mx-auto px-4 max-w-5xl relative">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-semibold mb-4">
              ROI Calculator
            </span>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground mb-4">
              Calculate Your Monthly Revenue Boost
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Paper menus lose money on printing budgets and missed side sales. Adjust the sliders below to see what you could save.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-8 items-stretch">
            {/* Sliders Panel */}
            <div className="md:col-span-7 bg-card p-6 md:p-8 rounded-2xl border border-border shadow-sm space-y-6 flex flex-col justify-between">
              <div className="space-y-6">
                {/* Slider 1 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm font-semibold">
                    <span className="text-foreground font-medium">Average Monthly Orders</span>
                    <span className="text-primary bg-primary/10 px-2 py-0.5 rounded text-xs">{orders} orders</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="10000"
                    step="100"
                    value={orders}
                    onChange={(e) => setOrders(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#2C5F2D]"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground/60">
                    <span>100</span>
                    <span>5,000</span>
                    <span>10,000</span>
                  </div>
                </div>

                {/* Slider 2 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm font-semibold">
                    <span className="text-foreground font-medium">Average Ticket Size (AOV)</span>
                    <span className="text-primary bg-primary/10 px-2 py-0.5 rounded text-xs">₹{ticketSize}</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="2000"
                    step="25"
                    value={ticketSize}
                    onChange={(e) => setTicketSize(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#2C5F2D]"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground/60">
                    <span>₹50</span>
                    <span>₹1,000</span>
                    <span>₹2,000</span>
                  </div>
                </div>

                {/* Slider 3 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm font-semibold">
                    <span className="text-foreground font-medium">Monthly Menu Printing Budget</span>
                    <span className="text-primary bg-primary/10 px-2 py-0.5 rounded text-xs">₹{printCost}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10000"
                    step="250"
                    value={printCost}
                    onChange={(e) => setPrintCost(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#2C5F2D]"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground/60">
                    <span>₹0</span>
                    <span>₹5,000</span>
                    <span>₹10,000</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border text-xs text-muted-foreground/80 leading-normal flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  * Upselling gain assumes a conservative 18% increase in order size due to visual item displays and self-service table convenience.
                </span>
              </div>
            </div>

            {/* Results Panel */}
            <div className="md:col-span-5 bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] text-white p-8 rounded-2xl shadow-xl flex flex-col justify-between">
              <div className="space-y-6">
                <h3 className="text-xl font-bold border-b border-white/20 pb-4">Estimated Monthly Gain</h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-white/80 text-sm">Visual Order Upsells (+18%)</span>
                    <span className="font-semibold text-lg text-white">₹{incrementalRevenue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-white/80 text-sm">Menu Printing Cost Saved</span>
                    <span className="font-semibold text-lg text-white">₹{printCost.toLocaleString("en-IN")}</span>
                  </div>
                  
                  <div className="border-t border-white/20 pt-4 mt-2">
                    <p className="text-white/70 text-xs uppercase tracking-wider font-semibold">Total Monthly Savings</p>
                    <p className="text-4xl font-black text-white mt-1">₹{totalSavings.toLocaleString("en-IN")}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 mt-8">
                <div className="bg-white/10 rounded-xl p-3 border border-white/10 text-center">
                  <span className="text-white/80 text-xs block">Estimated Annual Return</span>
                  <span className="text-xl font-bold text-amber-400">₹{annualSavings.toLocaleString("en-IN")} / year</span>
                </div>

                <Button
                  onClick={() => setLocation("/auth?mode=register")}
                  className="w-full h-12 bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl font-bold transition-all shadow-md group border-none"
                >
                  Claim My Revenue Boost
                  <ArrowRight className="ml-1.5 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - Premium Steps */}
      <section className="py-24 bg-gradient-to-b from-muted/5 to-background">
        <div className="container mx-auto px-4 max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-semibold mb-4">
              How It Works
            </span>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
              Three Simple Steps
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connection line */}
            <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-[#2C5F2D]/20 via-[#2C5F2D]/40 to-[#2C5F2D]/20" />

            {[
              {
                num: "1",
                title: "Setup Your Menu",
                desc: "Type your restaurant name, upload categories and food descriptions with HD photos.",
              },
              {
                num: "2",
                title: "Print QR Table Cards",
                desc: "Download and print our automatically formatted table codes and place them on seats.",
              },
              {
                num: "3",
                title: "Watch Sales Grow",
                desc: "Diners scan the table QR code to browse, view pictures, and submit orders instantly.",
              },
            ].map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="relative text-center group bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#2C5F2D] to-[#3d7a3e] text-white font-bold text-xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[#2C5F2D]/20 group-hover:scale-105 transition-transform">
                  {step.num}
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/5 to-background" />
        <div className="container mx-auto px-4 max-w-6xl relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-semibold mb-4">
              Simple Pricing
            </span>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground mb-4 leading-tight">
              Flexible Plans That Grow
              <br />
              <span className="text-muted-foreground/60">With Your Restaurant</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Start free today, upgrade when you need to unlock table orders and WhatsApp alerts.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {/* Starter */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="bg-card p-6 md:p-8 rounded-2xl border border-border shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-xl bg-[#2C5F2D]/10 flex items-center justify-center">
                    <Zap className="h-5 w-5 text-[#2C5F2D]" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">Starter</h3>
                </div>
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-foreground">₹199</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                  <p className="text-xs text-[#2C5F2D] font-bold mt-1 uppercase tracking-wider">First month FREE</p>
                </div>
                <ul className="space-y-3 mb-8">
                  {[
                    "1 QR Code Menu",
                    "Unlimited dishes & pricing",
                    "HD food picture uploads",
                    "Availability toggles",
                  ].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Check className="h-4 w-4 text-[#2C5F2D] shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=register">
                <Button className="w-full h-11 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl font-semibold transition-all duration-300">
                  Get Started Free
                </Button>
              </Link>
            </motion.div>

            {/* Growth - Highlighted */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] p-6 md:p-8 rounded-2xl shadow-xl shadow-[#2C5F2D]/20 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
            >
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold">
                  Most Popular
                </span>
              </div>
              
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <Star className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Growth</h3>
                </div>
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white">₹499</span>
                    <span className="text-white/70">/month</span>
                  </div>
                  <p className="text-xs text-amber-300 font-bold mt-1 uppercase tracking-wider">Everything in Starter +</p>
                </div>
                <ul className="space-y-3 mb-8">
                  {[
                    "Table-wise Ordering QRs",
                    "Real-Time Kitchen Notifications",
                    "Counter Bill Generator & Print",
                    "Customer WhatsApp Alerts",
                  ].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-white/90 text-sm">
                      <Check className="h-4 w-4 text-white shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=register">
                <Button className="w-full h-11 bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl transition-all duration-300 font-bold">
                  Start Growth Trial
                </Button>
              </Link>
            </motion.div>

            {/* Scale */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="relative bg-card p-6 md:p-8 rounded-2xl border border-border shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 text-xs font-semibold">
                  Coming Soon
                </span>
              </div>
              
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-purple-400" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">Scale</h3>
                </div>
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-foreground">Custom</span>
                  </div>
                  <p className="text-xs text-muted-foreground font-bold mt-1 uppercase tracking-wider">Everything in Growth +</p>
                </div>
                <ul className="space-y-3 mb-8">
                  {[
                    "Custom Domain White-labeling",
                    "Advanced sales analytics",
                    "Priority 24/7 account support",
                    "Multiple restaurant locations",
                  ].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Check className="h-4 w-4 text-purple-400 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button variant="outline" className="w-full h-11 border-2 border-border hover:bg-muted rounded-xl transition-all duration-300" disabled>
                Scale Plan Setup
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Pricing CTA - Risk-Reversal */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#2C5F2D] via-[#234a24] to-[#1a3a1b]" />
        <div className="absolute inset-0 opacity-10">
          <div
            className="absolute top-0 left-0 w-full h-full"
            style={{
              backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%),
                             radial-gradient(circle at 80% 50%, rgba(255,255,255,0.1) 0%, transparent 50%)`,
            }}
          />
        </div>

        <div className="container mx-auto px-4 text-center max-w-3xl relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/20 text-white text-sm font-semibold mb-6">
              100% Risk-Free Trial
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-white mb-4">
              Unlock Your Restaurant's Potential Today
            </h2>
            <p className="text-lg text-white/80 mb-10 leading-relaxed">
              Sign up in less than a minute. Create your menu template, download your table QRs, and see the difference immediately. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth?mode=register">
                <Button
                  size="lg"
                  className="h-14 px-10 text-lg bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 group border-none font-bold"
                >
                  Create Free Account
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/demo">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 px-10 text-lg text-white border-2 border-white/30 hover:bg-white/10 rounded-xl transition-all duration-300 font-semibold"
                >
                  See Interactive Demo
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ - Premium */}
      <section className="py-24">
        <div className="container mx-auto px-4 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-muted text-muted-foreground text-sm font-medium mb-4">
              FAQ
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-foreground">
              Got Questions?
            </h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <Accordion type="single" collapsible className="w-full space-y-4">
              <FAQItem
                question="Do customers need an app?"
                answer="No. They simply scan with their camera and view the menu in their browser. Works on any smartphone."
              />
              <FAQItem
                question="Can I edit my menu anytime?"
                answer="Yes. Changes appear instantly on all devices. Update prices, add items, or hide sold-out dishes in seconds."
              />
              <FAQItem
                question="Does it work on all phones?"
                answer="Yes, any smartphone with a camera and browser. No special apps or downloads required."
              />
              <FAQItem
                question="How long does setup take?"
                answer="Most restaurants are live in under 15 minutes. Our intuitive interface makes it easy to get started."
              />
            </Accordion>
          </motion.div>
        </div>
      </section>

      {/* Final CTA - Premium */}
      <section className="py-20 border-t border-border bg-gradient-to-b from-background to-muted/10">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-6">
              Ready to go digital?
            </h2>
            <Link href="/auth?mode=register">
              <Button
                size="lg"
                className="h-14 px-10 text-lg bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl shadow-lg shadow-[#2C5F2D]/25 transition-all duration-300 hover:shadow-xl hover:shadow-[#2C5F2D]/30 hover:-translate-y-0.5 group"
              >
                Create Your Menu
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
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
                        {menuItems.map((item, idx) => (
                          <motion.div
                            key={item.name}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="bg-card rounded-xl p-3 shadow-sm border border-border flex items-center gap-3"
                          >
                            <div
                              className={`w-10 h-10 rounded-lg bg-gradient-to-br ${item.color} flex items-center justify-center`}
                            >
                              <item.icon className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-foreground text-sm">
                                {item.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.category}
                              </p>
                            </div>
                            <span className="font-bold text-[#2C5F2D] text-sm">
                              {item.price}
                            </span>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}

                    {activeStep === 2 && (
                      <motion.div
                        key="detail"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-4"
                      >
                        <div className="w-full h-32 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center">
                          <UtensilsCrossed className="h-12 w-12 text-white" />
                        </div>
                        <div>
                          <div className="flex justify-between items-start">
                            <h4 className="font-bold text-foreground">
                              Grilled Salmon
                            </h4>
                            <span className="font-bold text-[#2C5F2D]">
                              ₹450
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Fresh Atlantic salmon with herbs
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span className="px-2 py-1 bg-green-500/10 text-green-400 text-xs rounded-full">
                            Available
                          </span>
                          <span className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded-full">
                            Popular
                          </span>
                        </div>
                        <Button
                          size="sm"
                          className="w-full bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-lg"
                        >
                          Add to Order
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
