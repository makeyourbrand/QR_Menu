// Shared bits for the Ultra Pro screens: which outlet, my role, and the upgrade / no-access cards.
import type { ReactNode } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Crown, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { roleOf, type MyRole } from "@/lib/ultra";

export function useOutlet() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: ["restaurants"], queryFn: api.getMyRestaurants, enabled: !!user });
  const outlets = (q.data ?? []) as any[];
  const restaurant = outlets[0];
  const end = restaurant?.plan_end_date ? new Date(restaurant.plan_end_date).getTime() : 0;
  const isUltra = restaurant?.plan_type === "pro" && (!restaurant?.plan_end_date || end > Date.now());
  return { restaurant, restaurantId: restaurant?.id as string | undefined, outlets, role: roleOf(restaurant), isUltra, isLoading: q.isLoading };
}

export function UpgradeCard({ feature }: { feature: string }) {
  return (
    <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20">
      <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row gap-5 sm:items-center">
        <div className="h-12 w-12 rounded-xl bg-amber-500/15 text-amber-600 grid place-items-center shrink-0">
          <Crown className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold">{feature} is part of Ultra Pro</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Ultra Pro adds staff logins, a kitchen screen, live inventory with low-stock alerts, guest offers on WhatsApp and more than one outlet.
          </p>
        </div>
        <Button asChild className="bg-amber-600 hover:bg-amber-700 text-white shrink-0">
          <Link href="/dashboard/subscription?plan=ultra">Unlock Ultra Pro</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function NoAccessCard() {
  return (
    <Card>
      <CardContent className="p-8 text-center">
        <Lock className="h-8 w-8 mx-auto text-muted-foreground" />
        <p className="mt-3 font-medium">Your role doesn't include this page</p>
        <p className="text-sm text-muted-foreground mt-1">Ask the owner if you need access.</p>
      </CardContent>
    </Card>
  );
}

/** Renders children only for Ultra Pro outlets and the allowed roles. */
export function UltraGate({ feature, roles, children }: { feature: string; roles?: MyRole[]; children: ReactNode }) {
  const { isLoading, isUltra, role, restaurant } = useOutlet();
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!restaurant) return <NoAccessCard />;
  if (roles && !roles.includes(role)) return <NoAccessCard />;
  if (!isUltra) return <UpgradeCard feature={feature} />;
  return <>{children}</>;
}
