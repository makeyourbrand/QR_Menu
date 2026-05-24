import { motion } from "framer-motion";
import { Heart, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import type { Product } from "@/lib/supabase";
import { VegIndicator } from "./VegIndicator";
import { AddToCartButton } from "./AddToCartButton";
import { useState } from "react";

interface ProductCardProps {
  product: Product;
  onClick: () => void;
  canOrder?: boolean;
}

// Product Card Component - Swiggy/Zomato Style Horizontal Layout
export function ProductCard({ product, onClick, canOrder = false }: ProductCardProps) {
  const [isFavorited, setIsFavorited] = useState(false);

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
      onClick={onClick}
      className={`flex gap-3 py-4 cursor-pointer border-b border-gray-100 last:border-b-0 ${
        !product.is_available ? "opacity-60 grayscale" : ""
      }`}
    >
      {/* Image on Left with Veg Indicator overlay */}
      {product.image_url && (
        <div className="relative flex-shrink-0">
          <div className="h-[120px] w-[140px] rounded-xl overflow-hidden bg-gray-100">
            <img
              src={getOptimizedImageUrl(product.image_url, {
                width: 280,
                height: 240,
              })}
              alt={product.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          {/* Veg/NonVeg indicator on image - bottom left */}
          <div className="absolute bottom-2 left-2 bg-white rounded-sm p-0.5 shadow-sm">
            <VegIndicator isVeg={product.is_veg} />
          </div>
          {/* Popular tag */}
          {parseFloat(rating) >= 4.5 && (
            <div className="absolute top-2 left-2">
              <span className="bg-gradient-to-r from-orange-500 to-orange-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm">
                Popular
              </span>
            </div>
          )}
        </div>
      )}

      {/* Content on Right */}
      <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
        {/* Title Row with Heart */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-[15px] text-gray-900 line-clamp-1 leading-tight">
              {product.name}
            </h3>
          </div>
          <button
            onClick={handleFavorite}
            className="flex-shrink-0 p-0.5 transition-colors"
          >
            <Heart
              className={`h-5 w-5 transition-all ${
                isFavorited
                  ? "fill-red-500 text-red-500"
                  : "text-gray-300 hover:text-gray-400"
              }`}
            />
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed mt-1">
          {product.description}
        </p>

        {/* Rating Row */}
        <div className="flex items-center gap-1.5 mt-2">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-semibold text-gray-700">{rating}</span>
          <span className="text-xs text-gray-400">({reviewCount})</span>
          <span className="text-gray-300 mx-1">·</span>
          <span className="font-bold text-sm text-gray-900">
            ₹{Number(product.price).toFixed(0)}
          </span>
        </div>

        {/* Add Button Row */}
        <div className="flex justify-end items-center mt-2">
          {!product.is_available ? (
            <Badge variant="destructive" className="text-xs">
              Sold Out
            </Badge>
          ) : canOrder ? (
            <AddToCartButton product={product} />
          ) : null}
        </div>
      </div>

      {/* If no image — show veg indicator inline */}
      {!product.image_url && (
        <div className="flex flex-col justify-between items-end py-1">
          <button onClick={handleFavorite} className="p-0.5">
            <Heart
              className={`h-5 w-5 ${
                isFavorited ? "fill-red-500 text-red-500" : "text-gray-300"
              }`}
            />
          </button>
          <VegIndicator isVeg={product.is_veg} />
        </div>
      )}
    </motion.div>
  );
}

// Compact Product Card for "People also order" horizontal scroll
export function CompactProductCard({
  product,
  onClick,
  canOrder = false,
}: ProductCardProps) {
  return (
    <div
      onClick={onClick}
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
            <VegIndicator isVeg={product.is_veg} size="sm" />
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
