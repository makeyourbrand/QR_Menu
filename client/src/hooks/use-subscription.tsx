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
  const isActive = restaurant?.plan_type === "basic" && daysRemaining > 0;
  const isExpired = restaurant?.plan_type === "basic" && daysRemaining <= 0;
  const isFreeTrial =
    isActive &&
    (restaurant?.last_payment_amount === 0 ||
      restaurant?.last_payment_amount === null);

  return {
    restaurant,
    isLoading,
    daysRemaining,
    isActive,
    isExpired,
    isFreeTrial,
    planType: restaurant?.plan_type,
  };
}
