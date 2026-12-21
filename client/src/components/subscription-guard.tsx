import { useState } from "react";
import { useSubscription } from "@/hooks/use-subscription";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  Lock,
  CreditCard,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import * as api from "@/lib/api";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const STARTER_PLAN_MONTHLY_PRICE = 199;
const GROWTH_PLAN_MONTHLY_PRICE = 499;
const YEARLY_DISCOUNT_PERCENT = 20;
const STARTER_PLAN_YEARLY_PRICE = Math.round(
  STARTER_PLAN_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)
);
const GROWTH_PLAN_YEARLY_PRICE = Math.round(
  GROWTH_PLAN_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)
);

const isLeapYear = (year: number): boolean => {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
};

const getDaysInYear = (): number => {
  const currentYear = new Date().getFullYear();
  return isLeapYear(currentYear) ? 366 : 365;
};

type BillingCycle = "monthly" | "yearly";

interface SubscriptionGuardProps {
  children: React.ReactNode;
}

export function SubscriptionGuard({ children }: SubscriptionGuardProps) {
  const { isExpired, isLoading, restaurant } = useSubscription();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);
  const [starterBilling, setStarterBilling] = useState<BillingCycle>("monthly");
  const [growthBilling, setGrowthBilling] = useState<BillingCycle>("monthly");

  // Show loading state while checking subscription
  if (isLoading || !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async (planType: "basic" | "standard", billing: BillingCycle) => {
    setIsProcessing(true);
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      toast({
        title: "Error",
        description: "Failed to load payment gateway. Please try again.",
        variant: "destructive",
      });
      setIsProcessing(false);
      return;
    }

    const isYearly = billing === "yearly";
    const isGrowth = planType === "standard";
    const amount = isGrowth
      ? isYearly ? GROWTH_PLAN_YEARLY_PRICE : GROWTH_PLAN_MONTHLY_PRICE
      : isYearly ? STARTER_PLAN_YEARLY_PRICE : STARTER_PLAN_MONTHLY_PRICE;
    const planName = isGrowth ? "Growth" : "Starter";
    const description = `${planName} Plan - ${isYearly ? "Yearly" : "Monthly"} Subscription${isYearly ? " (20% off)" : ""}`;

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: amount * 100,
      currency: "INR",
      name: "Digital Menu",
      description,
      handler: function (response: any) {
        const startDate = new Date();
        const endDate = new Date();

        if (isYearly) {
          const daysToAdd = getDaysInYear();
          endDate.setDate(endDate.getDate() + daysToAdd);
        } else {
          endDate.setMonth(endDate.getMonth() + 1);
        }

        api
          .updateRestaurant(restaurant.id, {
            plan_type: planType,
            plan_start_date: startDate.toISOString(),
            plan_end_date: endDate.toISOString(),
            razorpay_payment_id: response.razorpay_payment_id,
            last_payment_amount: amount,
          })
          .then(() => {
            queryClient.invalidateQueries({ queryKey: ["restaurants"] });
            toast({
              title: "Payment Successful!",
              description: `Your ${planName} plan has been activated for ${isYearly ? "1 year" : "1 month"}.`,
            });
          })
          .catch((error: any) => {
            toast({
              title: "Error",
              description: error.message || "Failed to update subscription",
              variant: "destructive",
            });
          });

        setIsProcessing(false);
      },
      prefill: {
        email: user?.email || "",
        name: user?.user_metadata?.owner_name || "",
      },
      theme: { color: isGrowth ? "#9333ea" : "#2C5F2D" },
      modal: { ondismiss: () => setIsProcessing(false) },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  // Show plan selection if expired
  if (isExpired) {
    const previousPlan = restaurant.plan_type === "pro" ? "Ultra Pro" : restaurant.plan_type === "standard" ? "Growth" : "Starter";

    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20 p-4">
        <div className="max-w-3xl w-full space-y-6">
          {/* Expired Header */}
          <div className="text-center space-y-3">
            <div className="w-16 h-16 mx-auto bg-gradient-to-br from-amber-100 to-orange-100 rounded-full flex items-center justify-center">
              <Lock className="h-8 w-8 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">
              Your {previousPlan} Plan Has Expired
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Choose a plan below to continue managing your digital menu, QR codes, and restaurant profile.
            </p>
          </div>

          {/* Plan Cards */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Starter Plan */}
            <Card className="border-[#2C5F2D]/30 overflow-hidden">
              <div className="bg-gradient-to-r from-[#2C5F2D]/10 to-[#2C5F2D]/5 px-4 py-2 border-b border-[#2C5F2D]/20">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#2C5F2D]" />
                  <span className="text-sm font-medium text-[#2C5F2D]">Starter</span>
                </div>
              </div>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Starter Plan</CardTitle>
                <CardDescription>Everything you need for your digital menu</CardDescription>

                {/* Billing Toggle */}
                <div className="flex items-center justify-center p-1 bg-secondary/50 rounded-full w-full mt-3">
                  <button
                    onClick={() => setStarterBilling("monthly")}
                    className={`flex-1 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      starterBilling === "monthly"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    onClick={() => setStarterBilling("yearly")}
                    className={`flex-1 px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-1 ${
                      starterBilling === "yearly"
                        ? "bg-[#2C5F2D] text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Yearly
                    <span
                      className={`text-xs px-1 py-0.5 rounded-full ${
                        starterBilling === "yearly"
                          ? "bg-white/20 text-white"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      -20%
                    </span>
                  </button>
                </div>

                {/* Price */}
                <div className="text-center pt-2">
                  {starterBilling === "yearly" ? (
                    <div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-base text-muted-foreground line-through">
                          ₹{STARTER_PLAN_MONTHLY_PRICE * 12}
                        </span>
                        <span className="text-2xl font-bold text-[#2C5F2D]">
                          ₹{STARTER_PLAN_YEARLY_PRICE}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        per year (₹{Math.round(STARTER_PLAN_YEARLY_PRICE / 12)}/month)
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-2xl font-bold text-[#2C5F2D]">
                        ₹{STARTER_PLAN_MONTHLY_PRICE}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">/month</p>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <ul className="space-y-1.5">
                  {[
                    "1 QR Code Menu",
                    "Unlimited menu items",
                    "Add food photos",
                    "Restaurant branding",
                    "Veg/Non-veg indicators",
                    "Edit anytime",
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2C5F2D] shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full h-11 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white shadow-lg shadow-[#2C5F2D]/20"
                  onClick={() => handlePayment("basic", starterBilling)}
                  disabled={isProcessing}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  {isProcessing
                    ? "Processing..."
                    : `Subscribe - ₹${
                        starterBilling === "yearly"
                          ? STARTER_PLAN_YEARLY_PRICE + "/year"
                          : STARTER_PLAN_MONTHLY_PRICE + "/month"
                      }`}
                </Button>
              </CardContent>
            </Card>

            {/* Growth Plan */}
            <Card className="border-purple-300 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500/10 to-purple-500/5 px-4 py-2 border-b border-purple-200">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium text-purple-700">Recommended</span>
                </div>
              </div>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Growth Plan</CardTitle>
                <CardDescription>Everything in Starter + Order management</CardDescription>

                {/* Billing Toggle */}
                <div className="flex items-center justify-center p-1 bg-secondary/50 rounded-full w-full mt-3">
                  <button
                    onClick={() => setGrowthBilling("monthly")}
                    className={`flex-1 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      growthBilling === "monthly"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    onClick={() => setGrowthBilling("yearly")}
                    className={`flex-1 px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-1 ${
                      growthBilling === "yearly"
                        ? "bg-purple-600 text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Yearly
                    <span
                      className={`text-xs px-1 py-0.5 rounded-full ${
                        growthBilling === "yearly"
                          ? "bg-white/20 text-white"
                          : "bg-purple-100 text-purple-700"
                      }`}
                    >
                      -20%
                    </span>
                  </button>
                </div>

                {/* Price */}
                <div className="text-center pt-2">
                  {growthBilling === "yearly" ? (
                    <div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-base text-muted-foreground line-through">
                          ₹{GROWTH_PLAN_MONTHLY_PRICE * 12}
                        </span>
                        <span className="text-2xl font-bold text-purple-600">
                          ₹{GROWTH_PLAN_YEARLY_PRICE}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        per year (₹{Math.round(GROWTH_PLAN_YEARLY_PRICE / 12)}/month)
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-2xl font-bold text-purple-600">
                        ₹{GROWTH_PLAN_MONTHLY_PRICE}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">/month</p>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <ul className="space-y-1.5">
                  {[
                    "All Starter features",
                    "Order management dashboard",
                    "Real-time order notifications",
                    "Table-wise ordering",
                    "WhatsApp notifications",
                    "Payment tracking",
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full h-11 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 text-white shadow-lg shadow-purple-500/20"
                  onClick={() => handlePayment("standard", growthBilling)}
                  disabled={isProcessing}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  {isProcessing
                    ? "Processing..."
                    : `Subscribe - ₹${
                        growthBilling === "yearly"
                          ? GROWTH_PLAN_YEARLY_PRICE + "/year"
                          : GROWTH_PLAN_MONTHLY_PRICE + "/month"
                      }`}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Subscription is active, render children
  return <>{children}</>;
}
