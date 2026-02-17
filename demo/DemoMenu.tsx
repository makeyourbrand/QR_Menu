import { useState, useEffect, useRef } from "react";
import { Search, Instagram, Facebook, Plus, ChevronDown, ChevronUp, QrCode } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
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

// Zomato-style Toggle Switch Component
function ToggleSwitch({ 
  checked, 
  onChange, 
  color 
}: { 
  checked: boolean; 
  onChange: () => void;
  color: string;
}) {
  return (
    <button
      onClick={onChange}
      className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
        checked ? '' : 'bg-gray-300'
      }`}
      style={{ backgroundColor: checked ? color : undefined }}
    >
      <div
        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function DemoMenuContent() {
  const { restaurant, categories, products } = demoData;

  const [activeCategory, setActiveCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [nonVegOnly, setNonVegOnly] = useState(false);
  const [isHeaderSticky, setIsHeaderSticky] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  
  const heroRef = useRef<HTMLDivElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);

  // Demo always has ordering enabled
  const canOrder = true;

  // Static theme for demo
  const theme = {
    primary: "#2C5F2D", // Green
    secondary: "#F5F5F5",
    accent: "#DAA520",
    background: "#FFFFFF",
  };

  // Handle scroll for sticky header
  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        const heroBottom = heroRef.current.getBoundingClientRect().bottom;
        setIsHeaderSticky(heroBottom <= 0);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Filter products based on search and diet preference
  const filteredProducts = products.filter((p) => {
    // Diet filter - both toggles work independently
    if (vegOnly && !p.is_veg) return false;
    if (nonVegOnly && p.is_veg) return false;

    // Search filter - only match item name
    if (searchQuery) {
      return p.name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const scrollToCategory = (catId: string) => {
    setActiveCategory(catId);
    // Expand the category if collapsed
    if (collapsedCategories.has(catId)) {
      setCollapsedCategories(prev => {
        const newSet = new Set(prev);
        newSet.delete(catId);
        return newSet;
      });
    }
    const element = document.getElementById(catId);
    if (element) {
      const offset = isHeaderSticky ? 180 : 80;
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: elementPosition - offset, behavior: 'smooth' });
    }
  };

  const toggleCategoryCollapse = (catId: string) => {
    setCollapsedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(catId)) {
        newSet.delete(catId);
      } else {
        newSet.add(catId);
      }
      return newSet;
    });
  };

  // Render header content (categories, search, toggles) as inline JSX
  // NOT as a component to avoid remount/focus-loss on every keystroke
  const renderHeaderContent = (inSticky: boolean) => (
    <>
      {/* Category Pills */}
      <div 
        className={`flex overflow-x-auto hide-scrollbar p-1 gap-1 rounded-full shadow-lg ${inSticky ? 'mx-0' : ''}`}
        style={{ backgroundColor: `${theme.background}dd`, backdropFilter: 'blur(8px)' }}
      >
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => scrollToCategory(cat.id)}
            className="whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all flex-1 min-w-fit"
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

      {/* Search and Toggle Row */}
      <div className={`flex items-center gap-3 ${inSticky ? 'mt-3' : 'mt-4'}`}>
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
        
        {/* Zomato-style Veg/Non-Veg Toggles */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <ToggleSwitch 
              checked={vegOnly} 
              onChange={() => {
                setVegOnly(!vegOnly);
                if (!vegOnly) setNonVegOnly(false);
              }}
              color="#16a34a"
            />
            <span className="text-xs font-medium text-gray-700">Veg</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ToggleSwitch 
              checked={nonVegOnly} 
              onChange={() => {
                setNonVegOnly(!nonVegOnly);
                if (!nonVegOnly) setVegOnly(false);
              }}
              color="#dc2626"
            />
            <span className="text-xs font-medium text-gray-700">Non-Veg</span>
          </div>
        </div>
      </div>
    </>
  );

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
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white text-center py-2 text-sm font-medium shadow-sm flex items-center justify-center gap-3">
        <span>🎯 Demo Mode - Sample menu for demonstration</span>
        {/* <a
          href="/demo/qr"
          className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-white/20 hover:bg-white/30 rounded-full text-xs font-medium transition-colors"
        >
          <QrCode className="h-3 w-3" />
          Get QR
        </a> */}
      </div>

      {/* Premium Hero Section */}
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
              <div className="flex items-center justify-center gap-2 text-sm text-gray-200 mt-1 tracking-wide">
                <span>Premium Digital Menu</span>
                <span>•</span>
                <span className="text-green-400 font-medium">Available Now</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Non-sticky header content (overlapping category pills) */}
        <div className="relative -mt-6 mx-4 z-10">
          {renderHeaderContent(false)}
        </div>
      </div>

      {/* Sticky Header - appears when scrolled past hero */}
      <AnimatePresence>
        {isHeaderSticky && (
          <motion.div
            ref={stickyHeaderRef}
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed top-0 left-0 right-0 z-50 bg-white shadow-md px-4 py-3 md:max-w-md md:mx-auto"
            style={{ backgroundColor: theme.background }}
          >
            {renderHeaderContent(true)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Menu List */}
      <div className={`px-4 space-y-6 ${isHeaderSticky ? 'pt-4' : 'pt-6'}`}>
        {searchQuery || vegOnly || nonVegOnly ? (
          // Filtered Results
          <section>
            <h2 className="text-xl font-bold font-heading mb-4">
              {searchQuery
                ? `Search Results`
                : vegOnly
                ? "Vegetarian Items"
                : "Non-Vegetarian Items"}{" "}
              ({filteredProducts.length})
            </h2>
            <div className="space-y-3">
              {filteredProducts.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {searchQuery
                    ? `No dishes found matching "${searchQuery}"`
                    : `No ${
                        vegOnly ? "vegetarian" : "non-vegetarian"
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
          // Category-wise listing with collapsible sections
          categories.map((category) => {
            const categoryProducts = filteredProducts.filter(
              (p) => p.category_id === category.id
            );
            if (categoryProducts.length === 0) return null;

            const isCollapsed = collapsedCategories.has(category.id);

            return (
              <section
                key={category.id}
                id={category.id}
                className="scroll-mt-48"
              >
                {/* Collapsible Category Header */}
                <button
                  onClick={() => toggleCategoryCollapse(category.id)}
                  className="w-full flex items-center justify-between py-3 border-b border-gray-100"
                >
                  <div className="flex items-center gap-2">
                    <h2 
                      className="text-lg font-bold font-heading"
                      style={{ color: theme.primary }}
                    >
                      {category.name}
                    </h2>
                    <span className="text-sm text-gray-500">
                      ({categoryProducts.length})
                    </span>
                  </div>
                  <div 
                    className="p-1 rounded-full transition-colors"
                    style={{ color: theme.primary }}
                  >
                    {isCollapsed ? (
                      <ChevronDown className="h-5 w-5" />
                    ) : (
                      <ChevronUp className="h-5 w-5" />
                    )}
                  </div>
                </button>

                {/* Collapsible Product List */}
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-3 pt-3">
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
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            );
          })
        )}
      </div>

      <div className="h-24" />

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

// Product Card Component - Premium Horizontal Layout (Bookmark removed)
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
          <div className="h-24 w-24 rounded-xl overflow-hidden bg-gray-100">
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
      <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
        {/* Header: Veg indicator + Title */}
        <div className="flex items-start gap-2">
          <VegIndicator isVeg={product.is_veg} />
          <div className="flex-1 min-w-0">
            <h3 
              className="font-semibold text-base text-gray-900 line-clamp-1"
            >
              {product.name}
            </h3>
            <p 
              className="font-semibold text-sm mt-0.5"
              style={{ color: themeColor }}
            >
              ₹{Number(product.price).toFixed(0)}
            </p>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mt-1">
          {product.description}
        </p>

        {/* Footer: ADD button */}
        <div className="flex justify-end items-center mt-2">
          {!product.is_available ? (
            <Badge variant="destructive" className="text-xs">
              Sold Out
            </Badge>
          ) : canOrder ? (
            <AddToCartButton product={product} themeColor={themeColor} />
          ) : null}
        </div>
      </div>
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
