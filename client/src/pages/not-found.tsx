import { Link } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Search, RefreshCw } from "lucide-react";
import { useScrollTop } from "@/hooks/use-scroll-top";

export default function NotFoundPage() {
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
      </div>

      <div className="relative max-w-2xl mx-auto text-center">
        {/* Animated 404 */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 15 }}
          className="mb-8"
        >
          <div className="relative inline-block">
            {/* Floating elements around 404 */}
            <motion.div
              animate={{ y: [-10, 10, -10], rotate: [0, 10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-8 -left-8 w-16 h-16 bg-[#2C5F2D]/10 rounded-2xl flex items-center justify-center"
            >
              <Search className="w-8 h-8 text-[#2C5F2D]/50" />
            </motion.div>
            <motion.div
              animate={{ y: [10, -10, 10], rotate: [0, -10, 0] }}
              transition={{
                duration: 3.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -bottom-6 -right-6 w-14 h-14 bg-amber-500/10 rounded-xl flex items-center justify-center"
            >
              <RefreshCw className="w-6 h-6 text-amber-500/50" />
            </motion.div>

            {/* Main 404 text */}
            <h1 className="text-[150px] md:text-[200px] font-heading font-bold leading-none">
              <motion.span
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="inline-block text-[#2C5F2D]"
              >
                4
              </motion.span>
              <motion.span
                initial={{ y: 50, opacity: 0, scale: 0.5 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="inline-block"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="w-24 h-24 md:w-32 md:h-32 rounded-full border-8 border-dashed border-stone-300 inline-flex items-center justify-center"
                >
                  <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-[#2C5F2D] to-[#3d7a3e]" />
                </motion.div>
              </motion.span>
              <motion.span
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="inline-block text-[#2C5F2D]"
              >
                4
              </motion.span>
            </h1>
          </div>
        </motion.div>

        {/* Message */}
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-2xl md:text-3xl font-heading font-bold text-stone-900 mb-4">
            Oops! Page Not Found
          </h2>
          <p className="text-stone-500 text-lg mb-8 max-w-md mx-auto">
            The page you're looking for seems to have wandered off. Let's get
            you back on track.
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

        {/* Helpful Links */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-16 pt-8 border-t border-stone-200"
        >
          <p className="text-stone-400 text-sm mb-4">
            Or try these helpful links:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {[
              { href: "/pricing", label: "Pricing" },
              { href: "/about", label: "About Us" },
              { href: "/menu/demo", label: "View Demo" },
              { href: "/auth", label: "Sign In" },
            ].map((link) => (
              <Link key={link.href} href={link.href}>
                <span className="text-[#2C5F2D] hover:text-[#234a24] font-medium text-sm hover:underline cursor-pointer transition-colors">
                  {link.label}
                </span>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
