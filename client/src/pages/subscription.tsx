import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Gift,
  ArrowRight,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { UltraProPlanCard, ULTRA_PRO_MONTHLY_PRICE } from "@/components/ultra-pro-plan-card";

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

// Check if current year is a leap year
const isLeapYear = (year: number): boolean => {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
};

const getDaysInYear = (): number => {
  const currentYear = new Date().getFullYear();
  return isLeapYear(currentYear) ? 366 : 365;
};

type BillingCycle = "monthly" | "yearly";

export default function SubscriptionPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [standardBillingCycle, setStandardBillingCycle] = useState<BillingCycle>("monthly");

  const { data: restaurants = [], isLoading } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];

  const getDaysRemaining = () => {
    if (!restaurant?.plan_end_date) return 0;
    const endDate = new Date(restaurant.plan_end_date);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const daysRemaining = getDaysRemaining();
  const isGrowthPlan = restaurant?.plan_type === "standard";
  const isStarterPlan = restaurant?.plan_type === "basic";
  const isUltraProPlan = restaurant?.plan_type === "pro"; // Ultra Pro
  const isActive = (isStarterPlan || isGrowthPlan || isUltraProPlan) && daysRemaining > 0;
  const isExpired = (isStarterPlan || isGrowthPlan || isUltraProPlan) && daysRemaining <= 0;
  const isFreeTrial =
    isActive &&
    isStarterPlan &&
    (restaurant?.last_payment_amount === 0 ||
      restaurant?.last_payment_amount === null);
  const hasPaidBefore =
    !!restaurant?.razorpay_payment_id && (restaurant?.last_payment_amount ?? 0) > 0;
  
  // Get current plan display info
  const currentPlanName = isUltraProPlan ? "Ultra Pro Plan" : isGrowthPlan ? "Growth Plan" : "Starter Plan";
  const currentPlanPrice = isUltraProPlan
    ? `₹${ULTRA_PRO_MONTHLY_PRICE.toLocaleString("en-IN")}/month`
    : isGrowthPlan ? `₹${GROWTH_PLAN_MONTHLY_PRICE}/month` : `₹${STARTER_PLAN_MONTHLY_PRICE}/month`;

  const updateSubscriptionMutation = useMutation({
    mutationFn: (data: {
      plan_type: string;
      plan_start_date: string;
      plan_end_date: string;
      razorpay_payment_id: string;
      last_payment_amount: number;
    }) => api.updateRestaurant(restaurant.id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      const isYearlyPayment =
        variables.last_payment_amount === STARTER_PLAN_YEARLY_PRICE ||
        variables.last_payment_amount === GROWTH_PLAN_YEARLY_PRICE;
      const planName = variables.plan_type === "standard" ? "Growth" : "Starter";
      toast({
        title: "Payment Successful!",
        description: `Your ${planName} plan has been ${variables.plan_type === restaurant?.plan_type ? "renewed" : "activated"} for ${
          isYearlyPayment ? "1 year" : "1 month"
        }.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update subscription",
        variant: "destructive",
      });
    },
  });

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

  const handlePayment = async () => {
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

    const isYearly = billingCycle === "yearly";
    const amount = isYearly
      ? STARTER_PLAN_YEARLY_PRICE
      : STARTER_PLAN_MONTHLY_PRICE;
    const description = isYearly
      ? "Starter Plan - Yearly Subscription (20% off)"
      : "Starter Plan - Monthly Subscription";

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: amount * 100,
      currency: "INR",
      name: "Digital Menu",
      description,
      handler: function (response: any) {
        const startDate = new Date();
        const endDate = new Date();
        if (isActive && restaurant?.plan_end_date) {
          const currentEndDate = new Date(restaurant.plan_end_date);
          if (currentEndDate > startDate) {
            endDate.setTime(currentEndDate.getTime());
          }
        }

        if (isYearly) {
          // Add days based on leap year
          const daysToAdd = getDaysInYear();
          endDate.setDate(endDate.getDate() + daysToAdd);
        } else {
          endDate.setMonth(endDate.getMonth() + 1);
        }

        updateSubscriptionMutation.mutate({
          plan_type: "basic",
          plan_start_date: startDate.toISOString(),
          plan_end_date: endDate.toISOString(),
          razorpay_payment_id: response.razorpay_payment_id,
          last_payment_amount: amount,
        });
        setIsProcessing(false);
      },
      prefill: {
        email: user?.email || "",
        name: user?.user_metadata?.owner_name || "",
      },
      theme: { color: "#2C5F2D" },
      modal: { ondismiss: () => setIsProcessing(false) },
    };
    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  // Growth Plan payment handler
  const handleGrowthPayment = async () => {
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

    const isYearly = standardBillingCycle === "yearly";
    const amount = isYearly
      ? GROWTH_PLAN_YEARLY_PRICE
      : GROWTH_PLAN_MONTHLY_PRICE;
    const description = isYearly
      ? "Growth Plan - Yearly Subscription (20% off)"
      : "Growth Plan - Monthly Subscription";

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: amount * 100,
      currency: "INR",
      name: "Digital Menu",
      description,
      handler: function (response: any) {
        const startDate = new Date();
        const endDate = new Date();
        
        // Growth plan starts fresh from today
        // (Remaining Starter days are forfeited when upgrading)
        // Only extend if already on Growth plan
        if (restaurant?.plan_type === 'standard' && restaurant?.plan_end_date) {
          const currentEndDate = new Date(restaurant.plan_end_date);
          if (currentEndDate > startDate) {
            endDate.setTime(currentEndDate.getTime());
          }
        }

        if (isYearly) {
          const daysToAdd = getDaysInYear();
          endDate.setDate(endDate.getDate() + daysToAdd);
        } else {
          endDate.setMonth(endDate.getMonth() + 1);
        }

        updateSubscriptionMutation.mutate({
          plan_type: "standard",
          plan_start_date: startDate.toISOString(),
          plan_end_date: endDate.toISOString(),
          razorpay_payment_id: response.razorpay_payment_id,
          last_payment_amount: amount,
        });
        setIsProcessing(false);
      },
      prefill: {
        email: user?.email || "",
        name: user?.user_metadata?.owner_name || "",
      },
      theme: { color: "#9333ea" }, // Purple theme for Growth plan
      modal: { ondismiss: () => setIsProcessing(false) },
    };
    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  if (isLoading || !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <DashboardLayout
      title="Subscription & Billing"
      description="Manage your plan and payment details"
    >
      <div className="grid gap-4 md:gap-6 max-w-3xl">
        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg">Current Plan</CardTitle>
                <CardDescription>Your subscription status</CardDescription>
              </div>
              {isActive && isFreeTrial && (
                <Badge className="bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] w-fit">
                  <Gift className="h-3 w-3 mr-1" />
                  Free Trial
                </Badge>
              )}
              {isActive && !isFreeTrial && (
                <Badge className="bg-green-500 hover:bg-green-600 w-fit">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              )}
              {isExpired && (
                <Badge variant="destructive" className="w-fit">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Expired
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isActive ? (
              <div className="space-y-4">
                <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border ${
                    isFreeTrial
                      ? "bg-gradient-to-r from-[#2C5F2D]/5 to-[#2C5F2D]/10 border-[#2C5F2D]/20"
                      : isGrowthPlan
                      ? "bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200"
                      : "bg-gradient-to-r from-green-50 to-emerald-50 border-green-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{currentPlanName}</h3>
                      {isFreeTrial && (
                        <span className="text-xs px-2 py-0.5 bg-[#2C5F2D]/10 text-[#2C5F2D] rounded-full font-medium">
                          Free Trial
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {isFreeTrial ? "₹0 (First month free)" : currentPlanPrice}
                    </p>
                  </div>
                  <div className="text-left sm:text-right mt-3 sm:mt-0">
                    <p
                      className={`text-3xl md:text-4xl font-bold ${
                        isFreeTrial ? "text-[#2C5F2D]" : isGrowthPlan ? "text-purple-600" : "text-green-600"
                      }`}
                    >
                      {daysRemaining}
                    </p>
                    <p className="text-sm text-muted-foreground">days left</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <div className="p-3 md:p-4 bg-secondary/50 rounded-xl">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Calendar className="h-4 w-4" />
                      <span className="text-xs md:text-sm">Started</span>
                    </div>
                    <p className="font-medium text-sm md:text-base">
                      {formatDate(restaurant.plan_start_date)}
                    </p>
                  </div>
                  <div className="p-3 md:p-4 bg-secondary/50 rounded-xl">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Clock className="h-4 w-4" />
                      <span className="text-xs md:text-sm">
                        {isFreeTrial ? "Trial Ends" : "Renews"}
                      </span>
                    </div>
                    <p className="font-medium text-sm md:text-base">
                      {formatDate(restaurant.plan_end_date)}
                    </p>
                  </div>
                </div>
                {isFreeTrial && daysRemaining <= 7 && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-amber-800 font-medium">
                          Your free trial ends in {daysRemaining} days
                        </p>
                        <p className="text-amber-700 text-sm mt-1">
                          Subscribe now at ₹199/month to continue using all
                          features.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {!isFreeTrial && daysRemaining <= 7 && (
                  <div className="p-3 md:p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-amber-800 text-sm">
                      ⚠️ Your plan expires soon. Renew now to avoid service
                      interruption.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 md:py-8">
                <div className="w-14 h-14 md:w-16 md:h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="h-7 w-7 md:h-8 md:w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-lg mb-2">
                  {isExpired ? "Your plan has expired" : "No active plan"}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {isExpired
                    ? "Renew your subscription to continue using all features"
                    : "Subscribe to a plan to unlock all features"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#2C5F2D]/30 overflow-hidden">
          <div className="bg-gradient-to-r from-[#2C5F2D]/10 to-[#2C5F2D]/5 px-4 py-2 border-b border-[#2C5F2D]/20">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#2C5F2D]" />
              <span className="text-sm font-medium text-[#2C5F2D]">
                {isFreeTrial ? "Continue After Trial" : "Recommended"}
              </span>
            </div>
          </div>
          <CardHeader className="pb-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg md:text-xl">
                    Starter Plan
                  </CardTitle>
                  <CardDescription>
                    Everything you need for your digital menu
                  </CardDescription>
                </div>
              </div>

              {/* Billing Cycle Toggle */}
              <div className="flex items-center justify-center p-1 bg-secondary/50 rounded-full max-w-xs mx-auto w-full">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    billingCycle === "monthly"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle("yearly")}
                  className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
                    billingCycle === "yearly"
                      ? "bg-[#2C5F2D] text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Yearly
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      billingCycle === "yearly"
                        ? "bg-white/20 text-white"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    -20%
                  </span>
                </button>
              </div>

              {/* Price Display */}
              <div className="text-center">
                {billingCycle === "yearly" ? (
                  <div>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-lg text-muted-foreground line-through">
                        ₹{STARTER_PLAN_MONTHLY_PRICE * 12}
                      </span>
                      <span className="text-3xl md:text-4xl font-bold text-[#2C5F2D]">
                        ₹{STARTER_PLAN_YEARLY_PRICE}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      per year (₹{Math.round(STARTER_PLAN_YEARLY_PRICE / 12)}
                      /month)
                    </p>
                    <p className="text-xs text-green-600 font-medium mt-1">
                      Save ₹
                      {STARTER_PLAN_MONTHLY_PRICE * 12 - STARTER_PLAN_YEARLY_PRICE}{" "}
                      with yearly billing
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl md:text-4xl font-bold text-[#2C5F2D]">
                      ₹{STARTER_PLAN_MONTHLY_PRICE}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">/month</p>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
              {[
                "1 QR Code Menu",
                "Unlimited menu items",
                "Add food photos",
                "Availability toggles",
                "Restaurant branding",
                "Social media links",
                "Veg/Non-veg indicators",
                "Edit anytime",
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-[#2C5F2D] shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            {isGrowthPlan || (isUltraProPlan && isActive) ? (
              // User has Growth / Ultra Pro plan - Starter is included
              <Button
                className="w-full h-12 bg-stone-100 text-stone-500"
                size="lg"
                disabled
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Included in {isUltraProPlan ? "Ultra Pro" : "Growth"} Plan
              </Button>
            ) : isActive && !isFreeTrial ? (
              <Button
                className="w-full h-12 bg-stone-100 hover:bg-stone-200 text-stone-700"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessing || updateSubscriptionMutation.isPending}
              >
                {isProcessing ? (
                  "Processing..."
                ) : (
                  <>
                    Extend Plan (+
                    {billingCycle === "yearly" ? "1 Year" : "1 Month"})
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            ) : (
              <Button
                className="w-full h-12 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white shadow-lg shadow-[#2C5F2D]/20"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessing || updateSubscriptionMutation.isPending}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                {isProcessing
                  ? "Processing..."
                  : isFreeTrial
                  ? `Subscribe Now - ₹${
                      billingCycle === "yearly"
                        ? STARTER_PLAN_YEARLY_PRICE + "/year"
                        : STARTER_PLAN_MONTHLY_PRICE + "/month"
                    }`
                  : "Renew Subscription"}
              </Button>
            )}
            {isFreeTrial && (
              <p className="text-center text-xs text-muted-foreground">
                Your free trial continues until{" "}
                {formatDate(restaurant.plan_end_date)}. Subscribe anytime for
                uninterrupted service.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Growth Plan Card */}
        <Card className="border-purple-300 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-500/10 to-purple-500/5 px-4 py-2 border-b border-purple-200">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-700">
                New! Order Management
              </span>
            </div>
          </div>
          <CardHeader className="pb-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg md:text-xl">
                    Growth Plan
                  </CardTitle>
                  <CardDescription>
                    Everything in Starter + Order management system
                  </CardDescription>
                </div>
                {restaurant?.plan_type === 'standard' && (
                  <Badge className="bg-purple-500 hover:bg-purple-600 w-fit">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                )}
              </div>

              {/* Billing Cycle Toggle */}
              <div className="flex items-center justify-center p-1 bg-secondary/50 rounded-full max-w-xs mx-auto w-full">
                <button
                  onClick={() => setStandardBillingCycle("monthly")}
                  className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    standardBillingCycle === "monthly"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setStandardBillingCycle("yearly")}
                  className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
                    standardBillingCycle === "yearly"
                      ? "bg-purple-600 text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Yearly
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      standardBillingCycle === "yearly"
                        ? "bg-white/20 text-white"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    -20%
                  </span>
                </button>
              </div>

              {/* Price Display */}
              <div className="text-center">
                {standardBillingCycle === "yearly" ? (
                  <div>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-lg text-muted-foreground line-through">
                        ₹{GROWTH_PLAN_MONTHLY_PRICE * 12}
                      </span>
                      <span className="text-3xl md:text-4xl font-bold text-purple-600">
                        ₹{GROWTH_PLAN_YEARLY_PRICE}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      per year (₹{Math.round(GROWTH_PLAN_YEARLY_PRICE / 12)}/month)
                    </p>
                    <p className="text-xs text-purple-600 font-medium mt-1">
                      Save ₹{GROWTH_PLAN_MONTHLY_PRICE * 12 - GROWTH_PLAN_YEARLY_PRICE} with yearly billing
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl md:text-4xl font-bold text-purple-600">
                      ₹{GROWTH_PLAN_MONTHLY_PRICE}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">/month</p>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
              {[
                "All Starter features",
                "Order management dashboard",
                "Real-time order notifications",
                "Table-wise ordering",
                "Unique order tokens",
                "WhatsApp notifications",
                "Payment tracking",
                "Sound alerts for orders",
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-purple-600 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            {isUltraProPlan && isActive ? (
              <Button className="w-full h-12 bg-stone-100 text-stone-500" size="lg" disabled>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Included in Ultra Pro Plan
              </Button>
            ) : restaurant?.plan_type === 'standard' ? (
              <Button
                className="w-full h-12 bg-stone-100 hover:bg-stone-200 text-stone-700"
                size="lg"
                onClick={handleGrowthPayment}
                disabled={isProcessing || updateSubscriptionMutation.isPending}
              >
                {isProcessing ? (
                  "Processing..."
                ) : (
                  <>
                    Extend Plan (+{standardBillingCycle === "yearly" ? "1 Year" : "1 Month"})
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            ) : (
              <Button
                className="w-full h-12 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 text-white shadow-lg shadow-purple-500/20"
                size="lg"
                onClick={handleGrowthPayment}
                disabled={isProcessing || updateSubscriptionMutation.isPending}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                {isProcessing
                  ? "Processing..."
                  : `Get Started - ₹${standardBillingCycle === "yearly" ? GROWTH_PLAN_YEARLY_PRICE + "/year" : GROWTH_PLAN_MONTHLY_PRICE + "/month"}`}
              </Button>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Includes all Starter features plus powerful order management
            </p>
          </CardContent>
        </Card>

        {/* Ultra Pro Plan Card (server-verified checkout) */}
        <UltraProPlanCard />

        {hasPaidBefore && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-3 md:p-4 bg-secondary/50 rounded-xl">
                <div>
                  <p className="font-medium text-sm md:text-base">
                    {restaurant.plan_type === "pro" ? "Ultra Pro Plan" : restaurant.plan_type === "standard" ? "Growth Plan" : "Starter Plan"}
                  </p>
                  <p className="text-xs md:text-sm text-muted-foreground">
                    {formatDate(restaurant.plan_start_date)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm md:text-base">
                    ₹{restaurant.last_payment_amount || STARTER_PLAN_MONTHLY_PRICE}
                  </p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">
                    ID: {restaurant.razorpay_payment_id?.slice(0, 12)}...
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
