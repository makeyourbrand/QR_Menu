import { queryClient as appQueryClient } from "@/lib/queryClient";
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
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  RefreshCw,
  Settings,
  Cloud,
  ArrowLeft,
  Bot,
  ChefHat,
  Boxes,
  Users,
  UserCog,
  Store,
  MessageCircle,
  ImageIcon,
  Crown,
  PhoneCall,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/lib/api";
import { listAlerts, roleOf, setActiveOutletId, subscribeAlerts, subscribeOrderEvents, subscribeRestaurantRow, orderSoundOn, playChime, ROLE_LABEL, type MyRole } from "@/lib/ultra";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrandLogo } from "@/components/brand";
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
import { hasOrdering } from "@/lib/plans";

/** Turns the in-app order chime on or off (the pop-ups always show). */
export function SoundToggle() {
  const [on, setOn] = useState(orderSoundOn);
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-9 w-9"
      aria-label={on ? "Mute order sound" : "Turn on order sound"}
      title={on ? "Order sound on" : "Order sound off"}
      onClick={() => {
        const v = !on;
        setOn(v);
        try { localStorage.setItem("mab_order_sound", v ? "on" : "off"); } catch {}
        if (v) playChime();
      }}
    >
      {on ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
    </Button>
  );
}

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
      className="h-9 w-9 rounded-md text-muted-foreground hover:text-foreground"
      title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" />
      ) : (
        <Moon className="h-4 w-4" />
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
  const role: MyRole = roleOf(restaurant);
  const isOwner = role === "owner";
  const queryClient = useQueryClient();
  const isUltraOutlet =
    restaurant?.plan_type === "pro" && (!restaurant?.plan_end_date || new Date(restaurant.plan_end_date).getTime() > Date.now());

  // Low-stock alerts (Ultra Pro): unread count in the menu + a pop-up when one arrives.
  const { data: alerts = [] } = useQuery({
    queryKey: ["alerts", restaurant?.id],
    queryFn: () => listAlerts(restaurant!.id, 30),
    enabled: !!restaurant?.id && isUltraOutlet && !isLocalMode,
    refetchInterval: 120_000,
    retry: false,
  });
  const unreadAlerts = alerts.filter((a) => !a.read_at).length;
  useEffect(() => {
    if (!restaurant?.id || !isUltraOutlet || isLocalMode) return;
    return subscribeAlerts(restaurant.id, (a) => {
      queryClient.invalidateQueries({ queryKey: ["alerts", restaurant.id] });
      toast({ title: a.title, description: a.body ?? undefined });
    });
  }, [restaurant?.id, isUltraOutlet, isLocalMode]);

  // Plan changed by the admin (or a payment): reload it at once, so an upgrade shows
  // without signing out. Also re-check whenever the app comes back to the screen.
  useEffect(() => {
    if (!restaurant?.id || isLocalMode) return;
    const refresh = () => queryClient.invalidateQueries({ queryKey: ["restaurants"] });
    const unsub = subscribeRestaurantRow(restaurant.id, refresh);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    const t = window.setInterval(refresh, 5 * 60_000);
    return () => {
      unsub();
      document.removeEventListener("visibilitychange", onVis);
      window.clearInterval(t);
    };
  }, [restaurant?.id, isLocalMode]);

  // New orders and online payments: a pop-up (and a chime) wherever the owner or staff is in the app.
  useEffect(() => {
    if (!restaurant?.id || isLocalMode || role === "kitchen") return;
    return subscribeOrderEvents(restaurant.id, (e) => {
      const o = e.order;
      const where = o.order_type === "takeaway" || !o.table_number ? "Takeaway" : `Table ${o.table_number}`;
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      if (e.type === "new") {
        toast({ title: `🛎️ New order #${o.order_token}`, description: `${where} · ₹${Math.round(Number(o.total_amount))}` });
      } else {
        toast({ title: `💳 Paid online · #${o.order_token}`, description: `₹${Math.round(Number(o.paid_amount ?? o.total_amount))} · ${where}` });
      }
      if (orderSoundOn()) playChime();
    });
  }, [restaurant?.id, isLocalMode, role]);

  const switchOutlet = (id: string) => {
    setActiveOutletId(id);
    queryClient.invalidateQueries();
    setLocation("/dashboard");
  };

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
  const isStandardOrHigher = hasOrdering(restaurant?.plan_type);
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

  const ultraLocked = !isUltraOutlet && !isAdmin;
  const allNavItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Overview", roles: ["owner", "manager"] },
    ...(isAdmin ? [{ href: "/dashboard/admin", icon: Lock, label: "Admin Panel" }] : []),
    ...(isAdmin ? [{ href: "/dashboard/admin/leads", icon: PhoneCall, label: "Sales Leads" }] : []),
    ...(isAdmin ? [{ href: "/dashboard/admin/photos", icon: ImageIcon, label: "Photo Library" }] : []),
    ...(isLocalMode ? [{ href: "/dashboard/signin", icon: Cloud, label: "Connect Cloud / Sign In" }] : []),
    { href: "/dashboard/menu", icon: Menu, label: "Menu Management", locked: !isActive && !isAdmin, roles: ["owner", "manager"] },
    { href: "/dashboard/orders", icon: ShoppingCart, label: "Orders", locked: !isStandardOrHigher && !isAdmin, roles: ["owner", "manager", "cashier"] },
    // Ultra Pro pages: only Ultra Pro outlets (and admins) see them. Everyone else gets one "Unlock Ultra Pro".
    ...(ultraLocked
      ? []
      : [
          { href: "/dashboard/kitchen", icon: ChefHat, label: "Kitchen Screen", roles: ["owner", "manager", "kitchen", "cashier"] },
          { href: "/dashboard/inventory", icon: Boxes, label: "Inventory", badge: unreadAlerts, roles: ["owner", "manager", "kitchen"] },
          { href: "/dashboard/guests", icon: Users, label: "Guests & Offers", roles: ["owner", "manager"] },
        ]),
    { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics", locked: !isStandardOrHigher && !isAdmin, roles: ["owner", "manager"] },
    { href: "/dashboard/themes", icon: Palette, label: "Themes", locked: !isStandardOrHigher && !isAdmin },
    ...(ultraLocked ? [] : [{ href: "/dashboard/ai", icon: Bot, label: "AI Assistant" }]),
    { href: "/dashboard/qr", icon: QrCode, label: "QR Codes", locked: !isActive && !isAdmin, roles: ["owner", "manager"] },
    ...(ultraLocked
      ? []
      : [
          { href: "/dashboard/staff", icon: UserCog, label: "Staff" },
          { href: "/dashboard/outlets", icon: Store, label: "Outlets" },
          { href: "/dashboard/whatsapp", icon: MessageCircle, label: "Owner WhatsApp" },
        ]),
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
  ] as Array<{ href: string; icon: any; label: string; locked?: boolean; ultra?: boolean; badge?: number; showAlert?: boolean; hidden?: boolean; roles?: MyRole[] }>;
  // Staff see only what their role needs; owners see everything (no roles list = owner only).
  const navItems = allNavItems.filter((item) => isOwner || isAdmin || (item.roles ?? []).includes(role));

  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <>
      <div className="h-16 px-5 flex items-center border-b border-sidebar-border">
        <Link href="/dashboard">
          <span onClick={onNavigate} className="cursor-pointer text-foreground">
            <BrandLogo markClassName="h-7 w-7" />
          </span>
        </Link>
      </div>

      {restaurant?.name && (
        <div className="px-5 pt-5 pb-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {restaurants.length > 1 ? "Outlet" : "Restaurant"}
            {!isOwner && <span className="normal-case tracking-normal"> · {ROLE_LABEL[role]}</span>}
          </p>
          {restaurants.length > 1 ? (
            <Select value={restaurant.id} onValueChange={(id) => { onNavigate?.(); switchOutlet(id); }}>
              <SelectTrigger className="mt-1.5 h-9 text-sm font-semibold" aria-label="Switch outlet">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {restaurants.map((r: any) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                    {roleOf(r) !== "owner" ? ` · ${ROLE_LABEL[roleOf(r)]}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="mt-1 text-sm font-semibold text-foreground truncate">{restaurant.name}</p>
          )}
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.filter((item: any) => !item.hidden).map((item) => {
          const active = isActiveRoute(item.href) && !item.locked;
          return (
            <Link key={item.href} href={item.locked ? "/dashboard/subscription" : item.href}>
              <div
                onClick={onNavigate}
                className={`group flex items-center gap-3 h-10 lg:h-9 px-3 text-sm rounded-md cursor-pointer transition-colors duration-150 ${
                  active
                    ? "bg-card text-foreground font-medium shadow-xs ring-1 ring-sidebar-border"
                    : item.locked
                    ? "text-muted-foreground/80 hover:bg-sidebar-accent hover:text-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
                }`}
              >
                <item.icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">{item.label}</span>

                {item.locked && (item.ultra ? (
                  <Crown className="h-3.5 w-3.5 ml-auto text-amber-500/80" aria-label="Ultra Pro" />
                ) : (
                  <Lock className="h-3.5 w-3.5 ml-auto text-muted-foreground/70" aria-label="Locked" />
                ))}
                {!item.locked && !!item.badge && (
                  <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[11px] font-semibold grid place-items-center" aria-label={`${item.badge} unread alerts`}>
                    {item.badge}
                  </span>
                )}
                {item.showAlert && !item.locked && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-warning" aria-label="Needs attention" />
                )}
              </div>
            </Link>
          );
        })}

        {/* Not on Ultra Pro: one way in, straight to the payment page */}
        {ultraLocked && isOwner && (
          <Link href="/dashboard/subscription?plan=ultra">
            <div
              onClick={onNavigate}
              className="mt-3 flex items-center gap-3 h-11 px-3 text-sm font-semibold rounded-md cursor-pointer bg-gradient-to-r from-amber-500/15 to-orange-500/10 text-amber-800 dark:text-amber-300 ring-1 ring-amber-300/60 hover:from-amber-500/25 hover:to-orange-500/15 transition-colors"
            >
              <Crown className="h-4 w-4 shrink-0 text-amber-600" />
              <span className="truncate">Unlock Ultra Pro</span>
            </div>
          </Link>
        )}
      </nav>

      {/* Subscription Status Card */}
      {!isAdmin && isOwner && (
        <div className="px-3 pb-3">
          <Link href="/dashboard/subscription">
            <div
              onClick={onNavigate}
              className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                isActive
                  ? "bg-card border-sidebar-border hover:border-primary/30"
                  : "bg-warning/[0.07] border-warning/25 hover:border-warning/40"
              }`}
            >
              {isActive ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <p className="text-xs font-medium text-muted-foreground">
                      {restaurant?.plan_type === "pro" ? "Ultra Pro plan" : restaurant?.plan_type === "scale" ? "Scale plan" : isStandardOrHigher ? "Growth plan" : "Starter plan"}
                    </p>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {daysRemaining} days left
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-3.5 w-3.5 text-warning" />
                    <p className="text-xs font-medium text-warning">
                      {restaurant?.plan_type ? "Plan Expired" : "No Active Plan"}
                    </p>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    Subscribe now →
                  </p>
                </>
              )}
            </div>
          </Link>
        </div>
      )}

      <div className="px-3 py-3 border-t border-sidebar-border flex items-center gap-1">
        <Button
          variant="ghost"
          className="flex-1 justify-start gap-2 h-9 px-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={() => {
            onNavigate?.();
            handleSignOut();
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
        <SoundToggle />
        <ThemeToggle />
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-background/85 backdrop-blur-md border-b h-14 flex items-center justify-between px-4">
        <Link href="/dashboard">
          <span className="cursor-pointer text-foreground">
            <BrandLogo markClassName="h-7 w-7" />
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <OfflineStatusPill />
          <SoundToggle />
          <ThemeToggle />
          <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Open navigation">
                <MenuIcon className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-sidebar">
              <div className="h-full flex flex-col">
                <SidebarContent onNavigate={() => setIsMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-screen w-64 border-r border-sidebar-border bg-sidebar flex-col fixed left-0 top-0 z-30">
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

  const linkClass = (href: string) =>
    `px-3 py-2 text-sm rounded-md transition-colors duration-150 cursor-pointer ${
      location === href
        ? "text-foreground font-medium"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <header
      className={`fixed top-0 w-full z-50 h-16 transition-[background-color,border-color] duration-200 border-b ${
        isScrolled || isMobileMenuOpen
          ? "bg-background/85 backdrop-blur-md border-border"
          : "bg-background/0 border-transparent"
      }`}
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8 h-full flex items-center justify-between gap-4">
        {/* Logo and Back Button */}
        <div className="flex items-center gap-1">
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
              className="h-9 w-9 -ml-2 text-muted-foreground hover:text-foreground"
              title="Go Back"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <Link href="/">
            <span className="flex items-center cursor-pointer text-foreground" aria-label="Make a Brand home">
              <BrandLogo />
            </span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
          {navLinks.map((link) =>
            link.isRoute ? (
              <Link key={link.href} href={link.href}>
                <span className={linkClass(link.href)}>{link.label}</span>
              </Link>
            ) : (
              <a key={link.href} href={link.href} className={linkClass(link.href)}>
                {link.label}
              </a>
            )
          )}
        </nav>

        {/* CTA Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          {user ? (
            <Link href="/dashboard">
              <Button size="sm" className="h-9 px-4 rounded-md text-sm">
                Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/auth">
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden sm:inline-flex h-9 px-3 text-sm text-muted-foreground hover:text-foreground"
                >
                  Sign In
                </Button>
              </Link>
              <Link href="/auth?mode=register">
                <Button size="sm" className="h-9 px-4 rounded-md text-sm">
                  Start free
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
                className="md:hidden h-9 w-9 -mr-2"
                aria-label="Open menu"
              >
                <MenuIcon className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-sm p-0 bg-background">
              <div className="flex flex-col h-full">
                {/* Mobile Menu Header */}
                <div className="h-16 px-5 flex items-center border-b">
                  <BrandLogo />
                </div>

                {/* Mobile Menu Links */}
                <nav className="flex-1 p-3">
                  {navLinks.map((link) =>
                    link.isRoute ? (
                      <Link key={link.href} href={link.href}>
                        <div
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center h-12 px-3 text-base font-medium text-foreground hover:bg-accent rounded-md cursor-pointer transition-colors"
                        >
                          {link.label}
                        </div>
                      </Link>
                    ) : (
                      <a
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center h-12 px-3 text-base font-medium text-foreground hover:bg-accent rounded-md transition-colors"
                      >
                        {link.label}
                      </a>
                    )
                  )}
                  <div className="flex items-center justify-between h-12 px-3 mt-2 border-t pt-2 text-sm text-muted-foreground">
                    <span>Appearance</span>
                    <ThemeToggle />
                  </div>
                </nav>

                {/* Mobile Menu Footer */}
                <div className="p-4 border-t space-y-2.5">
                  {user ? (
                    <Link href="/dashboard">
                      <Button
                        className="w-full h-12 text-base"
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        Dashboard
                      </Button>
                    </Link>
                  ) : (
                    <>
                      <Link href="/auth?mode=register">
                        <Button
                          className="w-full h-12 text-base"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Start free
                        </Button>
                      </Link>
                      <Link href="/auth">
                        <Button
                          variant="outline"
                          className="w-full h-12 text-base mt-2.5"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Sign In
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
    // Back online: reload plan, menu and orders from the server instead of the saved copy.
    if (!checked) appQueryClient.invalidateQueries();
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
          className={`flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-full border text-xs font-medium transition-colors cursor-pointer bg-card hover:bg-accent ${
            offline ? "border-warning/30 text-foreground" : "border-border text-muted-foreground"
          }`}
          title={offline ? "Offline Mode" : "Cloud Synced"}
        >
          {offline ? (
            <>
              <WifiOff className="h-3.5 w-3.5 text-warning" />
              <span className="hidden sm:inline">Offline Mode</span>
              {queueCount > 0 && (
                <span className="ml-0.5 bg-warning/15 text-warning px-1.5 rounded-full text-[10px] font-semibold">
                  {queueCount} pending
                </span>
              )}
            </>
          ) : (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              <span className="hidden sm:inline">Cloud Synced</span>
              <Wifi className="h-3.5 w-3.5 sm:hidden" />
              {queueCount > 0 && (
                <span className="ml-0.5 bg-warning/15 text-warning px-1.5 rounded-full text-[10px] font-semibold">
                  {queueCount} unsynced
                </span>
              )}
            </>
          )}
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-md w-full sm:rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <Settings className="h-4 w-4 text-primary" />
            Connection & Sync Settings
          </DialogTitle>
          <DialogDescription>
            Manage offline capabilities and synchronize local data.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-5">
          {/* Status info */}
          <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/40">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Current Status</p>
              <h4 className={`text-base font-semibold ${offline ? "text-warning" : "text-success"}`}>
                {offline ? "Offline Mode" : "Online Mode"}
              </h4>
            </div>
            {offline ? (
              <WifiOff className="h-9 w-9 text-warning bg-warning/10 p-2 rounded-full" />
            ) : (
              <Wifi className="h-9 w-9 text-success bg-success/10 p-2 rounded-full" />
            )}
          </div>

          {/* Simulate toggle */}
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold">Simulate Offline Mode</Label>
              <p className="text-xs text-muted-foreground">
                Force the app to run offline for testing. Turns itself off when you reload.
              </p>
            </div>
            <Switch checked={simulated} onCheckedChange={handleSimulateToggle} />
          </div>

          {/* Sync status & actions */}
          <div className="p-4 rounded-lg border space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <Label className="text-sm font-semibold">Unsynced Local Actions</Label>
                <p className="text-xs text-muted-foreground">
                  {queueCount} actions cached locally waiting for sync.
                </p>
              </div>
              <span className="text-base font-semibold tabular-nums px-2 py-0.5 rounded-md bg-secondary">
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
              <p className="text-xs text-warning text-center font-medium">
                Connect online (disable simulation) to synchronize changes.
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
    <div className="min-h-screen bg-background">
      <Sidebar />

      <main className="lg:ml-64 pt-14 lg:pt-0 min-h-screen">
        <div className="px-4 py-6 sm:px-6 md:px-8 lg:px-10 lg:py-10 max-w-6xl mx-auto">
          <header className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-2 min-w-0">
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
                  className="h-9 w-9 -ml-2 mt-0.5 text-muted-foreground hover:text-foreground shrink-0"
                  title="Go Back"
                  aria-label="Go back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <div className="min-w-0">
                <h1 className="text-2xl md:text-[28px] font-heading font-semibold tracking-tight text-foreground leading-tight">
                  {title}
                </h1>
                {description && (
                  <p className="text-sm md:text-[15px] text-muted-foreground mt-1.5 max-w-2xl">
                    {description}
                  </p>
                )}
              </div>
            </div>
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <OfflineStatusPill />
            </div>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
