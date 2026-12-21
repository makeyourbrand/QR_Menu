import { Navbar } from "@/components/layout";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Mail,
  Phone,
  Sparkles,
  ArrowRight,
  Clock,
  MessageSquare,
  Headphones,
  Send,
  QrCode,
  DollarSign,
  Wrench,
  Heart,
  CheckCircle2,
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useScrollTop } from "@/hooks/use-scroll-top";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
};

export default function ContactPage() {
  useScrollTop();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    business: "",
    inquiryType: "general",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    // Simulate form submission with mailto fallback
    const subject = encodeURIComponent(
      `[${formData.inquiryType.toUpperCase()}] Inquiry from ${formData.name}`
    );
    const body = encodeURIComponent(
      `Name: ${formData.name}\nEmail: ${formData.email}\nBusiness: ${formData.business}\nType: ${formData.inquiryType}\n\nMessage:\n${formData.message}`
    );
    window.open(`mailto:contact@makeabrand.in?subject=${subject}&body=${body}`);

    setTimeout(() => {
      setIsSubmitting(false);
      toast({
        title: "Opening email client",
        description:
          "Your message details have been pre-filled. Just hit send!",
      });
    }, 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background font-sans text-foreground flex flex-col overflow-hidden">
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        {/* Background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-40 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute top-80 right-1/4 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 relative">
          {/* Hero Header */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6"
            >
              <Sparkles className="h-4 w-4" />
              <span>Get in Touch</span>
            </motion.div>

            <h1 className="text-4xl md:text-6xl font-heading font-bold text-foreground mb-6 leading-tight">
              Contact{" "}
              <span className="bg-gradient-to-r from-primary via-primary to-primary bg-clip-text text-transparent">
                Makeabrand
              </span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Whether you're looking to modernize your restaurant operations,
              need help with your account, or want to explore how Makeabrand
              fits your business—we're here to assist.
            </p>
          </motion.div>

          {/* Contact Cards Grid */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-5xl mx-auto mb-20"
          >
            <div className="grid md:grid-cols-3 gap-6">
              {/* Talk to Us */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0 }}
                className="group bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-primary flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                  <MessageSquare className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2 font-heading">
                  Talk to Us
                </h3>
                <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
                  Have questions about features, pricing, or setup? Our team is
                  ready to help you get started.
                </p>
                <div className="space-y-3">
                  <a
                    href="mailto:contact@makeabrand.in"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Mail className="h-4 w-4 text-primary" />
                    contact@makeabrand.in
                  </a>
                  <a
                    href="tel:+917029715392"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Phone className="h-4 w-4 text-primary" />
                    +91 7029715392
                  </a>
                </div>
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground/80 font-medium uppercase tracking-wider mb-1">
                    Sales & Demo
                  </p>
                  <a
                    href="tel:+917797539916"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Phone className="h-4 w-4 text-primary" />
                    +91 7797539916
                  </a>
                </div>
              </motion.div>

              {/* Customer Support */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="group bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                  <Headphones className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2 font-heading">
                  Customer Support
                </h3>
                <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
                  Already using Makeabrand and need assistance? We provide
                  dedicated support to ensure smooth operations.
                </p>
                <div className="space-y-3">
                  <a
                    href="mailto:contact@makeabrand.in"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-600 transition-colors"
                  >
                    <Mail className="h-4 w-4 text-blue-600" />
                    contact@makeabrand.in
                  </a>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <span>
                      Response within{" "}
                      <strong className="text-foreground">24 hours</strong>{" "}
                      <span className="text-muted-foreground/80">(often faster)</span>
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Start Free Trial */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="group bg-gradient-to-br from-primary to-primary rounded-2xl p-6 text-white shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden"
              >
                <div className="absolute inset-0 opacity-10">
                  <div
                    className="absolute top-0 left-0 w-full h-full"
                    style={{
                      backgroundImage: `radial-gradient(circle at 80% 20%, rgba(255,255,255,0.2) 0%, transparent 50%)`,
                    }}
                  />
                </div>
                <div className="relative">
                  <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                    <Sparkles className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 font-heading">
                    Start Your Digital Upgrade
                  </h3>
                  <p className="text-white/80 text-sm mb-6 leading-relaxed">
                    Ready to streamline your restaurant operations? Get started
                    for free right away—no credit card required.
                  </p>
                  <Link href="/auth?mode=register">
                    <Button
                      size="lg"
                      className="w-full h-12 bg-card text-primary hover:bg-muted rounded-xl shadow-lg transition-all duration-300 group/btn"
                    >
                      Start Free Trial
                      <ArrowRight className="ml-2 h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Contact Form Section */}
          <motion.div
            {...fadeInUp}
            transition={{ duration: 0.6 }}
            className="max-w-5xl mx-auto mb-20"
          >
            <div className="grid lg:grid-cols-5 gap-8">
              {/* Left Side - Why Reach Out */}
              <div className="lg:col-span-2">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6 }}
                >
                  <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-6">
                    Why Reach Out?
                  </h2>
                  <div className="space-y-4">
                    {[
                      {
                        icon: QrCode,
                        text: "Get clarity on how QR ordering fits your setup",
                      },
                      {
                        icon: DollarSign,
                        text: "Understand pricing and cost advantages",
                      },
                      {
                        icon: Wrench,
                        text: "Resolve technical or account issues",
                      },
                      {
                        icon: Heart,
                        text: "Explore how to improve your customer experience",
                      },
                    ].map((item, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: i * 0.1 }}
                        className="flex items-start gap-3 group"
                      >
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary/20 transition-colors">
                          <item.icon className="h-4 w-4 text-primary" />
                        </div>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                          {item.text}
                        </p>
                      </motion.div>
                    ))}
                  </div>

                  {/* Commitment Box */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="mt-8 p-5 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/15"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      <h4 className="font-bold text-foreground text-sm">
                        Our Commitment
                      </h4>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      We focus on simplicity, affordability, and reliability.
                      Every message matters to us, and we aim to provide clear,
                      actionable support—without delays or unnecessary
                      complexity.
                    </p>
                  </motion.div>
                </motion.div>
              </div>

              {/* Right Side - Contact Form */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-3"
              >
                <div className="bg-card rounded-2xl p-6 md:p-8 border border-border shadow-lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Send className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground font-heading">
                        Send us a Message
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        We'll get back to you shortly
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label
                          htmlFor="name"
                          className="text-sm font-medium text-foreground/80"
                        >
                          Name <span className="text-red-400">*</span>
                        </Label>
                        <Input
                          id="name"
                          placeholder="Your full name"
                          value={formData.name}
                          onChange={(e) =>
                            setFormData({ ...formData, name: e.target.value })
                          }
                          className="h-11 bg-muted/50 border-border focus:border-primary focus:ring-primary/20 rounded-lg text-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="email"
                          className="text-sm font-medium text-foreground/80"
                        >
                          Email <span className="text-red-400">*</span>
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@restaurant.com"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="h-11 bg-muted/50 border-border focus:border-primary focus:ring-primary/20 rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="business"
                        className="text-sm font-medium text-foreground/80"
                      >
                        Business / Restaurant Name
                      </Label>
                      <Input
                        id="business"
                        placeholder="Your restaurant or business name"
                        value={formData.business}
                        onChange={(e) =>
                          setFormData({ ...formData, business: e.target.value })
                        }
                        className="h-11 bg-muted/50 border-border focus:border-primary focus:ring-primary/20 rounded-lg text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="inquiryType"
                        className="text-sm font-medium text-foreground/80"
                      >
                        Type of Inquiry
                      </Label>
                      <select
                        id="inquiryType"
                        value={formData.inquiryType}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            inquiryType: e.target.value,
                          })
                        }
                        className="flex h-11 w-full rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                      >
                        <option value="general">General Inquiry</option>
                        <option value="sales">Sales & Demo</option>
                        <option value="support">Technical Support</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="message"
                        className="text-sm font-medium text-foreground/80"
                      >
                        Message <span className="text-red-400">*</span>
                      </Label>
                      <textarea
                        id="message"
                        rows={4}
                        placeholder="How can we help you?"
                        value={formData.message}
                        onChange={(e) =>
                          setFormData({ ...formData, message: e.target.value })
                        }
                        className="flex w-full rounded-lg border border-border bg-muted/50 px-3 py-3 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none transition-colors"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-12 bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl shadow-lg shadow-primary/20 text-base font-semibold transition-all duration-300 group"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                          Send Message
                        </>
                      )}
                    </Button>
                  </form>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
