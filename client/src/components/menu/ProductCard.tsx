import { motion } from "framer-motion";
import { Heart, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import type { Product } from "@/lib/supabase";
import { VegIndicator } from "./VegIndicator";
import { AddToCartButton } from "./AddToCartButton";
import { useState, useEffect } from "react";

interface ProductCardProps {
  product: Product & {
    hasOptions?: boolean;
    variants?: Product[];
  };
  onClick: (variant: Product) => void;
  canOrder?: boolean;
  categoryName?: string;
  dietFilter?: "all" | "veg" | "nonveg";
}

// Product Card Component - Swiggy/Zomato Style Premium Horizontal Layout
export function ProductCard({ product, onClick, canOrder = false, categoryName = "", dietFilter = "all" }: ProductCardProps) {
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

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFavorited(!isFavorited);
  };

  // Generate a consistent rating between 4.0-4.8 based on product name hash
  const getProductRating = () => {
    let hash = 0;
    for (let i = 0; i < product.name.length; i++) {
      hash = product.name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return (4.0 + (Math.abs(hash) % 9) / 10).toFixed(1);
  };

  // Generate a consistent review count
  const getReviewCount = () => {
    let hash = 0;
    for (let i = 0; i < product.name.length; i++) {
      hash = product.name.charCodeAt(i) + ((hash << 3) - hash);
    }
    return 50 + (Math.abs(hash) % 500);
  };

  const rating = getProductRating();
  const reviewCount = getReviewCount();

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
              src={getOptimizedImageUrl(selectedVariant.image_url, {
                width: 240,
                height: 240,
              })}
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
          <p className="font-bold text-[13px] sm:text-sm mb-1" style={{ color: 'var(--theme-primary, #1B5E20)' }}>
            ₹{Number(selectedVariant.price).toFixed(0)}
          </p>

          {/* Description */}
          <p className="text-[11px] sm:text-xs text-gray-400 line-clamp-2 leading-relaxed mb-2.5">
            {selectedVariant.description || "Freshly prepared delicious item."}
          </p>
        </div>

        {/* Options Selector (Veg/Non-Veg or Hot/Cold) */}
        {product.variants && product.variants.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mb-3" onClick={(e) => e.stopPropagation()}>
            {product.variants.map((v) => {
              const isVegOption = v.is_veg;
              const label = isBeverage
                ? (isVegOption ? "Cold" : "Hot")
                : (isVegOption ? "Veg" : "Non-Veg");
              const icon = isBeverage
                ? (isVegOption ? "❄️" : "☕")
                : (isVegOption ? "🟢" : "🔴");
              
              const isSelected = selectedVariant.id === v.id;
              
              return (
                <button
                  key={v.id}
                  onClick={() => setSelectedVariant(v)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 ${
                    isSelected
                      ? "border-emerald-600 text-emerald-800 bg-emerald-50"
                      : "border-gray-200 text-gray-400 bg-white hover:bg-gray-55"
                  }`}
                  style={isSelected ? {
                    borderColor: 'var(--theme-primary, #2C5F2D)',
                    color: 'var(--theme-primary, #2C5F2D)',
                    backgroundColor: 'rgba(44, 95, 45, 0.08)'
                  } : undefined}
                >
                  <span>{icon}</span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}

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
              onClick={handleFavorite}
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
                <AddToCartButton product={selectedVariant} />
              ) : (
                <div
                  className="flex items-center justify-center px-4 py-1 rounded-xl font-bold text-xs border-2 bg-white transition-all shadow-sm"
                  style={{
                    borderColor: 'var(--theme-primary, #2C5F2D)',
                    color: 'var(--theme-primary, #2C5F2D)',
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

// Compact Product Card for "People also order" horizontal scroll
export function CompactProductCard({
  product,
  onClick,
  canOrder = false,
  categoryName = "",
}: ProductCardProps) {
  const isBeverage = categoryName ? (
    categoryName.toLowerCase().includes("beverage") ||
    categoryName.toLowerCase().includes("drink") ||
    categoryName.toLowerCase().includes("juice") ||
    categoryName.toLowerCase().includes("tea") ||
    categoryName.toLowerCase().includes("coffee") ||
    categoryName.toLowerCase().includes("shake") ||
    categoryName.toLowerCase().includes("soda")
  ) : false;

  return (
    <div
      onClick={() => onClick(product)}
      className="flex-shrink-0 w-[140px] cursor-pointer group"
    >
      {product.image_url && (
        <div className="relative h-[100px] w-full rounded-xl overflow-hidden bg-gray-100 mb-2">
          <img
            src={getOptimizedImageUrl(product.image_url, {
              width: 280,
              height: 200,
            })}
            alt={product.name}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          {/* Veg indicator */}
          <div className="absolute bottom-1.5 left-1.5 bg-white rounded-sm p-0.5 shadow-sm">
            <VegIndicator isVeg={product.is_veg} size="sm" isBeverage={isBeverage} />
          </div>
        </div>
      )}
      <h4 className="text-xs font-medium text-gray-800 line-clamp-1 leading-tight">
        {product.name}
      </h4>
      <div className="flex items-center justify-between mt-1">
        <span className="text-xs font-bold text-gray-900">
          ₹{Number(product.price).toFixed(0)}
        </span>
        {canOrder && product.is_available && (
          <button
            onClick={(e) => e.stopPropagation()}
            className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-gray-500 hover:opacity-80 transition-colors"
            style={{ '--hover-color': 'var(--theme-primary, #2C5F2D)' } as React.CSSProperties}
          >
            <span className="text-sm leading-none">+</span>
          </button>
        )}
      </div>
    </div>
  );
}
