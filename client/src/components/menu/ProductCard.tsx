import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import type { Product } from "@/lib/supabase";
import { VegIndicator } from "./VegIndicator";
import { AddToCartButton } from "./AddToCartButton";

interface ProductCardProps {
  product: Product;
  onClick: () => void;
  canOrder?: boolean;
}

// Product Card Component - Premium Horizontal Layout
export function ProductCard({ product, onClick, canOrder = false }: ProductCardProps) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`flex gap-4 p-3 rounded-2xl shadow-sm cursor-pointer ${
        !product.is_available ? "opacity-60 grayscale" : ""
      }`}
      style={{
        backgroundColor: 'var(--theme-secondary, #FFFFFF)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        border: '1px solid rgba(0,0,0,0.06)',
      }}
    >
      {/* Large Image on Left */}
      {product.image_url && (
        <div className="relative flex-shrink-0">
          <div className="h-28 w-28 rounded-xl overflow-hidden bg-gray-100">
            <img
              src={getOptimizedImageUrl(product.image_url, {
                width: 224,
                height: 224,
              })}
              alt={product.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      )}

      {/* Content on Right */}
      <div className="flex-1 flex flex-col justify-between min-w-0 py-1">
        {/* Header: Title */}
        <div className="flex-1 min-w-0">
          <h3 
            className="font-semibold text-base text-gray-900 line-clamp-1"
            style={{ color: 'var(--theme-primary, #2C5F2D)' }}
          >
            {product.name}
          </h3>
          <p 
            className="font-semibold text-base mt-0.5"
            style={{ color: 'var(--theme-primary, #2C5F2D)' }}
          >
            ₹{Number(product.price).toFixed(0)}
          </p>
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
            <AddToCartButton product={product} />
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
