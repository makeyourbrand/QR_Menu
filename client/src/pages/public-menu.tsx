import { useState } from "react";
import { useRoute } from "wouter";
import { Search, Info } from "lucide-react";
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
import { useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";
import type { Product } from "@/lib/supabase";

export default function PublicMenu() {
  const [, params] = useRoute("/menu/:restaurantId");
  const restaurantId = params?.restaurantId || "";

  const { data, isLoading, error } = useQuery({
    queryKey: ["publicMenu", restaurantId],
    queryFn: () => api.getPublicMenu(restaurantId),
    enabled: !!restaurantId,
  });

  const [activeCategory, setActiveCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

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

  const scrollToCategory = (catId: string) => {
    setActiveCategory(catId);
    const element = document.getElementById(catId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0 md:max-w-md md:mx-auto md:shadow-2xl md:border-x">
      {/* Mobile Header with Hero */}
      <div className="relative h-48 bg-gray-900 text-white">
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />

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

        <div className="absolute top-4 right-4">
          <div className="bg-white/10 backdrop-blur-md p-2 rounded-full">
            <Info className="h-5 w-5 text-white" />
          </div>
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
      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search for dishes..."
            className="pl-10 bg-secondary/50 border-transparent focus:bg-background transition-all"
          />
        </div>
      </div>

      {/* Menu List */}
      <div className="px-4 space-y-8">
        {categories.map((category) => (
          <section key={category.id} id={category.id} className="scroll-mt-24">
            <h2 className="text-xl font-bold font-heading mb-4">
              {category.name}
            </h2>
            <div className="space-y-4">
              {products
                .filter((p) => p.category_id === category.id)
                .map((product) => (
                  <motion.div
                    key={product.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedProduct(product)}
                    className={`flex gap-4 p-3 rounded-xl border bg-card shadow-sm ${
                      !product.is_available ? "opacity-60 grayscale" : ""
                    }`}
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-base">
                          {product.name}
                        </h3>
                        <span className="font-medium text-primary">
                          ₹{Number(product.price).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                      {!product.is_available && (
                        <Badge variant="destructive" className="mt-2">
                          Sold Out
                        </Badge>
                      )}
                    </div>
                    {product.image_url && (
                      <div className="h-24 w-24 shrink-0 rounded-lg overflow-hidden bg-secondary">
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </motion.div>
                ))}
            </div>
          </section>
        ))}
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
                      src={selectedProduct.image_url}
                      alt={selectedProduct.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-4 left-4">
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
                  </div>
                )}
                <DrawerHeader>
                  <div className="flex justify-between items-start">
                    <DrawerTitle className="text-2xl font-heading">
                      {selectedProduct.name}
                    </DrawerTitle>
                    <span className="text-xl font-bold text-primary">
                      ₹{Number(selectedProduct.price).toFixed(2)}
                    </span>
                  </div>
                  <DrawerDescription className="text-base mt-2">
                    {selectedProduct.description}
                  </DrawerDescription>
                </DrawerHeader>
                <DrawerFooter>
                  <DrawerClose asChild>
                    <Button variant="outline">Close</Button>
                  </DrawerClose>
                </DrawerFooter>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
