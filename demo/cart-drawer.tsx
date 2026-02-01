import { useState } from 'react';
import { ShoppingCart, Minus, Plus, Trash2 } from 'lucide-react';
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

interface DemoCartDrawerProps {
  restaurantId: string;
  restaurantName: string;
}

export function DemoCartDrawer({ restaurantId, restaurantName }: DemoCartDrawerProps) {
  const { items, updateQuantity, removeFromCart, clearCart, totalAmount, totalItems, isOpen, setIsOpen } = useCart();
  const [orderPlaced, setOrderPlaced] = useState(false);

  const handlePlaceOrder = () => {
    // Demo mode - just show success message
    setOrderPlaced(true);
    clearCart();
  };

  const resetOrder = () => {
    setOrderPlaced(false);
  };

  return (
    <>
      {/* Floating Cart Button -> Replaced with Bottom Sticky Banner */}
      {items.length > 0 && (
        <Sheet open={isOpen} onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) resetOrder();
        }}>
          <SheetTrigger asChild>
            <div className="fixed bottom-0 left-0 right-0 p-4 z-50 bg-gradient-to-t from-background via-background to-transparent pb-6">
              <div 
                className="max-w-md mx-auto bg-[#2C5F2D] text-white rounded-xl shadow-lg p-3 flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
              >
                <div className="flex flex-col">
                  <span className="font-bold text-sm tracking-wide uppercase text-white/90">
                    {totalItems} ITEM{totalItems !== 1 ? 'S' : ''}
                  </span>
                  <span className="font-bold text-lg">
                    ₹{totalAmount.toFixed(0)} <span className="text-xs font-normal opacity-80 decoration-dotted underline">plus taxes</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  View Cart
                  <div className="bg-white/20 p-1 rounded-md">
                    <ShoppingCart className="h-5 w-5 fill-current" />
                  </div>
                </div>
              </div>
            </div>
          </SheetTrigger>


        <SheetContent className="w-full sm:max-w-md flex flex-col h-full">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Your Order
              <Badge variant="secondary" className="ml-2">Demo</Badge>
            </SheetTitle>
          </SheetHeader>

          {orderPlaced ? (
            // Order Success View (Demo)
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Demo Order Placed!</h3>
              <p className="text-muted-foreground mb-4">This is a demo - no real order was created.</p>
              
              <div className="bg-primary/10 rounded-lg p-6 mb-4">
                <p className="text-sm text-muted-foreground mb-1">Demo Order Token</p>
                <p className="text-4xl font-bold tracking-widest text-primary">DEMO-001</p>
              </div>
              
              <p className="text-sm text-muted-foreground mb-6">
                In the real app, customers would receive SMS confirmation and could pay at the counter.
              </p>
              
              <Button onClick={() => {
                resetOrder();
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
                    <strong>Demo Mode:</strong> Orders placed here are for demonstration purposes only.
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
                    Place Demo Order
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
