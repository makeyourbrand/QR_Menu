import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";

export function useSubscription() {
  const { user } = useAuth();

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
  const hasPlan = restaurant?.plan_type === "basic" || restaurant?.plan_type === "standard" || restaurant?.plan_type === "pro";
  const isActive = hasPlan && daysRemaining > 0;
  const isExpired = hasPlan && daysRemaining <= 0;
  const isFreeTrial =
    isActive &&
    restaurant?.plan_type === "basic" &&
    (restaurant?.last_payment_amount === 0 ||
      restaurant?.last_payment_amount === null);
  const isStandardOrHigher = (restaurant?.plan_type === 'standard' || restaurant?.plan_type === 'pro') && daysRemaining > 0;
  // Ultra Pro (top tier, includes the AI assistant) is stored as plan_type 'pro'.
  const isUltraPro = restaurant?.plan_type === 'pro' && daysRemaining > 0;

  return {
    restaurant,
    isLoading,
    daysRemaining,
    isActive,
    isExpired,
    isFreeTrial,
    isStandardOrHigher,
    isUltraPro,
    planType: restaurant?.plan_type,
  };
}
