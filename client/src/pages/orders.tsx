import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Clock,
  Phone,
  Hash,
  CheckCircle2,
  Loader2,
  Volume2,
  VolumeX,
  RefreshCw,
  Receipt,
  Banknote,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import * as api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { Order } from "@/lib/supabase";
import type { OrderWithItems } from "@/lib/api";

const PAYMENT_STATUSES = {
  pending: { label: "Unpaid", color: "bg-orange-500" },
  paid: { label: "Paid", color: "bg-green-500" },
};

export default function OrdersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Get restaurant ID
  const { data: restaurants } = useQuery({
    queryKey: ["my-restaurants"],
    queryFn: api.getMyRestaurants,
  });

  const restaurant = restaurants?.[0];
  const restaurantId = restaurant?.id;

  // Fetch orders
  const {
    data: orders,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["orders", restaurantId],
    queryFn: () => api.getOrders(restaurantId!),
    enabled: !!restaurantId,
    refetchInterval: 10000,
  });

  // Subscribe to real-time updates
  useEffect(() => {
    if (!restaurantId) return;

    const channel = api.subscribeToOrders(
      restaurantId,
      (newOrder) => {
        if (soundEnabled && audioRef.current) {
          audioRef.current.play().catch(() => {});
        }

        toast({
          title: "New Order!",
          description: `Order ${newOrder.order_token} - Table ${newOrder.table_number}`,
        });

        queryClient.invalidateQueries({ queryKey: ["orders", restaurantId] });
      },
      () => {
        queryClient.invalidateQueries({ queryKey: ["orders", restaurantId] });
      }
    );

    return () => {
      channel.unsubscribe();
    };
  }, [restaurantId, soundEnabled, queryClient, toast]);

  // Update payment status mutation
  const updatePaymentMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      api.updatePaymentStatus(orderId, status as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", restaurantId] });
      toast({ title: "Payment status updated" });
    },
    onError: () => {
      toast({ title: "Failed to update payment status", variant: "destructive" });
    },
  });

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    }
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Filter orders by search query and payment status
  const filteredOrders = orders?.filter((order) => {
    const matchesSearch = !searchQuery.trim() || order.order_token.toLowerCase().includes(searchQuery.toLowerCase().trim());
    const matchesPayment = paymentFilter === "all" || order.payment_status === paymentFilter;
    return matchesSearch && matchesPayment;
  });

  // Group orders by date
  const groupedOrders = filteredOrders?.reduce((acc, order) => {
    const dateKey = new Date(order.created_at).toDateString();
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(order);
    return acc;
  }, {} as Record<string, OrderWithItems[]>);

  const toggleExpanded = (orderId: string) => {
    setExpandedOrder(expandedOrder === orderId ? null : orderId);
  };

  if (!restaurant) {
    return (
      <DashboardLayout title="Orders" description="Manage incoming orders">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Orders"
      description="Manage incoming orders in real-time"
    >
      {/* Hidden audio element for notification sound */}
      <audio
        ref={audioRef}
        src="https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3"
        preload="auto"
      />

      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search by Token */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search token..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-[150px] sm:w-[180px]"
            />
          </div>

          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-[140px] sm:w-[160px]">
              <SelectValue placeholder="Payment status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="pending">Unpaid</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        <Button
          variant={soundEnabled ? "default" : "outline"}
          size="sm"
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="gap-2"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4" />
              Sound On
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4" />
              Sound Off
            </>
          )}
        </Button>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !orders || orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Receipt className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No orders yet</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Orders will appear here when customers place them
            </p>
          </CardContent>
        </Card>
      ) : filteredOrders?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Search className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No orders found</h3>
            <p className="text-muted-foreground text-sm mt-1">
              No orders match your current filters
            </p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => { setSearchQuery(""); setPaymentFilter("all"); }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedOrders &&
            Object.entries(groupedOrders).map(([dateKey, dateOrders]) => (
              <div key={dateKey}>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">
                  {formatDate(dateOrders[0].created_at)} · {dateOrders.length} order{dateOrders.length !== 1 ? "s" : ""}
                </h3>

                {/* Table */}
                <div className="rounded-lg border bg-card overflow-hidden">
                  {/* Table Header */}
                  <div className="hidden md:grid md:grid-cols-[100px_80px_120px_1fr_100px_120px] gap-4 px-4 py-3 bg-muted/50 text-sm font-medium text-muted-foreground border-b">
                    <span>Token</span>
                    <span>Table</span>
                    <span>Phone</span>
                    <span>Items</span>
                    <span className="text-right">Amount</span>
                    <span className="text-right">Payment</span>
                  </div>

                  {/* Table Rows */}
                  {dateOrders.map((order) => {
                    const paymentConfig =
                      PAYMENT_STATUSES[
                        order.payment_status as keyof typeof PAYMENT_STATUSES
                      ] || PAYMENT_STATUSES.pending;
                    const isExpanded = expandedOrder === order.id;
                    const itemsSummary = order.order_items
                      .map((item) => `${item.quantity}x ${item.product_name}`)
                      .join(", ");

                    return (
                      <div key={order.id}>
                        {/* Desktop Row */}
                        <div
                          className="hidden md:grid md:grid-cols-[100px_80px_120px_1fr_100px_120px] gap-4 px-4 py-3 items-center border-b last:border-b-0 hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => toggleExpanded(order.id)}
                        >
                          {/* Token */}
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base tracking-wider">
                              {order.order_token}
                            </span>
                          </div>

                          {/* Table */}
                          <span className="text-sm">
                            #{order.table_number}
                          </span>

                          {/* Phone */}
                          <span className="text-sm text-muted-foreground">
                            {order.customer_phone}
                          </span>

                          {/* Items Summary */}
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm truncate">
                              {itemsSummary}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                            )}
                          </div>

                          {/* Amount */}
                          <span className="text-sm font-medium text-right">
                            ₹{Number(order.total_amount).toFixed(0)}
                          </span>

                          {/* Payment Status + Action */}
                          <div className="flex items-center justify-end gap-2">
                            {order.payment_status === "pending" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs border-green-500 text-green-600 hover:bg-green-50"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updatePaymentMutation.mutate({
                                    orderId: order.id,
                                    status: "paid",
                                  });
                                }}
                                disabled={updatePaymentMutation.isPending}
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Mark Paid
                              </Button>
                            ) : (
                              <Badge className="bg-green-500 text-white">
                                <Banknote className="h-3 w-3 mr-1" />
                                Paid
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Desktop Expanded Details */}
                        {isExpanded && (
                          <div className="hidden md:block px-4 py-3 bg-muted/20 border-b last:border-b-0">
                            <div className="grid grid-cols-2 gap-4 max-w-lg">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Order Time</p>
                                <p className="text-sm">{formatTime(order.created_at)}</p>
                              </div>
                              {order.customer_notes && (
                                <div className="col-span-2">
                                  <p className="text-xs text-muted-foreground mb-1">Customer Notes</p>
                                  <p className="text-sm">{order.customer_notes}</p>
                                </div>
                              )}
                            </div>
                            <div className="mt-3">
                              <p className="text-xs text-muted-foreground mb-2">Items</p>
                              <div className="space-y-1">
                                {order.order_items.map((item) => (
                                  <div key={item.id} className="flex justify-between text-sm max-w-sm">
                                    <span>{item.quantity}x {item.product_name}</span>
                                    <span className="text-muted-foreground">₹{Number(item.subtotal).toFixed(0)}</span>
                                  </div>
                                ))}
                                <div className="flex justify-between text-sm font-medium pt-2 border-t max-w-sm">
                                  <span>Total</span>
                                  <span>₹{Number(order.total_amount).toFixed(0)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Mobile Row */}
                        <div
                          className="md:hidden px-4 py-3 border-b last:border-b-0"
                          onClick={() => toggleExpanded(order.id)}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-lg tracking-wider">
                                {order.order_token}
                              </span>
                              <span className="text-sm text-muted-foreground flex items-center gap-1">
                                <Hash className="h-3 w-3" />
                                {order.table_number}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {order.payment_status === "pending" ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs border-green-500 text-green-600 hover:bg-green-50"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePaymentMutation.mutate({
                                      orderId: order.id,
                                      status: "paid",
                                    });
                                  }}
                                  disabled={updatePaymentMutation.isPending}
                                >
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Paid
                                </Button>
                              ) : (
                                <Badge className="bg-green-500 text-white text-xs">
                                  Paid
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground truncate max-w-[60%]">
                              {itemsSummary}
                            </span>
                            <span className="font-medium">
                              ₹{Number(order.total_amount).toFixed(0)}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatTime(order.created_at)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {order.customer_phone}
                            </span>
                          </div>

                          {/* Mobile Expanded Details */}
                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t space-y-2">
                              {order.customer_notes && (
                                <p className="text-xs text-muted-foreground">
                                  Note: {order.customer_notes}
                                </p>
                              )}
                              <div className="space-y-1">
                                {order.order_items.map((item) => (
                                  <div key={item.id} className="flex justify-between text-sm">
                                    <span>{item.quantity}x {item.product_name}</span>
                                    <span className="text-muted-foreground">₹{Number(item.subtotal).toFixed(0)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}
    </DashboardLayout>
  );
}
