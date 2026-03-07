import { useCart } from "@/lib/cart-context";
import type { Product } from "@/lib/supabase";

// Add to Cart Button Component (Zomato-style for product card)
export function AddToCartButton({ product }: { product: Product }) {
  const { addToCart, removeFromCart, updateQuantity, items } = useCart();
  const itemInCart = items.find((item) => item.product.id === product.id);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (itemInCart) {
      updateQuantity(product.id, itemInCart.quantity + 1);
    }
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (itemInCart) {
      if (itemInCart.quantity === 1) {
        removeFromCart(product.id);
      } else {
        updateQuantity(product.id, itemInCart.quantity - 1);
      }
    }
  };

  if (itemInCart) {
    // Show compact quantity controls matching UI: - 1 +
    return (
      <div 
        className="flex items-center text-white rounded-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: 'var(--theme-primary, #8B4513)' }}
      >
        <button
          onClick={handleDecrement}
          className="h-7 w-7 flex items-center justify-center hover:opacity-80 transition-colors font-medium text-lg"
        >
          −
        </button>
        <span className="w-6 text-center font-semibold text-sm">
          {itemInCart.quantity}
        </span>
        <button
          onClick={handleIncrement}
          className="h-7 w-7 flex items-center justify-center hover:opacity-80 transition-colors font-medium text-lg"
        >
          +
        </button>
      </div>
    );
  }

  // Show "ADD" button matching the filled green style from the screenshot, themed
  return (
    <button
      onClick={handleAdd}
      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-bold text-sm text-white shadow-sm hover:opacity-90 transition-all active:scale-95"
      style={{
        backgroundColor: 'var(--theme-primary, #2C5F2D)',
      }}
    >
      <span className="text-base leading-none">+</span>
      <span>ADD</span>
    </button>
  );
}
