// Scale plan card for the Subscription page (server-verified checkout).
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, ArrowRight, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { useSubscription } from "@/hooks/use-subscription";
import { startVerifiedCheckout } from "@/lib/verified-checkout";
import { PLAN_PRICES } from "@/lib/plans";
import { PLAN_CARDS } from "@/lib/plan-features";

export const SCALE_FEATURES = ["Everything in Growth", ...PLAN_CARDS.scale.includes];

const formatInr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function ScalePlanCard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { restaurant, daysRemaining } = useSubscription();
  const [processing, setProcessing] = useState(false);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");

  if (!restaurant) return null;
  const isScale = restaurant.plan_type === "scale" && daysRemaining > 0;
  const isUltraPro = restaurant.plan_type === "pro" && daysRemaining > 0;
  const price = cycle === "yearly" ? PLAN_PRICES.scale.yearly! : PLAN_PRICES.scale.monthly;

  const handleCheckout = async () => {
    setProcessing(true);
    try {
      const result = await startVerifiedCheckout({
        planType: "scale",
        billingCycle: cycle,
        prefill: { email: user?.email || "", name: user?.user_metadata?.owner_name || "" },
        themeColor: "#0f766e",
      });
      await queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Payment verified!",
        description: `Scale is active until ${new Date(result.plan_end_date).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}.`,
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Payment failed";
      if (message !== "dismissed") toast({ title: "Payment not completed", description: message, variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Card className="border-teal-300 overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg md:text-xl flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-teal-600" />
              Scale Plan
            </CardTitle>
            <CardDescription>For busier cafes and restaurants</CardDescription>
          </div>
          {isScale && (
            <Badge className="bg-teal-600 hover:bg-teal-700 w-fit">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Active
            </Badge>
          )}
        </div>
        <div className="flex justify-center pt-2">
          <div className="inline-flex rounded-lg border p-1 text-sm">
            {(["monthly", "yearly"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                className={`px-3 py-1.5 rounded-md ${cycle === c ? "bg-teal-600 text-white" : "text-muted-foreground"}`}
              >
                {c === "monthly" ? "Monthly" : "Yearly · save 10%"}
              </button>
            ))}
          </div>
        </div>
        <div className="text-center pt-2">
          <p className="text-3xl md:text-4xl font-bold text-teal-700">{formatInr(price)}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {cycle === "yearly" ? (
              <>
                /year <s className="ml-1">{formatInr(PLAN_PRICES.scale.monthly * 12)}</s>
              </>
            ) : (
              "/month"
            )}
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="grid grid-cols-1 gap-2 md:gap-3">
          {SCALE_FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        {isUltraPro ? (
          <div className="w-full h-12 rounded-md bg-stone-100 text-stone-700 flex items-center justify-center text-sm font-medium">
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Included in Ultra Pro Plan
          </div>
        ) : (
          <Button
            className={
              isScale
                ? "w-full h-12 bg-stone-100 hover:bg-stone-200 text-stone-700"
                : "w-full h-12 bg-teal-600 hover:bg-teal-700 text-white"
            }
            size="lg"
            onClick={handleCheckout}
            disabled={processing}
          >
            {processing ? (
              "Processing..."
            ) : isScale ? (
              <>
                Extend Plan (+{cycle === "yearly" ? "1 Year" : "1 Month"})
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-4 w-4" />
                Upgrade - {formatInr(price)}/{cycle === "yearly" ? "year" : "month"}
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
