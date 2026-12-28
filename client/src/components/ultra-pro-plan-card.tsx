// Ultra Pro plan card for the Subscription page.
// Uses the server-verified checkout (verify-payment edge function), so the
// browser never writes plan_type / plan_end_date for this plan.
import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Bot, CheckCircle2, CreditCard, ArrowRight, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { useSubscription } from "@/hooks/use-subscription";
import { startVerifiedCheckout } from "@/lib/verified-checkout";
import { PLAN_CARDS } from "@/lib/plan-features";
import { SalesContact } from "@/components/sales-contact";

export const ULTRA_PRO_MONTHLY_PRICE = 9999;
export const ULTRA_PRO_YEARLY_PRICE = 99999;

export const ULTRA_PRO_FEATURES = ["Everything in Scale", ...PLAN_CARDS.ultra.includes];

const formatInr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function UltraProPlanCard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { restaurant, isUltraPro } = useSubscription();
  const [processing, setProcessing] = useState(false);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const price = cycle === "yearly" ? ULTRA_PRO_YEARLY_PRICE : ULTRA_PRO_MONTHLY_PRICE;

  const handleCheckout = async () => {
    setProcessing(true);
    try {
      const result = await startVerifiedCheckout({
        planType: "pro",
        billingCycle: cycle,
        prefill: { email: user?.email || "", name: user?.user_metadata?.owner_name || "" },
        themeColor: "#b45309",
      });
      await queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Payment verified!",
        description: `Ultra Pro is active until ${new Date(result.plan_end_date).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}.`,
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Payment failed";
      if (message !== "dismissed") {
        toast({ title: "Payment not completed", description: message, variant: "destructive" });
      }
    } finally {
      setProcessing(false);
    }
  };

  if (!restaurant) return null;

  return (
    <Card id="ultra" className="border-amber-300 overflow-hidden scroll-mt-20">
      <div className="bg-gradient-to-r from-amber-500/15 to-orange-500/5 px-4 py-2 border-b border-amber-200">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-amber-700" />
          <span className="text-sm font-medium text-amber-800">New: staff, kitchen screen, inventory, outlets and guest offers</span>
        </div>
      </div>
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg md:text-xl flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-600" />
              Ultra Pro Plan
            </CardTitle>
            <CardDescription>Everything in Scale, plus the tools to run a busy kitchen or several outlets</CardDescription>
          </div>
          {isUltraPro && (
            <Badge className="bg-amber-600 hover:bg-amber-700 w-fit">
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
                className={`px-3 py-1.5 rounded-md ${cycle === c ? "bg-amber-600 text-white" : "text-muted-foreground"}`}
              >
                {c === "monthly" ? "Monthly" : "Yearly · 2 months free"}
              </button>
            ))}
          </div>
        </div>
        <div className="text-center pt-2">
          <p className="text-3xl md:text-4xl font-bold text-amber-700">{formatInr(price)}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {cycle === "yearly" ? (
              <>
                /year <s className="ml-1">{formatInr(ULTRA_PRO_MONTHLY_PRICE * 12)}</s>
              </>
            ) : (
              "/month"
            )}
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="grid grid-cols-1 gap-2 md:gap-3">
          {ULTRA_PRO_FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        <Button
          className={
            isUltraPro
              ? "w-full h-12 bg-stone-100 hover:bg-stone-200 text-stone-700"
              : "w-full h-12 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-700 hover:to-orange-600 text-white shadow-lg shadow-amber-500/20"
          }
          size="lg"
          onClick={handleCheckout}
          disabled={processing}
        >
          {processing ? (
            "Processing..."
          ) : isUltraPro ? (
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
        {isUltraPro ? (
          <Link href="/dashboard/ai">
            <Button variant="outline" className="w-full">
              <Bot className="mr-2 h-4 w-4" />
              Open AI Assistant
            </Button>
          </Link>
        ) : (
          <p className="text-center text-xs text-muted-foreground">
            Your payment is verified on our server before the plan is switched on. Upgrading starts a fresh
            Ultra Pro period from today.
          </p>
        )}
        {!isUltraPro && <SalesContact plan="Ultra Pro" compact />}
      </CardContent>
    </Card>
  );
}
