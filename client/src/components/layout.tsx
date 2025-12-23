import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  QrCode,
  LayoutDashboard,
  Menu,
  User,
  LogOut,
  CreditCard,
  AlertCircle,
  X,
  MenuIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";
import { assets } from "@/assets/assets";
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function Sidebar() {
  const { signOut, user } = useAuth();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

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

  const navItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
    { href: "/dashboard/menu", icon: Menu, label: "Menu Management" },
    { href: "/dashboard/qr", icon: QrCode, label: "QR Codes" },
    { href: "/dashboard/profile", icon: User, label: "Restaurant Profile" },
    {
      href: "/dashboard/subscription",
      icon: CreditCard,
      label: "Subscription",
      showAlert: needsAttention,
    },
  ];

  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <>
      <div className="py-6 px-4 border-b flex items-center justify-center">
        <img
          src={assets.logo}
          alt="Logo"
          className="h-16 md:h-20 lg:h-28 w-auto"
        />
      </div>

      <nav className="flex-1 p-3 md:p-4 space-y-1 md:space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <div
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 md:py-2 text-sm font-medium rounded-lg hover:bg-secondary cursor-pointer transition-all duration-200 ${
                isActiveRoute(item.href)
                  ? "bg-primary/10 text-primary border-l-4 border-primary"
                  : "hover:translate-x-1"
              }`}
            >
              <item.icon className="h-5 w-5 md:h-4 md:w-4" />
              {item.label}
              {item.showAlert && (
                <AlertCircle className="h-3 w-3 text-amber-500 ml-auto" />
              )}
            </div>
          </Link>
        ))}
      </nav>

      {/* Subscription Status Card */}
      <div className="p-3 md:p-4 border-t">
        <Link href="/dashboard/subscription">
          <div
            onClick={onNavigate}
            className={`p-3 rounded-xl cursor-pointer transition-all duration-300 hover:scale-[1.02] ${
              isActive
                ? "bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 shadow-sm"
                : "bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 shadow-sm"
            }`}
          >
            {isActive ? (
              <>
                <p className="text-xs text-green-600 font-medium">Basic Plan</p>
                <p className="text-xl md:text-lg font-bold text-green-700">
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

      <div className="p-3 md:p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          onClick={() => {
            onNavigate?.();
            handleSignOut();
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-b h-16 flex items-center justify-between px-4">
        <img src={assets.logo} alt="Logo" className="h-10 w-auto" />
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10">
              <MenuIcon className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <div className="h-full flex flex-col">
              <SidebarContent onNavigate={() => setIsMobileOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-screen w-64 xl:w-72 border-r bg-card/50 backdrop-blur-sm flex-col fixed left-0 top-0 shadow-xl">
        <SidebarContent />
      </div>
    </>
  );
}

export function Navbar() {
  const { user } = useAuth();

  return (
    <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b h-20 md:h-20">
      <div className="container mx-auto px-4 h-full flex items-center justify-between">
        <div className="flex items-center">
          <img src={assets.logo} alt="Logo" className="h-14 md:h-20 w-auto" />
        </div>

        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          <a
            href="/#features"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Features
          </a>
          <Link href="/pricing">
            <span className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
              Pricing
            </span>
          </Link>
          <a
            href="/menu/demo"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Demo
          </a>
        </nav>

        <div className="flex items-center gap-2 md:gap-4">
          {user ? (
            <Link href="/dashboard">
              <Button size="sm" className="md:size-default">
                Dashboard
              </Button>
            </Link>
          ) : (
            <>
              {/* <Link href="/auth">
                <Button variant="ghost" size="sm" className="md:size-default">
                  Log In
                </Button>
              </Link> */}
              <Link href="/auth?mode=register">
                <Button size="sm" className="md:size-default">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

// Dashboard Layout Wrapper for consistent responsive behavior
export function DashboardLayout({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
      <Sidebar />

      <main className="lg:ml-64 xl:ml-72 pt-20 lg:pt-0 min-h-screen">
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          <header className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">
              {title}
            </h1>
            {description && (
              <p className="text-sm md:text-base text-muted-foreground mt-1">
                {description}
              </p>
            )}
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
