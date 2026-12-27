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
  List,
  Store,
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

  // Kitchen and counter staff go straight to their screen.
  useEffect(() => {
    const role = (restaurant as any)?.my_role;
    if (role === "kitchen") setLocation("/dashboard/kitchen");
    else if (role === "cashier") setLocation("/dashboard/orders");
  }, [(restaurant as any)?.my_role]);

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
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-border border-t-primary mx-auto mb-5"></div>
          <h2 className="text-lg font-semibold mb-1">
            Loading your dashboard...
          </h2>
          <p className="text-sm text-muted-foreground">This will only take a moment.</p>
        </div>
      </div>
    );
  }

  if (restaurants.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-5">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="space-y-3 pb-6 pt-8 px-6 sm:px-8">
            <div className="inline-flex items-center justify-center h-11 w-11 rounded-lg border bg-background">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="text-2xl tracking-tight">
              Welcome to QR Menu!
            </CardTitle>
            <CardDescription className="text-[15px] leading-relaxed">
              Let's set up your digital menu workspace by creating your restaurant profile.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSetupSubmit}>
            <CardContent className="grid gap-4 px-6 sm:px-8">
              <div className="grid gap-2">
                <Label htmlFor="setupRestName">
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
                  className="h-11"
                />
              </div>
            </CardContent>
            <CardFooter className="pt-2 pb-8 px-6 sm:px-8">
              <Button
                type="submit"
                className="w-full h-11 text-[15px] font-medium"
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
  const soldOut = products.length - availableProducts;

  const stats = [
    { label: "Total Items", value: products.length, icon: Package },
    { label: "Available", value: availableProducts, icon: TrendingUp },
    { label: "Categories", value: categories.length, icon: FolderOpen },
    { label: "Sold Out", value: soldOut, icon: Package, warn: soldOut > 0 },
  ];

  const quickLinks = [
    { href: "/dashboard/menu", title: "Menu Management", desc: "Add, edit, or remove items", icon: List },
    { href: "/dashboard/qr", title: "QR Codes", desc: "Generate & customize QR", icon: QrCode },
    { href: "/dashboard/profile", title: "Restaurant Profile", desc: "Update branding & info", icon: Store },
  ];

  return (
    <DashboardLayout
      title={restaurant.name}
      description="Welcome back! Here's an overview of your restaurant."
    >
      {/* Cloud Connection Banner when in Local Mode */}
      {isLocalMode && (
        <div className="mb-6 md:mb-8 rounded-xl border border-warning/25 bg-warning/[0.06] p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-9 w-9 rounded-lg bg-warning/10 flex items-center justify-center text-warning shrink-0">
              <Cloud className="h-4.5 w-4.5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[15px] font-semibold text-foreground">
                  Offline App (Local Mode)
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider bg-warning/15 text-warning">
                  Offline
                </span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xl leading-relaxed">
                {associatedEmail ? (
                  <>
                    Linked to cloud account <strong className="text-foreground font-medium">{associatedEmail}</strong>.{" "}
                    Connect online to synchronize your local categories, menus, and orders.
                  </>
                ) : (
                  "Your menus and orders are stored locally on this device. Sign in to connect to the online version and backup your data."
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 md:self-center shrink-0">
            <Link href="/dashboard/signin">
              <Button className="gap-2 h-10 px-4 w-full md:w-auto">
                <span>{associatedEmail ? "Connect & Sync Now" : "Connect Account"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Button
          variant="outline"
          size="sm"
          className="gap-2 h-9"
          onClick={() => window.open(menuUrl, "_blank")}
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">View Live Menu</span>
          <span className="sm:hidden">Live Menu</span>
        </Button>
        <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/qr"}>
          <Button variant="outline" size="sm" className={`gap-2 h-9 ${isExpired ? "text-warning" : ""}`}>
            {isExpired ? <Lock className="h-4 w-4" /> : <QrCode className="h-4 w-4" />}
            <span className="hidden sm:inline">{isExpired ? "Locked" : "Generate QR"}</span>
            <span className="sm:hidden">{isExpired ? "Locked" : "QR Code"}</span>
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl border bg-border overflow-hidden mb-6 md:mb-8 shadow-xs">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-card p-4 md:p-6">
            <div className="flex items-center justify-between">
              <p className="text-xs md:text-sm font-medium text-muted-foreground">
                {stat.label}
              </p>
              <stat.icon className={`h-4 w-4 ${stat.warn ? "text-warning" : "text-muted-foreground/70"}`} />
            </div>
            <p className={`mt-3 font-heading text-3xl md:text-4xl font-semibold tracking-tight tabular-nums ${stat.warn ? "text-warning" : "text-foreground"}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
        {quickLinks.map((ql) => (
          <Link key={ql.href} href={isExpired ? "/dashboard/subscription" : ql.href}>
            <div
              className={`group h-full cursor-pointer rounded-xl border bg-card p-4 md:p-5 flex items-center gap-4 shadow-xs transition-colors ${
                isExpired ? "border-warning/30" : "hover:border-primary/40"
              }`}
            >
              <div className="h-10 w-10 rounded-lg border bg-background flex items-center justify-center shrink-0">
                {isExpired ? (
                  <Lock className="h-4 w-4 text-warning" />
                ) : (
                  <ql.icon className="h-4 w-4 text-primary" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-[15px] leading-tight">{ql.title}</h3>
                <p className="text-sm text-muted-foreground mt-0.5 truncate">
                  {isExpired ? "Renew to access" : ql.desc}
                </p>
              </div>
              <ArrowRight className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${isExpired ? "text-warning" : "text-muted-foreground group-hover:text-primary"}`} />
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Items */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 p-4 md:p-6 border-b">
          <div>
            <CardTitle className="text-base md:text-lg">
              Recent Menu Items
            </CardTitle>
            <CardDescription className="mt-1">Your latest added products</CardDescription>
          </div>
          <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/menu"}>
            <Button
              variant="outline"
              size="sm"
              className={`gap-1.5 h-9 shrink-0 ${isExpired ? "text-warning" : ""}`}
            >
              {isExpired ? <><Lock className="h-4 w-4" /> Locked</> : <>View All <ArrowRight className="h-4 w-4" /></>}
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y">
            {products.slice(0, 5).map((product) => (
              <li
                key={product.id}
                className="flex items-center justify-between gap-3 px-4 py-3 md:px-6 md:py-4 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                  <div className="h-11 w-11 md:h-12 md:w-12 rounded-lg bg-secondary overflow-hidden shrink-0 flex items-center justify-center">
                    {product.image_url ? (
                      <img
                        src={getOptimizedImageUrl(product.image_url, { width: 100, height: 100 })}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-4 w-4 text-muted-foreground/60" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm md:text-[15px] truncate">
                      {product.name}
                    </div>
                    <div className="text-muted-foreground text-xs md:text-sm truncate mt-0.5">
                      {
                        categories.find((c) => c.id === product.category_id)
                          ?.name
                      }
                      <span className="mx-1.5 text-border">·</span>
                      <span className="text-foreground tabular-nums">₹{Number(product.price).toFixed(0)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 md:gap-3 shrink-0">
                  <div className="hidden sm:flex items-center gap-2.5">
                    <Label
                      htmlFor={`avail-${product.id}`}
                      className={`text-xs md:text-sm cursor-pointer whitespace-nowrap ${product.is_available ? "text-muted-foreground" : "text-warning font-medium"}`}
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
              </li>
            ))}
          </ul>

          {products.length === 0 && (
            <div className="px-6 py-14 md:py-16 text-center">
              <div className="mx-auto h-11 w-11 rounded-lg border bg-background flex items-center justify-center mb-4">
                <Package className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="font-semibold text-foreground">No menu items yet</p>
              <p className="text-sm text-muted-foreground mt-1">Start by adding your first item</p>
              <Link href={isExpired ? "/dashboard/subscription" : "/dashboard/menu"}>
                <Button className="mt-5" size="sm" variant={isExpired ? "outline" : "default"}>
                  {isExpired ? <><Lock className="h-4 w-4" /> Renew Plan</> : <><Plus className="h-4 w-4" /> Add Item</>}
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
