import { useCart } from "@/lib/cart-context";
import type { Product } from "@/lib/supabase";

// Add to Cart Button Component - Swiggy/Zomato style themed button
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
    // Quantity controls: — 1 + with theme primary background
    return (
      <div
        className="flex items-center rounded-lg overflow-hidden shadow-sm"
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: 'var(--theme-primary, #2C5F2D)' }}
      >
        <button
          onClick={handleDecrement}
          className="h-8 w-8 flex items-center justify-center text-white hover:bg-white/10 transition-colors font-medium text-lg"
        >
          −
        </button>
        <span className="w-7 text-center font-bold text-sm text-white">
          {itemInCart.quantity}
        </span>
        <button
          onClick={handleIncrement}
          className="h-8 w-8 flex items-center justify-center text-white hover:bg-white/10 transition-colors font-medium text-lg"
        >
          +
        </button>
      </div>
    );
  }

  // Outlined "+ Add" button using theme primary color
  return (
    <button
      onClick={handleAdd}
      className="flex items-center gap-1 px-5 py-1.5 rounded-lg font-bold text-sm border-2 bg-white transition-all active:scale-95 shadow-sm"
      style={{
        borderColor: 'var(--theme-primary, #2C5F2D)',
        color: 'var(--theme-primary, #2C5F2D)',
      }}
    >
      <span className="text-base leading-none">+</span>
      <span>Add</span>
    </button>
  );
}
