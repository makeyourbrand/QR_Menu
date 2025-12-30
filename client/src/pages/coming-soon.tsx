import { Link } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Rocket, Bell, Sparkles } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";
import { assets } from "@/assets/assets";

export default function ComingSoonPage() {
  useScrollTop();

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-stone-50 flex items-center justify-center px-4 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#2C5F2D]/5 rounded-full blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl"
        />

        {/* Floating particles */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 100 }}
            animate={{
              opacity: [0.3, 0.6, 0.3],
              y: [-20, -100, -20],
              x: [0, i % 2 === 0 ? 20 : -20, 0],
            }}
            transition={{
              duration: 4 + i,
              repeat: Infinity,
              delay: i * 0.5,
              ease: "easeInOut",
            }}
            className="absolute w-2 h-2 bg-[#2C5F2D]/20 rounded-full"
            style={{
              left: `${15 + i * 15}%`,
              top: `${60 + (i % 3) * 10}%`,
            }}
          />
        ))}
      </div>

      <div className="relative max-w-2xl mx-auto text-center">
        {/* Logo */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <Link href="/">
            <img
              src={assets.logo}
              alt="Logo"
              className="h-16 mx-auto cursor-pointer"
            />
          </Link>
        </motion.div>

        {/* Animated Icon */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 15 }}
          className="mb-8"
        >
          <div className="relative inline-block">
            {/* Orbiting elements */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0"
            >
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-3 h-3 bg-amber-400 rounded-full" />
              <div className="absolute top-1/2 -right-4 -translate-y-1/2 w-2 h-2 bg-[#2C5F2D] rounded-full" />
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-rose-400 rounded-full" />
              <div className="absolute top-1/2 -left-4 -translate-y-1/2 w-2 h-2 bg-blue-400 rounded-full" />
            </motion.div>

            {/* Main icon container */}
            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="w-32 h-32 bg-gradient-to-br from-[#2C5F2D] to-[#3d7a3e] rounded-3xl flex items-center justify-center shadow-2xl shadow-[#2C5F2D]/30"
            >
              <Rocket className="w-16 h-16 text-white" />
            </motion.div>

            {/* Sparkle effects */}
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -top-2 -right-2"
            >
              <Sparkles className="w-6 h-6 text-amber-400" />
            </motion.div>
          </div>
        </motion.div>

        {/* Message */}
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#2C5F2D]/10 text-[#2C5F2D] text-sm font-medium mb-6">
            Coming Soon
          </span>
          <h1 className="text-4xl md:text-5xl font-heading font-bold text-stone-900 mb-4">
            Something Amazing is
            <br />
            <span className="bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D] bg-clip-text text-transparent">
              On Its Way
            </span>
          </h1>
          <p className="text-stone-500 text-lg mb-8 max-w-md mx-auto">
            We're working hard to bring you something special. Stay tuned for
            updates!
          </p>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link href="/">
            <Button
              size="lg"
              className="h-14 px-8 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl shadow-lg shadow-[#2C5F2D]/20 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 group"
            >
              <Home className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              Back to Home
            </Button>
          </Link>
          <Button
            variant="outline"
            size="lg"
            onClick={() => window.history.back()}
            className="h-14 px-8 rounded-xl border-stone-200 hover:bg-stone-50 transition-all duration-300 group"
          >
            <ArrowLeft className="mr-2 h-5 w-5 group-hover:-translate-x-1 transition-transform" />
            Go Back
          </Button>
        </motion.div>

        {/* Footer note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-16 pt-8 border-t border-stone-200"
        >
          <p className="text-stone-400 text-sm flex items-center justify-center gap-2">
            <Bell className="w-4 h-4" />
            We'll notify you when this page is ready
          </p>
        </motion.div>
      </div>
    </div>
  );
}
