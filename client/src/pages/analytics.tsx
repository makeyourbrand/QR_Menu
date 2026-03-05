import { useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ScanLine,
  IndianRupee,
  ShoppingCart,
  TrendingUp,
  BarChart3,
  Crown,
  ArrowRight,
  Flame,
  CalendarDays,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useSubscription } from "@/hooks/use-subscription";
import * as api from "@/lib/api";
import { useLocation } from "wouter";

// Time period options
const TIME_PERIODS = [
  { label: "7 Days", value: 7 },
  { label: "30 Days", value: 30 },
  { label: "90 Days", value: 90 },
  { label: "All Time", value: 0 },
] as const;

function getFromDate(days: number): string | undefined {
  if (days === 0) return undefined;
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

// Format currency (Indian Rupees)
function formatCurrency(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount.toFixed(0)}`;
}

export default function AnalyticsPage() {
  const { restaurant, isLoading: subLoading, isStandardOrHigher } = useSubscription();
  const [, setLocation] = useLocation();
  const [timePeriod, setTimePeriod] = useState<number>(30);

  const fromDate = getFromDate(timePeriod);

  // Fetch analytics data
  const { data: analytics, isLoading: dataLoading } = useQuery({
    queryKey: ["analytics", restaurant?.id, timePeriod],
    queryFn: () => api.getAnalyticsData(restaurant!.id, fromDate),
    enabled: !!restaurant && isStandardOrHigher,
  });

  // Show loading
  if (subLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Plan gate — show upgrade prompt for non-Standard/Pro users
  if (!isStandardOrHigher) {
    return (
      <DashboardLayout title="Analytics" description="Insights into your restaurant performance">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="max-w-md w-full border-purple-200 shadow-xl">
            <CardContent className="pt-8 pb-8 text-center space-y-6">
              <div className="w-20 h-20 mx-auto bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center">
                <Crown className="h-10 w-10 text-purple-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-foreground">
                  Unlock Analytics
                </h2>
                <p className="text-muted-foreground">
                  Upgrade to the Growth or Scale plan to access detailed analytics — track QR scans, revenue, popular items, and order trends.
                </p>
              </div>
              <div className="bg-secondary/50 rounded-xl p-4 text-left space-y-2">
                <p className="text-sm font-medium text-muted-foreground mb-3">
                  Analytics includes:
                </p>
                <div className="space-y-2">
                  {[
                    "QR Code Scan Tracking",
                    "Revenue & Sales Reports",
                    "Most Popular Menu Items",
                    "Daily Order Trends",
                  ].map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <BarChart3 className="h-3.5 w-3.5 text-purple-500" />
                      {feature}
                    </div>
                  ))}
                </div>
              </div>
              <Button
                onClick={() => setLocation("/dashboard/subscription")}
                className="w-full h-12 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg"
                size="lg"
              >
                <Crown className="mr-2 h-5 w-5" />
                Upgrade Plan
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Compute analytics metrics
  const orders = analytics?.orders || [];
  const qrScans = analytics?.qrScans || [];

  const totalScans = qrScans.length;
  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Most popular items — aggregate by product_name across all order_items
  const itemMap = new Map<string, { name: string; quantity: number; revenue: number }>();
  orders.forEach((order) => {
    (order.order_items || []).forEach((item) => {
      const existing = itemMap.get(item.product_name) || { name: item.product_name, quantity: 0, revenue: 0 };
      existing.quantity += item.quantity;
      existing.revenue += Number(item.subtotal);
      itemMap.set(item.product_name, existing);
    });
  });
  const popularItems = Array.from(itemMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // Orders per day trend (last N days)
  const dailyOrders = useMemo(() => {
    const daysToShow = timePeriod === 0 ? 30 : Math.min(timePeriod, 30);
    const days: { date: string; label: string; count: number }[] = [];
    const now = new Date();

    for (let i = daysToShow - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      days.push({
        date: dateStr,
        label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        count: 0,
      });
    }

    orders.forEach((order) => {
      const orderDate = new Date(order.created_at).toISOString().split("T")[0];
      const dayEntry = days.find((d) => d.date === orderDate);
      if (dayEntry) dayEntry.count++;
    });

    return days;
  }, [orders, timePeriod]);

  const maxDailyOrders = Math.max(...dailyOrders.map((d) => d.count), 1);

  return (
    <DashboardLayout
      title="Analytics"
      description="Insights into your restaurant performance"
    >
      {/* Time Period Filter */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground mr-1">Period:</span>
        {TIME_PERIODS.map((period) => (
          <Button
            key={period.value}
            variant={timePeriod === period.value ? "default" : "outline"}
            size="sm"
            onClick={() => setTimePeriod(period.value)}
            className={`text-xs h-8 ${
              timePeriod === period.value
                ? "bg-primary text-primary-foreground shadow-md"
                : ""
            }`}
          >
            {period.label}
          </Button>
        ))}
      </div>

      {dataLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* QR Scans */}
            <Card className="relative overflow-hidden border-0 shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-blue-600/5" />
              <CardContent className="relative pt-5 pb-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
                    <ScanLine className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">
                  {totalScans.toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-1">QR Scans</p>
              </CardContent>
            </Card>

            {/* Total Revenue */}
            <Card className="relative overflow-hidden border-0 shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5" />
              <CardContent className="relative pt-5 pb-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                    <IndianRupee className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">
                  {formatCurrency(totalRevenue)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Total Revenue</p>
              </CardContent>
            </Card>

            {/* Total Orders */}
            <Card className="relative overflow-hidden border-0 shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-orange-600/5" />
              <CardContent className="relative pt-5 pb-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center">
                    <ShoppingCart className="h-5 w-5 text-orange-600" />
                  </div>
                </div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">
                  {totalOrders.toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Total Orders</p>
              </CardContent>
            </Card>

            {/* Avg Order Value */}
            <Card className="relative overflow-hidden border-0 shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-purple-600/5" />
              <CardContent className="relative pt-5 pb-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">
                  {formatCurrency(avgOrderValue)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Avg Order Value</p>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row: Popular Items + Orders Trend */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Most Popular Items */}
            <Card className="shadow-lg border-0">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <CardTitle className="text-base md:text-lg">Most Popular Items</CardTitle>
                </div>
                <CardDescription>Top selling items by quantity</CardDescription>
              </CardHeader>
              <CardContent>
                {popularItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No orders yet in this period</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {popularItems.map((item, index) => (
                      <div
                        key={item.name}
                        className="flex items-center gap-3 p-3 rounded-xl bg-secondary/40 hover:bg-secondary/60 transition-colors"
                      >
                        {/* Rank Badge */}
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                            index === 0
                              ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md"
                              : index === 1
                              ? "bg-gradient-to-br from-gray-300 to-gray-400 text-white"
                              : index === 2
                              ? "bg-gradient-to-br from-orange-300 to-orange-400 text-white"
                              : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {index + 1}
                        </div>
                        {/* Item Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.quantity} sold · {formatCurrency(item.revenue)}
                          </p>
                        </div>
                        {/* Quantity Pill */}
                        <div className="bg-primary/10 text-primary px-2.5 py-1 rounded-full text-xs font-semibold shrink-0">
                          {item.quantity}×
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Orders Trend Chart */}
            <Card className="shadow-lg border-0">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-500" />
                  <CardTitle className="text-base md:text-lg">Orders Trend</CardTitle>
                </div>
                <CardDescription>Daily orders over the last {timePeriod === 0 ? 30 : Math.min(timePeriod, 30)} days</CardDescription>
              </CardHeader>
              <CardContent>
                {totalOrders === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <BarChart3 className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No orders yet in this period</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Bar Chart */}
                    <div className="flex items-end gap-[3px] h-40">
                      {dailyOrders.map((day) => (
                        <div
                          key={day.date}
                          className="flex-1 flex flex-col items-center justify-end h-full group relative"
                        >
                          {/* Tooltip */}
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-foreground text-background text-[10px] px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10 shadow-lg">
                            {day.label}: {day.count} orders
                          </div>
                          {/* Bar */}
                          <div
                            className="w-full rounded-t-sm bg-gradient-to-t from-primary to-primary/70 transition-all duration-300 hover:from-primary hover:to-primary/90 min-h-[2px]"
                            style={{
                              height: `${Math.max((day.count / maxDailyOrders) * 100, 2)}%`,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    {/* X axis labels — show first, middle, last */}
                    <div className="flex justify-between text-[10px] text-muted-foreground pt-1">
                      <span>{dailyOrders[0]?.label}</span>
                      <span>{dailyOrders[Math.floor(dailyOrders.length / 2)]?.label}</span>
                      <span>{dailyOrders[dailyOrders.length - 1]?.label}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
