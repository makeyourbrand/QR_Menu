import { useState } from "react";
import { Search, Instagram, Facebook, Plus, Bookmark } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { CartProvider, useCart } from "./cart-context";
import { DemoCartDrawer } from "./cart-drawer";
import { demoData } from "./data";
import type { Product } from "./types";

// Veg/Non-Veg indicator component
function VegIndicator({ isVeg }: { isVeg: boolean }) {
  return (
    <div
      className={`w-4 h-4 border-2 flex items-center justify-center ${
        isVeg ? "border-green-600" : "border-red-600"
      }`}
    >
      <div
        className={`w-2 h-2 rounded-full ${
          isVeg ? "bg-green-600" : "bg-red-600"
        }`}
      />
    </div>
  );
}

function DemoMenuContent() {
  const { restaurant, categories, products } = demoData;

  const [activeCategory, setActiveCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "nonveg">("all");

  // Demo always has ordering enabled
  const canOrder = true;

  // Static theme for demo
  const theme = {
    primary: "#2C5F2D", // Green
    secondary: "#F5F5F5",
    accent: "#DAA520",
    background: "#FFFFFF",
  };

  // Filter products based on search and diet preference
  const filteredProducts = products.filter((p) => {
    // Diet filter
    if (dietFilter === "veg" && !p.is_veg) return false;
    if (dietFilter === "nonveg" && p.is_veg) return false;

    // Search filter
    if (searchQuery) {
      return (
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return true;
  });

  const scrollToCategory = (catId: string) => {
    setActiveCategory(catId);
    const element = document.getElementById(catId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div 
      className="min-h-screen pb-20 md:pb-0 md:max-w-md md:mx-auto md:shadow-2xl md:border-x bg-background"
      style={{
        backgroundColor: theme.background,
        // @ts-ignore
        '--theme-primary': theme.primary,
        '--theme-secondary': theme.secondary,
        '--theme-accent': theme.accent,
        '--theme-background': theme.background,
      }}
    >
      {/* Demo Banner */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white text-center py-2 text-sm font-medium shadow-sm">
        🎯 Demo Mode - This is a sample menu for demonstration
      </div>

      {/* Premium Hero Section with Overlapping Category Tabs */}
      <div className="relative">
        {/* Banner Image */}
        <div className="relative h-44 bg-gray-900 text-white overflow-hidden rounded-b-3xl">
          {restaurant.banner_url ? (
            <img
              src={restaurant.banner_url}
              alt={restaurant.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
          )}
          <div className="absolute inset-0 bg-black/40" />

          {/* Restaurant Logo */}
          {restaurant.logo_url && (
            <div className="absolute top-4 left-4 z-10">
              <img
                src={restaurant.logo_url}
                alt={`${restaurant.name} logo`}
                className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-lg"
              />
            </div>
          )}

          {/* Social Media Icons */}
          <div className="absolute top-4 right-4 flex gap-2">
            {restaurant.instagram_url && (
              <a
                href={restaurant.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 backdrop-blur-md p-2 rounded-full hover:bg-white/20 transition-colors"
              >
                <Instagram className="h-4 w-4 text-white" />
              </a>
            )}
            {restaurant.facebook_url && (
              <a
                href={restaurant.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 backdrop-blur-md p-2 rounded-full hover:bg-white/20 transition-colors"
              >
                <Facebook className="h-4 w-4 text-white" />
              </a>
            )}
          </div>

          {/* Restaurant Name - Elegant Serif Style */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h1 
                className="text-3xl md:text-4xl font-serif italic text-white drop-shadow-lg"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {restaurant.name}
              </h1>
              <div className="flex items-center justify-center gap-2 text-sm text-gray-200 mt-1 tracking-wide">
                <span>Premium Digital Menu</span>
                <span>•</span>
                <span className="text-green-400 font-medium">Available Now</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Overlapping Category Pills */}
        <div 
          className="relative -mt-6 mx-4 z-10"
        >
          <div 
            className="flex overflow-x-auto hide-scrollbar p-1 gap-1 rounded-full shadow-lg"
            style={{ backgroundColor: `${theme.background}dd`, backdropFilter: 'blur(8px)' }}
          >
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => scrollToCategory(cat.id)}
                className="whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-medium transition-all flex-1 min-w-fit"
                style={
                  activeCategory === cat.id
                    ? { backgroundColor: theme.primary, color: '#fff' }
                    : { backgroundColor: 'transparent', color: theme.primary }
                }
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search Bar with Veg/Non-Veg Indicators */}
      <div className="p-4 pt-6">
        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search dishes..."
              className="pl-10 h-11 rounded-xl border-gray-200 bg-white shadow-sm focus:ring-2"
              style={{ 
                borderColor: '#e5e5e5',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
              }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          {/* Veg/Non-Veg Filter Dots */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={() => setDietFilter(dietFilter === "veg" ? "all" : "veg")}
              className={`flex items-center gap-1.5 text-sm font-medium transition-all ${dietFilter === "veg" ? "scale-105" : ""}`}
            >
              <span className="w-3 h-3 rounded-full bg-green-600" />
              <span className="text-gray-800">Veg</span>
            </button>
            <button
              onClick={() => setDietFilter(dietFilter === "nonveg" ? "all" : "nonveg")}
              className={`flex items-center gap-1.5 text-sm font-medium transition-all ${dietFilter === "nonveg" ? "scale-105" : ""}`}
            >
              <span className="w-3 h-3 rounded-full bg-red-600" />
              <span className="text-gray-800">Non-Veg</span>
            </button>
          </div>
        </div>
      </div>

      {/* Menu List */}
      <div className="px-4 space-y-8">
        {searchQuery || dietFilter !== "all" ? (
          // Filtered Results
          <section>
            <h2 className="text-xl font-bold font-heading mb-4">
              {searchQuery
                ? `Search Results`
                : dietFilter === "veg"
                ? "Vegetarian Items"
                : "Non-Vegetarian Items"}{" "}
              ({filteredProducts.length})
            </h2>
            <div className="space-y-4">
              {filteredProducts.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {searchQuery
                    ? `No dishes found matching "${searchQuery}"`
                    : `No ${
                        dietFilter === "veg" ? "vegetarian" : "non-vegetarian"
                      } items available`}
                </p>
              ) : (
                filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onClick={() => setSelectedProduct(product)}
                    canOrder={canOrder}
                    themeColor={theme.primary}
                  />
                ))
              )}
            </div>
          </section>
        ) : (
          // Category-wise listing
          categories.map((category) => {
            const categoryProducts = filteredProducts.filter(
              (p) => p.category_id === category.id
            );
            if (categoryProducts.length === 0) return null;

            return (
              <section
                key={category.id}
                id={category.id}
                className="scroll-mt-24"
              >
                <h2 
                  className="text-xl font-bold font-heading mb-4"
                  style={{ color: theme.primary }}
                >
                  {category.name}
                </h2>
                <div className="space-y-4">
                  {categoryProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onClick={() => setSelectedProduct(product)}
                      canOrder={canOrder}
                      themeColor={theme.primary}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      <div className="h-12" />

      {/* Product Details Drawer */}
      <Drawer
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      >
        <DrawerContent style={{ backgroundColor: theme.background }}>
          <div className="mx-auto w-full max-w-sm">
            {selectedProduct && (
              <>
                {selectedProduct.image_url && (
                  <div className="relative h-64 w-full overflow-hidden rounded-t-lg">
                    <img
                      src={selectedProduct.image_url}
                      alt={selectedProduct.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-4 left-4 flex gap-2">
                      <Badge
                        variant="secondary"
                        className="bg-black/50 text-white hover:bg-black/70 backdrop-blur-md"
                      >
                        {
                          categories.find(
                            (c) => c.id === selectedProduct.category_id
                          )?.name
                        }
                      </Badge>
                    </div>
                    {/* Veg/Non-Veg badge on image */}
                    <div className="absolute top-4 right-4">
                      <div className="bg-white p-1 rounded">
                        <VegIndicator isVeg={selectedProduct.is_veg} />
                      </div>
                    </div>
                  </div>
                )}
                <DrawerHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      {!selectedProduct.image_url && (
                        <VegIndicator isVeg={selectedProduct.is_veg} />
                      )}
                      <DrawerTitle 
                        className="text-2xl font-heading"
                        style={{ color: theme.primary }}
                      >
                        {selectedProduct.name}
                      </DrawerTitle>
                    </div>
                    <span 
                      className="text-xl font-bold"
                      style={{ color: theme.primary }}
                    >
                      ₹{Number(selectedProduct.price).toFixed(0)}
                    </span>
                  </div>
                  <DrawerDescription className="text-base mt-2">
                    {selectedProduct.description}
                  </DrawerDescription>
                  {!selectedProduct.is_available && (
                    <Badge variant="destructive" className="mt-2 w-fit">
                      Currently Unavailable
                    </Badge>
                  )}
                </DrawerHeader>
                <DrawerFooter>
                  {canOrder && selectedProduct.is_available && (
                    <AddToCartButtonInDrawer product={selectedProduct} onClose={() => setSelectedProduct(null)} themeColor={theme.primary} />
                  )}
                  <DrawerClose asChild>
                    <Button 
                      variant="outline"
                      style={{ 
                        borderColor: theme.primary,
                        color: theme.primary
                      }}
                    >
                      Close
                    </Button>
                  </DrawerClose>
                </DrawerFooter>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Cart Drawer */}
      {canOrder && (
        <DemoCartDrawer restaurantId={restaurant.id} restaurantName={restaurant.name} />
      )}
    </div>
  );
}

// Add to Cart Button for Drawer
function AddToCartButtonInDrawer({ product, onClose, themeColor }: { product: Product; onClose: () => void; themeColor: string }) {
  const { addToCart, setIsOpen } = useCart();
  
  const handleAddToCart = () => {
    addToCart(product);
    onClose();
    setIsOpen(true);
  };

  return (
    <Button 
      onClick={handleAddToCart} 
      className="w-full"
      style={{ 
        backgroundColor: themeColor,
        borderColor: themeColor
      }}
    >
      <Plus className="mr-2 h-4 w-4" />
      Add to Cart - ₹{Number(product.price).toFixed(0)}
    </Button>
  );
}

// Product Card Component - Premium Horizontal Layout
function ProductCard({
  product,
  onClick,
  canOrder = false,
  themeColor,
}: {
  product: Product;
  onClick: () => void;
  canOrder?: boolean;
  themeColor: string;
}) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`flex gap-4 p-3 rounded-2xl bg-white shadow-sm cursor-pointer border border-gray-100 ${
        !product.is_available ? "opacity-60 grayscale" : ""
      }`}
      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
    >
      {/* Large Image on Left */}
      {product.image_url && (
        <div className="relative flex-shrink-0">
          <div className="h-28 w-28 rounded-xl overflow-hidden bg-gray-100">
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      )}

      {/* Content on Right */}
      <div className="flex-1 flex flex-col justify-between min-w-0 py-1">
        {/* Header: Title + Bookmark */}
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1 min-w-0">
            <h3 
              className="font-semibold text-base text-gray-900 line-clamp-1"
              style={{ color: themeColor }}
            >
              {product.name}
            </h3>
            <p 
              className="font-semibold text-base mt-0.5"
              style={{ color: themeColor }}
            >
              ₹{Number(product.price).toFixed(0)}
            </p>
          </div>
          <button 
            onClick={(e) => e.stopPropagation()} 
            className="text-gray-300 hover:text-gray-500 transition-colors p-1"
          >
            <Bookmark className="h-5 w-5" />
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mt-1">
          {product.description}
        </p>

        {/* Footer: Veg indicator + ADD button */}
        <div className="flex justify-between items-center mt-2">
          <VegIndicator isVeg={product.is_veg} />
          
          {!product.is_available ? (
            <Badge variant="destructive" className="text-xs">
              Sold Out
            </Badge>
          ) : canOrder ? (
            <AddToCartButton product={product} themeColor={themeColor} />
          ) : null}
        </div>
      </div>

      {/* If no image, show differently */}
      {!product.image_url && !canOrder && (
        <div className="flex items-end">
          <VegIndicator isVeg={product.is_veg} />
        </div>
      )}
    </motion.div>
  );
}

// Add to Cart Button Component
function AddToCartButton({ product, themeColor }: { product: Product; themeColor: string }) {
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
        style={{ backgroundColor: themeColor }}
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

  // Show "+ ADD" button matching uploaded UI
  return (
    <button
      onClick={handleAdd}
      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 bg-white font-semibold text-sm hover:opacity-90 transition-all active:scale-95"
      style={{ 
        color: themeColor,
        borderColor: themeColor
      }}
    >
      <span className="text-base">+</span>
      <span>ADD</span>
    </button>
  );
}

// Main export with CartProvider wrapper
export default function DemoMenu() {
  return (
    <CartProvider>
      <DemoMenuContent />
    </CartProvider>
  );
}
