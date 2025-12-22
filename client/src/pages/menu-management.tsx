import { Sidebar } from "@/components/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  Edit,
  Upload,
  X,
  Leaf,
} from "lucide-react";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { supabase } from "@/lib/supabase";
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

const MAX_CATEGORIES = 8;

export default function MenuManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dialog states
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // New item form state
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [itemIsVeg, setItemIsVeg] = useState(true);
  const [itemImage, setItemImage] = useState<File | null>(null);
  const [itemImagePreview, setItemImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  // New category form state
  const [categoryName, setCategoryName] = useState("");

  // Fetch user's restaurant
  const { data: restaurants = [] } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];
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

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: (data: { name: string; order_index: number }) =>
      api.createCategory(restaurantId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setIsAddCategoryOpen(false);
      setCategoryName("");
      toast({
        title: "Category Added",
        description: "New category has been created.",
      });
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

  // Toggle availability mutation
  const toggleMutation = useMutation({
    mutationFn: api.toggleProductAvailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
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

  const resetItemForm = () => {
    setItemName("");
    setItemPrice("");
    setItemDescription("");
    setItemCategory("");
    setItemIsVeg(true);
    setItemImage(null);
    setItemImagePreview("");
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 5MB.",
          variant: "destructive",
        });
        return;
      }
      setItemImage(file);
      setItemImagePreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${restaurantId}/${Date.now()}.${fileExt}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(fileName, file);

    if (error) {
      console.error("Upload error:", error);
      return null;
    }

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(fileName);

    return data.publicUrl;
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
      imageUrl = await uploadImage(itemImage);
      if (!imageUrl) {
        toast({
          title: "Upload Failed",
          description: "Failed to upload image. Please try again.",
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
    });
    setUploadingImage(false);
  };

  const handleAddCategory = () => {
    if (!categoryName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter a category name.",
        variant: "destructive",
      });
      return;
    }

    if (categories.length >= MAX_CATEGORIES) {
      toast({
        title: "Limit Reached",
        description: `You can only have up to ${MAX_CATEGORIES} categories on the Basic plan.`,
        variant: "destructive",
      });
      return;
    }

    createCategoryMutation.mutate({
      name: categoryName,
      order_index: categories.length,
    });
  };

  // Filter products by search
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-secondary/20">
      <Sidebar />

      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">
              Menu Management
            </h1>
            <p className="text-muted-foreground">
              Add and manage your menu items and categories
            </p>
          </div>
          <div className="flex gap-3">
            {/* Add Category Dialog */}
            <Dialog
              open={isAddCategoryOpen}
              onOpenChange={setIsAddCategoryOpen}
            >
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  disabled={categories.length >= MAX_CATEGORIES}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Category ({categories.length}/{MAX_CATEGORIES})
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Category</DialogTitle>
                  <DialogDescription>
                    Create a new category to organize your menu items.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="categoryName">Category Name</Label>
                    <Input
                      id="categoryName"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="e.g. Appetizers, Main Course, Desserts"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleAddCategory}
                    disabled={createCategoryMutation.isPending}
                  >
                    {createCategoryMutation.isPending
                      ? "Adding..."
                      : "Add Category"}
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
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Add New Menu Item</DialogTitle>
                  <DialogDescription>
                    Fill in the details for your new menu item.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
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
                            className="w-full h-40 object-cover rounded-lg"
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
                        <div className="py-8">
                          <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground">
                            Click to upload image (max 5MB)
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
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-full ${
                          itemIsVeg ? "bg-green-100" : "bg-red-100"
                        }`}
                      >
                        <Leaf
                          className={`h-5 w-5 ${
                            itemIsVeg ? "text-green-600" : "text-red-600"
                          }`}
                        />
                      </div>
                      <div>
                        <p className="font-medium">
                          {itemIsVeg ? "Vegetarian" : "Non-Vegetarian"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {itemIsVeg
                            ? "This item contains no meat"
                            : "This item contains meat"}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={itemIsVeg}
                      onCheckedChange={setItemIsVeg}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleAddItem}
                    disabled={createProductMutation.isPending || uploadingImage}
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
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{products.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {categories.length}/{MAX_CATEGORIES}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Available Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {products.filter((p) => p.is_available).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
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
        <div className="space-y-8">
          {categories.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground mb-4">
                No categories yet. Create your first category to start adding
                menu items.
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
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {category.name}
                        <span className="text-sm font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                          {categoryProducts.length} items
                        </span>
                      </CardTitle>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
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
                  <CardContent>
                    {categoryProducts.length === 0 ? (
                      <div className="p-8 text-center border border-dashed rounded-xl text-muted-foreground">
                        No items in this category yet.
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {categoryProducts.map((product) => (
                          <div
                            key={product.id}
                            className="flex items-center justify-between p-4 rounded-xl border bg-card hover:shadow-md transition-all"
                          >
                            <div className="flex items-center gap-4">
                              {/* Veg/Non-Veg Indicator */}
                              <div
                                className={`w-5 h-5 border-2 flex items-center justify-center ${
                                  product.is_veg
                                    ? "border-green-600"
                                    : "border-red-600"
                                }`}
                              >
                                <div
                                  className={`w-2.5 h-2.5 rounded-full ${
                                    product.is_veg
                                      ? "bg-green-600"
                                      : "bg-red-600"
                                  }`}
                                />
                              </div>

                              {/* Image */}
                              <div className="h-16 w-16 rounded-lg bg-secondary overflow-hidden shrink-0">
                                {product.image_url ? (
                                  <img
                                    src={product.image_url}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                                    <Upload className="h-6 w-6" />
                                  </div>
                                )}
                              </div>

                              {/* Details */}
                              <div>
                                <div className="font-semibold">
                                  {product.name}
                                </div>
                                {product.description && (
                                  <div className="text-muted-foreground text-sm line-clamp-1">
                                    {product.description}
                                  </div>
                                )}
                                <div className="font-medium text-primary mt-1">
                                  ₹{Number(product.price).toFixed(0)}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-4">
                              {/* Availability Toggle */}
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">
                                  {product.is_available
                                    ? "Available"
                                    : "Unavailable"}
                                </span>
                                <Switch
                                  checked={product.is_available}
                                  onCheckedChange={() =>
                                    toggleMutation.mutate(product.id)
                                  }
                                />
                              </div>

                              {/* Actions */}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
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
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
