import { useState, useEffect, useRef, useCallback } from "react";
import { useFollowActiveTab, useBottomIsLastCategory } from "@/hooks/use-follow-active-tab";
import { Search, Instagram, Facebook, Plus, ChevronDown, ChevronUp, QrCode, Heart, Star, Flame, ArrowRight, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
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

// Helper functions to generate consistent rating and review count
const getProductRating = (name: string): number => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return 4.0 + (Math.abs(hash) % 9) / 10;
};

const getReviewCount = (name: string): number => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 3) - hash);
  }
  return 50 + (Math.abs(hash) % 500);
};

// Veg/Non-Veg indicator component - Swiggy style
function VegIndicator({ isVeg, size = "md", isBeverage = false }: { isVeg: boolean; size?: "sm" | "md"; isBeverage?: boolean }) {
  const outerSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const innerSize = size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2";
  
  if (isBeverage) {
    return (
      <div
        className={`${outerSize} border-2 flex items-center justify-center rounded-sm ${
          isVeg ? "border-blue-500" : "border-orange-500"
        }`}
        title={isVeg ? "Cold Beverage" : "Hot Beverage"}
      >
        <div
          className={`${innerSize} rounded-full ${
            isVeg ? "bg-blue-500" : "bg-orange-500"
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`${outerSize} border-2 flex items-center justify-center rounded-sm ${
        isVeg ? "border-green-600" : "border-red-600"
      }`}
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
    >
      <div
        className={`${innerSize} rounded-full ${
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
  const [sortBy, setSortBy] = useState<"default" | "popular" | "price_low" | "price_high">("default");
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [isHeaderSticky, setIsHeaderSticky] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  
  const heroRef = useRef<HTMLDivElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  const categoryTabsRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef(false);

  // Demo always has ordering enabled
  const canOrder = true;

  // Static theme for demo
  const theme = {
    primary: "#2C5F2D", // Green
    secondary: "#F5F5F5",
    accent: "#DAA520",
    background: "#FFFFFF",
  };

  const primaryColor = theme.primary;

  // Handle scroll for sticky header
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

  // Category icon mapping
  const getCategoryIcon = (name: string) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('rice') || lowerName.includes('noodle') || lowerName.includes('biryani')) return '🍜';
    if (lowerName.includes('starter') || lowerName.includes('appetizer') || lowerName.includes('snack')) return '🍢';
    if (lowerName.includes('combo') || lowerName.includes('meal') || lowerName.includes('thali')) return '🍱';
    if (lowerName.includes('beverage') || lowerName.includes('drink') || lowerName.includes('juice')) return '🥤';
    if (lowerName.includes('dessert') || lowerName.includes('sweet') || lowerName.includes('ice')) return '🍨';
    if (lowerName.includes('bread') || lowerName.includes('roti') || lowerName.includes('naan')) return '🫓';
    if (lowerName.includes('pizza')) return '🍕';
    if (lowerName.includes('burger')) return '🍔';
    if (lowerName.includes('salad') || lowerName.includes('healthy')) return '🥗';
    if (lowerName.includes('soup')) return '🍲';
    if (lowerName.includes('chicken') || lowerName.includes('meat') || lowerName.includes('non-veg')) return '🍗';
    if (lowerName.includes('fish') || lowerName.includes('seafood')) return '🐟';
    if (lowerName.includes('special') || lowerName.includes('chef')) return '👨‍🍳';
    if (lowerName.includes('curry') || lowerName.includes('gravy') || lowerName.includes('dal')) return '🍛';
    return '🍽️';
  };

  const isBeverageCategory = (name: string) => {
    const lower = name.toLowerCase();
    return (
      lower.includes("beverage") ||
      lower.includes("drink") ||
      lower.includes("juice") ||
      lower.includes("tea") ||
      lower.includes("coffee") ||
      lower.includes("shake") ||
      lower.includes("soda")
    );
  };

  const groupProducts = (productList: Product[]) => {
    const grouped: Record<string, Product[]> = {};
    productList.forEach((p) => {
      const key = p.name.trim().toLowerCase();
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(p);
    });

    const mergedList: any[] = [];
    Object.values(grouped).forEach((group) => {
      if (group.length === 1) {
        mergedList.push({
          ...group[0],
          hasOptions: false,
          variants: [group[0]],
        });
      } else {
        const sortedGroup = [...group].sort((a, b) => {
          if (a.is_veg && !b.is_veg) return -1;
          if (!a.is_veg && b.is_veg) return 1;
          return a.price - b.price;
        });
        
        mergedList.push({
          ...sortedGroup[0],
          hasOptions: true,
          variants: sortedGroup,
        });
      }
    });
    return mergedList;
  };

  // Group all products first
  const allGroupedProducts = groupProducts(products);

  // Filter products based on search
  const searchMatchedGrouped = allGroupedProducts.filter((group) => {
    if (searchQuery) {
      return (
        group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        group.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return true;
  });

  // Apply diet filter on the grouped items
  const dietFilteredGroupedProducts = searchMatchedGrouped.filter((group) => {
    const categoryObj = categories.find((c) => c.id === group.category_id);
    const isBeverage = categoryObj ? isBeverageCategory(categoryObj.name) : false;
    if (isBeverage) return true;

    if (dietFilter === "veg") {
      return group.variants.some((v: any) => v.is_veg);
    }
    if (dietFilter === "nonveg") {
      return group.variants.some((v: any) => !v.is_veg);
    }
    return true;
  });

  // Helper to get active variant
  const getActiveVariant = (group: any, diet: "all" | "veg" | "nonveg") => {
    if (!group.variants || group.variants.length === 0) return group;
    
    let defaultVariant = group.variants.find((v: any) => v.is_available) || group.variants[0];
    
    if (diet === "veg") {
      return group.variants.find((v: any) => v.is_veg && v.is_available) || group.variants.find((v: any) => v.is_veg) || defaultVariant;
    }
    if (diet === "nonveg") {
      return group.variants.find((v: any) => !v.is_veg && v.is_available) || group.variants.find((v: any) => !v.is_veg) || defaultVariant;
    }
    return defaultVariant;
  };

  // Sort grouped products dynamically based on the active variant
  const filteredGroupedProducts = [...dietFilteredGroupedProducts].sort((a, b) => {
    const varA = getActiveVariant(a, dietFilter);
    const varB = getActiveVariant(b, dietFilter);

    if (sortBy === "price_low") {
      return Number(varA.price) - Number(varB.price);
    }
    if (sortBy === "price_high") {
      return Number(varB.price) - Number(varA.price);
    }
    if (sortBy === "popular") {
      const ratingA = getProductRating(varA.name);
      const ratingB = getProductRating(varB.name);
      if (ratingB !== ratingA) return ratingB - ratingA;
      
      const reviewsA = getReviewCount(varA.name);
      const reviewsB = getReviewCount(varB.name);
      return reviewsB - reviewsA;
    }
    return 0;
  });

  // Compute active categories that contain matching filtered grouped products
  const activeCategories = categories.filter((cat) => {
    const catProducts = filteredGroupedProducts.filter((p) => p.category_id === cat.id);
    return catProducts.length > 0;
  });

  // Keep categories expanded by default on first load (collapsedCategories remains empty)

  // Sync activeCategory tab selection if current active category is filtered out
  useEffect(() => {
    if (activeCategories.length > 0) {
      if (!activeCategories.some((c) => c.id === activeCategory)) {
        setActiveCategory(activeCategories[0].id);
      }
    } else {
      setActiveCategory("");
    }
  }, [activeCategories, activeCategory]);

  // Slide the category strip so the active tab is always visible
  useFollowActiveTab(activeCategory, isHeaderSticky);
  const reachLast = useCallback((id: string) => {
    if (!isScrollingRef.current) setActiveCategory(id);
  }, []);
  useBottomIsLastCategory(activeCategories[activeCategories.length - 1]?.id, reachLast, !!searchQuery);

  // Scroll spy to update activeCategory as user scrolls
  useEffect(() => {
    if (searchQuery) return; // Don't scroll spy during search results view

    const observerOptions = {
      root: null,
      rootMargin: "-120px 0px -60% 0px",
      threshold: 0,
    };

    const handleIntersection = (entries: IntersectionObserverEntry[]) => {
      if (isScrollingRef.current) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveCategory(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, observerOptions);

    activeCategories.forEach((cat) => {
      const element = document.getElementById(cat.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [activeCategories, searchQuery]);

  // Scroll back to active category when filter changes
  useEffect(() => {
    if (activeCategory) {
      const timer = setTimeout(() => {
        const element = document.getElementById(activeCategory);
        if (element) {
          element.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [dietFilter]);

  const featuredProduct = products.find(p => p.image_url && p.is_available) || products[0];

  const peopleAlsoOrder = products
    .filter(p => p.image_url && p.is_available)
    .slice(0, 8);

  const scrollToCategory = (catId: string) => {
    isScrollingRef.current = true;
    setActiveCategory(catId);
    
    setCollapsedCategories((prev) => {
      if (prev.has(catId)) {
        const next = new Set(prev);
        next.delete(catId);
        return next;
      }
      return prev;
    });

    const element = document.getElementById(catId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        isScrollingRef.current = false;
      }, 800);
    } else {
      isScrollingRef.current = false;
    }
  };

  const toggleCategory = (catId: string) => {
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

  const renderHeaderContent = (inSticky: boolean) => (
    <div className={`flex items-center gap-2 ${inSticky ? '' : 'mt-2'}`}>
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search dishes..."
          className="pl-10 h-10 rounded-xl border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 transition-all shadow-sm"
          style={{
            borderColor: '#e5e5e5',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Veg Toggle Pill */}
      <button
        onClick={() => setDietFilter(dietFilter === "veg" ? "all" : "veg")}
        className={`flex items-center gap-1.5 px-2 min-[380px]:px-3 py-2 rounded-xl border-2 transition-all text-xs font-medium whitespace-nowrap ${dietFilter === "veg"
            ? "bg-green-50 border-green-600 text-green-700"
            : "bg-white border-gray-200 text-gray-600"
          }`}
      >
        <div className={`w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center ${dietFilter === "veg"
            ? "border-green-600"
            : "border-green-500"
          }`}>
          <div className="w-1.5 h-1.5 rounded-full bg-green-600" />
        </div>
        Veg
      </button>

      {/* Non-Veg Toggle Pill */}
      <button
        onClick={() => setDietFilter(dietFilter === "nonveg" ? "all" : "nonveg")}
        className={`flex items-center gap-1.5 px-2 min-[380px]:px-3 py-2 rounded-xl border-2 transition-all text-xs font-medium whitespace-nowrap ${dietFilter === "nonveg"
            ? "bg-red-50 border-red-500 text-red-700"
            : "bg-white border-gray-200 text-gray-600"
          }`}
      >
        <div className={`w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center ${dietFilter === "nonveg"
            ? "border-red-600"
            : "border-red-500"
          }`}>
          <div className="w-1.5 h-1.5 rounded-full bg-red-600" />
        </div>
        Non-Veg
      </button>

      {/* Popular / Sort Dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowSortDropdown(!showSortDropdown)}
          className={`flex items-center gap-1 px-2 min-[380px]:px-3 py-2 rounded-xl border-2 transition-all text-xs font-medium whitespace-nowrap ${sortBy !== "default"
              ? "bg-orange-50 border-orange-400 text-orange-700"
              : "bg-white border-gray-200 text-gray-600"
            }`}
        >
          <Flame className="h-3.5 w-3.5 text-orange-500" />
          <span className="max-[379px]:sr-only">
            {sortBy === "default" && "Sort"}
            {sortBy === "popular" && "Popular"}
            {sortBy === "price_low" && "Price ↑"}
            {sortBy === "price_high" && "Price ↓"}
          </span>
          <ChevronDown className="h-3 w-3 max-[379px]:hidden" />
        </button>

        {showSortDropdown && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowSortDropdown(false)} />
            <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20 min-w-[140px]">
              {[
                { value: "default", label: "Default" },
                { value: "popular", label: "Most Popular" },
                { value: "price_low", label: "Price: Low" },
                { value: "price_high", label: "Price: High" },
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setSortBy(option.value as typeof sortBy);
                    setShowSortDropdown(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-xs hover:bg-gray-50 transition-colors ${sortBy === option.value ? "font-semibold" : "text-gray-600"
                    }`}
                  style={
                    sortBy === option.value
                      ? { color: primaryColor, backgroundColor: `${primaryColor}10` }
                      : undefined
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen pb-24 md:pb-0 md:max-w-md md:mx-auto md:shadow-2xl md:border-x bg-background"
      style={{
        backgroundColor: theme.background,
        '--theme-primary': primaryColor,
        '--theme-secondary': theme.secondary,
        '--theme-accent': theme.accent,
        '--theme-background': theme.background,
      } as React.CSSProperties}
    >
      {/* Demo Banner */}
      <div className="relative bg-gradient-to-r from-blue-500 to-blue-600 text-white text-center py-2 text-xs font-medium shadow-sm flex items-center justify-center gap-3">
        <Link
          href="/"
          aria-label="Back to Make a Brand"
          className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-white/20 hover:bg-white/30 rounded-full pl-1.5 pr-2.5 py-1 font-semibold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
        <span className="pl-16">🎯 Demo Mode - Sample menu</span>
      </div>

      {/* ===== HERO BANNER + CATEGORY TABS ===== */}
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

          {/* Restaurant Name */}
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
                <span className="px-2.5 py-0.5 bg-green-500/30 backdrop-blur-sm text-green-200 text-xs font-semibold rounded-full">
                  Live Demo
                </span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Category Tabs - Overlapping the banner */}
        <div className="relative -mt-5 mx-3 z-10">
          <div
            className="bg-white rounded-2xl shadow-lg border border-gray-100 pt-2 pb-1"
            ref={categoryTabsRef}
          >
            <div data-cat-scroller className="flex overflow-x-auto hide-scrollbar px-1 gap-0">
              {activeCategories.map((cat, index) => {
                const isActive = activeCategory === cat.id || (activeCategory === "" && index === 0);
                return (
                   <button
                     key={cat.id}
                     data-cat-id={cat.id}
                     onClick={() => scrollToCategory(cat.id)}
                     className="flex flex-col items-center min-w-[76px] px-2 py-2 transition-all relative"
                   >
                     <span className="text-xl mb-1">{getCategoryIcon(cat.name)}</span>
                     <span
                       className={`text-[11px] font-medium whitespace-nowrap transition-colors ${isActive ? 'font-bold' : 'text-gray-500'
                         }`}
                       style={isActive ? { color: primaryColor } : undefined}
                     >
                       {cat.name}
                     </span>
                     {isActive && (
                       <motion.div
                         layoutId="demoCategoryUnderline"
                         className="absolute bottom-0 left-2 right-2 h-[3px] rounded-full"
                         style={{ backgroundColor: primaryColor }}
                       />
                     )}
                   </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ===== STICKY HEADER - Categories + Search + Filters ===== */}
      <div
        className={`${isHeaderSticky ? 'fixed top-0 left-0 right-0 z-50 shadow-md' : ''} transition-all duration-300`}
        style={{
          backgroundColor: isHeaderSticky ? '#fff' : 'transparent',
          maxWidth: isHeaderSticky ? '448px' : 'none',
          margin: isHeaderSticky ? '0 auto' : '0'
        }}
      >
        {/* Category Pills - Show in sticky mode */}
        {isHeaderSticky && (
          <div className="bg-white border-b border-gray-100 pt-2 pb-1">
            <div data-cat-scroller className="flex overflow-x-auto hide-scrollbar px-2 gap-0">
              {activeCategories.map((cat, index) => {
                const isActive = activeCategory === cat.id || (activeCategory === "" && index === 0);
                return (
                   <button
                     key={cat.id}
                     data-cat-id={cat.id}
                     onClick={() => scrollToCategory(cat.id)}
                     className="flex flex-col items-center min-w-[72px] px-2 py-1.5 transition-all relative"
                   >
                     <span className="text-lg mb-0.5">{getCategoryIcon(cat.name)}</span>
                     <span
                       className={`text-[10px] font-medium whitespace-nowrap ${isActive ? 'font-bold' : 'text-gray-500'
                         }`}
                       style={isActive ? { color: primaryColor } : undefined}
                     >
                       {cat.name}
                     </span>
                     {isActive && (
                       <div
                         className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full"
                         style={{ backgroundColor: primaryColor }}
                       />
                     )}
                   </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search Bar with Veg/NonVeg/Popular filters */}
        <div className={`px-4 ${isHeaderSticky ? 'py-3 bg-white' : 'pt-4 pb-3'}`}>
          {renderHeaderContent(isHeaderSticky)}
        </div>
      </div>

      {/* Spacer for sticky header */}
      {isHeaderSticky && <div className="h-32" />}

      {/* ===== CHEF'S PICK BANNER ===== */}
      {featuredProduct && !searchQuery && dietFilter === "all" && (
        <div className="px-4 pb-4">
          <div
            className="relative rounded-2xl overflow-hidden shadow-md"
            style={{
              background: `linear-gradient(135deg, ${primaryColor}08 0%, ${primaryColor}12 50%, ${primaryColor}18 100%)`
            }}
          >
            <div className="flex items-center p-4">
              {/* Left content */}
              <div className="flex-1 pr-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-base">🔥</span>
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: '#D84315' }}
                  >
                    Chef's Pick
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 leading-tight mb-1">
                  Try our Signature
                  <br />
                  {featuredProduct.name}!
                </h3>
                <p className="text-xs text-gray-500 mb-3 line-clamp-1">
                  {featuredProduct.description || 'Burst of flavours in every bite!'}
                </p>
                <button
                  onClick={() => setSelectedProduct(featuredProduct)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-bold transition-all hover:opacity-90 active:scale-95"
                  style={{ backgroundColor: primaryColor }}
                >
                  Order Now
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {/* Right image */}
              {featuredProduct.image_url && (
                <div className="flex-shrink-0 w-[120px] h-[100px] rounded-xl overflow-hidden shadow-md">
                  <img
                    src={featuredProduct.image_url}
                    alt={featuredProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== MENU LIST ===== */}
      <div className="px-4 space-y-3">
        {searchQuery ? (
          // Filtered Results
          <section>
            <h2 className="text-lg font-bold font-heading mb-3 text-gray-800">
              Search Results ({filteredGroupedProducts.length})
            </h2>
            <div>
              {filteredGroupedProducts.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No dishes found matching "{searchQuery}"
                </p>
              ) : (
                filteredGroupedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onClick={(variant) => setSelectedProduct(variant)}
                    canOrder={canOrder}
                    categoryName={categories.find(c => c.id === product.category_id)?.name || ""}
                    dietFilter={dietFilter}
                    themeColor={primaryColor}
                  />
                ))
              )}
            </div>
          </section>
        ) : (
          // Category-wise listing with collapsible sections
          activeCategories.map((category) => {
            const categoryProducts = filteredGroupedProducts.filter(
              (p) => p.category_id === category.id
            );
            if (categoryProducts.length === 0) return null;

            const isCollapsed = collapsedCategories.has(category.id);

            return (
              <section
                key={category.id}
                id={category.id}
                className="scroll-mt-36 pb-2"
              >
                {/* Category Header */}
                <button
                  onClick={() => toggleCategory(category.id)}
                  className="w-full flex items-center justify-between py-3 group"
                >
                  <div className="flex items-center gap-2">
                    <h2
                      className="text-[15px] font-bold"
                      style={{ color: primaryColor }}
                    >
                      {category.name}
                    </h2>
                    <span className="text-sm text-gray-400 font-normal">
                      ({categoryProducts.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-gray-400 group-hover:text-gray-600 transition-colors">
                      {isCollapsed ? 'Show' : 'Hide'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${isCollapsed ? '' : 'rotate-180'
                        }`}
                    />
                  </div>
                </button>

                {/* Collapsible Content */}
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      {categoryProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          onClick={(variant) => setSelectedProduct(variant)}
                          canOrder={canOrder}
                          categoryName={category.name}
                          dietFilter={dietFilter}
                          themeColor={primaryColor}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Separator line */}
                <div className="h-px bg-gray-100 mt-1" />
              </section>
            );
          })
        )}
      </div>

      {/* ===== PEOPLE ALSO ORDER SECTION ===== */}
      {!searchQuery && dietFilter === "all" && peopleAlsoOrder.length > 3 && (
        <div className="relative mt-6 pb-6 overflow-hidden">
          {/* Section Header */}
          <div className="relative z-10 px-4 flex flex-wrap items-center justify-between mb-3 gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-amber-500 text-sm">✨</span>
              <h3 className="text-sm font-bold text-gray-800">People also order</h3>
              <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                Frequently added with your choice
              </span>
            </div>
          </div>

          {/* Scrollable Cards */}
          <div className="relative z-10 flex overflow-x-auto hide-scrollbar px-4 gap-3 pb-2">
            {peopleAlsoOrder.map((product) => (
              <CompactProductCard
                key={product.id}
                product={product}
                onClick={(variant) => setSelectedProduct(variant)}
                canOrder={canOrder}
                categoryName={categories.find(c => c.id === product.category_id)?.name || ""}
                themeColor={primaryColor}
              />
            ))}
          </div>
        </div>
      )}

      <div className="h-8" />

      {/* ===== PRODUCT DETAILS DRAWER ===== */}
      <Drawer
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      >
        <DrawerContent style={{ backgroundColor: '#fff' }}>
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
                      <span className="bg-black/50 text-white text-xs font-medium px-3 py-1 rounded-full backdrop-blur-md">
                        {
                          categories.find(
                            (c) => c.id === selectedProduct.category_id
                          )?.name
                        }
                      </span>
                    </div>
                    {/* Veg/Non-Veg badge on image */}
                    <div className="absolute top-4 right-4">
                      <div className="bg-white p-1 rounded">
                        <VegIndicator isVeg={selectedProduct.is_veg} isBeverage={isBeverageCategory(categories.find(c => c.id === selectedProduct.category_id)?.name || "")} />
                      </div>
                    </div>
                  </div>
                )}
                <DrawerHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      {!selectedProduct.image_url && (
                        <VegIndicator isVeg={selectedProduct.is_veg} isBeverage={isBeverageCategory(categories.find(c => c.id === selectedProduct.category_id)?.name || "")} />
                      )}
                      <DrawerTitle
                        className="text-2xl font-heading"
                        style={{ color: primaryColor }}
                      >
                        {selectedProduct.name}
                      </DrawerTitle>
                    </div>
                    <span
                      className="text-xl font-bold"
                      style={{ color: primaryColor }}
                    >
                      ₹{Number(selectedProduct.price).toFixed(0)}
                    </span>
                  </div>
                  <DrawerDescription className="text-base mt-2">
                    {selectedProduct.description}
                  </DrawerDescription>
                  {!selectedProduct.is_available && (
                    <span className="mt-2 inline-block bg-red-100 text-red-700 text-xs font-medium px-2.5 py-1 rounded-full">
                      Currently Unavailable
                    </span>
                  )}
                </DrawerHeader>
                <DrawerFooter>
                  {canOrder && selectedProduct.is_available && (
                    <AddToCartButtonInDrawer product={selectedProduct} onClose={() => setSelectedProduct(null)} themeColor={primaryColor} />
                  )}
                  <DrawerClose asChild>
                    <Button
                      variant="outline"
                      style={{
                        borderColor: primaryColor,
                        color: primaryColor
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

// Product Card Component - Premium Swiggy/Zomato Style Horizontal Layout
function ProductCard({
  product,
  onClick,
  canOrder = false,
  categoryName = "",
  dietFilter = "all",
  themeColor,
}: {
  product: Product & {
    hasOptions?: boolean;
    variants?: Product[];
  };
  onClick: (variant: Product) => void;
  canOrder?: boolean;
  categoryName?: string;
  dietFilter?: "all" | "veg" | "nonveg";
  themeColor: string;
}) {
  const [isFavorited, setIsFavorited] = useState(false);

  const isBeverage = categoryName ? (
    categoryName.toLowerCase().includes("beverage") ||
    categoryName.toLowerCase().includes("drink") ||
    categoryName.toLowerCase().includes("juice") ||
    categoryName.toLowerCase().includes("tea") ||
    categoryName.toLowerCase().includes("coffee") ||
    categoryName.toLowerCase().includes("shake") ||
    categoryName.toLowerCase().includes("soda")
  ) : false;

  const [selectedVariant, setSelectedVariant] = useState<Product>(() => {
    if (product.variants && product.variants.length > 0) {
      if (dietFilter === "veg") {
        return product.variants.find((v) => v.is_veg && v.is_available) || product.variants.find((v) => v.is_veg) || product.variants[0];
      }
      if (dietFilter === "nonveg") {
        return product.variants.find((v) => !v.is_veg && v.is_available) || product.variants.find((v) => !v.is_veg) || product.variants[0];
      }
      return product.variants.find((v) => v.is_available) || product.variants[0];
    }
    return product;
  });

  useEffect(() => {
    if (product.variants && product.variants.length > 0) {
      let defaultVariant = product.variants.find((v) => v.is_available) || product.variants[0];
      if (dietFilter === "veg") {
        defaultVariant = product.variants.find((v) => v.is_veg && v.is_available) || product.variants.find((v) => v.is_veg) || defaultVariant;
      } else if (dietFilter === "nonveg") {
        defaultVariant = product.variants.find((v) => !v.is_veg && v.is_available) || product.variants.find((v) => !v.is_veg) || defaultVariant;
      }
      
      if (dietFilter === "veg" || dietFilter === "nonveg") {
        setSelectedVariant(defaultVariant);
      } else {
        setSelectedVariant((prev) => {
          const currentInNew = product.variants!.find((v) => v.id === prev.id);
          return currentInNew || defaultVariant;
        });
      }
    } else {
      setSelectedVariant(product);
    }
  }, [product, product.variants, dietFilter]);

  const rating = getProductRating(product.name).toFixed(1);
  const reviewCount = getReviewCount(product.name);

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={() => onClick(selectedVariant)}
      className={`bg-white rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.03)] p-3.5 mb-4 flex gap-4 cursor-pointer relative transition-all hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] ${
        !selectedVariant.is_available ? "opacity-60 grayscale" : ""
      }`}
    >
      {/* Left side: Image */}
      {selectedVariant.image_url && (
        <div className="relative flex-shrink-0">
          <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
            <img
              src={selectedVariant.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          {/* Popular tag on image */}
          {parseFloat(rating) >= 4.5 && (
            <div className="absolute -top-1.5 -left-1.5 z-10">
              <span className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow-sm">
                ★ Popular
              </span>
            </div>
          )}
        </div>
      )}

      {/* Right side: Details */}
      <div className="flex-1 flex flex-col justify-between min-w-0">
        <div>
          {/* Title Row with Veg Indicator */}
          <div className="flex items-center gap-2 mb-1">
            <VegIndicator isVeg={selectedVariant.is_veg} isBeverage={isBeverage} />
            <h3 className="font-bold text-[15px] sm:text-base text-gray-900 truncate leading-tight">
              {product.name}
            </h3>
          </div>

          {/* Price */}
          <p className="font-bold text-[13px] sm:text-sm mb-1" style={{ color: themeColor }}>
            ₹{Number(selectedVariant.price).toFixed(0)}
          </p>

          {/* Description */}
          <p className="text-[11px] sm:text-xs text-gray-400 line-clamp-2 leading-relaxed mb-2.5">
            {selectedVariant.description || "Freshly prepared delicious item."}
          </p>
        </div>

        {/* Bottom row: Rating, Favorite, and ADD button */}
        <div className="flex justify-between items-center mt-auto pt-1">
          {/* Rating */}
          <div className="flex items-center gap-1 text-[11px] text-gray-400">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-bold text-gray-600">{rating}</span>
            <span>({reviewCount})</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Favorite button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsFavorited(!isFavorited);
              }}
              className="p-1 hover:bg-gray-50 rounded-full transition-colors"
            >
              <Heart
                className={`h-4.5 w-4.5 transition-all ${
                  isFavorited
                    ? "fill-red-500 text-red-500"
                    : "text-gray-300 hover:text-gray-400"
                }`}
              />
            </button>

            {/* Add Button container */}
            <div className="flex justify-end items-center h-8">
              {!selectedVariant.is_available ? (
                <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2.5 py-1 rounded-xl border border-red-200 uppercase tracking-wider">
                  Sold Out
                </span>
              ) : canOrder ? (
                <AddToCartButton product={selectedVariant} themeColor={themeColor} />
              ) : (
                <div
                  className="flex items-center justify-center px-4 py-1 rounded-xl font-bold text-xs border-2 bg-white transition-all shadow-sm"
                  style={{
                    borderColor: themeColor,
                    color: themeColor,
                  }}
                >
                  + ADD
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Compact Product Card for slider
function CompactProductCard({
  product,
  onClick,
  canOrder = false,
  categoryName = "",
  themeColor,
}: {
  product: Product;
  onClick: (variant: Product) => void;
  canOrder?: boolean;
  categoryName?: string;
  themeColor: string;
}) {
  const isBeverage = categoryName ? (
    categoryName.toLowerCase().includes("beverage") ||
    categoryName.toLowerCase().includes("drink") ||
    categoryName.toLowerCase().includes("juice") ||
    categoryName.toLowerCase().includes("tea") ||
    categoryName.toLowerCase().includes("coffee") ||
    categoryName.toLowerCase().includes("shake") ||
    categoryName.toLowerCase().includes("soda")
  ) : false;

  const rating = getProductRating(product.name).toFixed(1);

  return (
    <div
      onClick={() => onClick(product)}
      className="flex-shrink-0 w-36 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.03)] p-2.5 cursor-pointer relative hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] transition-all flex flex-col justify-between"
    >
      <div>
        {/* Product Image */}
        {product.image_url && (
          <div className="relative h-24 w-full rounded-xl overflow-hidden mb-2 bg-gray-50 border border-gray-100">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        )}

        {/* Veg indicator + Name */}
        <div className="flex items-center gap-1.5 mb-1">
          <VegIndicator isVeg={product.is_veg} size="sm" isBeverage={isBeverage} />
          <h4 className="font-bold text-[12px] text-gray-900 truncate leading-tight flex-1">
            {product.name}
          </h4>
        </div>

        {/* Rating and Price */}
        <div className="flex items-center justify-between mt-1">
          <span className="font-extrabold text-[12px]" style={{ color: themeColor }}>
            ₹{Number(product.price).toFixed(0)}
          </span>
          <div className="flex items-center gap-0.5 text-[10px] text-gray-500">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            <span className="font-bold">{rating}</span>
          </div>
        </div>
      </div>

      {/* Add button */}
      {canOrder && product.is_available && (
        <div className="mt-2.5 pt-1.5 border-t border-gray-50">
          <AddToCartButton product={product} themeColor={themeColor} size="sm" />
        </div>
      )}
    </div>
  );
}

// Add to Cart Button Component
function AddToCartButton({ product, themeColor, size = "md" }: { product: Product; themeColor: string; size?: "sm" | "md" }) {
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

  const padClass = size === "sm" ? "px-2 py-0.5" : "px-3 py-1.5";
  const btnSize = size === "sm" ? "h-6 w-6 text-sm" : "h-7 w-7 text-lg";

  if (itemInCart) {
    return (
      <div 
        className="flex items-center text-white rounded-lg overflow-hidden shadow-sm"
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: themeColor }}
      >
        <button
          onClick={handleDecrement}
          className={`${btnSize} flex items-center justify-center hover:bg-black/10 active:bg-black/20 transition-colors font-medium`}
        >
          −
        </button>
        <span className="w-5 text-center font-bold text-xs">
          {itemInCart.quantity}
        </span>
        <button
          onClick={handleIncrement}
          className={`${btnSize} flex items-center justify-center hover:bg-black/10 active:bg-black/20 transition-colors font-medium`}
        >
          +
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleAdd}
      className={`flex items-center justify-center gap-1 rounded-lg border bg-white font-bold hover:bg-gray-50 transition-all active:scale-95 shadow-sm text-xs ${padClass}`}
      style={{ 
        color: themeColor,
        borderColor: themeColor,
        borderWidth: "1.5px"
      }}
    >
      <span className="text-xs">+</span>
      <span>ADD</span>
    </button>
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

// Main export with CartProvider wrapper
export default function DemoMenu() {
  return (
    <CartProvider>
      <DemoMenuContent />
    </CartProvider>
  );
}
