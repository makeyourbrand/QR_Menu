import { Switch, Route, Redirect, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import NotFound from "@/pages/not-found";
import ComingSoon from "@/pages/coming-soon";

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
import AdminRouteGuard from "@/components/admin-route-guard";
import AdminPage from "@/pages/admin";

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
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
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
      <Route path="/dashboard/qr">
        <ProtectedRoute component={QRCodePage} />
      </Route>
      <Route path="/dashboard/profile">
        <ProtectedRoute component={ProfilePage} />
      </Route>
      <Route path="/dashboard/subscription">
        <ProtectedRoute component={SubscriptionPage} />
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
