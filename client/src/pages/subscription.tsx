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
 Crown } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { UltraProPlanCard, ULTRA_PRO_MONTHLY_PRICE } from "@/components/ultra-pro-plan-card";
import { SalesContact } from "@/components/sales-contact";
import { ScalePlanCard } from "@/components/scale-plan-card";
import { PLAN_PRICES, planName } from "@/lib/plans";
import { startVerifiedCheckout } from "@/lib/verified-checkout";
import { PLAN_CARDS } from "@/lib/plan-features";

const STARTER_PLAN_MONTHLY_PRICE = 199;
const GROWTH_PLAN_MONTHLY_PRICE = 499;
const YEARLY_DISCOUNT_PERCENT = 10;
const STARTER_PLAN_YEARLY_PRICE = Math.round(
  STARTER_PLAN_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)
);
const GROWTH_PLAN_YEARLY_PRICE = Math.round(
  GROWTH_PLAN_MONTHLY_PRICE * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)
);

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
  // Came from "Unlock Ultra Pro": show the Ultra pitch first and jump to its card.
  const wantsUltra = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("plan") === "ultra";
  useEffect(() => {
    if (!wantsUltra || isLoading) return;
    const t = setTimeout(() => document.getElementById("ultra")?.scrollIntoView({ behavior: "smooth", block: "start" }), 600);
    return () => clearTimeout(t);
  }, [wantsUltra, isLoading]);
  const isGrowthPlan = restaurant?.plan_type === "standard";
  const isStarterPlan = restaurant?.plan_type === "basic";
  const isUltraProPlan = restaurant?.plan_type === "pro"; // Ultra Pro
  const isScalePlan = restaurant?.plan_type === "scale";
  const isActive = (isStarterPlan || isGrowthPlan || isScalePlan || isUltraProPlan) && daysRemaining > 0;
  const isExpired = (isStarterPlan || isGrowthPlan || isScalePlan || isUltraProPlan) && daysRemaining <= 0;
  const isFreeTrial =
    isActive &&
    isStarterPlan &&
    (restaurant?.last_payment_amount === 0 ||
      restaurant?.last_payment_amount === null);
  const hasPaidBefore =
    !!restaurant?.razorpay_payment_id && (restaurant?.last_payment_amount ?? 0) > 0;
  
  // Get current plan display info
  const currentPlanName = `${planName(restaurant?.plan_type)} Plan`;
  const currentPlanPrice = isUltraProPlan
    ? `₹${ULTRA_PRO_MONTHLY_PRICE.toLocaleString("en-IN")}/month`
    : isScalePlan
    ? `₹${PLAN_PRICES.scale.monthly.toLocaleString("en-IN")}/month`
    : isGrowthPlan ? `₹${GROWTH_PLAN_MONTHLY_PRICE}/month` : `₹${STARTER_PLAN_MONTHLY_PRICE}/month`;

  // Server-verified checkout: the verify-payment edge function sets the price,
  // checks the Razorpay signature and amount, and only then activates the plan.
  // The browser never writes plan_type / plan_end_date.
  const runVerifiedCheckout = async (
    planType: "basic" | "standard",
    cycle: BillingCycle,
    themeColor: string,
  ) => {
    setIsProcessing(true);
    const planName = planType === "standard" ? "Growth" : "Starter";
    const wasSamePlan = restaurant?.plan_type === planType;
    try {
      const result = await startVerifiedCheckout({
        planType,
        billingCycle: cycle,
        prefill: {
          email: user?.email || "",
          name: user?.user_metadata?.owner_name || "",
        },
        themeColor,
      });
      await queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Payment Successful!",
        description: `Your ${planName} plan has been ${wasSamePlan ? "renewed" : "activated"} until ${new Date(
          result.plan_end_date,
        ).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Payment failed";
      if (message !== "dismissed") {
        toast({
          title: "Payment not completed",
          description: message,
          variant: "destructive",
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayment = () => runVerifiedCheckout("basic", billingCycle, "#2C5F2D");

  // Growth Plan payment handler. Buying Growth starts a fresh period today
  // (remaining Starter days are not carried over); renewing Growth extends it.
  const handleGrowthPayment = () =>
    runVerifiedCheckout("standard", standardBillingCycle, "#9333ea");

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
        {wantsUltra && !isUltraProPlan && (
          <Card className="border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20">
            <CardContent className="p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-3">
                <Crown className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Unlock Ultra Pro</p>
                  <p className="text-sm text-muted-foreground">Staff logins, kitchen screen, live inventory, more than one outlet, guest offers on WhatsApp and the AI assistant. Pay below and they appear in your menu straight away.</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="bg-amber-600 hover:bg-amber-700 text-white" onClick={() => document.getElementById("ultra")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  See Ultra Pro and pay
                </Button>
              </div>
              <SalesContact plan="Ultra Pro" />
            </CardContent>
          </Card>
        )}
        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg">Current Plan</CardTitle>
                <CardDescription>Your subscription status</CardDescription>
              </div>
              {isActive && isFreeTrial && (
                <Badge className="bg-gradient-to-r from-primary to-primary w-fit">
                  <Gift className="h-3 w-3 mr-1" />
                  Free Trial
                </Badge>
              )}
              {isActive && !isFreeTrial && (
                <Badge className="bg-success/10 text-success border-success/20 w-fit">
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
                      ? "bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20"
                      : isGrowthPlan
                      ? "bg-gradient-to-r from-primary/5 to-primary/10 border-primary/25"
                      : "bg-gradient-to-r from-primary/5 to-primary/5 border-primary/25"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{currentPlanName}</h3>
                      {isFreeTrial && (
                        <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full font-medium">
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
                        isFreeTrial ? "text-primary" : isGrowthPlan ? "text-primary" : "text-primary"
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

        <Card className="border-primary/30 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-2 border-b border-primary/20">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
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
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Yearly
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      billingCycle === "yearly"
                        ? "bg-white/20 text-white"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    -10%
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
                      <span className="text-3xl md:text-4xl font-bold text-primary">
                        ₹{STARTER_PLAN_YEARLY_PRICE}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      per year (₹{Math.round(STARTER_PLAN_YEARLY_PRICE / 12)}
                      /month)
                    </p>
                    <p className="text-xs text-primary font-medium mt-1">
                      Save ₹
                      {STARTER_PLAN_MONTHLY_PRICE * 12 - STARTER_PLAN_YEARLY_PRICE}{" "}
                      with yearly billing
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl md:text-4xl font-bold text-primary">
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
              {PLAN_CARDS.starter.includes.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            {isGrowthPlan || ((isUltraProPlan || isScalePlan) && isActive) ? (
              // User has Growth / Ultra Pro plan - Starter is included
              <Button
                className="w-full h-12 bg-stone-100 text-stone-500"
                size="lg"
                disabled
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Included in {isUltraProPlan ? "Ultra Pro" : isScalePlan ? "Scale" : "Growth"} Plan
              </Button>
            ) : isActive && !isFreeTrial ? (
              <Button
                className="w-full h-12 bg-stone-100 hover:bg-stone-200 text-stone-700"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessing}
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
                className="w-full h-12 bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white shadow-lg shadow-primary/20"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessing}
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
        <Card className="border-primary/35 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-2 border-b border-primary/25">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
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
                  <Badge className="bg-success/10 text-success border-success/20 w-fit">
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
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Yearly
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      standardBillingCycle === "yearly"
                        ? "bg-white/20 text-white"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    -10%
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
                      <span className="text-3xl md:text-4xl font-bold text-primary">
                        ₹{GROWTH_PLAN_YEARLY_PRICE}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      per year (₹{Math.round(GROWTH_PLAN_YEARLY_PRICE / 12)}/month)
                    </p>
                    <p className="text-xs text-primary font-medium mt-1">
                      Save ₹{GROWTH_PLAN_MONTHLY_PRICE * 12 - GROWTH_PLAN_YEARLY_PRICE} with yearly billing
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl md:text-4xl font-bold text-primary">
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
              {PLAN_CARDS.growth.includes.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            {(isUltraProPlan || isScalePlan) && isActive ? (
              <Button className="w-full h-12 bg-stone-100 text-stone-500" size="lg" disabled>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Included in {isUltraProPlan ? "Ultra Pro" : "Scale"} Plan
              </Button>
            ) : restaurant?.plan_type === 'standard' ? (
              <Button
                className="w-full h-12 bg-stone-100 hover:bg-stone-200 text-stone-700"
                size="lg"
                onClick={handleGrowthPayment}
                disabled={isProcessing}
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
                className="w-full h-12 bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary/90 text-white shadow-lg shadow-primary/20"
                size="lg"
                onClick={handleGrowthPayment}
                disabled={isProcessing}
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

        {/* Scale Plan Card (server-verified checkout) */}
        <ScalePlanCard />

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
                    {planName(restaurant.plan_type)} Plan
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
