import { useEffect, useRef, useState } from 'react';
import { ShoppingCart, Minus, Plus, Trash2, X, Hash, CreditCard, Banknote, Loader2, Utensils, ShoppingBag, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetDescription,
} from '@/components/ui/sheet';
import { useCart } from '@/lib/cart-context';
import { createOrder, addItemsToGuestOrder, confirmGuestOrder, saveGuestOrderDetails, finalizeGuestOrder, redeemOfferCode, guestPaymentAvailable, payGuestOrder } from '@/lib/api';
import { cleanPhone, guestCard, isUltraRestaurant } from '@/lib/ultra';
import { rememberedGuestPhone, rememberGuest } from '@/components/ultra/guest-join';
import { OrderPlacedPanel, useSecondsLeft, type GuestDetails, type PlacedOrder } from '@/components/order-placed-panel';

/** Seconds a guest can still add items after ordering, before the kitchen sees the ticket. */
export const ADD_WINDOW_SECONDS = 30;
import { useToast } from '@/hooks/use-toast';
import { getOptimizedImageUrl } from '@/lib/cloudinary';
import { decryptTableNumber } from '@/lib/table-cipher';

interface CartDrawerProps {
  restaurantId: string;
  restaurantName: string;
}

export function CartDrawer({ restaurantId, restaurantName }: CartDrawerProps) {
  const { items, updateQuantity, removeFromCart, clearCart, totalAmount, totalItems, isOpen, setIsOpen } = useCart();
  const { toast } = useToast();
  
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [tableNumber, setTableNumber] = useState(() => {
    const rawTable = new URLSearchParams(window.location.search).get('table');
    if (!rawTable) return '';
    const decrypted = decryptTableNumber(rawTable, restaurantId);
    return decrypted ? String(decrypted) : '';
  });
  const [customerNotes, setCustomerNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // After ordering: the 30-second "add more" window and the optional details form.
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const placedRef = useRef<PlacedOrder | null>(null);
  placedRef.current = placed;
  const left = useSecondsLeft(placed?.confirmAt ?? null);
  const windowOpen = !!placed?.confirmAt && left > 0;
  const adding = windowOpen && items.length > 0;
  const finalized = useRef(false);
  const billPhone = useRef('');
  const billSent = useRef(false);
  const [details, setDetails] = useState<Partial<GuestDetails>>({});
  const [ultra, setUltra] = useState<{ on: boolean; welcomePct?: number }>({ on: false });
  useEffect(() => {
    let live = true;
    isUltraRestaurant(restaurantId).then(async (on) => {
      if (!on || !live) return;
      const c = await guestCard(restaurantId).catch(() => ({} as any));
      if (live) setUltra({ on: true, welcomePct: c?.enabled ? c.welcome_pct : undefined });
    });
    return () => { live = false; };
  }, [restaurantId]);

  // The server sends the bill (once) to the number saved on the order.
  const sendBill = () => {
    const o = placedRef.current;
    if (!o || billSent.current || !billPhone.current) return;
    billSent.current = true;
    finalizeGuestOrder(o.id);
  };
  const [payAvailable, setPayAvailable] = useState(false);
  useEffect(() => {
    guestPaymentAvailable(restaurantId).then(setPayAvailable).catch(() => {});
  }, [restaurantId]);
  const redeem = async (code: string): Promise<string | null> => {
    const o = placedRef.current;
    if (!o) return null;
    const r = await redeemOfferCode(o.id, code);
    if (r.ok) {
      placedRef.current = { ...o, total: r.total ?? o.total, saved: r.discount, pct: r.pct };
      setPlaced(placedRef.current);
      return null;
    }
    const msg: Record<string, string> = {
      not_found: "That code doesn't match any offer here. Please check it.",
      used: 'This code has already been used.',
      expired: 'This code has expired.',
      not_yet: r.valid_from ? `This code works from ${new Date(r.valid_from + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}.` : "This code isn't valid yet.",
      already_applied: 'An offer is already applied to this order.',
      paid: 'This order is already paid.',
      too_many: 'Too many tries. Please ask the staff.',
      unavailable: 'Offer codes are not available here yet.',
    };
    return msg[r.error || ''] || 'Could not check the code. Please try again.';
  };
  const pay = async (): Promise<string | null> => {
    const o = placedRef.current;
    if (!o) return null;
    try {
      const r = await payGuestOrder(o.id, { name: details.name, phone: billPhone.current || cleanPhone(details.phone || '') || '' });
      if (r === 'paid') {
        placedRef.current = { ...placedRef.current!, paid: true };
        setPlaced(placedRef.current);
      }
      return null;
    } catch (e: any) {
      return e?.message || 'Payment failed. Please try again or pay at the counter.';
    }
  };
  const finalize = () => {
    if (finalized.current) return;
    finalized.current = true;
    sendBill();
  };
  // The window ran out: the order is final, so the bill can go out.
  useEffect(() => {
    if (placed?.confirmAt && left === 0) finalize();
  }, [left, placed?.confirmAt]);

  const sendNow = async () => {
    const o = placedRef.current;
    if (!o) return;
    await confirmGuestOrder(o.id).catch(() => {});
    setPlaced({ ...o, confirmAt: new Date().toISOString() });
    finalize();
  };

  const saveDetails = async (d: GuestDetails): Promise<string | null> => {
    const o = placedRef.current;
    if (!o) return null;
    const r = await saveGuestOrderDetails(o.id, d);
    if (!r.ok) {
      if (r.error === 'bad_phone') return 'Please enter a 10-digit WhatsApp number.';
      if (r.error === 'phone_locked') return 'This order already has a different number.';
      if (/guest_order_details/.test(r.error || '')) return null; // database not updated yet: carry on quietly
      return 'Could not save right now. You can skip this.';
    }
    const phone = cleanPhone(d.phone) || '';
    const next = { ...o, total: r.total ?? o.total, saved: r.discount ?? o.saved, pct: r.discount_pct ?? o.pct };
    placedRef.current = next;
    setPlaced(next);
    setDetails(d);
    if (phone) {
      billPhone.current = phone;
      rememberGuest(restaurantId, phone);
      if (finalized.current) sendBill();
    }
    return null;
  };

  const addToPlaced = async () => {
    const o = placedRef.current;
    if (!o) return;
    setIsSubmitting(true);
    try {
      const r = await addItemsToGuestOrder(o.id, items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })));
      if (!r.ok) {
        if (r.error === 'closed') {
          toast({ title: "Time's up", description: 'Your first order has gone to the kitchen. Tap Place Order to send these as a new order.' });
          setPlaced({ ...o, confirmAt: new Date().toISOString() });
          finalize();
        } else {
          toast({ title: 'Could not add items', description: 'Please try again or ask the staff.', variant: 'destructive' });
        }
        return;
      }
      placedRef.current = { ...o, total: r.total ?? o.total };
      setPlaced(placedRef.current);
      clearCart();
      toast({ title: 'Added to your order', description: `Same ticket ${o.token}, one bill.` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitOrder = async () => {
    // Validation
    if (orderType === 'dine_in' && (!tableNumber || isNaN(parseInt(tableNumber)) || parseInt(tableNumber) <= 0)) {
      toast({
        title: 'Table number required',
        description: 'Please enter a valid table number.',
        variant: 'destructive',
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: 'Cart is empty',
        description: 'Please add items to your cart before ordering.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const order = await createOrder(restaurantId, {
        table_number: orderType === 'dine_in' ? parseInt(tableNumber) : 0,
        customer_phone: '',
        items: items.map((item) => ({
          product_id: item.product.id,
          product_name: item.product.name,
          product_price: item.product.price,
          quantity: item.quantity,
        })),
        customer_notes: customerNotes || undefined,
        order_type: orderType,
        add_window_seconds: ADD_WINDOW_SECONDS,
      }, restaurantName);

      finalized.current = false;
      billSent.current = false;
      billPhone.current = '';
      const remembered = rememberedGuestPhone(restaurantId);
      setDetails({ ...details, phone: details.phone || remembered });
      setPlaced({
        id: order.id,
        token: order.order_token,
        total: Number(order.total_amount),
        table: orderType === 'dine_in' ? parseInt(tableNumber) : 0,
        confirmAt: (order as any).confirm_at ?? null,
      });
      if (!(order as any).confirm_at) finalized.current = true; // old database: no window
      clearCart();
      setOrderType('dine_in');
      setCustomerNotes('');

    } catch (error) {
      console.error('Order creation failed:', error);
      toast({
        title: 'Order failed',
        description: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetOrderSuccess = () => {
    // Keep the order on screen while the guest can still add to it.
    if (!windowOpen) setPlaced(null);
  };

  return (
    <>
      {/* Zomato-style Sticky Bottom Bar - Only shows when cart has items */}
      <Sheet open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) resetOrderSuccess();
      }}>
        {(totalItems > 0 || windowOpen) && (
          <SheetTrigger asChild>
            <div 
              className="fixed bottom-0 left-0 right-0 z-50 p-3 md:max-w-md md:mx-auto md:left-0 md:right-0"
              style={{ pointerEvents: 'none' }}
            >
              <div 
                className="flex items-center justify-between px-4 py-3 rounded-2xl text-white shadow-xl cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.98]"
                style={{ 
                  backgroundColor: 'var(--theme-primary, #2C5F2D)',
                  pointerEvents: 'auto',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.25)'
                }}
              >
                {/* Left: Cart icon + Items count + Total */}
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="flex items-center justify-center w-9 h-9 bg-white/15 rounded-xl">
                      <ShoppingCart className="h-4.5 w-4.5" />
                    </div>
                    {totalItems > 0 && (
                      <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                        <span className="text-[10px] font-bold">{totalItems}</span>
                      </div>
                    )}
                  </div>
                  {windowOpen ? (
                    <div data-testid="window-bar">
                      <p className="text-sm font-bold">
                        {totalItems > 0 ? `${totalItems} more · ₹${totalAmount.toFixed(0)}` : `Order ${placed!.token} placed`}
                      </p>
                      <p className="text-[11px] text-white/80">Add more within 0:{String(left).padStart(2, '0')} · same bill</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-bold">{totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹{totalAmount.toFixed(0)}</p>
                      <p className="text-[11px] text-white/70">You're saving ₹{Math.round(totalAmount * 0.1)} on this order</p>
                    </div>
                  )}
                </div>
                
                {/* Right: View Cart button */}
                <div 
                  className="flex items-center gap-1.5 bg-white px-4 py-2 rounded-xl font-bold text-sm"
                  style={{ color: 'var(--theme-primary, #2C5F2D)' }}
                >
                  <span>{windowOpen ? (totalItems > 0 ? 'Add' : 'View') : 'View Cart'}</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          </SheetTrigger>
        )}

        <SheetContent className="w-full sm:max-w-md flex flex-col h-full">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Your Order
            </SheetTitle>
            <SheetDescription className="sr-only">
              Review your cart items and complete your order.
            </SheetDescription>
          </SheetHeader>

          {placed && !(items.length > 0) ? (
            <OrderPlacedPanel
              key={placed.id}
              order={placed}
              restaurantName={restaurantName}
              windowSeconds={ADD_WINDOW_SECONDS}
              offersEnabled={ultra.on}
              welcomePct={ultra.welcomePct}
              initial={details}
              onAddMore={() => setIsOpen(false)}
              onSendNow={sendNow}
              onSaveDetails={saveDetails}
              payAvailable={payAvailable}
              onRedeem={redeem}
              onPay={pay}
              onDone={() => {
                setPlaced(windowOpen ? placedRef.current : null);
                setIsOpen(false);
              }}
            />
          ) : items.length === 0 ? (
            // Empty Cart View
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <ShoppingCart className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Your cart is empty</h3>
              <p className="text-muted-foreground text-sm">
                Add items from the menu to start your order
              </p>
            </div>
          ) : (
            // Cart Items View
            <>
              <div className="flex-1 overflow-y-auto py-4 space-y-4">
                {adding && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900" data-testid="adding-banner">
                    <span>Adding to order <b>{placed!.token}</b>: same ticket, one bill</span>
                    <span className="flex items-center gap-1 font-mono font-bold tabular-nums"><Clock className="h-3.5 w-3.5" />0:{String(left).padStart(2, '0')}</span>
                  </div>
                )}
                {!adding && placed?.confirmAt && (
                  <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                    Order {placed.token} has gone to the kitchen. These items will be a new order.
                  </p>
                )}
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg"
                  >
                    {/* Product Image */}
                    {item.product.image_url && (
                      <img
                        src={getOptimizedImageUrl(item.product.image_url, { width: 80, height: 80 })}
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded-md"
                      />
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-medium text-sm truncate">{item.product.name}</h4>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        ₹{item.product.price.toFixed(2)}
                      </p>
                      
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-muted"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-muted"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <span className="ml-auto text-sm font-medium">
                          ₹{(item.product.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Order Details Form */}
                {!adding && (
                <div className="space-y-4 pt-4 border-t">
                  {/* Order Type Selection */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground">Order Option</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setOrderType('dine_in')}
                        className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${
                          orderType === 'dine_in'
                            ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                            : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        <Utensils className="h-4 w-4" />
                        Dine In
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrderType('takeaway')}
                        className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${
                          orderType === 'takeaway'
                            ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                            : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        <ShoppingBag className="h-4 w-4" />
                        Takeaway
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {orderType === 'dine_in' ? (
                      <div className="space-y-2">
                        <Label htmlFor="table" className="flex items-center gap-2">
                          <Hash className="h-4 w-4" />
                          Table Number *
                        </Label>
                        <Input
                          id="table"
                          type="number"
                          min="1"
                          placeholder="Table #"
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                        />
                      </div>
                    ) : (
                      <div className="space-y-2 opacity-60">
                        <Label className="flex items-center gap-2">
                          <Hash className="h-4 w-4" />
                          Table Number
                        </Label>
                        <Input
                          disabled
                          value="Counter"
                          className="bg-gray-50 cursor-not-allowed"
                        />
                      </div>
                    )}

                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Special Instructions (Optional)</Label>
                    <Textarea
                      id="notes"
                      placeholder="Any special requests?"
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      rows={2}
                    />
                  </div>

                  {/* Payment Mode Selection */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Payment Method
                    </Label>
                    <div className="grid grid-cols-2 gap-2" data-testid="pay-methods">
                      <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                        <Banknote className="h-4 w-4" /> At the counter
                      </div>
                      <div className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${payAvailable ? '' : 'opacity-50'}`}>
                        <CreditCard className="h-4 w-4" /> {payAvailable ? 'Online (UPI / card)' : 'Online not set up'}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {payAvailable ? 'You can pay online or at the counter after you place the order.' : 'Please pay at the counter after you order.'} Have an offer code? You can enter it after ordering.
                    </p>
                  </div>
                </div>
                )}

              </div>

              <SheetFooter className="border-t pt-4">
                <div className="w-full space-y-4">
                  {orderType === 'takeaway' ? (
                    <div className="space-y-1.5 w-full text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Items Subtotal</span>
                        <span>₹{totalAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Packaging Fee</span>
                        <span>₹20.00</span>
                      </div>
                                            <div className="flex justify-between text-lg font-bold border-t pt-2 mt-1">
                        <span>Grand Total</span>
                        <span>₹{(totalAmount + 20).toFixed(2)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 w-full">
                                            <div className="flex items-center justify-between text-lg font-bold">
                        <span>Total</span>
                        <span>₹{totalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                  <Button
                    className="w-full h-12 text-base"
                    onClick={adding ? addToPlaced : handleSubmitOrder}
                    disabled={isSubmitting || items.length === 0}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {adding ? 'Adding...' : 'Placing Order...'}
                      </>
                    ) : adding ? (
                      `Add to order ${placed!.token}`
                    ) : (
                      'Place Order'
                    )}
                  </Button>
                </div>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

// Floating Cart Icon for Public Menu
export function FloatingCartButton() {
  const { totalItems, setIsOpen } = useCart();

  if (totalItems === 0) return null;

  return (
    <Button
      className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
      size="icon"
      onClick={() => setIsOpen(true)}
    >
      <ShoppingCart className="h-6 w-6" />
      <Badge
        className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs"
        variant="destructive"
      >
        {totalItems}
      </Badge>
    </Button>
  );
}
