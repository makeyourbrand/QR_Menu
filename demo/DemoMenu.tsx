import { useState } from "react";
import { Search, Instagram, Facebook, Plus } from "lucide-react";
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
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { CartProvider, useCart } from "@/lib/cart-context";
import { CartDrawer } from "@/components/cart-drawer";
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
    <div className="min-h-screen bg-background pb-20 md:pb-0 md:max-w-md md:mx-auto md:shadow-2xl md:border-x">
      {/* Demo Banner */}
      <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-center py-2 text-sm font-medium">
        🎯 Demo Mode - This is a sample menu for demonstration
      </div>

      {/* Mobile Header with Hero/Banner */}
      <div className="relative h-48 bg-gray-900 text-white overflow-hidden">
        {/* Banner Image */}
        {restaurant.banner_url ? (
          <img
            src={restaurant.banner_url}
            alt={restaurant.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />

        {/* Restaurant Logo */}
        {restaurant.logo_url && (
          <div className="absolute top-4 left-4">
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
              <Instagram className="h-5 w-5 text-white" />
            </a>
          )}
          {restaurant.facebook_url && (
            <a
              href={restaurant.facebook_url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/10 backdrop-blur-md p-2 rounded-full hover:bg-white/20 transition-colors"
            >
              <Facebook className="h-5 w-5 text-white" />
            </a>
          )}
        </div>

        <div className="absolute bottom-0 left-0 p-4 w-full">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-2xl font-bold font-heading">
              {restaurant.name}
            </h1>
            <div className="flex items-center gap-2 text-sm text-gray-300 mt-1">
              <span>Digital Menu</span>
              <span>•</span>
              <span className="text-green-400">Available Now</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Sticky Category Nav */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b shadow-sm">
        <div className="flex overflow-x-auto hide-scrollbar p-4 gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => scrollToCategory(cat.id)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search for dishes..."
            className="pl-10 bg-secondary/50 border-transparent focus:bg-background transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Veg/Non-Veg Filter Toggle */}
        <div className="flex items-center justify-center gap-1 p-1 bg-secondary/50 rounded-full">
          <button
            onClick={() => setDietFilter("all")}
            className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              dietFilter === "all"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setDietFilter("veg")}
            className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
              dietFilter === "veg"
                ? "bg-green-500 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full border-2 ${
                dietFilter === "veg"
                  ? "border-white bg-white"
                  : "border-green-600 bg-green-600"
              }`}
            />
            Veg
          </button>
          <button
            onClick={() => setDietFilter("nonveg")}
            className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
              dietFilter === "nonveg"
                ? "bg-red-500 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full border-2 ${
                dietFilter === "nonveg"
                  ? "border-white bg-white"
                  : "border-red-600 bg-red-600"
              }`}
            />
            Non-Veg
          </button>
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
                <h2 className="text-xl font-bold font-heading mb-4">
                  {category.name}
                </h2>
                <div className="space-y-4">
                  {categoryProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onClick={() => setSelectedProduct(product)}
                      canOrder={canOrder}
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
        <DrawerContent>
          <div className="mx-auto w-full max-w-sm">
            {selectedProduct && (
              <>
                {selectedProduct.image_url && (
                  <div className="relative h-64 w-full overflow-hidden rounded-t-lg">
                    <img
                      src={getOptimizedImageUrl(selectedProduct.image_url, {
                        width: 800,
                        height: 512,
                      })}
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
                      <DrawerTitle className="text-2xl font-heading">
                        {selectedProduct.name}
                      </DrawerTitle>
                    </div>
                    <span className="text-xl font-bold text-primary">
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
                    <AddToCartButtonInDrawer product={selectedProduct} onClose={() => setSelectedProduct(null)} />
                  )}
                  <DrawerClose asChild>
                    <Button variant="outline">Close</Button>
                  </DrawerClose>
                </DrawerFooter>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Cart Drawer */}
      {canOrder && (
        <CartDrawer restaurantId={restaurant.id} restaurantName={restaurant.name} />
      )}
    </div>
  );
}

// Add to Cart Button for Drawer
function AddToCartButtonInDrawer({ product, onClose }: { product: Product; onClose: () => void }) {
  const { addToCart, setIsOpen } = useCart();
  
  const handleAddToCart = () => {
    addToCart(product);
    onClose();
    setIsOpen(true);
  };

  return (
    <Button onClick={handleAddToCart} className="w-full">
      <Plus className="mr-2 h-4 w-4" />
      Add to Cart - ₹{Number(product.price).toFixed(0)}
    </Button>
  );
}

// Product Card Component
function ProductCard({
  product,
  onClick,
  canOrder = false,
}: {
  product: Product;
  onClick: () => void;
  canOrder?: boolean;
}) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`flex gap-4 p-3 rounded-xl border bg-card shadow-sm cursor-pointer ${
        !product.is_available ? "opacity-60 grayscale" : ""
      }`}
    >
      <div className="flex-1 space-y-1">
        <div className="flex items-start gap-2">
          <VegIndicator isVeg={product.is_veg} />
          <div className="flex-1">
            <div className="flex justify-between items-start">
              <h3 className="font-semibold text-base">{product.name}</h3>
              <span className="font-medium text-primary ml-2">
                ₹{Number(product.price).toFixed(0)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mt-1">
              {product.description}
            </p>
            {!product.is_available && (
              <Badge variant="destructive" className="mt-2">
                Sold Out
              </Badge>
            )}
          </div>
        </div>
      </div>
      {/* Image container with overlapping ADD button */}
      <div className="relative flex-shrink-0">
        {product.image_url && (
          <div className="h-24 w-24 rounded-lg overflow-hidden bg-secondary">
            <img
              src={getOptimizedImageUrl(product.image_url, {
                width: 192,
                height: 192,
              })}
              alt={product.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        )}
        {/* Zomato-style ADD button - positioned at bottom of image */}
        {canOrder && product.is_available && (
          <div className={`absolute -bottom-3 left-1/2 -translate-x-1/2 ${!product.image_url ? 'static translate-x-0 mt-2' : ''}`}>
            <AddToCartButton product={product} />
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Add to Cart Button Component (Zomato-style for product card)
function AddToCartButton({ product }: { product: Product }) {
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
    // Show quantity controls: - 1 +
    return (
      <div 
        className="flex items-center bg-green-600 text-white rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}
      >
        <button
          onClick={handleDecrement}
          className="h-9 w-6 flex items-center justify-center hover:bg-green-700 transition-colors font-bold text-xl active:scale-95"
        >
          −
        </button>
        <span className="w-8 text-center font-bold text-base bg-green-600">
          {itemInCart.quantity}
        </span>
        <button
          onClick={handleIncrement}
          className="h-9 w-6 flex items-center justify-center hover:bg-green-700 transition-colors font-bold text-xl active:scale-95"
        >
          +
        </button>
      </div>
    );
  }

  // Show ADD button - solid white with green border
  return (
    <button
      onClick={handleAdd}
      className="h-9 px-4 bg-white text-green-600 font-bold text-sm rounded-lg shadow-xl border-2 border-green-600 hover:bg-green-600 hover:text-white transition-all flex items-center gap-1 active:scale-95"
      style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
    >
      ADD
      <span className="text-green-600 group-hover:text-white">+</span>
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
