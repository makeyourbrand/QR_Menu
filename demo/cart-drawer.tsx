import { useRef, useState } from 'react';
import { ShoppingCart, Minus, Plus, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from '@/components/ui/sheet';
import { useCart } from './cart-context';
import { OrderPlacedPanel, useSecondsLeft, type PlacedOrder } from '@/components/order-placed-panel';

// Same flow as the real QR menu: 30 seconds to add more to the same ticket, then optional details.
const WINDOW = 30;

interface DemoCartDrawerProps {
  restaurantId: string;
  restaurantName: string;
}

export function DemoCartDrawer({ restaurantId, restaurantName }: DemoCartDrawerProps) {
  const { items, updateQuantity, removeFromCart, clearCart, totalAmount, totalItems, isOpen, setIsOpen } = useCart();
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const placedRef = useRef<PlacedOrder | null>(null);
  placedRef.current = placed;
  const left = useSecondsLeft(placed?.confirmAt ?? null);
  const windowOpen = !!placed?.confirmAt && left > 0;
  const adding = windowOpen && items.length > 0;
  const tokenNo = useRef(41);

  const handlePlaceOrder = () => {
    // Demo mode: nothing is sent anywhere
    if (adding && placed) {
      setPlaced({ ...placed, total: placed.total + totalAmount });
      clearCart();
      return;
    }
    tokenNo.current += 1;
    setPlaced({
      id: `demo-${Date.now()}`,
      token: `D${String(tokenNo.current).padStart(3, '0')}`,
      total: totalAmount,
      table: 4,
      confirmAt: new Date(Date.now() + WINDOW * 1000).toISOString(),
    });
    clearCart();
  };

  const resetOrder = () => {
    if (!windowOpen) setPlaced(null);
  };

  return (
    <>
      {/* Floating Cart Button -> Replaced with Bottom Sticky Banner */}
      {(items.length > 0 || !!placed) && (
        <Sheet open={isOpen} onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) resetOrder();
        }}>
          {(items.length > 0 || windowOpen) && (
          <SheetTrigger asChild>
            <div className="fixed bottom-0 left-0 right-0 p-4 z-50 bg-gradient-to-t from-background via-background to-transparent pb-6">
              <div 
                className="max-w-md mx-auto bg-[#2C5F2D] text-white rounded-xl shadow-lg p-3 flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
              >
                <div className="flex flex-col">
                  {windowOpen ? (
                    <>
                      <span className="font-bold text-sm tracking-wide text-white/90">
                        {totalItems > 0 ? `${totalItems} MORE ITEM${totalItems !== 1 ? 'S' : ''} · ₹${totalAmount.toFixed(0)}` : `ORDER ${placed!.token} PLACED`}
                      </span>
                      <span className="text-sm">Add more within 0:{String(left).padStart(2, '0')} · same bill</span>
                    </>
                  ) : (
                    <>
                      <span className="font-bold text-sm tracking-wide uppercase text-white/90">
                        {totalItems} ITEM{totalItems !== 1 ? 'S' : ''}
                      </span>
                      <span className="font-bold text-lg">
                        ₹{totalAmount.toFixed(0)} <span className="text-xs font-normal opacity-80 decoration-dotted underline">plus taxes</span>
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  {windowOpen ? (totalItems > 0 ? 'Add' : 'View') : 'View Cart'}
                  <div className="bg-white/20 p-1 rounded-md">
                    <ShoppingCart className="h-5 w-5 fill-current" />
                  </div>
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
              <Badge variant="secondary" className="ml-2">Demo</Badge>
            </SheetTitle>
          </SheetHeader>

          {placed && items.length === 0 ? (
            <OrderPlacedPanel
              key={placed.id}
              order={placed}
              restaurantName={restaurantName}
              windowSeconds={WINDOW}
              offersEnabled
              welcomePct={10}
              initial={{}}
              onAddMore={() => setIsOpen(false)}
              onSendNow={() => setPlaced({ ...placed, confirmAt: new Date().toISOString() })}
              onSaveDetails={async () => {
                await new Promise((r) => setTimeout(r, 400));
                return null;
              }}
              payAvailable
              onRedeem={async (code) => {
                await new Promise((r) => setTimeout(r, 400));
                if (code.replace(/[^A-Z0-9]/g, '') !== 'BDAYDEMO20') return 'Try the demo code BDAY-DEMO20';
                const saved = Math.round(placed.total * 0.2);
                setPlaced({ ...placed, total: placed.total - saved, saved, pct: 20 });
                return null;
              }}
              onPay={async () => {
                await new Promise((r) => setTimeout(r, 900));
                setPlaced((p) => (p ? { ...p, paid: true } : p));
                return null;
              }}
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
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
                    <span>Adding to order <b>{placed!.token}</b>: same ticket, one bill</span>
                    <span className="flex items-center gap-1 font-mono font-bold tabular-nums"><Clock className="h-3.5 w-3.5" />0:{String(left).padStart(2, '0')}</span>
                  </div>
                )}
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg"
                  >
                    {/* Product Image */}
                    {item.product.image_url && (
                      <img
                        src={item.product.image_url}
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

                {/* Demo Notice */}
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    <strong>Demo Mode:</strong> nothing is sent or charged. After you order you get 30 seconds to add more items to the same ticket, then you can pay online (try offer code BDAY-DEMO20 for 20% off) and leave your WhatsApp number for the bill.
                  </p>
                </div>
              </div>

              {/* Footer with Total and Submit */}
              <SheetFooter className="border-t pt-4">
                <div className="w-full space-y-4">
                  <div className="flex items-center justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>₹{totalAmount.toFixed(2)}</span>
                  </div>
                  <Button
                    className="w-full h-12 text-base"
                    onClick={handlePlaceOrder}
                    disabled={items.length === 0}
                  >
                    {adding ? `Add to order ${placed!.token}` : 'Place Demo Order'}
                  </Button>
                </div>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
      )}
    </>
  );
}
