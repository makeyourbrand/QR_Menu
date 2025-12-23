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
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const BASIC_PLAN_PRICE = 199; // ₹199 per month

export default function SubscriptionPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch user's restaurant
  const { data: restaurants = [], isLoading } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];

  // Calculate days remaining
  const getDaysRemaining = () => {
    if (!restaurant?.plan_end_date) return 0;
    const endDate = new Date(restaurant.plan_end_date);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const daysRemaining = getDaysRemaining();
  const isActive = restaurant?.plan_type === "basic" && daysRemaining > 0;
  const isExpired = restaurant?.plan_type === "basic" && daysRemaining <= 0;
  const isFirstTime = !restaurant?.plan_type;

  // Update subscription mutation
  const updateSubscriptionMutation = useMutation({
    mutationFn: (data: {
      plan_type: string;
      plan_start_date: string;
      plan_end_date: string;
      razorpay_payment_id: string;
      last_payment_amount: number;
    }) => api.updateRestaurant(restaurant.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Payment Successful!",
        description: "Your Basic plan is now active.",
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

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: BASIC_PLAN_PRICE * 100, // Amount in paise
      currency: "INR",
      name: "Digital Menu",
      description: "Basic Plan - Monthly Subscription",
      handler: function (response: any) {
        // Payment successful
        const today = new Date();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);

        updateSubscriptionMutation.mutate({
          plan_type: "basic",
          plan_start_date: today.toISOString(),
          plan_end_date: endDate.toISOString(),
          razorpay_payment_id: response.razorpay_payment_id,
          last_payment_amount: BASIC_PLAN_PRICE,
        });
        setIsProcessing(false);
      },
      prefill: {
        email: user?.email || "",
        name: user?.user_metadata?.owner_name || "",
      },
      theme: {
        color: "#7C3AED",
      },
      modal: {
        ondismiss: function () {
          setIsProcessing(false);
        },
      },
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
        {/* Current Plan Status */}
        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg">Current Plan</CardTitle>
                <CardDescription>Your subscription status</CardDescription>
              </div>
              {isActive && (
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
              {isFirstTime && (
                <Badge variant="secondary" className="w-fit">
                  No Plan
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isActive ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-xl border border-primary/20">
                  <div>
                    <h3 className="font-semibold text-lg">Basic Plan</h3>
                    <p className="text-muted-foreground text-sm">₹199/month</p>
                  </div>
                  <div className="text-left sm:text-right mt-3 sm:mt-0">
                    <p className="text-3xl md:text-4xl font-bold text-primary">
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
                      <span className="text-xs md:text-sm">Expires</span>
                    </div>
                    <p className="font-medium text-sm md:text-base">
                      {formatDate(restaurant.plan_end_date)}
                    </p>
                  </div>
                </div>

                {daysRemaining <= 7 && (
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
                    : "Subscribe to the Basic plan to unlock all features"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Basic Plan Card */}
        <Card className="border-primary/50 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-2 border-b border-primary/20">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                Recommended
              </span>
            </div>
          </div>
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg md:text-xl">Basic Plan</CardTitle>
                <CardDescription>
                  Everything you need to get started
                </CardDescription>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-2xl md:text-3xl font-bold">₹199</p>
                <p className="text-sm text-muted-foreground">/month</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
              {[
                "Up to 8 menu categories",
                "Unlimited menu items",
                "QR code customization",
                "Digital menu for customers",
                "Restaurant branding",
                "Social media integration",
                "Veg/Non-veg indicators",
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {isFirstTime && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-green-800 text-sm font-medium">
                  🎉 First month FREE! Pay ₹0 today.
                </p>
              </div>
            )}

            {isActive ? (
              <Button className="w-full" size="lg" disabled variant="secondary">
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                Plan Active ({daysRemaining} days left)
              </Button>
            ) : (
              <Button
                className="w-full"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessing || updateSubscriptionMutation.isPending}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                {isProcessing
                  ? "Processing..."
                  : isFirstTime
                  ? "Start Free Trial"
                  : "Subscribe Now"}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        {restaurant.razorpay_payment_id && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Last Payment</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-3 md:p-4 bg-secondary/50 rounded-xl">
                <div>
                  <p className="font-medium text-sm md:text-base">Basic Plan</p>
                  <p className="text-xs md:text-sm text-muted-foreground">
                    {formatDate(restaurant.plan_start_date)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm md:text-base">
                    ₹{restaurant.last_payment_amount || BASIC_PLAN_PRICE}
                  </p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">
                    ID: {restaurant.razorpay_payment_id.slice(0, 12)}...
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
