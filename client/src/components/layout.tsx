import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  QrCode,
  ChefHat,
  LayoutDashboard,
  Menu,
  User,
  LogOut,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";

export function Sidebar() {
  const { signOut, user } = useAuth();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  // Fetch restaurant for subscription status
  const { data: restaurants = [] } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];

  // Calculate days remaining
  const getDaysRemaining = () => {
    if (!restaurant?.plan_end_date) return 0;
    const endDate = new Date(restaurant.plan_end_date);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const daysRemaining = getDaysRemaining();
  const isActive = restaurant?.plan_type === "basic" && daysRemaining > 0;
  const needsAttention = !isActive || daysRemaining <= 7;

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

  const isActiveRoute = (path: string) => location === path;

  return (
    <div className="h-screen w-64 border-r bg-card flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b flex items-center gap-2">
        <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
          <ChefHat className="h-5 w-5" />
        </div>
        <span className="font-heading font-bold text-xl">QRMaker</span>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        <Link href="/dashboard">
          <div
            className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer ${
              isActiveRoute("/dashboard") ? "bg-secondary text-primary" : ""
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Overview
          </div>
        </Link>
        <Link href="/dashboard/menu">
          <div
            className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer ${
              isActiveRoute("/dashboard/menu")
                ? "bg-secondary text-primary"
                : ""
            }`}
          >
            <Menu className="h-4 w-4" />
            Menu Management
          </div>
        </Link>
        <Link href="/dashboard/qr">
          <div
            className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer ${
              isActiveRoute("/dashboard/qr") ? "bg-secondary text-primary" : ""
            }`}
          >
            <QrCode className="h-4 w-4" />
            QR Codes
          </div>
        </Link>
        <Link href="/dashboard/profile">
          <div
            className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer ${
              isActiveRoute("/dashboard/profile")
                ? "bg-secondary text-primary"
                : ""
            }`}
          >
            <User className="h-4 w-4" />
            Restaurant Profile
          </div>
        </Link>
        <Link href="/dashboard/subscription">
          <div
            className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer ${
              isActiveRoute("/dashboard/subscription")
                ? "bg-secondary text-primary"
                : ""
            }`}
          >
            <CreditCard className="h-4 w-4" />
            Subscription
            {needsAttention && (
              <AlertCircle className="h-3 w-3 text-amber-500 ml-auto" />
            )}
          </div>
        </Link>
      </nav>

      {/* Subscription Status Card */}
      <div className="p-4 border-t">
        <Link href="/dashboard/subscription">
          <div
            className={`p-3 rounded-lg cursor-pointer transition-colors ${
              isActive
                ? "bg-green-50 border border-green-200 hover:bg-green-100"
                : "bg-amber-50 border border-amber-200 hover:bg-amber-100"
            }`}
          >
            {isActive ? (
              <>
                <p className="text-xs text-green-600 font-medium">Basic Plan</p>
                <p className="text-lg font-bold text-green-700">
                  {daysRemaining} days left
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-amber-600 font-medium">
                  {restaurant?.plan_type ? "Plan Expired" : "No Active Plan"}
                </p>
                <p className="text-sm font-medium text-amber-700">
                  Subscribe now →
                </p>
              </>
            )}
          </div>
        </Link>
      </div>

      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}

export function Navbar() {
  const { user } = useAuth();

  return (
    <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b h-16">
      <div className="container mx-auto px-4 h-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
            <ChefHat className="h-5 w-5" />
          </div>
          <span className="font-heading font-bold text-xl">QRMaker</span>
        </div>

        <nav className="hidden md:flex items-center gap-8">
          <a
            href="/#features"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Features
          </a>
          <Link href="/pricing">
            <span className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer">
              Pricing
            </span>
          </Link>
          <a
            href="/menu/demo"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Demo
          </a>
        </nav>

        <div className="flex items-center gap-4">
          {user ? (
            <Link href="/dashboard">
              <Button>Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/auth">
                <Button variant="ghost">Log In</Button>
              </Link>
              <Link href="/auth?mode=register">
                <Button>Get Started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
