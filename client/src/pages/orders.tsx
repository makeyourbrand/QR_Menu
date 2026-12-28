import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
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
  Plus,
  Printer,
  X,
  Minus,
  ShoppingBag,
  Utensils,
  ArrowLeft,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import * as api from "@/lib/api";
import { onChange } from "@/lib/ultra";

// Tobacco can't be sold to anyone under 18 (COTPA, section 6)
const TOBACCO = /\b(cig|cigs|cigarette|cigarettes|tobacco|beedi|bidi|hookah|cigar|gutkha|khaini)\b/i;
import { useToast } from "@/hooks/use-toast";
import type { Order, Product, Category } from "@/lib/supabase";
import type { OrderWithItems } from "@/lib/api";

const PAYMENT_STATUSES = {
  pending: { label: "Unpaid", color: "bg-orange-500" },
  paid: { label: "Paid", color: "bg-green-500" },
};

// Print bill helper — opens a thermal-receipt-style print window
function printBill(order: OrderWithItems, restaurantName: string) {
  const w = window.open("", "_blank", "width=350,height=600");
  if (!w) return;
  const date = new Date(order.created_at);
  const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  w.document.write(`<!DOCTYPE html><html><head><title>Bill - ${order.order_token}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Courier New',monospace;width:280px;margin:0 auto;padding:16px 8px;font-size:12px;color:#000}
.center{text-align:center}.bold{font-weight:bold}.line{border-top:1px dashed #000;margin:8px 0}
.row{display:flex;justify-content:space-between;padding:2px 0}
.header{font-size:16px;font-weight:bold;margin-bottom:2px}
.items{margin:4px 0}.total{font-size:14px;font-weight:bold}
@media print{body{width:100%}@page{margin:0;size:80mm auto}}
</style></head><body>
<div class="center"><div class="header">${restaurantName}</div>
<div>Order Receipt</div></div><div class="line"></div>
<div class="row"><span>Token:</span><span class="bold">${order.order_token}</span></div>
<div class="row"><span>Table:</span><span>${order.table_number === 0 ? "Counter" : `#${order.table_number}`}</span></div>
<div class="row"><span>Date:</span><span>${dateStr}</span></div>
<div class="row"><span>Time:</span><span>${timeStr}</span></div>
<div class="row"><span>Phone:</span><span>${order.customer_phone || "-"}</span></div>
<div class="line"></div>
<div class="items"><div class="row bold"><span>Item</span><span>Amt</span></div>
${order.order_items.map(i => `<div class="row"><span>${i.quantity}x ${i.product_name}</span><span>₹${Number(i.subtotal).toFixed(0)}</span></div>`).join("")}
</div><div class="line"></div>
${order.order_type === 'takeaway' ? `<div class="row"><span>Packaging Fee</span><span>₹20</span></div><div class="line"></div>` : ''}
<div class="row total"><span>TOTAL</span><span>₹${Number(order.total_amount).toFixed(0)}</span></div>
<div class="row"><span>Payment:</span><span>${order.payment_status === "paid" ? "PAID" : "UNPAID"}</span></div>
${order.customer_notes ? `<div class="line"></div><div>Note: ${order.customer_notes}</div>` : ""}
<div class="line"></div><div class="center" style="margin-top:8px;font-size:10px">Thank you for your visit!</div>
</body></html>`);
  w.document.close();
  setTimeout(() => { w.print(); }, 300);
}

// Add Order Dialog Component
function AddOrderDialog({ restaurantId, restaurantName, open, onOpenChange }: {
  restaurantId: string; restaurantName: string; open: boolean; onOpenChange: (v: boolean) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [tableNumber, setTableNumber] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedItems, setSelectedItems] = useState<Array<{ product: Product; quantity: number }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'cart'>('menu');

  useEffect(() => {
    if (!open) {
      setTableNumber("");
      setCustomerPhone("");
      setCustomerNotes("");
      setSelectedItems([]);
      setSelectedCategoryId("all");
      setItemSearch("");
      setOrderType("dine_in");
      setActiveTab("menu");
    }
  }, [open]);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", restaurantId],
    queryFn: () => api.getCategories(restaurantId),
    enabled: open && !!restaurantId,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products", restaurantId],
    queryFn: () => api.getProducts(restaurantId),
    enabled: open && !!restaurantId,
  });

  const hasCounterItems = products.some(p => (p as any).counter_only && p.is_available);
  const filteredProducts = products.filter(p => {
    if (!p.is_available) return false;
    if (selectedCategoryId === "counter") { if (!(p as any).counter_only) return false; }
    else if (selectedCategoryId !== "all" && p.category_id !== selectedCategoryId) return false;
    if (itemSearch && !p.name.toLowerCase().includes(itemSearch.toLowerCase())) return false;
    return true;
  });

  const addItem = (product: Product) => {
    setSelectedItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) return prev.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setSelectedItems(prev => prev.map(i => {
      if (i.product.id !== productId) return i;
      const newQty = i.quantity + delta;
      return newQty <= 0 ? i : { ...i, quantity: newQty };
    }));
  };

  const removeItem = (productId: string) => {
    setSelectedItems(prev => prev.filter(i => i.product.id !== productId));
  };

  const total = selectedItems.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0);

  const handleSubmit = async (quickBill: boolean = false) => {
    if (selectedItems.length === 0) {
      toast({ title: "No items selected", description: "Please add at least one item.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const order = await api.createOrder(restaurantId, {
        table_number: orderType === 'dine_in' ? (tableNumber ? Number(tableNumber) : 0) : 0,
        customer_phone: customerPhone || "",
        customer_notes: customerNotes || undefined,
        order_type: orderType,
        status: quickBill ? "completed" : "confirmed",
        payment_status: quickBill ? "paid" : "pending",
        items: selectedItems.map(i => ({
          product_id: i.product.id,
          product_name: i.product.name,
          product_price: Number(i.product.price),
          quantity: i.quantity,
        }))
      }, restaurantName);

      queryClient.invalidateQueries({ queryKey: ["orders", restaurantId] });
      toast({ 
        title: quickBill ? "Bill Generated & Paid!" : "Order created!", 
        description: `${orderType === 'takeaway' ? "Takeaway" : (!tableNumber || Number(tableNumber) === 0 ? "Counter" : `Table #${tableNumber}`)} — ₹${total.toFixed(0)}` 
      });

      if (quickBill) {
        // Build receipt payload matching printBill expectation
        const printPayload = {
          ...order,
          order_items: selectedItems.map(i => ({
            id: i.product.id,
            order_id: order.id,
            product_id: i.product.id,
            product_name: i.product.name,
            product_price: Number(i.product.price),
            quantity: i.quantity,
            subtotal: Number(i.product.price) * i.quantity
          }))
        };
        printBill(printPayload as any, restaurantName);
      }

      onOpenChange(false);
      setTableNumber(""); setCustomerPhone(""); setCustomerNotes(""); setSelectedItems([]); setSelectedCategoryId("all"); setItemSearch(""); setOrderType("dine_in");
    } catch (err: any) {
      toast({ title: "Failed", description: err.message || "Could not create order", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] h-[720px] flex flex-col p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            New Order & Quick Bill
          </DialogTitle>
          <DialogDescription>
            Select items to generate a bill. Table and phone details are optional.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Left Panel: Available Items */}
          <div className={`flex-1 md:w-3/5 flex flex-col border-r h-full overflow-hidden p-4 min-h-0 bg-background ${
            activeTab === "menu" ? "flex" : "hidden md:flex"
          }`}>
            {/* Category and Search Row */}
            <div className="flex flex-col gap-3 mb-4 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search items..."
                  value={itemSearch}
                  onChange={e => setItemSearch(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>
              
              {/* Categories Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
                <Button
                  key="all"
                  variant={selectedCategoryId === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategoryId("all")}
                  className={`rounded-full px-4 text-xs font-semibold shrink-0 transition-all ${
                    selectedCategoryId === "all"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "hover:bg-secondary/80 text-muted-foreground hover:text-foreground hover:border-secondary-foreground/20"
                  }`}
                >
                  All
                </Button>
                {hasCounterItems && (
                  <Button
                    key="counter"
                    variant={selectedCategoryId === "counter" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategoryId("counter")}
                    className={`rounded-full px-4 text-xs font-semibold shrink-0 transition-all ${
                      selectedCategoryId === "counter" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    }`}
                    title="Items only staff can add: not on the QR menu"
                  >
                    Counter
                  </Button>
                )}
                {categories.map(cat => (
                  <Button
                    key={cat.id}
                    variant={selectedCategoryId === cat.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`rounded-full px-4 text-xs font-semibold shrink-0 whitespace-nowrap transition-all ${
                      selectedCategoryId === cat.id
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "hover:bg-secondary/80 text-muted-foreground hover:text-foreground hover:border-secondary-foreground/20"
                    }`}
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Items Grid */}
            <div className="flex-1 overflow-y-auto pr-1">
              {filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground border border-dashed rounded-xl p-8 bg-muted/10">
                  <Search className="h-8 w-8 mb-2 stroke-1 text-muted-foreground/60" />
                  <p className="text-sm font-medium">No available items found</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">Try clearing your search filter</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {filteredProducts.map(p => {
                    const cartItem = selectedItems.find(i => i.product.id === p.id);
                    const qty = cartItem ? cartItem.quantity : 0;
                    return (
                      <button
                        key={p.id}
                        onClick={() => addItem(p)}
                        className={`group relative flex flex-col justify-between p-3.5 rounded-xl border text-left transition-all duration-200 ${
                          qty > 0
                            ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                            : "hover:border-primary/50 hover:bg-secondary/30 hover:shadow-sm bg-card"
                        }`}
                      >
                        <div className="flex flex-col gap-1 w-full">
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-semibold text-sm line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                              {p.name}
                            </span>
                            {p.is_veg !== undefined && (
                              <span
                                className={`h-2.5 w-2.5 rounded-full shrink-0 mt-0.5 border ${
                                  p.is_veg ? "bg-green-500 border-green-200" : "bg-red-500 border-red-200"
                                }`}
                                title={p.is_veg ? "Veg" : "Non-Veg"}
                              />
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground font-medium mt-1">
                            ₹{Number(p.price).toFixed(0)}
                            {(p as any).counter_only && <span className="ml-1.5 rounded bg-slate-100 dark:bg-slate-800 px-1 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">counter</span>}
                          </span>
                        </div>
                        {qty > 0 && (
                          <Badge className="absolute -top-1.5 -right-1.5 h-5 min-w-[20px] px-1 rounded-full flex items-center justify-center bg-primary text-primary-foreground font-bold text-xs shadow-md border-2 border-background animate-in zoom-in-50 duration-200">
                            {qty}
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Checkout Floating Bar */}
            {selectedItems.length > 0 && (
              <div className="md:hidden p-3 bg-card border-t shrink-0">
                <Button
                  onClick={() => setActiveTab("cart")}
                  className="w-full h-11 bg-primary text-primary-foreground font-semibold flex justify-between items-center px-4 rounded-xl shadow-md"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4" />
                    <span>{selectedItems.reduce((acc, i) => acc + i.quantity, 0)} items</span>
                  </span>
                  <span>View Cart (₹{total.toFixed(0)}) →</span>
                </Button>
              </div>
            )}
          </div>

          {/* Right Panel: Cart & Details */}
          <div className={`md:w-2/5 flex flex-col h-full overflow-hidden bg-muted/5 border-t md:border-t-0 min-h-0 ${
            activeTab === "cart" ? "flex" : "hidden md:flex"
          }`}>
            {/* Mobile Back to Menu Header */}
            <div className="md:hidden p-3 border-b bg-card flex items-center justify-between shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("menu")}
                className="gap-2 text-muted-foreground dark:text-stone-300 font-semibold"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Menu
              </Button>
              <span className="text-sm font-bold">Cart (₹{total.toFixed(0)})</span>
            </div>

            {/* Selected Items / Cart */}
            <div className="flex-1 flex flex-col p-4 overflow-hidden min-h-0">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 shrink-0 text-muted-foreground">
                <span>Selected Items</span>
                {selectedItems.length > 0 && (
                  <Badge variant="secondary" className="font-bold px-1.5 py-0 h-5">
                    {selectedItems.reduce((acc, i) => acc + i.quantity, 0)}
                  </Badge>
                )}
              </h4>
              
              <div className="flex-1 overflow-y-auto min-h-0 border rounded-lg bg-card divide-y">
                {selectedItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center p-6 text-muted-foreground text-center">
                    <ShoppingBag className="h-8 w-8 mb-2 stroke-1 text-muted-foreground/50" />
                    <p className="text-sm font-medium">Cart is empty</p>
                    <p className="text-xs text-muted-foreground mt-1">Click items on the left to add</p>
                  </div>
                ) : (
                  selectedItems.map(i => (
                    <div key={i.product.id} className="flex items-center justify-between p-3 hover:bg-muted/10 transition-colors">
                      <div className="flex-1 min-w-0 pr-2">
                        <p className="text-sm font-semibold truncate">{i.product.name}</p>
                        <p className="text-xs text-muted-foreground">₹{Number(i.product.price).toFixed(0)} each</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQty(i.product.id, -1)}
                          className="h-6 w-6 rounded border flex items-center justify-center hover:bg-secondary transition-colors"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-sm w-6 text-center font-bold">{i.quantity}</span>
                        <button
                          onClick={() => updateQty(i.product.id, 1)}
                          className="h-6 w-6 rounded border flex items-center justify-center hover:bg-secondary transition-colors"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => removeItem(i.product.id)}
                          className="h-6 w-6 rounded flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors ml-1"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {selectedItems.some(i => TOBACCO.test(i.product.name)) && (
                <p className="mx-2 mb-2 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-2.5 py-1.5 text-xs text-amber-800 dark:text-amber-300">
                  Tobacco on this bill: check the buyer is 18 or older.
                </p>
              )}
              {selectedItems.length > 0 && (
                <div className="w-full border-t pt-3 space-y-1.5 px-2 shrink-0">
                  {orderType === 'takeaway' ? (
                    <>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Subtotal</span>
                        <span>₹{total.toFixed(0)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Packaging Fee</span>
                        <span>₹20</span>
                      </div>
                      <div className="flex justify-between font-bold text-base pt-1.5 border-t">
                        <span>Grand Total</span>
                        <span className="text-primary text-lg">₹{(total + 20).toFixed(0)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between items-center font-bold text-base">
                      <span className="text-muted-foreground text-sm">Total Amount</span>
                      <span className="text-primary text-lg">₹{total.toFixed(0)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Form details & Submit Buttons */}
            <div className="p-4 border-t bg-card shrink-0 space-y-3">
              {/* Order Option Selector */}
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Order Option</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={orderType === 'dine_in' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setOrderType('dine_in')}
                    className="h-8 text-xs font-semibold"
                  >
                    <Utensils className="h-3.5 w-3.5 mr-1.5" />
                    Dine In
                  </Button>
                  <Button
                    type="button"
                    variant={orderType === 'takeaway' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setOrderType('takeaway')}
                    className="h-8 text-xs font-semibold"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 mr-1.5" />
                    Takeaway
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-muted-foreground">Table Number</Label>
                  {orderType === 'dine_in' ? (
                    <Input
                      type="number"
                      placeholder="Table #"
                      value={tableNumber}
                      onChange={e => setTableNumber(e.target.value)}
                      className="h-9 text-sm focus-visible:ring-primary"
                    />
                  ) : (
                    <Input
                      disabled
                      value="Counter"
                      className="h-9 text-sm bg-muted/30 cursor-not-allowed"
                    />
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-muted-foreground">Phone Number</Label>
                  <Input
                    type="tel"
                    placeholder="Optional"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    className="h-9 text-sm focus-visible:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Notes (optional)</Label>
                <Input
                  placeholder="Special instructions..."
                  value={customerNotes}
                  onChange={e => setCustomerNotes(e.target.value)}
                  className="h-9 text-sm focus-visible:ring-primary"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => handleSubmit(false)}
                  disabled={isSubmitting || selectedItems.length === 0}
                  className="flex-1 text-sm h-10 hover:bg-secondary"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Place Order Only"
                  )}
                </Button>
                <Button
                  type="button"
                  onClick={() => handleSubmit(true)}
                  disabled={isSubmitting || selectedItems.length === 0}
                  className="flex-1 gap-1.5 text-sm h-10"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Printer className="h-4 w-4" />
                      Generate Bill
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Add Items to Existing Order Dialog
function AddItemsToOrderDialog({ restaurantId, order, open, onOpenChange }: {
  restaurantId: string; order: OrderWithItems; open: boolean; onOpenChange: (v: boolean) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [itemSearch, setItemSearch] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedItems, setSelectedItems] = useState<Array<{ product: Product; quantity: number }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'cart'>('menu');

  useEffect(() => {
    if (!open) {
      setSelectedItems([]);
      setItemSearch("");
      setSelectedCategoryId("all");
      setActiveTab("menu");
    }
  }, [open]);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", restaurantId],
    queryFn: () => api.getCategories(restaurantId),
    enabled: open && !!restaurantId,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products", restaurantId],
    queryFn: () => api.getProducts(restaurantId),
    enabled: open && !!restaurantId,
  });

  const filteredProducts = products.filter(p => {
    if (!p.is_available) return false;
    if (selectedCategoryId !== "all" && p.category_id !== selectedCategoryId) return false;
    if (itemSearch && !p.name.toLowerCase().includes(itemSearch.toLowerCase())) return false;
    return true;
  });

  const addItem = (product: Product) => {
    setSelectedItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) return prev.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setSelectedItems(prev => prev.map(i => {
      if (i.product.id !== productId) return i;
      const newQty = i.quantity + delta;
      return newQty <= 0 ? i : { ...i, quantity: newQty };
    }));
  };

  const removeItem = (productId: string) => {
    setSelectedItems(prev => prev.filter(i => i.product.id !== productId));
  };

  const addedTotal = selectedItems.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0);

  const handleSubmit = async () => {
    if (selectedItems.length === 0) {
      toast({ title: "No items selected", description: "Add at least one item.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      await api.addItemsToOrder(
        order.id,
        selectedItems.map(i => ({
          product_id: i.product.id,
          product_name: i.product.name,
          product_price: Number(i.product.price),
          quantity: i.quantity,
        }))
      );
      queryClient.invalidateQueries({ queryKey: ["orders", restaurantId] });
      toast({ title: "Items added!", description: `Added ${selectedItems.length} item(s) — +₹${addedTotal.toFixed(0)}` });
      onOpenChange(false);
      setSelectedItems([]);
      setItemSearch("");
    } catch (err: any) {
      toast({ title: "Failed", description: err.message || "Could not add items", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] h-[720px] flex flex-col p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            Add Items to Order {order.order_token}
          </DialogTitle>
          <DialogDescription>
            Add more items to this order ({order.table_number === 0 ? "Counter" : `Table #${order.table_number}`}). Current total: ₹{Number(order.total_amount).toFixed(0)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Left Panel: Available Items */}
          <div className={`flex-1 md:w-3/5 flex flex-col border-r h-full overflow-hidden p-4 min-h-0 bg-background ${
            activeTab === "menu" ? "flex" : "hidden md:flex"
          }`}>
            {/* Category and Search Row */}
            <div className="flex flex-col gap-3 mb-4 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search items..."
                  value={itemSearch}
                  onChange={e => setItemSearch(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>

              {/* Categories Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
                <Button
                  key="all"
                  variant={selectedCategoryId === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategoryId("all")}
                  className={`rounded-full px-4 text-xs font-semibold shrink-0 transition-all ${
                    selectedCategoryId === "all"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "hover:bg-secondary/80 text-muted-foreground hover:text-foreground hover:border-secondary-foreground/20"
                  }`}
                >
                  All
                </Button>
                {categories.map(cat => (
                  <Button
                    key={cat.id}
                    variant={selectedCategoryId === cat.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`rounded-full px-4 text-xs font-semibold shrink-0 whitespace-nowrap transition-all ${
                      selectedCategoryId === cat.id
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "hover:bg-secondary/80 text-muted-foreground hover:text-foreground hover:border-secondary-foreground/20"
                    }`}
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Items Grid */}
            <div className="flex-1 overflow-y-auto pr-1">
              {filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground border border-dashed rounded-xl p-8 bg-muted/10">
                  <Search className="h-8 w-8 mb-2 stroke-1 text-muted-foreground/60" />
                  <p className="text-sm font-medium">No available items found</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">Try clearing your search filter</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {filteredProducts.map(p => {
                    const cartItem = selectedItems.find(i => i.product.id === p.id);
                    const qty = cartItem ? cartItem.quantity : 0;
                    return (
                      <button
                        key={p.id}
                        onClick={() => addItem(p)}
                        className={`group relative flex flex-col justify-between p-3.5 rounded-xl border text-left transition-all duration-200 ${
                          qty > 0
                            ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                            : "hover:border-primary/50 hover:bg-secondary/30 hover:shadow-sm bg-card"
                        }`}
                      >
                        <div className="flex flex-col gap-1 w-full">
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-semibold text-sm line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                              {p.name}
                            </span>
                            {p.is_veg !== undefined && (
                              <span
                                className={`h-2.5 w-2.5 rounded-full shrink-0 mt-0.5 border ${
                                  p.is_veg ? "bg-green-500 border-green-200" : "bg-red-500 border-red-200"
                                }`}
                                title={p.is_veg ? "Veg" : "Non-Veg"}
                              />
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground font-medium mt-1">
                            ₹{Number(p.price).toFixed(0)}
                          </span>
                        </div>
                        {qty > 0 && (
                          <Badge className="absolute -top-1.5 -right-1.5 h-5 min-w-[20px] px-1 rounded-full flex items-center justify-center bg-primary text-primary-foreground font-bold text-xs shadow-md border-2 border-background animate-in zoom-in-50 duration-200">
                            {qty}
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Checkout Floating Bar */}
            {selectedItems.length > 0 && (
              <div className="md:hidden p-3 bg-card border-t shrink-0">
                <Button
                  onClick={() => setActiveTab("cart")}
                  className="w-full h-11 bg-primary text-primary-foreground font-semibold flex justify-between items-center px-4 rounded-xl shadow-md"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4" />
                    <span>{selectedItems.reduce((acc, i) => acc + i.quantity, 0)} items</span>
                  </span>
                  <span>View New Items (+₹{addedTotal.toFixed(0)}) →</span>
                </Button>
              </div>
            )}
          </div>

          {/* Right Panel: Cart & Order Details */}
          <div className={`md:w-2/5 flex flex-col h-full overflow-hidden bg-muted/5 border-t md:border-t-0 min-h-0 ${
            activeTab === "cart" ? "flex" : "hidden md:flex"
          }`}>
            {/* Mobile Back to Menu Header */}
            <div className="md:hidden p-3 border-b bg-card flex items-center justify-between shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("menu")}
                className="gap-2 text-muted-foreground dark:text-stone-300 font-semibold"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Menu
              </Button>
              <span className="text-sm font-bold">New Items (₹{addedTotal.toFixed(0)})</span>
            </div>

            {/* Current Items */}
            <div className="p-4 border-b shrink-0 bg-muted/20">
              <p className="text-xs font-semibold text-muted-foreground mb-2">Current Items</p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {order.order_items.map(item => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span>{item.quantity}x {item.product_name}</span>
                    <span className="text-muted-foreground">₹{Number(item.subtotal).toFixed(0)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected New Items */}
            <div className="flex-1 flex flex-col p-4 overflow-hidden min-h-0">
              <h4 className="text-xs font-semibold mb-2 flex items-center gap-1.5 shrink-0 text-muted-foreground">
                <span>New Items to Add</span>
                {selectedItems.length > 0 && (
                  <Badge variant="secondary" className="font-bold px-1.5 py-0 h-5">
                    {selectedItems.reduce((acc, i) => acc + i.quantity, 0)}
                  </Badge>
                )}
              </h4>

              <div className="flex-1 overflow-y-auto min-h-0 border rounded-lg bg-card divide-y">
                {selectedItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center p-6 text-muted-foreground text-center">
                    <ShoppingBag className="h-8 w-8 mb-2 stroke-1 text-muted-foreground/50" />
                    <p className="text-sm font-medium">No new items selected</p>
                    <p className="text-xs text-muted-foreground/80 mt-1">Select items from the left grid</p>
                  </div>
                ) : (
                  selectedItems.map(i => (
                    <div key={i.product.id} className="flex items-center justify-between px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{i.product.name}</p>
                        <p className="text-xs text-muted-foreground">₹{Number(i.product.price).toFixed(0)} each</p>
                      </div>
                      <div className="flex items-center gap-1.5 ml-3">
                        <button onClick={() => updateQty(i.product.id, -1)} className="h-6 w-6 rounded border flex items-center justify-center hover:bg-secondary"><Minus className="h-3 w-3" /></button>
                        <span className="text-sm w-6 text-center font-medium">{i.quantity}</span>
                        <button onClick={() => updateQty(i.product.id, 1)} className="h-6 w-6 rounded border flex items-center justify-center hover:bg-secondary"><Plus className="h-3 w-3" /></button>
                        <button onClick={() => removeItem(i.product.id)} className="h-6 w-6 rounded flex items-center justify-center text-red-500 hover:bg-red-50 ml-1"><X className="h-3 w-3" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Totals & Submit */}
            <div className="p-4 border-t bg-card space-y-3 shrink-0">
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <div className="flex justify-between font-medium">
                  <span>Current Total</span><span>₹{Number(order.total_amount).toFixed(0)}</span>
                </div>
                <div className="flex justify-between font-semibold text-foreground">
                  <span>Additional Total</span><span>+₹{addedTotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-primary pt-1.5 border-t border-dashed">
                  <span>New Order Total</span><span>₹{(Number(order.total_amount) + addedTotal).toFixed(0)}</span>
                </div>
              </div>

              <Button onClick={handleSubmit} disabled={isSubmitting || selectedItems.length === 0} className="w-full">
                {isSubmitting ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Adding...</>
                ) : (
                  `Add Items — +₹${addedTotal.toFixed(0)}`
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function OrdersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [showAddOrder, setShowAddOrder] = useState(false);
  const [addItemsOrder, setAddItemsOrder] = useState<OrderWithItems | null>(null);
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

    // Kitchen screen on this device moved a ticket: show it here at once.
    const off = onChange("orders", restaurantId, () => queryClient.invalidateQueries({ queryKey: ["orders", restaurantId] }));

    return () => {
      off();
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

      {/* Add Order Dialog */}
      <AddOrderDialog
        restaurantId={restaurantId!}
        restaurantName={restaurant.name}
        open={showAddOrder}
        onOpenChange={setShowAddOrder}
      />

      {/* Add Items to Order Dialog */}
      {addItemsOrder && (
        <AddItemsToOrderDialog
          restaurantId={restaurantId!}
          order={addItemsOrder}
          open={!!addItemsOrder}
          onOpenChange={(v) => { if (!v) setAddItemsOrder(null); }}
        />
      )}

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

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setShowAddOrder(true)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            New Order
          </Button>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {dateOrders.map((order) => {
                    const paymentConfig =
                      PAYMENT_STATUSES[
                        order.payment_status as keyof typeof PAYMENT_STATUSES
                      ] || PAYMENT_STATUSES.pending;
                    const itemsSummary = order.order_items
                      .map((item) => `${item.quantity}x ${item.product_name}`)
                      .join(", ");

                    return (
                      <Card key={order.id} className="relative flex flex-col justify-between overflow-hidden shadow-sm border border-border/80 bg-card hover:shadow-md transition-shadow">
                        {/* Ticket Header */}
                        <div className="p-4 pb-3 flex items-center justify-between border-b bg-muted/30">
                          <span className="font-bold text-base text-foreground dark:text-stone-150">
                            {order.order_type === 'takeaway' ? 'Takeaway' : (order.table_number === 0 ? "Counter" : `Table #${order.table_number}`)}
                          </span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTime(order.created_at)}
                          </span>
                        </div>

                        {/* Ticket Body */}
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            {/* Token Block */}
                            <div className="flex items-baseline justify-between mb-3">
                              <span className="text-2xl font-black tracking-wider text-foreground dark:text-stone-50">
                                {order.order_token}
                              </span>
                              {order.customer_phone && (
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  {order.customer_phone}
                                </span>
                              )}
                            </div>
                            {(order as any).customer_name && (
                              <p className="-mt-2 mb-1 text-xs text-muted-foreground">{(order as any).customer_name}</p>
                            )}
                            {(order as any).confirm_at && new Date((order as any).confirm_at).getTime() > Date.now() && (
                              <p className="mt-1 inline-block rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-medium">
                                Guest can still add items (kitchen sees it in under 30 s)
                              </p>
                            )}

                            {/* Dashed line */}
                            <div className="border-t border-dashed my-3 border-border dark:border-stone-700" />

                            {/* Items List */}
                            <div className="space-y-2">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Items</p>
                              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                                {order.order_items.map((item) => (
                                  <div key={item.id} className="flex justify-between text-sm leading-snug">
                                    <span className="font-medium text-foreground dark:text-stone-150">
                                      {item.quantity}x {item.product_name}
                                    </span>
                                    <span className="text-muted-foreground text-xs font-mono">
                                      ₹{Number(item.subtotal).toFixed(0)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Notes if any */}
                            {order.customer_notes && (
                              <div className="mt-3 p-2 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-lg">
                                <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase">Note</p>
                                <p className="text-xs text-amber-900 dark:text-amber-300 leading-tight mt-0.5">
                                  {order.customer_notes}
                                </p>
                              </div>
                            )}
                          </div>

                          <div>
                            {/* Dashed line */}
                            <div className="border-t border-dashed my-3 border-border dark:border-stone-700" />

                            {/* Total Amount & Payment Badge */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex flex-col">
                                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Total</span>
                                <span className="text-lg font-extrabold text-primary">
                                  ₹{Number(order.total_amount).toFixed(0)}
                                </span>
                              </div>
                              <div>
                                {order.payment_status === "paid" ? (
                                  <Badge className="bg-success/10 text-success border-success/20 gap-1 py-0.5 px-2">
                                    <Banknote className="h-3 w-3" />
                                    Paid
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="[border-color:hsl(var(--warning)/0.35)] text-warning bg-warning/[0.06] py-0.5 px-2">
                                    Unpaid
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Ticket Footer Action Buttons */}
                        <div className="p-3 bg-muted/10 border-t flex gap-2">
                          {order.payment_status === "pending" && (
                            <Button
                              size="sm"
                              className="flex-1 text-xs h-8"
                              onClick={(e) => {
                                e.stopPropagation();
                                updatePaymentMutation.mutate({
                                  orderId: order.id,
                                  status: "paid",
                                });
                              }}
                              disabled={updatePaymentMutation.isPending}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              Collect Cash
                            </Button>
                          )}
                          {order.payment_status === "pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAddItemsOrder(order);
                              }}
                              title="Add Items"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              printBill(order, restaurant.name);
                            }}
                            title="Print Receipt"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </Card>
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
