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
} from "lucide-react";
import { Link } from "wouter";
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
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-stone-50/50 to-white font-sans text-stone-800 overflow-hidden">
      <Navbar />

      {/* Hero - Premium & Elegant */}
      <section className="relative pt-32 pb-24 px-4">
        {/* Subtle background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-[#2C5F2D]/5 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto max-w-6xl relative">
          <div className="text-center space-y-8">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C5F2D]/10 border border-[#2C5F2D]/20 text-[#2C5F2D] text-sm font-medium"
            >
              <Sparkles className="h-4 w-4" />
              <span>Trusted by 500+ restaurants</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-5xl md:text-7xl font-heading font-bold tracking-tight text-stone-900 leading-[1.1]"
            >
              Digital Menus
              <br />
              <span className="relative">
                <span className="bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D] bg-clip-text text-transparent">
                  Made Simple.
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
              className="text-xl md:text-2xl text-stone-500 max-w-2xl mx-auto leading-relaxed"
            >
              Create stunning QR code menus for your restaurant in minutes.
              <span className="text-stone-700 font-medium">
                {" "}
                Update anytime, no printing required.
              </span>
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
            >
              <Link href="/auth?mode=register">
                <Button
                  size="lg"
                  className="h-14 px-10 text-lg bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl shadow-lg shadow-[#2C5F2D]/25 transition-all duration-300 hover:shadow-xl hover:shadow-[#2C5F2D]/30 hover:-translate-y-0.5 group"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/demo">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 px-10 text-lg text-stone-700 border-2 border-stone-200 hover:border-stone-300 hover:bg-stone-50 rounded-xl transition-all duration-300"
                >
                  View Live Demo
                </Button>
              </Link>
            </motion.div>

            {/* Social Proof */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex items-center justify-center gap-2 pt-4"
            >
              <div className="flex flex-wrap items-center justify-center p-1 rounded-full bg-white border border-gray-300 text-sm">
                <div className="flex items-center">
                  <img
                    className="w-7.5 rounded-full border-3 border-white"
                    src="https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=50"
                    alt="userImage1"
                  />
                  <img
                    className="w-7.5 rounded-full border-3 border-white -translate-x-2"
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=50"
                    alt="userImage2"
                  />
                  <img
                    className="w-7.5 rounded-full border-3 border-white -translate-x-4"
                    src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=50&h=50&auto=format&fit=crop"
                    alt="userImage3"
                  />
                </div>
                <p className="-translate-x-2">Trusted by 10,00+ restaurents</p>
              </div>
            </motion.div>
          </div>

          {/* Animated Showcase */}
          <HeroShowcase />
        </div>
      </section>

      {/* Trust Bar - Premium */}
      <section className="py-16 border-y border-stone-100 bg-gradient-to-r from-stone-50/50 via-white to-stone-50/50">
        <div className="container mx-auto px-4">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="flex flex-wrap justify-center gap-8 md:gap-16"
          >
            {[
              {
                icon: Smartphone,
                text: "Works on any device",
                subtext: "No app needed",
              },
              { icon: Zap, text: "Instant updates", subtext: "Real-time sync" },
              {
                icon: Shield,
                text: "Secure & reliable",
                subtext: "99.9% uptime",
              },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                variants={fadeInUp}
                className="flex items-center gap-4 group"
              >
                <div className="h-12 w-12 rounded-xl bg-[#2C5F2D]/10 flex items-center justify-center group-hover:bg-[#2C5F2D]/20 transition-colors">
                  <item.icon className="h-6 w-6 text-[#2C5F2D]" />
                </div>
                <div>
                  <p className="font-semibold text-stone-900">{item.text}</p>
                  <p className="text-sm text-stone-500">{item.subtext}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Comparison Section - Premium Cards */}
      <section className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-stone-50/30 to-white" />
        <div className="container mx-auto px-4 max-w-5xl relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-stone-100 text-stone-600 text-sm font-medium mb-4">
              Why Switch?
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-stone-900 mb-4">
              Managing Menus
              <br />
              <span className="text-stone-400">Shouldn't Be This Hard</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* The Old Way */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-white p-8 rounded-2xl border border-stone-200 shadow-lg hover:shadow-xl transition-shadow"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="h-12 w-12 rounded-xl bg-red-50 flex items-center justify-center">
                  <X className="h-6 w-6 text-red-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-stone-900">
                    The Old Way
                  </h3>
                  <p className="text-sm text-stone-500">Outdated & expensive</p>
                </div>
              </div>

              <ul className="space-y-4">
                {[
                  "Reprinting menus for every price change",
                  "Staff explaining sold-out items repeatedly",
                  "Worn-out, sticky menus customers avoid",
                  "Low-quality photos that don't sell",
                ].map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-stone-600"
                  >
                    <div className="h-6 w-6 rounded-full bg-red-50 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="h-3.5 w-3.5 text-red-400" />
                    </div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* The New Way */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] p-8 rounded-2xl shadow-xl shadow-[#2C5F2D]/20"
            >
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium">
                  Recommended
                </span>
              </div>
              <div className="flex items-center gap-3 mb-8">
                <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <Check className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">With QR Menu</h3>
                  <p className="text-sm text-white/70">Modern & efficient</p>
                </div>
              </div>

              <ul className="space-y-4">
                {[
                  "Update prices instantly, no reprinting",
                  "Hide sold-out items with one click",
                  "Contactless, always clean and hygienic",
                  "Beautiful photos that increase orders",
                ].map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-white/90"
                  >
                    <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3.5 w-3.5 text-white" />
                    </div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works - Premium Steps */}
      <section className="py-24 bg-gradient-to-b from-stone-50 to-white">
        <div className="container mx-auto px-4 max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-medium mb-4">
              How It Works
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-stone-900">
              Three Simple Steps
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connection line */}
            <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-[#2C5F2D]/20 via-[#2C5F2D]/40 to-[#2C5F2D]/20" />

            {[
              {
                num: "1",
                title: "Add your items",
                desc: "Upload photos, descriptions, and prices in minutes.",
              },
              {
                num: "2",
                title: "Print your QR",
                desc: "Download and place on your tables or storefront.",
              },
              {
                num: "3",
                title: "Customers scan",
                desc: "No app download required. Works instantly.",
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
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-stone-50/30 to-white" />
        <div className="container mx-auto px-4 max-w-6xl relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-medium mb-4">
              Simple Pricing
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-stone-900 mb-4">
              Plans That Grow
              <br />
              <span className="text-stone-400">With Your Business</span>
            </h2>
            <p className="text-lg text-stone-500 max-w-xl mx-auto">
              Start free, upgrade when you're ready. No hidden fees.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {/* Starter */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-xl bg-[#2C5F2D]/10 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-[#2C5F2D]" />
                </div>
                <h3 className="text-xl font-bold text-stone-900">Starter</h3>
              </div>
              <div className="mb-6">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-stone-900">₹199</span>
                  <span className="text-stone-500">/month</span>
                </div>
                <p className="text-sm text-[#2C5F2D] font-medium mt-1">First month FREE</p>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  "1 QR Code Menu",
                  "Unlimited menu items",
                  "Food photo uploads",
                  "Availability toggles",
                ].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-stone-600 text-sm">
                    <Check className="h-4 w-4 text-[#2C5F2D] shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link href="/auth?mode=register">
                <Button className="w-full h-11 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl transition-all duration-300">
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
              className="relative bg-gradient-to-br from-[#2C5F2D] to-[#1f4420] p-6 md:p-8 rounded-2xl shadow-xl shadow-[#2C5F2D]/20 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium">
                  Most Popular
                </span>
              </div>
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
                <p className="text-sm text-white/80 font-medium mt-1">Everything in Starter +</p>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  "Order Management",
                  "Real-time Notifications",
                  "Table-wise Ordering",
                  "WhatsApp Alerts",
                ].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-white/90 text-sm">
                    <Check className="h-4 w-4 text-white shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link href="/auth?mode=register">
                <Button className="w-full h-11 bg-white text-[#2C5F2D] hover:bg-stone-100 rounded-xl transition-all duration-300 font-semibold">
                  Get Started
                </Button>
              </Link>
            </motion.div>

            {/* Scale */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="relative bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-600 text-xs font-medium">
                  Coming Soon
                </span>
              </div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="text-xl font-bold text-stone-900">Scale</h3>
              </div>
              <div className="mb-6">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-stone-900">Custom</span>
                </div>
                <p className="text-sm text-stone-500 font-medium mt-1">Everything in Growth +</p>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  "Custom Themes",
                  "Analytics Dashboard",
                  "Priority Support",
                  "Dedicated Manager",
                ].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-stone-600 text-sm">
                    <Check className="h-4 w-4 text-purple-500 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="w-full h-11 border-2 border-stone-200 hover:border-stone-300 hover:bg-stone-50 rounded-xl transition-all duration-300" disabled>
                Coming Soon
              </Button>
            </motion.div>
          </div>

          {/* View Full Pricing Link */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-center mt-10"
          >
            <Link href="/pricing">
              <Button
                variant="ghost"
                className="text-[#2C5F2D] hover:text-[#234a24] hover:bg-[#2C5F2D]/5 text-base font-medium group"
              >
                View full pricing details
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Pricing CTA - Premium */}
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
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/20 text-white text-sm font-medium mb-6">
              Limited Time Offer
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-white mb-4">
              Start for Free Today
            </h2>
            <p className="text-xl text-white/80 mb-10">
              Get your first QR menu free for 30 days. No credit card required.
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
            <span className="inline-block px-4 py-1.5 rounded-full bg-stone-100 text-stone-600 text-sm font-medium mb-4">
              FAQ
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-stone-900">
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
      <section className="py-20 border-t border-stone-100 bg-gradient-to-b from-white to-stone-50">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-stone-900 mb-6">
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
      className="border border-stone-200 bg-white rounded-xl px-6 shadow-sm hover:shadow-md transition-shadow"
    >
      <AccordionTrigger className="text-lg font-semibold text-stone-900 hover:text-[#2C5F2D] text-left py-5">
        {question}
      </AccordionTrigger>
      <AccordionContent className="text-stone-600 text-base pb-5 leading-relaxed">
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
                : "bg-stone-100 text-stone-600 hover:bg-stone-200"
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
      <div className="relative bg-gradient-to-br from-stone-100 to-stone-50 rounded-3xl p-8 md:p-12 border border-stone-200 shadow-2xl shadow-stone-900/10 overflow-hidden">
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
            <div className="w-64 h-[500px] bg-stone-900 rounded-[3rem] p-3 shadow-2xl">
              <div className="w-full h-full bg-white rounded-[2.5rem] overflow-hidden relative">
                {/* Phone Notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-stone-900 rounded-b-2xl z-10" />

                {/* Screen Content */}
                <div className="pt-10 px-4 h-full bg-gradient-to-b from-stone-50 to-white">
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
                        <p className="mt-6 text-stone-500 text-sm">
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
                          <h4 className="font-bold text-stone-900">
                            The Garden Cafe
                          </h4>
                          <p className="text-xs text-stone-500">Digital Menu</p>
                        </div>
                        {menuItems.map((item, idx) => (
                          <motion.div
                            key={item.name}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="bg-white rounded-xl p-3 shadow-sm border border-stone-100 flex items-center gap-3"
                          >
                            <div
                              className={`w-10 h-10 rounded-lg bg-gradient-to-br ${item.color} flex items-center justify-center`}
                            >
                              <item.icon className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-stone-900 text-sm">
                                {item.name}
                              </p>
                              <p className="text-xs text-stone-500">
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
                            <h4 className="font-bold text-stone-900">
                              Grilled Salmon
                            </h4>
                            <span className="font-bold text-[#2C5F2D]">
                              ₹450
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 mt-1">
                            Fresh Atlantic salmon with herbs
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                            Available
                          </span>
                          <span className="px-2 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">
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
              className="absolute -right-4 top-20 bg-white rounded-xl shadow-xl p-3 border border-stone-100"
            >
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <Check className="h-4 w-4 text-[#2C5F2D]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-900">
                    No App Needed
                  </p>
                  <p className="text-[10px] text-stone-500">Works instantly</p>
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
                <h3 className="text-2xl font-bold text-stone-900 mb-2">
                  {steps[activeStep].label}
                </h3>
                <p className="text-stone-500 mb-6">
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
                          : "w-2 bg-stone-300"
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
