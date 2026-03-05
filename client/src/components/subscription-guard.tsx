import { useEffect } from "react";
import { useLocation } from "wouter";
import { useSubscription } from "@/hooks/use-subscription";
import { Lock, CreditCard, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface SubscriptionGuardProps {
  children: React.ReactNode;
}

export function SubscriptionGuard({ children }: SubscriptionGuardProps) {
  const { isExpired, isLoading, restaurant } = useSubscription();
  const [, setLocation] = useLocation();

  // Show loading state while checking subscription
  if (isLoading || !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show lock screen if expired
  if (isExpired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20 p-4">
        <Card className="max-w-md w-full border-amber-200 shadow-xl">
          <CardContent className="pt-8 pb-8 text-center space-y-6">
            {/* Lock Icon */}
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-amber-100 to-orange-100 rounded-full flex items-center justify-center">
              <Lock className="h-10 w-10 text-amber-600" />
            </div>

            {/* Title & Description */}
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-foreground">
                Your Plan Has Expired
              </h2>
              <p className="text-muted-foreground">
                Your Starter plan subscription has ended. Renew now to continue
                managing your digital menu, QR codes, and restaurant profile.
              </p>
            </div>

            {/* Features Locked */}
            <div className="bg-secondary/50 rounded-xl p-4 text-left space-y-2">
              <p className="text-sm font-medium text-muted-foreground mb-3">
                Features currently locked:
              </p>
              <div className="space-y-2">
                {[
                  "Menu Management",
                  "QR Code Generator",
                  "Restaurant Profile",
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <Lock className="h-3.5 w-3.5 text-amber-500" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>

            {/* CTA Button */}
            <Button
              onClick={() => setLocation("/dashboard/subscription")}
              className="w-full h-12 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white shadow-lg"
              size="lg"
            >
              <CreditCard className="mr-2 h-5 w-5" />
              Renew Subscription
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            {/* Pricing reminder */}
            <p className="text-xs text-muted-foreground">
              Starting at just ₹199/month or ₹1,912/year (20% off)
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Subscription is active, render children
  return <>{children}</>;
}
