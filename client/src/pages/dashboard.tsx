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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QRCodeSVG } from "qrcode.react";
import {
  Plus,
  Search,
  MoreHorizontal,
  Download,
  Share2,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import * as api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, signOut } = useAuth();
  const [, setLocation] = useLocation();
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductCategory, setNewProductCategory] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch user's restaurants
  const { data: restaurants = [], isLoading: restaurantsLoading } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  // Use first restaurant for demo, or create one if none exist
  const restaurant = restaurants[0];
  const restaurantId = restaurant?.id;

  // Fetch categories and products for the restaurant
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

  // Create restaurant mutation (for first-time users)
  const createRestaurantMutation = useMutation({
    mutationFn: api.createRestaurant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
    },
  });

  // Toggle availability mutation
  const toggleMutation = useMutation({
    mutationFn: api.toggleProductAvailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({
        title: "Status Updated",
        description: "Product availability has been changed.",
      });
    },
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: (data: any) => api.createProduct(restaurantId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setIsDialogOpen(false);
      setNewProductName("");
      setNewProductPrice("");
      setNewProductCategory("");
      toast({
        title: "Product Added",
        description: `${newProductName} has been added to the menu.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add product",
        variant: "destructive",
      });
    },
  });

  // Create initial restaurant and categories if they don't exist
  useEffect(() => {
    const initializeRestaurant = async () => {
      if (user && !restaurantsLoading && restaurants.length === 0) {
        try {
          const newRestaurant = await createRestaurantMutation.mutateAsync({
            name: "My Restaurant",
          });

          // Create default categories
          await api.createCategory(newRestaurant.id, {
            name: "Popular",
            order_index: 0,
          });
          await api.createCategory(newRestaurant.id, {
            name: "Starters",
            order_index: 1,
          });
          await api.createCategory(newRestaurant.id, {
            name: "Mains",
            order_index: 2,
          });
          await api.createCategory(newRestaurant.id, {
            name: "Drinks",
            order_index: 3,
          });

          queryClient.invalidateQueries({ queryKey: ["categories"] });
        } catch (error) {
          console.error("Failed to initialize restaurant:", error);
        }
      }
    };

    initializeRestaurant();
  }, [user, restaurantsLoading, restaurants.length]);

  const handleToggle = (id: string) => {
    toggleMutation.mutate(id);
  };

  const handleAddProduct = () => {
    if (!newProductName || !newProductPrice || !newProductCategory) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }

    createProductMutation.mutate({
      category_id: newProductCategory,
      name: newProductName,
      description: "Delicious dish",
      price: parseFloat(newProductPrice),
      image_url:
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=60",
    });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setLocation("/");
      toast({
        title: "Signed out",
        description: "You have been signed out successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };

  if (!restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold mb-4">
            Setting up your restaurant...
          </h2>
          <p className="text-muted-foreground">This will only take a moment.</p>
        </div>
      </div>
    );
  }

  const menuUrl = `${window.location.origin}/menu/${restaurant.id}`;

  return (
    <div className="flex min-h-screen bg-secondary/20">
      <Sidebar />

      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">
              {restaurant.name}
            </h1>
            <p className="text-muted-foreground">
              Manage your restaurant menu and QR codes
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => window.open(menuUrl, "_blank")}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              View Live Menu
            </Button>
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </header>

        <Tabs defaultValue="menu" className="space-y-6">
          <TabsList className="bg-background border p-1 h-12">
            <TabsTrigger value="menu" className="h-10 px-6">
              Menu Management
            </TabsTrigger>
            <TabsTrigger value="qr" className="h-10 px-6">
              QR Codes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="menu" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Products
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{products.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Active Categories
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{categories.length}</div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border/60 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Menu Items</CardTitle>
                  <CardDescription>
                    Manage your products and their availability.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search items..."
                      className="pl-9 w-[250px]"
                    />
                  </div>

                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="gap-2">
                        <Plus className="h-4 w-4" /> Add Item
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Product</DialogTitle>
                        <DialogDescription>
                          Create a new item for your menu.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="name">Name</Label>
                          <Input
                            id="name"
                            value={newProductName}
                            onChange={(e) => setNewProductName(e.target.value)}
                            placeholder="e.g. Spicy Tuna Roll"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="price">Price</Label>
                          <Input
                            id="price"
                            type="number"
                            value={newProductPrice}
                            onChange={(e) => setNewProductPrice(e.target.value)}
                            placeholder="0.00"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="category">Category</Label>
                          <select
                            id="category"
                            value={newProductCategory}
                            onChange={(e) =>
                              setNewProductCategory(e.target.value)
                            }
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                          >
                            <option value="">Select a category</option>
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          onClick={handleAddProduct}
                          disabled={createProductMutation.isPending}
                        >
                          {createProductMutation.isPending
                            ? "Adding..."
                            : "Save Product"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-8">
                  {categories.map((category) => (
                    <div key={category.id} className="space-y-4">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        {category.name}
                        <span className="text-xs font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                          {
                            products.filter(
                              (p) => p.category_id === category.id
                            ).length
                          }{" "}
                          items
                        </span>
                      </h3>

                      <div className="grid gap-4">
                        {products
                          .filter((p) => p.category_id === category.id)
                          .map((product) => (
                            <div
                              key={product.id}
                              className="group flex items-center justify-between p-4 rounded-xl border bg-card hover:border-primary/50 transition-all hover:shadow-md"
                            >
                              <div className="flex items-center gap-4">
                                <div className="h-16 w-16 rounded-lg bg-secondary overflow-hidden shrink-0">
                                  {product.image_url && (
                                    <img
                                      src={product.image_url}
                                      alt={product.name}
                                      className="h-full w-full object-cover"
                                    />
                                  )}
                                </div>
                                <div>
                                  <div className="font-semibold text-lg">
                                    {product.name}
                                  </div>
                                  <div className="text-muted-foreground text-sm line-clamp-1">
                                    {product.description}
                                  </div>
                                  <div className="font-medium mt-1">
                                    ₹{Number(product.price).toFixed(2)}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-6">
                                <div className="flex items-center gap-2">
                                  <Label
                                    htmlFor={`avail-${product.id}`}
                                    className="text-sm text-muted-foreground cursor-pointer"
                                  >
                                    {product.is_available
                                      ? "Available"
                                      : "Unavailable"}
                                  </Label>
                                  <Switch
                                    id={`avail-${product.id}`}
                                    checked={product.is_available}
                                    onCheckedChange={() =>
                                      handleToggle(product.id)
                                    }
                                  />
                                </div>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}

                        {products.filter((p) => p.category_id === category.id)
                          .length === 0 && (
                          <div className="p-8 text-center border border-dashed rounded-xl text-muted-foreground">
                            No items in this category yet.
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="qr">
            <Card>
              <CardHeader>
                <CardTitle>QR Code Generator</CardTitle>
                <CardDescription>
                  Download your unique QR code to place on tables.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center py-12 space-y-8">
                <div className="p-4 bg-white rounded-2xl shadow-lg border">
                  <QRCodeSVG
                    value={menuUrl}
                    size={256}
                    level={"H"}
                    includeMargin={true}
                  />
                </div>

                <div className="text-center space-y-2">
                  <h3 className="font-medium text-lg">Scan to view menu</h3>
                  <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                    This QR code points to your live menu. It will automatically
                    update when you change your items.
                  </p>
                </div>

                <div className="flex gap-4">
                  <Button variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    Download PNG
                  </Button>
                  <Button variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    Download SVG
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
