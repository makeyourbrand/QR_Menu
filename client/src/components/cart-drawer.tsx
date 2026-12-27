import { useEffect, useState } from 'react';
import { ShoppingCart, Minus, Plus, Trash2, X, Phone, Hash, CreditCard, Banknote, Loader2, Utensils, ShoppingBag } from 'lucide-react';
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
import { createOrder } from '@/lib/api';
import { cleanPhone, guestOffer, isUltraRestaurant } from '@/lib/ultra';
import { rememberedGuestPhone } from '@/components/ultra/guest-join';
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
  const [customerPhone, setCustomerPhone] = useState(() => rememberedGuestPhone(restaurantId));
  // A guest who joined on this menu doesn't need to type their number again.
  useEffect(() => {
    if (isOpen && !customerPhone) {
      const saved = rememberedGuestPhone(restaurantId);
      if (saved) setCustomerPhone(saved);
    }
  }, [isOpen]);
  // Ultra Pro: the guest's saved offer for this number (welcome / birthday / campaign)
  const [offer, setOffer] = useState<{ pct?: number; kind?: string }>({});
  useEffect(() => {
    const phone = cleanPhone(customerPhone);
    if (!phone) { setOffer({}); return; }
    let live = true;
    const t = setTimeout(async () => {
      if (!(await isUltraRestaurant(restaurantId))) return;
      const o = await guestOffer(restaurantId, phone);
      if (live) setOffer(o);
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [customerPhone, restaurantId]);
  const [customerNotes, setCustomerNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<{ token: string; saved?: number; pct?: number } | null>(null);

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

    if (customerPhone && customerPhone.length < 10) {
      toast({
        title: 'Invalid phone number',
        description: 'Please enter a valid phone number (10+ digits).',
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
        customer_phone: customerPhone,
        items: items.map((item) => ({
          product_id: item.product.id,
          product_name: item.product.name,
          product_price: item.product.price,
          quantity: item.quantity,
        })),
        customer_notes: customerNotes || undefined,
        order_type: orderType,
      }, restaurantName);

      setOrderSuccess({ token: order.order_token, saved: (order as any).discount_amount, pct: (order as any).discount_pct });
      clearCart();
      setOrderType('dine_in');
      setTableNumber('');
      setCustomerPhone(rememberedGuestPhone(restaurantId));
      setCustomerNotes('');
      setOffer({});

      toast({
        title: 'Order placed successfully!',
        description: `Your order token is ${order.order_token}. Show this at the counter.`,
      });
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
    setOrderSuccess(null);
  };

  return (
    <>
      {/* Zomato-style Sticky Bottom Bar - Only shows when cart has items */}
      <Sheet open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) resetOrderSuccess();
      }}>
        {totalItems > 0 && (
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
                    <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                      <span className="text-[10px] font-bold">{totalItems}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-bold">{totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹{totalAmount.toFixed(0)}</p>
                    <p className="text-[11px] text-white/70">You're saving ₹{Math.round(totalAmount * 0.1)} on this order</p>
                  </div>
                </div>
                
                {/* Right: View Cart button */}
                <div 
                  className="flex items-center gap-1.5 bg-white px-4 py-2 rounded-xl font-bold text-sm"
                  style={{ color: 'var(--theme-primary, #2C5F2D)' }}
                >
                  <span>View Cart</span>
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

          {orderSuccess ? (
            // Order Success View
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Order Placed!</h3>
              <p className="text-muted-foreground mb-4">Your order has been sent to {restaurantName}</p>
              
              <div className="bg-primary/10 rounded-lg p-6 mb-4">
                <p className="text-sm text-muted-foreground mb-1">Your Order Token</p>
                <p className="text-4xl font-bold tracking-widest text-primary">{orderSuccess.token}</p>
              </div>
              {!!orderSuccess.saved && (
                <p className="mb-4 rounded-lg bg-green-50 text-green-800 px-4 py-2 text-sm font-medium">
                  🎁 {orderSuccess.pct}% off applied: you saved ₹{Number(orderSuccess.saved).toFixed(0)}
                </p>
              )}
              
              <p className="text-sm text-muted-foreground mb-6">
                Show this token at the counter when paying. A WhatsApp confirmation will be sent to your phone.
              </p>
              
              <Button onClick={() => {
                resetOrderSuccess();
                setIsOpen(false);
              }} className="w-full">
                Done
              </Button>
            </div>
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

                  <div className="grid grid-cols-2 gap-4">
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

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        Phone Number
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Phone #"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-400 mt-1 leading-normal">
                    If you don't enter your number, you won't receive the order details on your device.
                  </p>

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
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="default"
                        className="justify-start gap-2"
                        disabled
                      >
                        <Banknote className="h-4 w-4" />
                        Pay at Counter
                      </Button>
                      <Button
                        variant="outline"
                        className="justify-start gap-2 opacity-50"
                        disabled
                      >
                        <CreditCard className="h-4 w-4" />
                        Online
                        <Badge variant="secondary" className="ml-auto text-xs">Soon</Badge>
                      </Button>
                    </div>
                  </div>
                </div>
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
                      {!!offer.pct && (
                        <div className="flex justify-between text-green-700">
                          <span>{offer.kind === 'birthday' ? 'Birthday offer' : offer.kind === 'campaign' ? 'Your offer' : 'Welcome offer'} ({offer.pct}% off)</span>
                          <span>−₹{((totalAmount + 20) * offer.pct / 100).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold border-t pt-2 mt-1">
                        <span>Grand Total</span>
                        <span>₹{((totalAmount + 20) * (1 - (offer.pct ?? 0) / 100)).toFixed(2)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 w-full">
                      {!!offer.pct && (
                        <div className="flex justify-between text-sm text-green-700">
                          <span>{offer.kind === 'birthday' ? 'Birthday offer' : offer.kind === 'campaign' ? 'Your offer' : 'Welcome offer'} ({offer.pct}% off)</span>
                          <span>−₹{(totalAmount * offer.pct / 100).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-lg font-bold">
                        <span>Total</span>
                        <span>₹{(totalAmount * (1 - (offer.pct ?? 0) / 100)).toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                  <Button
                    className="w-full h-12 text-base"
                    onClick={handleSubmitOrder}
                    disabled={isSubmitting || items.length === 0}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Placing Order...
                      </>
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
