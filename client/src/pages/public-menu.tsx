import { useState, useEffect, useRef } from "react";
import { useRoute } from "wouter";
import { Search, Instagram, Facebook, Plus, ShoppingCart, ChevronDown,Badge } from "lucide-react";
import { Input } from "@/components/ui/input";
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
import * as api from "@/lib/api";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import type { Product, Restaurant, Category } from "@/lib/supabase";
import { CartProvider, useCart } from "@/lib/cart-context";
import { CartDrawer } from "@/components/cart-drawer";
import { supabase } from "@/lib/supabase";
import { getRestaurantTheme } from "@/lib/theme-presets";
import { ProductCard, VegIndicator } from "@/components/menu";


export default function PublicMenu() {
  const [, params] = useRoute("/menu/:restaurantId");
  const restaurantId = params?.restaurantId || "";

  // Read table number from URL query param
  const tableNumber = new URLSearchParams(window.location.search).get("table");

  const [data, setData] = useState<{
    restaurant: Restaurant;
    categories: Category[];
    products: Product[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const [activeCategory, setActiveCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "nonveg">("all");
  const [isHeaderSticky, setIsHeaderSticky] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const heroRef = useRef<HTMLDivElement>(null);

  // Check if restaurant has Standard+ plan (can use ordering feature)
  const canOrder = data?.restaurant?.plan_type === 'standard' || data?.restaurant?.plan_type === 'pro';

  useEffect(() => {
    if (!restaurantId) return;

    setIsLoading(true);
    setError(null);

    api
      .getPublicMenu(restaurantId)
      .then((result) => {
        setData(result);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load menu:", err);
        setError(err);
        setIsLoading(false);
      });
  }, [restaurantId]);

  // Record QR scan event (fire-and-forget, never blocks menu)
  useEffect(() => {
    if (!restaurantId) return;
    api.recordQrScan(restaurantId).catch(() => {
      // Silently ignore — scan tracking should never affect UX
    });
  }, [restaurantId]);

  // Real-time subscription for theme changes
  useEffect(() => {
    if (!restaurantId) return;

    const channel = supabase
      .channel(`restaurant-theme-${restaurantId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'restaurants',
          filter: `id=eq.${restaurantId}`,
        },
        (payload) => {
          // Update restaurant data with new theme settings
          setData((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              restaurant: { ...prev.restaurant, ...payload.new } as Restaurant,
            };
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [restaurantId]);

  // Scroll listener for sticky header
  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        const heroBottom = heroRef.current.getBoundingClientRect().bottom;
        setIsHeaderSticky(heroBottom < 0);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!restaurantId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Invalid menu link</h2>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold">Loading menu...</h2>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Menu not found</h2>
          <p className="text-muted-foreground mt-2">
            This restaurant doesn't have a menu yet.
          </p>
        </div>
      </div>
    );
  }

  const { restaurant, categories, products } = data;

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

  // Wrap the content with CartProvider only if ordering is enabled
  const theme = getRestaurantTheme(restaurant);
  
  const menuContent = (
    <div 
      className="min-h-screen pb-20 md:pb-0 md:max-w-md md:mx-auto md:shadow-2xl md:border-x"
      style={{ 
        backgroundColor: theme.background,
        // CSS custom properties for theme colors
        '--theme-primary': theme.primary,
        '--theme-secondary': theme.secondary,
        '--theme-accent': theme.accent,
        '--theme-background': theme.background,
      } as React.CSSProperties}
    >
      {/* Premium Hero Section with Overlapping Category Tabs */}
      <div className="relative" ref={heroRef}>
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
              <div className="flex items-center justify-center gap-2 mt-1">
                <p className="text-sm text-gray-200 tracking-wide">Premium Digital Menu</p>
                {tableNumber && (
                  <span className="px-2.5 py-0.5 bg-white/20 backdrop-blur-sm text-white text-xs font-semibold rounded-full">
                    Table {tableNumber}
                  </span>
                )}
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

      {/* Sticky Navigation - Categories, Search, Veg Toggle */}
      <div 
        className={`${isHeaderSticky ? 'fixed top-0 left-0 right-0 z-50 shadow-md' : ''} transition-all duration-300`}
        style={{ 
          backgroundColor: isHeaderSticky ? theme.background : 'transparent',
          maxWidth: isHeaderSticky ? '448px' : 'none',
          margin: isHeaderSticky ? '0 auto' : '0'
        }}
      >
        {/* Category Pills - Show in sticky mode */}
        {isHeaderSticky && (
          <div className="px-4 pt-3 pb-2">
            <div 
              className="flex overflow-x-auto hide-scrollbar gap-2"
            >
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => scrollToCategory(cat.id)}
                  className="whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all"
                  style={
                    activeCategory === cat.id
                      ? { backgroundColor: theme.primary, color: '#fff' }
                      : { backgroundColor: `${theme.primary}15`, color: theme.primary }
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Bar with Veg Toggle */}
        <div className={`px-4 ${isHeaderSticky ? 'pb-3' : 'pt-6 pb-4'}`}>
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search dishes..."
                className="pl-10 h-10 rounded-xl border-gray-200 bg-white shadow-sm focus:ring-2"
                style={{ 
                  borderColor: '#e5e5e5',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            {/* Veg & Non-Veg Toggle Buttons - Zomato Style */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Veg Toggle */}
              <button
                onClick={() => setDietFilter(dietFilter === "veg" ? "all" : "veg")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 transition-all ${
                  dietFilter === "veg" 
                    ? "bg-green-50 border-green-500" 
                    : "bg-white border-gray-200"
                }`}
              >
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                  dietFilter === "veg" ? "border-green-600" : "border-green-500"
                }`}>
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                </div>
                <span className={`text-xs font-medium ${
                  dietFilter === "veg" ? "text-green-700" : "text-gray-600"
                }`}>
                  Veg
                </span>
              </button>

              {/* Non-Veg Toggle */}
              <button
                onClick={() => setDietFilter(dietFilter === "nonveg" ? "all" : "nonveg")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 transition-all ${
                  dietFilter === "nonveg" 
                    ? "bg-red-50 border-red-500" 
                    : "bg-white border-gray-200"
                }`}
              >
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                  dietFilter === "nonveg" ? "border-red-600" : "border-red-500"
                }`}>
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                </div>
                <span className={`text-xs font-medium ${
                  dietFilter === "nonveg" ? "text-red-700" : "text-gray-600"
                }`}>
                  Non-Veg
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Spacer for sticky header */}
      {isHeaderSticky && <div className="h-28" />}

      {/* Menu List */}
      <div className="px-4 space-y-2">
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
          // Category-wise listing with collapsible sections (Swiggy style)
          categories.map((category) => {
            const categoryProducts = filteredProducts.filter(
              (p) => p.category_id === category.id
            );
            if (categoryProducts.length === 0) return null;

            const isCollapsed = collapsedCategories.has(category.id);
            const toggleCategory = () => {
              setCollapsedCategories(prev => {
                const newSet = new Set(prev);
                if (newSet.has(category.id)) {
                  newSet.delete(category.id);
                } else {
                  newSet.add(category.id);
                }
                return newSet;
              });
            };

            return (
              <section
                key={category.id}
                id={category.id}
                className="scroll-mt-32 border-b border-gray-100 pb-2"
              >
                {/* Collapsible Header */}
                <button
                  onClick={toggleCategory}
                  className="w-full flex items-center justify-between py-3 group"
                >
                  <div className="flex items-center gap-2">
                    <h2 
                      className="text-lg font-bold"
                      style={{ color: 'var(--theme-primary, #2C5F2D)' }}
                    >
                      {category.name}
                    </h2>
                    <span className="text-sm text-gray-400">
                      ({categoryProducts.length})
                    </span>
                  </div>
                  <ChevronDown 
                    className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${
                      isCollapsed ? '' : 'rotate-180'
                    }`}
                  />
                </button>

                {/* Collapsible Content */}
                <div 
                  className={`space-y-4 overflow-hidden transition-all duration-300 ${
                    isCollapsed ? 'max-h-0 opacity-0' : 'max-h-[5000px] opacity-100'
                  }`}
                >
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
        <DrawerContent style={{ backgroundColor: theme.background }}>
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
                    <AddToCartButtonInDrawer product={selectedProduct} onClose={() => setSelectedProduct(null)} />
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

      {/* Cart Drawer - only for Standard+ plans */}
      {canOrder && (
        <CartDrawer restaurantId={restaurantId} restaurantName={restaurant.name} />
      )}
    </div>
  );

  // Wrap with CartProvider if ordering is enabled
  if (canOrder) {
    return <CartProvider>{menuContent}</CartProvider>;
  }

  return menuContent;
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
    <Button 
      onClick={handleAddToCart} 
      className="w-full"
      style={{ 
        backgroundColor: 'var(--theme-primary, #2C5F2D)',
        borderColor: 'var(--theme-primary, #2C5F2D)'
      }}
    >
      <Plus className="mr-2 h-4 w-4" />
      Add to Cart - ₹{Number(product.price).toFixed(0)}
    </Button>
  );
}
