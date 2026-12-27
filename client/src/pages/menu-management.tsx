import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  Upload,
  X,
  Leaf,
  Package,
  FolderOpen,
  Pencil,
  Check,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Star,
  EyeOff,
  Cigarette,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import * as api from "@/lib/api";
import { uploadProductImage, getOptimizedImageUrl } from "@/lib/cloudinary";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SubscriptionGuard } from "@/components/subscription-guard";
import { ImageCropper } from "@/components/ui/image-cropper";
import { ExcelImportDialog } from "@/components/menu/excel-import-dialog";
import { CounterItemsDialog } from "@/components/menu/counter-items-dialog";

const MAX_CATEGORIES = 8;

const PREDEFINED_CATEGORIES = [
  "Starters / Appetizers",
  "Main Course",
  "Rice & Noodles",
  "Breads",
  "Snacks",
  "Beverages",
  "Desserts",
  "Combos / Platters",
  "Sides / Add-ons",
  "Chef's Specials",
];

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

function AdminOrSubscriptionGuard({ isAdmin, children }: { isAdmin: boolean; children: React.ReactNode }) {
  if (isAdmin) return <>{children}</>;
  return <SubscriptionGuard>{children}</SubscriptionGuard>;
}

export default function MenuManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dialog states
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isEditItemOpen, setIsEditItemOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isExcelImportOpen, setIsExcelImportOpen] = useState(false);

  // New item form state
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [itemIsVeg, setItemIsVeg] = useState(true);
  const [itemRecommended, setItemRecommended] = useState(false);
  const [itemCounterOnly, setItemCounterOnly] = useState(false);
  const [isCounterPresetsOpen, setIsCounterPresetsOpen] = useState(false);
  const [itemImage, setItemImage] = useState<File | null>(null);
  const [itemImagePreview, setItemImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  // Cropper state for Add Item
  const [showCropper, setShowCropper] = useState(false);
  const [cropperImageSrc, setCropperImageSrc] = useState("");

  // New category form state
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [customCategoryName, setCustomCategoryName] = useState("");

  // Edit item form state
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editIsVeg, setEditIsVeg] = useState(true);
  const [editRecommended, setEditRecommended] = useState(false);
  const [editCounterOnly, setEditCounterOnly] = useState(false);
  const [editImage, setEditImage] = useState<File | null>(null);
  const [editImagePreview, setEditImagePreview] = useState("");
  const [editUploadingImage, setEditUploadingImage] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  // Cropper state for Edit Item
  const [showEditCropper, setShowEditCropper] = useState(false);
  const [editCropperImageSrc, setEditCropperImageSrc] = useState("");

  // Check if admin is impersonating a restaurant
  const adminActiveRestaurantId = localStorage.getItem("adminActiveRestaurantId");
  const adminActiveRestaurantName = localStorage.getItem("adminActiveRestaurantName");

  // Fetch user's restaurant (disabled if admin is impersonating)
  const { data: restaurants = [] } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user && !adminActiveRestaurantId,
  });

  // Fetch specific restaurant if admin is impersonating
  const { data: adminRestaurant } = useQuery({
    queryKey: ["restaurant", adminActiveRestaurantId],
    queryFn: () => api.getRestaurant(adminActiveRestaurantId!),
    enabled: !!user && !!adminActiveRestaurantId,
  });

  const restaurant = adminActiveRestaurantId ? adminRestaurant : restaurants[0];
  const restaurantId = restaurant?.id;

  // Fetch categories and products
  const { data: categories = [] } = useQuery({
    queryKey: ["categories", restaurantId],
    queryFn: () => api.getCategories(restaurantId!),
    enabled: !!restaurantId,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products", restaurantId],
    queryFn: () => api.getProducts(restaurantId!),
    enabled: !!restaurantId,
  });

  const handleExitImpersonation = () => {
    localStorage.removeItem("adminActiveRestaurantId");
    localStorage.removeItem("adminActiveRestaurantName");
    toast({
      title: "Context Cleared",
      description: "Returned to Admin Panel.",
    });
    setLocation("/dashboard/admin");
  };

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: (data: { name: string; order_index: number }) =>
      api.createCategory(restaurantId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create category",
        variant: "destructive",
      });
    },
  });

  // Delete category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({
        title: "Category Deleted",
        description: "Category and its items have been removed.",
      });
    },
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: (data: any) => api.createProduct(restaurantId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      resetItemForm();
      setIsAddItemOpen(false);
      toast({
        title: "Item Added",
        description: `${itemName} has been added to the menu.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add item",
        variant: "destructive",
      });
    },
  });

  // Toggle availability mutation with optimistic update
  const toggleMutation = useMutation({
    mutationFn: api.toggleProductAvailability,
    onMutate: async (productId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["products", restaurantId] });

      // Snapshot previous value
      const previousProducts = queryClient.getQueryData([
        "products",
        restaurantId,
      ]);

      // Optimistically update
      queryClient.setQueryData(["products", restaurantId], (old: any) =>
        old?.map((p: any) =>
          p.id === productId ? { ...p, is_available: !p.is_available } : p
        )
      );

      return { previousProducts };
    },
    onError: (err, productId, context) => {
      // Rollback on error
      queryClient.setQueryData(
        ["products", restaurantId],
        context?.previousProducts
      );
      toast({
        title: "Error",
        description: "Failed to update availability",
        variant: "destructive",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products", restaurantId] });
    },
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: api.deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({
        title: "Item Deleted",
        description: "Menu item has been removed.",
      });
    },
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) =>
      api.updateProduct(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setIsEditItemOpen(false);
      setEditingProduct(null);
      resetEditForm();
      toast({
        title: "Item Updated",
        description: "Menu item has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update item",
        variant: "destructive",
      });
    },
  });

  // One-tap "Recommended" star in the item list
  const toggleRecommendedMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) =>
      api.updateProduct(id, { is_recommended: value } as any),
    onSuccess: (_d, v) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({
        title: v.value ? "Marked as Recommended" : "Removed from Recommended",
        description: v.value ? "Guests see a ★ Recommended tag on this dish." : undefined,
      });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update item", variant: "destructive" });
    },
  });

  // Trash Bin State & Queries
  const [isTrashBinOpen, setIsTrashBinOpen] = useState(false);

  const { data: deletedProducts = [], refetch: refetchDeleted } = useQuery({
    queryKey: ["deleted_products", restaurantId],
    queryFn: () => api.getDeletedProducts(restaurantId!),
    enabled: !!restaurantId && isTrashBinOpen,
  });

  const restoreProductMutation = useMutation({
    mutationFn: api.restoreProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products", restaurantId] });
      refetchDeleted();
      toast({
        title: "Product Restored",
        description: "Menu item has been restored successfully.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Restore Failed",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  const hardDeleteProductMutation = useMutation({
    mutationFn: api.hardDeleteProduct,
    onSuccess: () => {
      refetchDeleted();
      toast({
        title: "Permanently Deleted",
        description: "Menu item has been deleted permanently.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Failed to delete",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  useEffect(() => {
    if (restaurantId) {
      api.cleanupOldDeletedProducts(restaurantId).catch(console.error);
    }
  }, [restaurantId]);

  // Playlist reordering helper
  const handleMoveProduct = async (product: any, direction: 'up' | 'down') => {
    // Get products in the same category
    const categoryProducts = products
      .filter((p) => p.category_id === product.category_id)
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));

    const currentIndex = categoryProducts.findIndex((p) => p.id === product.id);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= categoryProducts.length) return;

    const currentProduct = categoryProducts[currentIndex];
    const neighborProduct = categoryProducts[targetIndex];

    let currentNewOrder = neighborProduct.order_index;
    let neighborNewOrder = currentProduct.order_index;

    // If order indices are the same, sequentialize all first
    if (currentNewOrder === neighborNewOrder) {
      for (let i = 0; i < categoryProducts.length; i++) {
        categoryProducts[i].order_index = i;
      }
      currentNewOrder = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      neighborNewOrder = currentIndex;
    }

    try {
      await Promise.all([
        api.updateProduct(currentProduct.id, { order_index: currentNewOrder }),
        api.updateProduct(neighborProduct.id, { order_index: neighborNewOrder }),
      ]);
      queryClient.invalidateQueries({ queryKey: ["products", restaurantId] });
      toast({ title: "Menu order updated" });
    } catch (err: any) {
      toast({
        title: "Failed to reorder",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const resetItemForm = () => {
    setItemName("");
    setItemPrice("");
    setItemDescription("");
    setItemCategory("");
    setItemIsVeg(true);
    setItemRecommended(false);
    setItemCounterOnly(false);
    setItemImage(null);
    setItemImagePreview("");
  };

  const resetEditForm = () => {
    setEditName("");
    setEditPrice("");
    setEditDescription("");
    setEditCategory("");
    setEditIsVeg(true);
    setEditImage(null);
    setEditImagePreview("");
  };

  const openEditDialog = (product: any) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditPrice(product.price.toString());
    setEditDescription(product.description || "");
    setEditCategory(product.category_id);
    setEditIsVeg(product.is_veg);
    setEditRecommended(!!product.is_recommended);
    setEditCounterOnly(!!product.counter_only);
    setEditImagePreview(product.image_url || "");
    setIsEditItemOpen(true);
  };

  const handleEditImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 10MB.",
          variant: "destructive",
        });
        return;
      }
      // Open cropper with selected image
      const imageUrl = URL.createObjectURL(file);
      setEditCropperImageSrc(imageUrl);
      setShowEditCropper(true);
    }
    // Reset input so same file can be selected again
    e.target.value = "";
  };

  const handleEditCropComplete = (croppedBlob: Blob) => {
    const croppedFile = new File([croppedBlob], "cropped-image.jpg", {
      type: "image/jpeg",
    });
    setEditImage(croppedFile);
    setEditImagePreview(URL.createObjectURL(croppedBlob));
    // Clean up the original image URL
    if (editCropperImageSrc) {
      URL.revokeObjectURL(editCropperImageSrc);
      setEditCropperImageSrc("");
    }
  };

  const handleUpdateItem = async () => {
    if (!editName || !editPrice || !editCategory) {
      toast({
        title: "Missing Information",
        description: "Please fill in name, price, and select a category.",
        variant: "destructive",
      });
      return;
    }

    setEditUploadingImage(true);
    let imageUrl = editingProduct?.image_url || null;

    if (editImage) {
      try {
        imageUrl = await uploadProductImage(editImage, restaurantId!);
      } catch (error: any) {
        toast({
          title: "Upload Failed",
          description: error.message || "Failed to upload image.",
          variant: "destructive",
        });
        setEditUploadingImage(false);
        return;
      }
    }

    updateProductMutation.mutate({
      id: editingProduct.id,
      updates: {
        name: editName,
        price: parseFloat(editPrice),
        description: editDescription || "",
        category_id: editCategory,
        is_veg: editIsVeg,
        is_recommended: editRecommended,
        image_url: imageUrl,
        // only sent when it changes, so the save also works before the database update
        ...(editCounterOnly !== !!editingProduct.counter_only ? { counter_only: editCounterOnly } : {}),
      } as any,
    });
    setEditUploadingImage(false);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description:
            "Please select an image under 10MB. It will be compressed automatically.",
          variant: "destructive",
        });
        return;
      }
      // Open cropper with selected image
      const imageUrl = URL.createObjectURL(file);
      setCropperImageSrc(imageUrl);
      setShowCropper(true);
    }
    // Reset input so same file can be selected again
    e.target.value = "";
  };

  const handleCropComplete = (croppedBlob: Blob) => {
    const croppedFile = new File([croppedBlob], "cropped-image.jpg", {
      type: "image/jpeg",
    });
    setItemImage(croppedFile);
    setItemImagePreview(URL.createObjectURL(croppedBlob));
    // Clean up the original image URL
    if (cropperImageSrc) {
      URL.revokeObjectURL(cropperImageSrc);
      setCropperImageSrc("");
    }
  };

  const handleAddItem = async () => {
    if (!itemName || !itemPrice || !itemCategory) {
      toast({
        title: "Missing Information",
        description: "Please fill in name, price, and select a category.",
        variant: "destructive",
      });
      return;
    }

    setUploadingImage(true);
    let imageUrl = null;

    if (itemImage) {
      try {
        // Compress and upload to Cloudinary
        imageUrl = await uploadProductImage(itemImage, restaurantId!);
      } catch (error: any) {
        toast({
          title: "Upload Failed",
          description:
            error.message || "Failed to upload image. Please try again.",
          variant: "destructive",
        });
        setUploadingImage(false);
        return;
      }
    }

    createProductMutation.mutate({
      category_id: itemCategory,
      name: itemName,
      description: itemDescription || "",
      price: parseFloat(itemPrice),
      image_url: imageUrl,
      is_veg: itemIsVeg,
      is_recommended: itemRecommended,
      ...(itemCounterOnly ? { counter_only: true } : {}),
    });
    setUploadingImage(false);
  };

  const handleAddCategory = async () => {
    // Combine selected predefined categories + custom name
    const categoriesToAdd = [...selectedCategories];
    if (customCategoryName.trim() && !categoriesToAdd.includes(customCategoryName.trim())) {
      categoriesToAdd.push(customCategoryName.trim());
    }

    if (categoriesToAdd.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please select or enter at least one category.",
        variant: "destructive",
      });
      return;
    }

    const availableSlots = MAX_CATEGORIES - categories.length;
    if (categoriesToAdd.length > availableSlots) {
      toast({
        title: "Limit Reached",
        description: `You can only add ${availableSlots} more categor${availableSlots === 1 ? 'y' : 'ies'} (max ${MAX_CATEGORIES}).`,
        variant: "destructive",
      });
      return;
    }

    // Add all categories sequentially
    let addedCount = 0;
    for (let i = 0; i < categoriesToAdd.length; i++) {
      try {
        await createCategoryMutation.mutateAsync({
          name: categoriesToAdd[i],
          order_index: categories.length + i,
        });
        addedCount++;
      } catch {
        // Error toast is handled by mutation's onError
        break;
      }
    }

    if (addedCount > 0) {
      toast({
        title: "Categories Added",
        description: `${addedCount} categor${addedCount === 1 ? 'y' : 'ies'} added successfully.`,
      });
      setSelectedCategories([]);
      setCustomCategoryName("");
      setIsAddCategoryOpen(false);
    }
  };

  // Filter products by search
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <AdminOrSubscriptionGuard isAdmin={isAdmin}>
      <DashboardLayout
        title="Menu Management"
        description="Create categories and add dishes to build your digital menu."
      >
        {adminActiveRestaurantId && (
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-center justify-between text-amber-800 mb-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg text-amber-800">
                <Plus className="h-5 w-5 rotate-45" />
              </div>
              <div>
                <p className="text-sm font-semibold">Viewing menu in admin context</p>
                <p className="text-xs text-amber-700">
                  Currently inspecting and modifying menu for: <strong>{adminActiveRestaurantName}</strong>
                </p>
              </div>
            </div>
            <Button
              onClick={handleExitImpersonation}
              variant="outline"
              className="border-amber-300 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-xl"
            >
              Exit Context
            </Button>
          </div>
        )}
      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mb-6">
        {/* Trash Bin Dialog */}
        <Dialog open={isTrashBinOpen} onOpenChange={setIsTrashBinOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              className="w-full sm:w-auto text-muted-foreground hover:text-destructive hover:bg-destructive/5"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Trash Bin</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md mx-4 sm:mx-auto max-h-[85vh] flex flex-col p-6">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5" />
                Trash Bin
              </DialogTitle>
              <DialogDescription>
                Accidentally deleted items are stored here for 3 days before they are permanently deleted.
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto my-4 pr-1 space-y-3">
              {deletedProducts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm flex flex-col items-center justify-center gap-2">
                  <Package className="h-8 w-8 opacity-40" />
                  <p>Trash bin is empty</p>
                </div>
              ) : (
                deletedProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/10 transition-colors"
                  >
                    <div className="min-w-0 flex-1 pr-3">
                      <p className="font-semibold text-sm truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">₹{product.price}</p>
                      {product.deleted_at && (
                        <p className="text-[10px] text-red-500 mt-1">
                          Deleted on {new Date(product.deleted_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs border-green-500 text-green-600 hover:bg-green-50"
                        onClick={() => restoreProductMutation.mutate(product.id)}
                        disabled={restoreProductMutation.isPending}
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        Restore
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600"
                        onClick={() => {
                          if (confirm("Are you sure you want to permanently delete this product? This action cannot be undone.")) {
                            hardDeleteProductMutation.mutate(product.id);
                          }
                        }}
                        disabled={hardDeleteProductMutation.isPending}
                        title="Delete Permanently"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-4 border-t shrink-0">
              <Button variant="outline" onClick={() => setIsTrashBinOpen(false)}>
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        {/* Add Category Dialog */}
        <Dialog open={isAddCategoryOpen} onOpenChange={(open) => {
          setIsAddCategoryOpen(open);
          if (!open) {
            setSelectedCategories([]);
            setCustomCategoryName("");
          }
        }}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              disabled={categories.length >= MAX_CATEGORIES}
              className="w-full sm:w-auto"
            >
              <Plus className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Add Category</span>
              <span className="sm:hidden">Category</span>
              <span className="ml-1">
                ({categories.length}/{MAX_CATEGORIES})
              </span>
            </Button>
          </DialogTrigger>
          <DialogContent className="mx-4 sm:mx-auto" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>Add New Categories</DialogTitle>
              <DialogDescription>
                Select multiple categories at once or create your own. Starter plan
                allows up to {MAX_CATEGORIES} categories.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {/* Predefined Categories — Multi-Select */}
              <div className="grid gap-2">
                <Label>Quick Select <span className="text-muted-foreground font-normal">(click to toggle)</span></Label>
                <div className="flex flex-wrap gap-2">
                  {PREDEFINED_CATEGORIES.filter(
                    (cat) =>
                      !categories.some(
                        (c) => c.name.toLowerCase() === cat.toLowerCase()
                      )
                  ).map((cat) => {
                    const isSelected = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCategories(prev =>
                            isSelected
                              ? prev.filter(c => c !== cat)
                              : [...prev, cat]
                          );
                        }}
                        className={`px-3 py-1.5 text-sm rounded-full border transition-all flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-secondary hover:bg-secondary/80 border-transparent"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                        {cat}
                      </button>
                    );
                  })}
                </div>
                {PREDEFINED_CATEGORIES.filter(
                  (cat) =>
                    !categories.some(
                      (c) => c.name.toLowerCase() === cat.toLowerCase()
                    )
                ).length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    All predefined categories are already added.
                  </p>
                )}
              </div>

              {/* Custom Category Input */}
              <div className="grid gap-2">
                <Label htmlFor="categoryName">Or enter custom name</Label>
                <Input
                  id="categoryName"
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  placeholder="e.g. Today's Special, Combo Meals"
                />
              </div>

              {/* Selected summary */}
              {(selectedCategories.length > 0 || customCategoryName.trim()) && (
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1.5">
                    {selectedCategories.length + (customCategoryName.trim() ? 1 : 0)} categor{(selectedCategories.length + (customCategoryName.trim() ? 1 : 0)) === 1 ? 'y' : 'ies'} to add:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCategories.map(cat => (
                      <span key={cat} className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary">
                        {cat}
                        <button
                          onClick={() => setSelectedCategories(prev => prev.filter(c => c !== cat))}
                          className="hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {customCategoryName.trim() && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary">
                        {customCategoryName.trim()}
                        <button
                          onClick={() => setCustomCategoryName("")}
                          className="hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                onClick={handleAddCategory}
                disabled={
                  createCategoryMutation.isPending || (selectedCategories.length === 0 && !customCategoryName.trim())
                }
                className="w-full sm:w-auto"
              >
                {createCategoryMutation.isPending
                  ? "Adding..."
                  : `Add ${selectedCategories.length + (customCategoryName.trim() ? 1 : 0)} Categor${(selectedCategories.length + (customCategoryName.trim() ? 1 : 0)) === 1 ? 'y' : 'ies'}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Item Dialog */}
        <Dialog
          open={isAddItemOpen}
          onOpenChange={(open) => {
            setIsAddItemOpen(open);
            if (!open) resetItemForm();
          }}
        >
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="mx-4 sm:mx-auto max-w-lg max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>Add New Menu Item</DialogTitle>
              <DialogDescription>
                Fill in the details for your new menu item.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {/* Image Upload */}
              <div className="grid gap-2">
                <Label>Item Photo</Label>
                <div
                  className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {itemImagePreview ? (
                    <div className="relative">
                      <img
                        src={itemImagePreview}
                        alt="Preview"
                        className="w-full h-32 sm:h-40 object-cover rounded-lg"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          setItemImage(null);
                          setItemImagePreview("");
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="py-6 sm:py-8">
                      <Upload className="h-8 w-8 sm:h-10 sm:w-10 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload (max 5MB)
                      </p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageSelect}
                />
              </div>

              {/* Item Name */}
              <div className="grid gap-2">
                <Label htmlFor="itemName">Item Name *</Label>
                <Input
                  id="itemName"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Butter Chicken"
                />
              </div>

              {/* Price */}
              <div className="grid gap-2">
                <Label htmlFor="itemPrice">Price (₹) *</Label>
                <Input
                  id="itemPrice"
                  type="number"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="299"
                />
              </div>

              {/* Description */}
              <div className="grid gap-2">
                <Label htmlFor="itemDescription">Short Description</Label>
                <Textarea
                  id="itemDescription"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  placeholder="Creamy tomato-based curry with tender chicken pieces"
                  rows={2}
                />
              </div>

              {/* Category */}
              <div className="grid gap-2">
                <Label htmlFor="itemCategory">Category *</Label>
                <select
                  id="itemCategory"
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Veg/Non-Veg Toggle */}
              {(() => {
                const selectedCategoryObj = categories.find((c) => c.id === itemCategory);
                const isAddingBeverage = selectedCategoryObj ? isBeverageCategory(selectedCategoryObj.name) : false;
                
                return (
                  <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-1.5 sm:p-2 rounded-full flex items-center justify-center ${
                          isAddingBeverage
                            ? (itemIsVeg ? "bg-blue-50 text-blue-600" : "bg-orange-50 text-orange-600")
                            : (itemIsVeg ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600")
                        }`}
                      >
                        {isAddingBeverage ? (
                          <span className="text-base leading-none">{itemIsVeg ? "❄️" : "☕"}</span>
                        ) : (
                          <Leaf
                            className={`h-4 w-4 sm:h-5 sm:w-5 ${
                              itemIsVeg ? "text-green-600" : "text-red-600"
                            }`}
                          />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm sm:text-base">
                          {isAddingBeverage
                            ? (itemIsVeg ? "Cold Beverage" : "Hot Beverage")
                            : (itemIsVeg ? "Vegetarian" : "Non-Vegetarian")}
                        </p>
                        <p className="text-xs sm:text-sm text-muted-foreground">
                          {isAddingBeverage
                            ? (itemIsVeg ? "Served chilled / iced" : "Served hot / brewed")
                            : (itemIsVeg ? "No meat" : "Contains meat")}
                        </p>
                      </div>
                    </div>
                    <Switch checked={itemIsVeg} onCheckedChange={setItemIsVeg} />
                  </div>
                );
              })()}

              {/* Recommended Toggle */}
              <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 sm:p-2 rounded-full flex items-center justify-center ${itemRecommended ? "bg-amber-100 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                    <Star className={`h-4 w-4 sm:h-5 sm:w-5 ${itemRecommended ? "fill-amber-400" : ""}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm sm:text-base">Recommended</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">Shows a ★ Recommended tag and comes first when guests sort by Recommended</p>
                  </div>
                </div>
                <Switch checked={itemRecommended} onCheckedChange={setItemRecommended} />
              </div>
              {/* Counter-only: billed from the orders panel, hidden from the QR menu */}
              <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 sm:p-2 rounded-full flex items-center justify-center ${itemCounterOnly ? "bg-slate-200 text-slate-700" : "bg-muted text-muted-foreground"}`}>
                    <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div>
                    <p className="font-medium text-sm sm:text-base">Counter only</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">Hidden from the QR menu. Staff add it to the bill from Orders (cigarettes, gum, lighters, packaged drinks)</p>
                  </div>
                </div>
                <Switch checked={itemCounterOnly} onCheckedChange={setItemCounterOnly} />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleAddItem}
                disabled={createProductMutation.isPending || uploadingImage}
                className="w-full sm:w-auto"
              >
                {uploadingImage
                  ? "Uploading..."
                  : createProductMutation.isPending
                  ? "Adding..."
                  : "Add Item"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Excel Import Dialog Trigger Button */}
        <Button
          variant="outline"
          className="w-full sm:w-auto gap-2"
          onClick={() => setIsExcelImportOpen(true)}
        >
          <Upload className="h-4 w-4 text-primary" />
          Import Menu (Excel)
        </Button>

        {/* Counter-only items (hidden from the QR menu) */}
        <Button variant="outline" className="w-full sm:w-auto gap-2" onClick={() => setIsCounterPresetsOpen(true)}>
          <Cigarette className="h-4 w-4 text-primary" />
          Add counter items
        </Button>
        <CounterItemsDialog
          restaurantId={restaurantId!}
          categories={categories as any}
          existingNames={(products as any[]).map((p) => p.name)}
          open={isCounterPresetsOpen}
          onOpenChange={setIsCounterPresetsOpen}
          onDone={() => {
            queryClient.invalidateQueries({ queryKey: ["categories", restaurantId] });
            queryClient.invalidateQueries({ queryKey: ["products", restaurantId] });
          }}
        />

        {/* Excel Import Dialog */}
        <ExcelImportDialog
          restaurantId={restaurantId!}
          open={isExcelImportOpen}
          onOpenChange={setIsExcelImportOpen}
          onImportComplete={() => {
            queryClient.invalidateQueries({ queryKey: ["categories", restaurantId] });
            queryClient.invalidateQueries({ queryKey: ["products", restaurantId] });
          }}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 md:gap-6 mb-6">
        <Card>
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-2 md:gap-4">
              <div className="hidden sm:flex h-8 w-8 md:h-10 md:w-10 rounded-lg border bg-background items-center justify-center shrink-0">
                <Package className="h-4 w-4 md:h-5 md:w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Items</p>
                <p className="font-heading text-xl md:text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {products.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-2 md:gap-4">
              <div className="hidden sm:flex h-8 w-8 md:h-10 md:w-10 rounded-lg border bg-background items-center justify-center shrink-0">
                <FolderOpen className="h-4 w-4 md:h-5 md:w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Categories</p>
                <p className="font-heading text-xl md:text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {categories.length}/{MAX_CATEGORIES}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-2 md:gap-4">
              <div className="hidden sm:flex h-8 w-8 md:h-10 md:w-10 rounded-lg border bg-background items-center justify-center shrink-0">
                <Package className="h-4 w-4 md:h-5 md:w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Available</p>
                <p className="font-heading text-xl md:text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {products.filter((p) => p.is_available).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search menu items..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Menu Items by Category */}
      <div className="space-y-4 md:space-y-6">
        {categories.length === 0 ? (
          <Card className="p-8 md:p-12 text-center">
            <FolderOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground mb-4">
              No categories yet. Create your first category to start adding menu
              items.
            </p>
            <Button onClick={() => setIsAddCategoryOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Category
            </Button>
          </Card>
        ) : (
          categories.map((category) => {
            const categoryProducts = filteredProducts.filter(
              (p) => p.category_id === category.id
            );

            return (
              <Card key={category.id}>
                <CardHeader className="flex flex-row items-center justify-between py-3 md:py-4">
                  <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                    {category.name}
                    <span className="text-xs font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                      {categoryProducts.length}
                    </span>
                  </CardTitle>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() =>
                          deleteCategoryMutation.mutate(category.id)
                        }
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Category
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent className="pt-0">
                  {categoryProducts.length === 0 ? (
                    <div className="p-6 md:p-8 text-center border border-dashed rounded-xl text-muted-foreground text-sm">
                      No items in this category yet.
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {categoryProducts.map((product) => {
                        const isBeverage = category ? isBeverageCategory(category.name) : false;
                        return (
                          <div
                            key={product.id}
                            className="flex items-center justify-between gap-2 min-w-0 p-3 md:p-4 rounded-lg border border-border/70 bg-background/50 hover:border-border hover:bg-card transition-colors"
                          >
                            <div className="flex items-center gap-2 md:gap-4 min-w-0 flex-1">
                              {/* Veg/Non-Veg Indicator */}
                              <div
                                className={`w-4 h-4 md:w-5 md:h-5 border-2 flex items-center justify-center shrink-0 rounded-sm ${
                                  isBeverage
                                    ? (product.is_veg ? "border-blue-500" : "border-orange-500")
                                    : (product.is_veg ? "border-green-600" : "border-red-600")
                                }`}
                                title={
                                  isBeverage
                                    ? (product.is_veg ? "Cold Beverage" : "Hot Beverage")
                                    : (product.is_veg ? "Vegetarian" : "Non-Vegetarian")
                                }
                              >
                                <div
                                  className={`w-2 h-2 md:w-2.5 md:h-2.5 rounded-full ${
                                    isBeverage
                                      ? (product.is_veg ? "bg-blue-500" : "bg-orange-500")
                                      : (product.is_veg ? "bg-green-600" : "bg-red-600")
                                  }`}
                                />
                              </div>

                              {/* Image */}
                              <div className="relative h-12 w-12 md:h-14 md:w-14 rounded-lg bg-secondary overflow-hidden shrink-0" title={(product as any).image_from_library ? "Sample photo from our library. Edit the dish to add your own." : undefined}>
                                {(product as any).image_from_library && product.image_url && (
                                  <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[9px] leading-tight text-center py-0.5 z-10">Sample</span>
                                )}
                                {product.image_url ? (
                                  <img
                                    src={getOptimizedImageUrl(product.image_url, {
                                      width: 112,
                                      height: 112,
                                    })}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                                    <Upload className="h-4 w-4 md:h-5 md:w-5" />
                                  </div>
                                )}
                              </div>

                              {/* Details */}
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-sm md:text-base flex items-center gap-1.5 min-w-0">
                                  <span className="truncate min-w-0">{product.name}</span>
                                  {(product as any).counter_only && (
                                    <span className="shrink-0 inline-flex items-center gap-1 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300" title="Not on the QR menu. Add it to bills from Orders.">
                                      <EyeOff className="h-3 w-3" /> Counter only
                                    </span>
                                  )}
                                </div>
                                <div className="font-medium text-primary text-sm">
                                  ₹{Number(product.price).toFixed(0)}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 md:gap-3 shrink-0">
                              {/* Recommended star */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => toggleRecommendedMutation.mutate({ id: product.id, value: !product.is_recommended })}
                                title={product.is_recommended ? "Recommended (tap to remove)" : "Mark as Recommended"}
                                aria-pressed={!!product.is_recommended}
                              >
                                <Star className={`h-4 w-4 ${product.is_recommended ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`} />
                              </Button>
                              {/* Playlist Order Controls */}
                              <div className="flex flex-col gap-0.5">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-muted-foreground hover:text-primary"
                                  onClick={() => handleMoveProduct(product, 'up')}
                                  title="Move Up"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-muted-foreground hover:text-primary"
                                  onClick={() => handleMoveProduct(product, 'down')}
                                  title="Move Down"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </Button>
                              </div>

                              {/* Availability Toggle */}
                              <Switch
                                checked={product.is_available}
                                onCheckedChange={() =>
                                  toggleMutation.mutate(product.id)
                                }
                              />

                              {/* Actions */}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => openEditDialog(product)}
                                  >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit Item
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() =>
                                      deleteProductMutation.mutate(product.id)
                                    }
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Item
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Edit Item Dialog */}
      <Dialog
        open={isEditItemOpen}
        onOpenChange={(open) => {
          setIsEditItemOpen(open);
          if (!open) {
            setEditingProduct(null);
            resetEditForm();
          }
        }}
      >
        <DialogContent className="mx-4 sm:mx-auto max-w-lg max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Edit Menu Item</DialogTitle>
            <DialogDescription>
              Update the details for this menu item.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {/* Image Upload */}
            <div className="grid gap-2">
              <Label>Item Photo</Label>
              <div
                className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary transition-colors"
                onClick={() => editFileInputRef.current?.click()}
              >
                {editImagePreview ? (
                  <div className="relative">
                    <img
                      src={
                        editImagePreview.startsWith("blob:")
                          ? editImagePreview
                          : getOptimizedImageUrl(editImagePreview, {
                              width: 400,
                              height: 300,
                            })
                      }
                      alt="Preview"
                      className="w-full h-32 sm:h-40 object-cover rounded-lg"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditImage(null);
                        setEditImagePreview("");
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="py-6 sm:py-8">
                    <Upload className="h-8 w-8 sm:h-10 sm:w-10 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Click to upload (max 10MB)
                    </p>
                  </div>
                )}
              </div>
              <input
                ref={editFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleEditImageSelect}
              />
            </div>

            {/* Item Name */}
            <div className="grid gap-2">
              <Label htmlFor="editName">Item Name *</Label>
              <Input
                id="editName"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g. Butter Chicken"
              />
            </div>

            {/* Price */}
            <div className="grid gap-2">
              <Label htmlFor="editPrice">Price (₹) *</Label>
              <Input
                id="editPrice"
                type="number"
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                placeholder="299"
              />
            </div>

            {/* Description */}
            <div className="grid gap-2">
              <Label htmlFor="editDescription">Short Description</Label>
              <Textarea
                id="editDescription"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Creamy tomato-based curry with tender chicken pieces"
                rows={2}
              />
            </div>

            {/* Category */}
            <div className="grid gap-2">
              <Label htmlFor="editCategory">Category *</Label>
              <select
                id="editCategory"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Veg/Non-Veg Toggle */}
            {(() => {
              const selectedCategoryObj = categories.find((c) => c.id === editCategory);
              const isEditingBeverage = selectedCategoryObj ? isBeverageCategory(selectedCategoryObj.name) : false;
              
              return (
                <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-1.5 sm:p-2 rounded-full flex items-center justify-center ${
                        isEditingBeverage
                          ? (editIsVeg ? "bg-blue-50 text-blue-600" : "bg-orange-50 text-orange-600")
                          : (editIsVeg ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600")
                      }`}
                    >
                      {isEditingBeverage ? (
                        <span className="text-base leading-none">{editIsVeg ? "❄️" : "☕"}</span>
                      ) : (
                        <Leaf
                          className={`h-4 w-4 sm:h-5 sm:w-5 ${
                            editIsVeg ? "text-green-600" : "text-red-600"
                          }`}
                        />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm sm:text-base">
                        {isEditingBeverage
                          ? (editIsVeg ? "Cold Beverage" : "Hot Beverage")
                          : (editIsVeg ? "Vegetarian" : "Non-Vegetarian")}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        {isEditingBeverage
                          ? (editIsVeg ? "Served chilled / iced" : "Served hot / brewed")
                          : (editIsVeg ? "No meat" : "Contains meat")}
                      </p>
                    </div>
                  </div>
                  <Switch checked={editIsVeg} onCheckedChange={setEditIsVeg} />
                </div>
              );
            })()}

              {/* Recommended Toggle */}
              <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 sm:p-2 rounded-full flex items-center justify-center ${editRecommended ? "bg-amber-100 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                    <Star className={`h-4 w-4 sm:h-5 sm:w-5 ${editRecommended ? "fill-amber-400" : ""}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm sm:text-base">Recommended</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">Shows a ★ Recommended tag and comes first when guests sort by Recommended</p>
                  </div>
                </div>
                <Switch checked={editRecommended} onCheckedChange={setEditRecommended} />
              </div>
              {/* Counter-only: billed from the orders panel, hidden from the QR menu */}
              <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 sm:p-2 rounded-full flex items-center justify-center ${editCounterOnly ? "bg-slate-200 text-slate-700" : "bg-muted text-muted-foreground"}`}>
                    <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div>
                    <p className="font-medium text-sm sm:text-base">Counter only</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">Hidden from the QR menu. Staff add it to the bill from Orders (cigarettes, gum, lighters, packaged drinks)</p>
                  </div>
                </div>
                <Switch checked={editCounterOnly} onCheckedChange={setEditCounterOnly} />
              </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditItemOpen(false);
                setEditingProduct(null);
                resetEditForm();
              }}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateItem}
              disabled={updateProductMutation.isPending || editUploadingImage}
              className="w-full sm:w-auto"
            >
              {editUploadingImage
                ? "Uploading..."
                : updateProductMutation.isPending
                ? "Saving..."
                : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Cropper Modal for Add Item */}
      <ImageCropper
        image={cropperImageSrc}
        open={showCropper}
        onClose={() => {
          setShowCropper(false);
          if (cropperImageSrc) {
            URL.revokeObjectURL(cropperImageSrc);
            setCropperImageSrc("");
          }
        }}
        onCropComplete={handleCropComplete}
        aspect={4 / 3}
      />

      {/* Image Cropper Modal for Edit Item */}
      <ImageCropper
        image={editCropperImageSrc}
        open={showEditCropper}
        onClose={() => {
          setShowEditCropper(false);
          if (editCropperImageSrc) {
            URL.revokeObjectURL(editCropperImageSrc);
            setEditCropperImageSrc("");
          }
        }}
        onCropComplete={handleEditCropComplete}
        aspect={4 / 3}
      />
    </DashboardLayout>
    </AdminOrSubscriptionGuard>
  );
}
