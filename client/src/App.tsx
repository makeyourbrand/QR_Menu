import { Switch, Route, Redirect, Router, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import NotFound from "@/pages/not-found";
import ComingSoon from "@/pages/coming-soon";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

import LandingPage from "@/pages/landing";
import AuthPage from "@/pages/auth";
import Dashboard from "@/pages/dashboard";
import ProfilePage from "@/pages/profile";
import MenuManagement from "@/pages/menu-management";
import QRCodePage from "@/pages/qr-code";
import SubscriptionPage from "@/pages/subscription";
import OrdersPage from "@/pages/orders";
import ThemesPage from "@/pages/themes";
import AnalyticsPage from "@/pages/analytics";
import AiAssistantPage from "@/pages/ai-assistant";
import PublicMenu from "@/pages/public-menu";
import DemoMenu from "@demo/DemoMenu";
import DemoQRPage from "@demo/DemoQRPage";
import QRRedirectPage from "@demo/qr-redirect";
import PricingPage from "@/pages/pricing";
import RefundPage from "@/pages/refund";
import TermsPage from "@/pages/terms";
import PrivacyPage from "@/pages/privacy";
import FeaturesPage from "./pages/features";
import AboutPage from "@/pages/about";
import ContactPage from "@/pages/contact";
import DownloadPage from "@/pages/download";
import KitchenPage from "@/pages/kitchen";
import InventoryPage from "@/pages/inventory";
import GuestsPage from "@/pages/guests";
import StaffPage from "@/pages/staff";
import OutletsPage from "@/pages/outlets";
import OwnerWhatsappPage from "@/pages/owner-whatsapp";
import AdminPhotosPage from "@/pages/admin-photos";
import AdminLeadsPage from "@/pages/admin-leads";
import AdminRouteGuard from "@/components/admin-route-guard";
import AdminPage from "@/pages/admin";
import AuthCallbackPage from "@/pages/auth-callback";
import DashboardSignInPage from "@/pages/dashboard-signin";

// Protected route wrapper
function ProtectedRoute({
  component: Component,
}: {
  component: React.ComponentType;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  return <Component />;
}

function RouterContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();

  // Owner dashboard keeps the original slate/indigo theme; the public site uses the brand theme.
  useEffect(() => {
    const classic = location === "/dashboard" || location.startsWith("/dashboard/");
    document.documentElement.classList.toggle("theme-classic", classic);
  }, [location]);

  useEffect(() => {
    if (localStorage.getItem("should_sync_after_signin") === "true" && user) {
      localStorage.removeItem("should_sync_after_signin");
      
      const triggerSync = async () => {
        try {
          toast({
            title: "Syncing Local Data",
            description: "Uploading offline categories, menus, and orders to your account...",
          });
          const { syncOfflineData } = await import("@/lib/offline-db");
          const result = await syncOfflineData();
          if (result.successCount > 0) {
            toast({
              title: "Sync Complete!",
              description: `Successfully uploaded ${result.successCount} local items to your cloud account.`,
            });
          }
        } catch (err: any) {
          toast({
            title: "Sync Failed",
            description: err.message || "Failed to upload local data automatically. You can try syncing manually from the status pill.",
            variant: "destructive",
          });
        }
      };
      triggerSync();
    }
  }, [user, toast]);

  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
      <Route path="/auth-callback" component={AuthCallbackPage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/features" component={FeaturesPage} />
      <Route path="/refund" component={RefundPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/privacy" component={PrivacyPage} />

      {/* Demo & QR Routes */}
      <Route path="/qr" component={QRRedirectPage} />
      <Route path="/demo/qr" component={DemoQRPage} />
      <Route path="/demo" component={DemoMenu} />
      <Route path="/about" component={AboutPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/download" component={DownloadPage} />
      <Route path="/blog" component={ComingSoon} />

      {/* Protected Dashboard Routes */}
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/dashboard/admin">
        <AdminRouteGuard component={AdminPage} />
      </Route>
      <Route path="/dashboard/menu">
        <ProtectedRoute component={MenuManagement} />
      </Route>
      <Route path="/dashboard/orders">
        <ProtectedRoute component={OrdersPage} />
      </Route>
      <Route path="/dashboard/themes">
        <ProtectedRoute component={ThemesPage} />
      </Route>
      <Route path="/dashboard/analytics">
        <ProtectedRoute component={AnalyticsPage} />
      </Route>
      <Route path="/dashboard/ai">
        <ProtectedRoute component={AiAssistantPage} />
      </Route>
      <Route path="/dashboard/qr">
        <ProtectedRoute component={QRCodePage} />
      </Route>
      <Route path="/dashboard/profile">
        <ProtectedRoute component={ProfilePage} />
      </Route>
      <Route path="/dashboard/subscription">
        <ProtectedRoute component={SubscriptionPage} />
      </Route>
      <Route path="/dashboard/kitchen">
        <ProtectedRoute component={KitchenPage} />
      </Route>
      <Route path="/dashboard/inventory">
        <ProtectedRoute component={InventoryPage} />
      </Route>
      <Route path="/dashboard/guests">
        <ProtectedRoute component={GuestsPage} />
      </Route>
      <Route path="/dashboard/staff">
        <ProtectedRoute component={StaffPage} />
      </Route>
      <Route path="/dashboard/outlets">
        <ProtectedRoute component={OutletsPage} />
      </Route>
      <Route path="/dashboard/whatsapp">
        <ProtectedRoute component={OwnerWhatsappPage} />
      </Route>
      <Route path="/dashboard/admin/leads">
        <AdminRouteGuard component={AdminLeadsPage} />
      </Route>
      <Route path="/dashboard/admin/photos">
        <AdminRouteGuard component={AdminPhotosPage} />
      </Route>
      <Route path="/dashboard/signin">
        <ProtectedRoute component={DashboardSignInPage} />
      </Route>

      {/* Public Menu Route */}
      <Route path="/menu/:restaurantId" component={PublicMenu} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const isElectron = typeof window !== 'undefined' && window.navigator.userAgent.toLowerCase().includes('electron');

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router hook={isElectron ? useHashLocation : undefined}>
            <RouterContent />
          </Router>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
