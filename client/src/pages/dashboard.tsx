import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Plus,
  Search,
  MoreHorizontal,
  ExternalLink,
  TrendingUp,
  Package,
  FolderOpen,
  QrCode,
  ArrowRight,
  Lock,
  Sparkles,
  Cloud,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { Link, useLocation } from "wouter";
import * as api from "@/lib/api";
import { useSubscription } from "@/hooks/use-subscription";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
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
  const { user, isLocalMode } = useAuth();
  const [, setLocation] = useLocation();
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductCategory, setNewProductCategory] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [associatedEmail, setAssociatedEmail] = useState<string | null>(null);

  useEffect(() => {
    const offlineUserStr = localStorage.getItem("offline_user");
    if (offlineUserStr) {
      try {
        const parsed = JSON.parse(offlineUserStr);
        if (parsed && parsed.email) {
          setAssociatedEmail(parsed.email);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Setup first restaurant form state
  const [setupRestName, setSetupRestName] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);

  const setupRestaurantMutation = useMutation({
    mutationFn: api.createRestaurant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Restaurant Created!",
        description: "Your digital menu workspace is ready.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Setup failed",
        description: err.message || "Failed to create restaurant profile.",
        variant: "destructive",
      });
    }
  });

  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupRestName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter your restaurant's name.",
        variant: "destructive",
      });
      return;
    }
    setSetupLoading(true);
    setupRestaurantMutation.mutate({ name: setupRestName.trim() }, {
      onSettled: () => setSetupLoading(false)
    });
  };
  
  // Get subscription status
  const { isExpired } = useSubscription();

  // Fetch user's restaurants
  const { data: restaurants = [], isLoading } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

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

  // Only show loading during initial fetch, not on cached data re-renders
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="text-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-6"></div>
          <h2 className="text-2xl font-bold mb-2">
            Loading your dashboard...
          </h2>
          <p className="text-muted-foreground">This will only take a moment.</p>
        </div>
      </div>
    );
  }

  if (restaurants.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-stone-50 via-white to-stone-50 p-6">
        <Card className="w-full max-w-md border-0 shadow-2xl shadow-stone-200/50 bg-white/80 backdrop-blur-sm p-6">
          <CardHeader className="space-y-2 text-center pb-6">
            <div className="mx-auto inline-flex items-center justify-center h-16 w-16 rounded-full bg-[#2C5F2D]/10 mb-2">
              <Sparkles className="h-8 w-8 text-[#2C5F2D]" />
            </div>
            <CardTitle className="text-2xl font-bold font-heading text-stone-900">
              Welcome to QR Menu!
            </CardTitle>
            <CardDescription className="text-stone-500">
              Let's set up your digital menu workspace by creating your restaurant profile.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSetupSubmit}>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="setupRestName" className="text-stone-700">
                  Restaurant Name
                </Label>
                <Input
                  id="setupRestName"
                  type="text"
                  placeholder="My Amazing Restaurant"
                  value={setupRestName}
                  onChange={(e) => setSetupRestName(e.target.value)}
                  disabled={setupLoading}
                  required
                  className="h-12 bg-stone-50 border-stone-200 focus:border-[#2C5F2D] focus:ring-[#2C5F2D]/20"
                />
              </div>
            </CardContent>
            <CardFooter className="pt-4">
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl shadow-lg shadow-[#2C5F2D]/20 transition-all duration-300 hover:shadow-xl cursor-pointer"
                disabled={setupLoading || !setupRestName.trim()}
              >
                {setupLoading ? "Creating profile..." : "Create Restaurant Profile"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    );
  }

  const menuUrl = `${window.location.origin}/menu/${restaurant.id}`;
  const availableProducts = products.filter((p) => p.is_available).length;

  return (
    <DashboardLayout
      title={restaurant.name}
      description="Welcome back! Here's an overview of your restaurant."
    >
      {/* Cloud Connection Banner when in Local Mode */}
      {isLocalMode && (
        <Card className="mb-6 md:mb-8 border-2 border-dashed border-amber-200 dark:border-amber-900/50 bg-gradient-to-r from-amber-50/50 to-orange-50/30 dark:from-amber-950/10 dark:to-orange-950/5 shadow-md">
          <CardContent className="p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                <Cloud className="h-6 w-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-stone-900 dark:text-stone-100">
                    Offline App (Local Mode)
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    Offline
                  </span>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 max-w-xl">
                  {associatedEmail ? (
                    <>
                      Linked to cloud account <strong className="text-emerald-700 dark:text-emerald-400 font-semibold">{associatedEmail}</strong>. 
                      Connect online to synchronize your local categories, menus, and orders.
                    </>
                  ) : (
                    "Your menus and orders are stored locally on this device. Sign in to connect to the online version and backup your data."
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end md:self-center shrink-0">
              <Link href="/dashboard/signin">
                <Button className="bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl shadow-lg shadow-[#2C5F2D]/10 hover:shadow-xl transition-all duration-300 gap-2 h-11 px-5">
                  <span>{associatedEmail ? "Connect & Sync Now" : "Connect Account"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3 mb-6">
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => window.open(menuUrl, "_blank")}
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">View Live Menu</span>
          <span className="sm:hidden">Live Menu</span>
        </Button>
        <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/qr"}>
          <Button variant="outline" size="sm" className={`gap-2 ${isExpired ? "border-amber-300 text-amber-700" : ""}`}>
            {isExpired ? <Lock className="h-4 w-4" /> : <QrCode className="h-4 w-4" />}
            <span className="hidden sm:inline">{isExpired ? "Locked" : "Generate QR"}</span>
            <span className="sm:hidden">{isExpired ? "Locked" : "QR Code"}</span>
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm font-medium text-blue-600">
                  Total Items
                </p>
                <p className="text-2xl md:text-3xl font-bold text-blue-700 mt-1">
                  {products.length}
                </p>
              </div>
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Package className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-100 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm font-medium text-green-600">
                  Available
                </p>
                <p className="text-2xl md:text-3xl font-bold text-green-700 mt-1">
                  {availableProducts}
                </p>
              </div>
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-green-100 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 md:h-6 md:w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-violet-50 border-purple-100 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm font-medium text-purple-600">
                  Categories
                </p>
                <p className="text-2xl md:text-3xl font-bold text-purple-700 mt-1">
                  {categories.length}
                </p>
              </div>
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <FolderOpen className="h-5 w-5 md:h-6 md:w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm font-medium text-amber-600">
                  Sold Out
                </p>
                <p className="text-2xl md:text-3xl font-bold text-amber-700 mt-1">
                  {products.length - availableProducts}
                </p>
              </div>
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <Package className="h-5 w-5 md:h-6 md:w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
        <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/menu"}>
          <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 group ${isExpired ? "border-amber-200 bg-amber-50/30" : "hover:border-primary/50"}`}>
            <CardContent className="p-4 md:p-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base md:text-lg">
                    Menu Management
                  </h3>
                  {isExpired && <Lock className="h-4 w-4 text-amber-600" />}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {isExpired ? "Renew to access" : "Add, edit, or remove items"}
                </p>
              </div>
              <ArrowRight className={`h-5 w-5 group-hover:translate-x-1 transition-all ${isExpired ? "text-amber-600" : "text-muted-foreground group-hover:text-primary"}`} />
            </CardContent>
          </Card>
        </Link>

        <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/qr"}>
          <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 group ${isExpired ? "border-amber-200 bg-amber-50/30" : "hover:border-primary/50"}`}>
            <CardContent className="p-4 md:p-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base md:text-lg">QR Codes</h3>
                  {isExpired && <Lock className="h-4 w-4 text-amber-600" />}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {isExpired ? "Renew to access" : "Generate & customize QR"}
                </p>
              </div>
              <ArrowRight className={`h-5 w-5 group-hover:translate-x-1 transition-all ${isExpired ? "text-amber-600" : "text-muted-foreground group-hover:text-primary"}`} />
            </CardContent>
          </Card>
        </Link>

        <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/profile"}>
          <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 group ${isExpired ? "border-amber-200 bg-amber-50/30" : "hover:border-primary/50"}`}>
            <CardContent className="p-4 md:p-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base md:text-lg">
                    Restaurant Profile
                  </h3>
                  {isExpired && <Lock className="h-4 w-4 text-amber-600" />}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {isExpired ? "Renew to access" : "Update branding & info"}
                </p>
              </div>
              <ArrowRight className={`h-5 w-5 group-hover:translate-x-1 transition-all ${isExpired ? "text-amber-600" : "text-muted-foreground group-hover:text-primary"}`} />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Items */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg md:text-xl">
              Recent Menu Items
            </CardTitle>
            <CardDescription>Your latest added products</CardDescription>
          </div>
          <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/menu"}>
            <Button
              variant="outline"
              size="sm"
              className={`gap-2 w-full sm:w-auto ${isExpired ? "border-amber-300 text-amber-700" : ""}`}
            >
              {isExpired ? <><Lock className="h-4 w-4" /> Locked</> : <>View All <ArrowRight className="h-4 w-4" /></>}
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 md:space-y-4">
            {products.slice(0, 5).map((product) => (
              <div
                key={product.id}
                className="group flex items-center justify-between p-3 md:p-4 rounded-xl border bg-card hover:border-primary/50 transition-all hover:shadow-md"
              >
                <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                  <div className="h-12 w-12 md:h-14 md:w-14 rounded-lg bg-secondary overflow-hidden shrink-0">
                    {product.image_url && (
                      <img
                        src={getOptimizedImageUrl(product.image_url, { width: 100, height: 100 })}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm md:text-base truncate">
                      {product.name}
                    </div>
                    <div className="text-muted-foreground text-xs md:text-sm truncate">
                      {
                        categories.find((c) => c.id === product.category_id)
                          ?.name
                      }
                    </div>
                    <div className="font-medium text-sm md:text-base text-primary mt-0.5">
                      ₹{Number(product.price).toFixed(0)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 md:gap-4 shrink-0">
                  <div className="hidden sm:flex items-center gap-2">
                    <Label
                      htmlFor={`avail-${product.id}`}
                      className="text-xs md:text-sm text-muted-foreground cursor-pointer whitespace-nowrap"
                    >
                      {product.is_available ? "Available" : "Sold Out"}
                    </Label>
                    <Switch
                      id={`avail-${product.id}`}
                      checked={product.is_available}
                      onCheckedChange={() => handleToggle(product.id)}
                    />
                  </div>
                  <div className="sm:hidden">
                    <Switch
                      id={`avail-mobile-${product.id}`}
                      checked={product.is_available}
                      onCheckedChange={() => handleToggle(product.id)}
                    />
                  </div>
                </div>
              </div>
            ))}

            {products.length === 0 && (
              <div className="p-8 md:p-12 text-center border border-dashed rounded-xl text-muted-foreground">
                <Package className="h-10 w-10 md:h-12 md:w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No menu items yet</p>
                <p className="text-sm mt-1">Start by adding your first item</p>
                <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/menu"}>
                  <Button className={`mt-4 ${isExpired ? "bg-amber-500 hover:bg-amber-600" : ""}`} size="sm">
                    {isExpired ? <><Lock className="h-4 w-4 mr-2" /> Renew Plan</> : <><Plus className="h-4 w-4 mr-2" /> Add Item</>}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
