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
  Lock,
  ShoppingCart,
  Palette,
  BarChart3,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  RefreshCw,
  Settings,
  Cloud,
  ArrowLeft,
  Bot,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";
import { assets } from "@/assets/assets";
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  isOffline as checkOffline,
  getSyncQueue,
  syncOfflineData,
  setOfflineSimulation,
  getOfflineSimulation,
} from "@/lib/offline-db";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("theme") || "light";
    }
    return "light";
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className="h-9 w-9 rounded-xl hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-all duration-200"
      title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      {theme === "dark" ? (
        <Sun className="h-4.5 w-4.5 text-amber-500 animate-in spin-in-12 duration-300" />
      ) : (
        <Moon className="h-4.5 w-4.5 text-stone-500 dark:text-stone-400 animate-in spin-in-12 duration-300" />
      )}
    </Button>
  );
}

export function Sidebar() {
  const { signOut, user, isAdmin, isLocalMode } = useAuth();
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
  const isStandardOrHigher = restaurant?.plan_type === 'standard' || restaurant?.plan_type === 'pro';
  const isActive = (restaurant?.plan_type === "basic" || isStandardOrHigher) && daysRemaining > 0;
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
    ...(isAdmin ? [{ href: "/dashboard/admin", icon: Lock, label: "Admin Panel" }] : []),
    ...(isLocalMode ? [{ href: "/dashboard/signin", icon: Cloud, label: "Connect Cloud / Sign In" }] : []),
    { href: "/dashboard/menu", icon: Menu, label: "Menu Management", locked: !isActive && !isAdmin },
    { href: "/dashboard/orders", icon: ShoppingCart, label: "Orders", locked: !isStandardOrHigher && !isAdmin },
    { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics", locked: !isStandardOrHigher && !isAdmin },
    { href: "/dashboard/themes", icon: Palette, label: "Themes", locked: !isStandardOrHigher && !isAdmin },
    { href: "/dashboard/ai", icon: Bot, label: "AI Assistant" }, // Ultra Pro; page shows upgrade prompt otherwise
    { href: "/dashboard/qr", icon: QrCode, label: "QR Codes", locked: !isActive && !isAdmin },
    { href: "/dashboard/profile", icon: User, label: "Restaurant Profile", locked: !isActive && !isAdmin },
    ...(!isAdmin
      ? [
          {
            href: "/dashboard/subscription",
            icon: CreditCard,
            label: "Subscription",
            showAlert: needsAttention,
          },
        ]
      : []),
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
        {navItems.filter((item: any) => !item.hidden).map((item) => (
          <Link key={item.href} href={item.locked ? "/dashboard/subscription" : item.href}>
            <div
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 md:py-2 text-sm font-medium rounded-lg cursor-pointer transition-all duration-200 ${
                item.locked
                  ? "text-amber-700 bg-amber-50/50 hover:bg-amber-100/50"
                  : isActiveRoute(item.href)
                  ? "bg-primary/10 text-primary border-l-4 border-primary"
                  : "hover:bg-secondary hover:translate-x-1"
              }`}
            >
              {item.locked ? (
                <Lock className="h-5 w-5 md:h-4 md:w-4 text-amber-600" />
              ) : (
                <item.icon className="h-5 w-5 md:h-4 md:w-4" />
              )}
              {item.label}
              
              {item.showAlert && !item.locked && (
                <AlertCircle className="h-3 w-3 text-amber-500 ml-auto" />
              )}
            </div>
          </Link>
        ))}
      </nav>

      {/* Subscription Status Card */}
      {!isAdmin && (
        <div className="p-3 md:p-4 border-t">
          <Link href="/dashboard/subscription">
            <div
              onClick={onNavigate}
              className={`p-3 rounded-xl cursor-pointer transition-all duration-300 hover:scale-[1.02] ${
                isActive
                  ? isStandardOrHigher
                    ? "bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 shadow-sm"
                    : "bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 shadow-sm"
                  : "bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 shadow-sm"
              }`}
            >
              {isActive ? (
                <>
                  <p className={`text-xs font-medium ${isStandardOrHigher ? "text-purple-600" : "text-green-600"}`}>
                    {isStandardOrHigher ? "Growth Plan" : "Starter Plan"}
                  </p>
                  <p className={`text-xl md:text-lg font-bold ${isStandardOrHigher ? "text-purple-700" : "text-green-700"}`}>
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
      )}

      <div className="p-3 md:p-4 border-t flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs font-semibold uppercase tracking-wider">Theme Mode</span>
        <ThemeToggle />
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
        <div className="flex items-center gap-2">
          <OfflineStatusPill />
          <ThemeToggle />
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
  const [location, setLocation] = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: "/features", label: "Features", isRoute: true },
    { href: "/pricing", label: "Pricing", isRoute: true },
    { href: "/demo", label: "Demo" },
  ];

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-lg shadow-stone-900/5 h-16"
          : "bg-transparent h-20"
      }`}
    >
      <div className="container mx-auto px-4 h-full flex items-center justify-between">
        {/* Logo and Back Button */}
        <div className="flex items-center gap-2">
          {location !== "/" && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back();
                } else {
                  setLocation("/");
                }
              }}
              className="h-9 w-9 rounded-xl hover:bg-stone-100 text-stone-600 hover:text-stone-900 transition-all duration-200"
              title="Go Back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <Link href="/">
            <div className="flex items-center cursor-pointer">
              <img
                src={assets.logo}
                alt="Logo"
                className={`transition-all duration-300 ${
                  isScrolled ? "h-10 md:h-12" : "h-12 md:h-16"
                }`}
              />
            </div>
          </Link>
        </div>

        {/* Desktop Navigation - Centered */}
        <nav className="hidden md:flex items-center absolute left-1/2 -translate-x-1/2">
          <div
            className={`flex items-center gap-1 p-1.5 rounded-full transition-all duration-300 ${
              isScrolled
                ? "bg-stone-100"
                : "bg-white/80 backdrop-blur-sm shadow-lg shadow-stone-900/5"
            }`}
          >
            {navLinks.map((link) =>
              link.isRoute ? (
                <Link key={link.href} href={link.href}>
                  <span className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-[#2C5F2D] hover:bg-white rounded-full cursor-pointer transition-all duration-200">
                    {link.label}
                  </span>
                </Link>
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-[#2C5F2D] hover:bg-white rounded-full transition-all duration-200"
                >
                  {link.label}
                </a>
              )
            )}
          </div>
        </nav>

        {/* CTA Buttons */}
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <Link href="/dashboard">
              <Button
                size="sm"
                className="h-10 px-5 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-full shadow-lg shadow-[#2C5F2D]/20 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
              >
                Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/auth">
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden sm:flex h-10 px-5 text-stone-600 hover:text-[#2C5F2D] hover:bg-[#2C5F2D]/5 rounded-full transition-all duration-200"
                >
                  Sign In
                </Button>
              </Link>
              <Link href="/auth?mode=register">
                <Button
                  size="sm"
                  className="h-10 px-5 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-full shadow-lg shadow-[#2C5F2D]/20 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
                >
                  Get Started
                </Button>
              </Link>
            </>
          )}

          {/* Mobile Menu Button */}
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-10 w-10 rounded-full hover:bg-stone-100"
              >
                <MenuIcon className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-0">
              <div className="flex flex-col h-full">
                {/* Mobile Menu Header */}
                <div className="p-6 border-b">
                  <img src={assets.logo} alt="Logo" className="h-12 w-auto" />
                </div>

                {/* Mobile Menu Links */}
                <nav className="flex-1 p-4 space-y-2">
                  {navLinks.map((link) =>
                    link.isRoute ? (
                      <Link key={link.href} href={link.href}>
                        <div
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center px-4 py-3 text-base font-medium text-stone-700 hover:text-[#2C5F2D] hover:bg-[#2C5F2D]/5 rounded-xl cursor-pointer transition-all duration-200"
                        >
                          {link.label}
                        </div>
                      </Link>
                    ) : (
                      <a
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center px-4 py-3 text-base font-medium text-stone-700 hover:text-[#2C5F2D] hover:bg-[#2C5F2D]/5 rounded-xl transition-all duration-200"
                      >
                        {link.label}
                      </a>
                    )
                  )}
                </nav>

                {/* Mobile Menu Footer */}
                <div className="p-4 border-t space-y-3">
                  {user ? (
                    <Link href="/dashboard">
                      <Button
                        className="w-full h-12 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl"
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        Dashboard
                      </Button>
                    </Link>
                  ) : (
                    <>
                      <Link href="/auth">
                        <Button
                          variant="outline"
                          className="w-full h-12 rounded-xl border-stone-200"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Sign In
                        </Button>
                      </Link>
                      <Link href="/auth?mode=register">
                        <Button
                          className="w-full h-12 bg-gradient-to-r from-[#2C5F2D] to-[#3d7a3e] hover:from-[#234a24] hover:to-[#2C5F2D] text-white rounded-xl"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Get Started Free
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

// Connection & Sync status indicator pill
export function OfflineStatusPill() {
  const { toast } = useToast();
  const [offline, setOffline] = useState(checkOffline());
  const [queueCount, setQueueCount] = useState(() => getSyncQueue().length);
  const [simulated, setSimulated] = useState(() => getOfflineSimulation());
  const [syncing, setSyncing] = useState(false);
  const [syncLog, setSyncLog] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleStatusChange = () => {
      setOffline(checkOffline());
      setSimulated(getOfflineSimulation());
      setQueueCount(getSyncQueue().length);
    };

    window.addEventListener('online', handleStatusChange);
    window.addEventListener('offline', handleStatusChange);
    window.addEventListener('connection-status-change', handleStatusChange);
    window.addEventListener('sync-queue-change', handleStatusChange);

    return () => {
      window.removeEventListener('online', handleStatusChange);
      window.removeEventListener('offline', handleStatusChange);
      window.removeEventListener('connection-status-change', handleStatusChange);
      window.removeEventListener('sync-queue-change', handleStatusChange);
    };
  }, []);

  const handleSimulateToggle = (checked: boolean) => {
    setOfflineSimulation(checked);
    toast({
      title: checked ? "Offline Simulation Enabled" : "Offline Simulation Disabled",
      description: checked
        ? "The application is now behaving in fully offline mode."
        : "The application has reconnected to online services.",
    });
  };

  const handleSync = async () => {
    if (offline) {
      toast({
        title: "Cannot Sync Offline",
        description: "Please turn off offline simulation or connect to the internet first.",
        variant: "destructive",
      });
      return;
    }

    setSyncing(true);
    setSyncLog(["Initializing synchronization..."]);
    try {
      const result = await syncOfflineData((msg) => {
        setSyncLog(prev => [...prev, msg]);
      });
      
      if (result.failCount === 0 && result.successCount > 0) {
        toast({
          title: "Sync Successful!",
          description: `All ${result.successCount} changes successfully synchronized to the cloud.`,
        });
        setTimeout(() => setIsOpen(false), 2000); // Close dialog on success
      } else if (result.failCount > 0) {
        toast({
          title: "Sync Partial",
          description: `Successfully synced ${result.successCount} items. ${result.failCount} items failed to sync.`,
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Sync Failed",
        description: err.message || "An unexpected error occurred during sync.",
        variant: "destructive",
      });
    } finally {
      setSyncing(false);
      setQueueCount(getSyncQueue().length);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <button
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold shadow-md transition-all duration-300 hover:scale-105 cursor-pointer ${
            offline
              ? "bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60"
              : "bg-green-100 text-green-800 border border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900/60"
          }`}
        >
          {offline ? (
            <>
              <WifiOff className="h-3.5 w-3.5 animate-pulse" />
              <span>Offline Mode</span>
              {queueCount > 0 && (
                <span className="ml-1 bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100 px-1.5 py-0.25 rounded-full text-[10px]">
                  {queueCount} pending
                </span>
              )}
            </>
          ) : (
            <>
              <Wifi className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
              <span>Cloud Synced</span>
              {queueCount > 0 && (
                <span className="ml-1 bg-amber-200 text-amber-900 px-1.5 py-0.25 rounded-full text-[10px] animate-pulse">
                  {queueCount} unsynced
                </span>
              )}
            </>
          )}
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-md w-full sm:rounded-2xl shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Settings className="h-5 w-5 text-primary" />
            Connection & Sync Settings
          </DialogTitle>
          <DialogDescription>
            Manage offline capabilities and synchronize local data.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-5">
          {/* Status info */}
          <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/30">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Current Status</p>
              <h4 className={`text-lg font-bold ${offline ? "text-amber-500" : "text-green-600"}`}>
                {offline ? "Offline Mode" : "Online Mode"}
              </h4>
            </div>
            {offline ? (
              <WifiOff className="h-10 w-10 text-amber-500 bg-amber-100 dark:bg-amber-950/50 p-2 rounded-full" />
            ) : (
              <Wifi className="h-10 w-10 text-green-600 bg-green-100 dark:bg-green-950/50 p-2 rounded-full" />
            )}
          </div>

          {/* Simulate toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl border">
            <div className="space-y-0.5">
              <Label className="text-sm font-bold">Simulate Offline Mode</Label>
              <p className="text-xs text-muted-foreground">
                Force application to run offline for testing.
              </p>
            </div>
            <Switch checked={simulated} onCheckedChange={handleSimulateToggle} />
          </div>

          {/* Sync status & actions */}
          <div className="p-4 rounded-xl border space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <Label className="text-sm font-bold">Unsynced Local Actions</Label>
                <p className="text-xs text-muted-foreground">
                  {queueCount} actions cached locally waiting for sync.
                </p>
              </div>
              <span className="text-lg font-bold font-mono px-2 py-0.5 rounded bg-secondary">
                {queueCount}
              </span>
            </div>

            {queueCount > 0 && (
              <Button
                onClick={handleSync}
                disabled={offline || syncing}
                className="w-full flex items-center justify-center gap-2 mt-2"
              >
                {syncing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Syncing ({queueCount} remaining)...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    <span>Sync Now</span>
                  </>
                )}
              </Button>
            )}
            
            {offline && queueCount > 0 && (
              <p className="text-[10px] text-amber-600 text-center font-medium">
                ⚠️ Connect online (disable simulation) to synchronize changes.
              </p>
            )}

            {syncLog.length > 0 && (
              <div className="mt-3 p-3 bg-stone-900 rounded-lg text-left overflow-y-auto max-h-32 text-xs font-mono text-emerald-400 space-y-1">
                {syncLog.map((log, idx) => (
                  <div key={idx} className="truncate">{log}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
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
  const [location, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
      <Sidebar />

      <main className="lg:ml-64 xl:ml-72 pt-20 lg:pt-0 min-h-screen">
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          <header className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              {location !== "/dashboard" && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (window.history.length > 1) {
                      window.history.back();
                    } else {
                      setLocation("/dashboard");
                    }
                  }}
                  className="h-9 w-9 rounded-xl hover:bg-secondary/80 text-muted-foreground hover:text-foreground shrink-0"
                  title="Go Back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              )}
              <div>
                <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">
                  {title}
                </h1>
                {description && (
                  <p className="text-sm md:text-base text-muted-foreground mt-1">
                    {description}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-center">
              <OfflineStatusPill />
            </div>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
