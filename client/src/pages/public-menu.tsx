import { useState, useEffect, useRef, useCallback } from "react";
import { useFollowActiveTab, useBottomIsLastCategory } from "@/hooks/use-follow-active-tab";
import { useRoute } from "wouter";
import { Search, Plus, ChevronDown, Flame, ArrowRight, Instagram, Facebook, X } from "lucide-react";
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
import * as api from "@/lib/api";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import type { Product, Restaurant, Category } from "@/lib/supabase";
import { CartProvider, useCart } from "@/lib/cart-context";
import { CartDrawer } from "@/components/cart-drawer";
import { GuestJoin } from "@/components/ultra/guest-join";
import { supabase } from "@/lib/supabase";
import { getRestaurantTheme } from "@/lib/theme-presets";
import { ProductCard, CompactProductCard, VegIndicator, type MenuTag } from "@/components/menu";
import { decryptTableNumber } from "@/lib/table-cipher";
import { hasOrdering } from "@/lib/plans";

type SortKey = "default" | "recommended" | "popular" | "new" | "price_low" | "price_high" | "name";

const SORT_OPTIONS: { value: SortKey; label: string; short: string }[] = [
  { value: "default", label: "Menu order", short: "Sort" },
  { value: "recommended", label: "Recommended", short: "Recommended" },
  { value: "popular", label: "Most ordered", short: "Most ordered" },
  { value: "new", label: "New", short: "New" },
  { value: "price_low", label: "Price: Low to High", short: "Price ↑" },
  { value: "price_high", label: "Price: High to Low", short: "Price ↓" },
  { value: "name", label: "Name: A to Z", short: "A to Z" },
];

const NEW_DAYS = 14;

export default function PublicMenu() {
  const [, params] = useRoute("/menu/:restaurantId");
  const restaurantId = params?.restaurantId || "";

  // Read and decrypt table number from URL query param
  const rawTable = new URLSearchParams(window.location.search).get("table");
  const decryptedTable = rawTable && restaurantId ? decryptTableNumber(rawTable, restaurantId) : null;
  const tableNumber = decryptedTable ? String(decryptedTable) : null;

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
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "nonveg">("all");
  const [sortBy, setSortBy] = useState<SortKey>("default");
  const [orderCounts, setOrderCounts] = useState<Record<string, number>>({});
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [isHeaderSticky, setIsHeaderSticky] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const heroRef = useRef<HTMLDivElement>(null);
  const categoryTabsRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef(false);

  // Check if restaurant has Standard+ plan (can use ordering feature)
  const canOrder = hasOrdering(data?.restaurant?.plan_type);

  useEffect(() => {
    if (!restaurantId) return;

    setIsLoading(true);
    setError(null);

    api
      .getPublicMenu(restaurantId)
      .then((result) => {
        setData(result);
        setIsLoading(false);
        if (result && result.categories) {
          // Keep categories expanded by default (empty set)
          setCollapsedCategories(new Set());
        }
      })
      .catch((err) => {
        console.error("Failed to load menu:", err);
        setError(err);
        setIsLoading(false);
      });
  }, [restaurantId]);

  // Units sold per dish (last 30 days) for "Most ordered" and Bestseller tags
  useEffect(() => {
    if (!restaurantId) return;
    api.getProductOrderCounts(restaurantId).then(setOrderCounts).catch(() => setOrderCounts({}));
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

  // Category icon mapping (simple emoji icons based on category names)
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
    if (lowerName.includes('chinese') || lowerName.includes('manchurian')) return '🥡';
    if (lowerName.includes('sandwich') || lowerName.includes('wrap') || lowerName.includes('roll')) return '🌯';
    if (lowerName.includes('pasta') || lowerName.includes('italian')) return '🍝';
    return '🍽️';
  };

  const categories = data?.categories || [];
  const products = data?.products || [];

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

  // Filter grouped products based on search
  const searchMatchedGrouped = allGroupedProducts.filter((group) => {
    if (searchQuery) {
      return (
        group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        group.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return true;
  });

  // Apply diet filter on the grouped items (keeps the group if any of its variants matches the diet filter)
  const dietFilteredGroupedProducts = searchMatchedGrouped.filter((group) => {
    // Check if the product belongs to a beverage category (always keep beverages unfiltered)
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

  // Helper to get the active variant that will be displayed in the card (matching ProductCard's selection logic)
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

  // Per-dish facts used by sorting and tags (a dish may have several variants)
  const dishQty = (g: any) => (g.variants || [g]).reduce((n: number, v: any) => n + (orderCounts[v.id] || 0), 0);
  const dishRecommended = (g: any) => (g.variants || [g]).some((v: any) => v.is_recommended);
  const dishAddedAt = (g: any) => Math.max(...(g.variants || [g]).map((v: any) => new Date(v.created_at).getTime() || 0));
  const newSince = Date.now() - NEW_DAYS * 86400000;

  // Bestseller = top 3 dishes by units sold, with at least 3 sold
  const bestsellerIds = new Set(
    [...allGroupedProducts]
      .map((g) => ({ id: g.id, q: dishQty(g) }))
      .filter((x) => x.q >= 3)
      .sort((a, b) => b.q - a.q)
      .slice(0, 3)
      .map((x) => x.id),
  );
  const tagsFor = (g: any): MenuTag[] => {
    const t: MenuTag[] = [];
    if (dishRecommended(g)) t.push("recommended");
    if (bestsellerIds.has(g.id)) t.push("bestseller");
    if (dishAddedAt(g) >= newSince) t.push("new");
    return t;
  };

  // Sort (stable: ties keep the owner's menu order)
  const filteredGroupedProducts = [...dietFilteredGroupedProducts].sort((a, b) => {
    const varA = getActiveVariant(a, dietFilter);
    const varB = getActiveVariant(b, dietFilter);
    switch (sortBy) {
      case "price_low": return Number(varA.price) - Number(varB.price);
      case "price_high": return Number(varB.price) - Number(varA.price);
      case "recommended": return Number(dishRecommended(b)) - Number(dishRecommended(a));
      case "popular": return dishQty(b) - dishQty(a);
      case "new": return dishAddedAt(b) - dishAddedAt(a);
      case "name": return String(a.name).localeCompare(String(b.name), "en", { sensitivity: "base" });
      default: return 0;
    }
  });

  // Searching or sorting shows one list across all categories, so the order is visible
  const flatView = !!searchQuery || sortBy !== "default";
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? "";

  // Compute active categories that contain matching filtered grouped products
  const activeCategories = categories.filter((cat) => {
    const catProducts = filteredGroupedProducts.filter((p) => p.category_id === cat.id);
    return catProducts.length > 0;
  });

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
  useBottomIsLastCategory(activeCategories[activeCategories.length - 1]?.id, reachLast, flatView);

  // Scroll spy to update activeCategory as user scrolls
  useEffect(() => {
    if (flatView) return; // No scroll spy in the single-list view (search or sort)

    const observerOptions = {
      root: null,
      rootMargin: "-120px 0px -60% 0px", // Trigger when section is in the top portion of screen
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

    // Observe all active category sections
    activeCategories.forEach((cat) => {
      const element = document.getElementById(cat.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [activeCategories, flatView]);

  // Scroll back to active category when filter changes to prevent layout shift disorientation
  const firstUpdate = useRef(true);
  useEffect(() => {
    if (firstUpdate.current) {
      firstUpdate.current = false;
      return;
    }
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
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-700">Loading menu...</h2>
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

  const restaurant = data!.restaurant;


  // Get featured product for Chef's Pick banner
  const featuredProduct = products.find(p => p.image_url && p.is_available) || products[0];

  // Get "People also order" products (random selection with images)
  const peopleAlsoOrder = products
    .filter(p => p.image_url && p.is_available)
    .slice(0, 8);

  const scrollToCategory = (catId: string) => {
    if (sortBy !== "default" && !searchQuery) {
      setSortBy("default");
      setTimeout(() => scrollToCategory(catId), 60);
      return;
    }
    isScrollingRef.current = true;
    setActiveCategory(catId);
    
    // Automatically expand the category if it is collapsed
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

  // Wrap the content with CartProvider only if ordering is enabled
  const theme = getRestaurantTheme(restaurant);

  // Use the theme primary color for green elements, fallback to deep green
  const primaryColor = theme.primary || '#1B5E20';
  const primaryLight = `${primaryColor}15`;

  const menuContent = (
    <div
      className="min-h-screen pb-24 md:pb-0 md:max-w-md md:mx-auto md:shadow-2xl md:border-x"
      style={{
        backgroundColor: theme.background,
        '--theme-primary': primaryColor,
        '--theme-secondary': theme.secondary,
        '--theme-accent': theme.accent,
        '--theme-background': theme.background,
      } as React.CSSProperties}
    >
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
                {tableNumber && (
                  <span className="px-2.5 py-0.5 bg-white/20 backdrop-blur-sm text-white text-xs font-semibold rounded-full">
                    Table {tableNumber}
                  </span>
                )}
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
                         layoutId="categoryUnderline"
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

        {/* Search Bar with Veg/NonVeg filters and sort */}
        <div className={`px-4 ${isHeaderSticky ? 'py-3 bg-white' : 'pt-4 pb-3'}`}>
          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0 transition-all duration-300">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                ref={searchInputRef}
                placeholder="Search dishes..."
                className="w-full pl-10 pr-10 h-10 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 transition-all"
                style={{
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  '--tw-ring-color': `${primaryColor}33`,
                } as React.CSSProperties}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
              />
              {(searchQuery || searchFocused) && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSearchFocused(false);
                    searchInputRef.current?.blur();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <AnimatePresence>
              {!(searchFocused || searchQuery !== "") && (
                <motion.div
                  initial={{ width: 'auto', opacity: 0, scale: 0.95 }}
                  animate={{ width: 'auto', opacity: 1, scale: 1 }}
                  exit={{ width: 0, opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center gap-1.5 min-[360px]:gap-2 overflow-hidden shrink-0"
                >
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

                  {/* Sort Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setShowSortDropdown(!showSortDropdown)}
                      className={`flex items-center gap-1 px-2 min-[380px]:px-3 py-2 rounded-xl border-2 transition-all text-xs font-medium whitespace-nowrap ${sortBy !== "default"
                          ? "bg-orange-50 border-orange-400 text-orange-700"
                          : "bg-white border-gray-200 text-gray-600"
                        }`}
                    >
                      <Flame className="h-3.5 w-3.5 text-orange-500" />
                      <span className="max-[359px]:sr-only">Sort</span>
                      {sortBy !== "default" && (
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor }} aria-label="sort on" />
                      )}
                      <ChevronDown className="h-3 w-3 max-[359px]:hidden" />
                    </button>

                    {showSortDropdown && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setShowSortDropdown(false)} />
                        <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20 min-w-[180px]">
                          {SORT_OPTIONS.map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setSortBy(option.value);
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Spacer for sticky header */}
      {isHeaderSticky && <div className="h-32" />}

      {/* ===== CHEF'S PICK BANNER ===== */}
      {featuredProduct && !flatView && dietFilter === "all" && (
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
                    src={getOptimizedImageUrl(featuredProduct.image_url, { width: 240, height: 200 })}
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
        {flatView ? (
          // One list: search results and/or a chosen sort order
          <section>
            <div className="flex items-center justify-between mb-3 gap-2">
              <h2 className="text-lg font-bold font-heading text-gray-800">
                {searchQuery ? "Search Results" : sortLabel} ({filteredGroupedProducts.length})
              </h2>
              {sortBy !== "default" && (
                <button
                  onClick={() => setSortBy("default")}
                  className="text-xs font-semibold px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 shrink-0"
                >
                  Clear sort ✕
                </button>
              )}
            </div>
            <div>
              {filteredGroupedProducts.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {searchQuery ? `No dishes found matching "${searchQuery}"` : "No dishes to show."}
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
                    tags={tagsFor(product)}
                  />
                ))
              )}
            </div>
          </section>
        ) : (
          // Category-wise listing with collapsible sections (Swiggy style)
          activeCategories.map((category) => {
            const categoryProducts = filteredGroupedProducts.filter(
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
                className="scroll-mt-36 pb-2"
              >
                {/* Category Header - Swiggy Style */}
                <button
                  onClick={toggleCategory}
                  className="w-full flex items-center justify-between py-3 group"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed && (
                      <span className="text-lg mr-1">{getCategoryIcon(category.name)}</span>
                    )}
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
                          tags={tagsFor(product)}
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
            <button
              className="text-xs font-semibold hover:opacity-80"
              style={{ color: primaryColor }}
            >
              View All
            </button>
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
        <DrawerContent style={{ backgroundColor: '#fff' }} aria-describedby={undefined}>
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
                    <AddToCartButtonInDrawer product={selectedProduct} onClose={() => setSelectedProduct(null)} />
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

      {/* Cart Drawer - only for Standard+ plans */}
      {canOrder && (
        <CartDrawer restaurantId={restaurantId} restaurantName={restaurant.name} />
      )}

      {/* Ultra Pro: guest list + welcome offer */}
      {restaurant.plan_type === "pro" && <GuestJoin restaurantId={restaurantId} restaurantName={restaurant.name} />}
    </div>
  );

  return <CartProvider>{menuContent}</CartProvider>;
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
