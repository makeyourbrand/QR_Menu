import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wifi, WifiOff, CloudLightning, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function DashboardSignInPage() {
  const { isLocalMode } = useAuth();
  const [isOnline, setIsOnline] = useState(() => typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleSignInViaBrowser = () => {
    const isDev = import.meta.env.DEV;
    const websiteUrl = import.meta.env.VITE_WEBSITE_URL || (isDev ? "http://localhost:5000" : window.location.origin);
    const authUrl = `${websiteUrl}/auth?source=desktop`;
    
    // In Electron, this will open the system browser because of setWindowOpenHandler
    window.open(authUrl, "_blank");
  };

  return (
    <DashboardLayout
      title="Connect to Cloud Database"
      description="Connect your local restaurant data to the cloud."
    >
      <div className="max-w-2xl mx-auto mt-8">
        <Card className="border-2 border-dashed border-border dark:border-stone-800 bg-white/50 dark:bg-stone-900/30 backdrop-blur-sm shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <CloudLightning className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold">Connect Your Restaurant</CardTitle>
            <CardDescription>
              Back up your menus, categories, and orders to the cloud database.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="p-4 rounded-xl border flex items-start gap-3 bg-muted/30">
              {isOnline ? (
                <>
                  <Wifi className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                  <div>
                    <h4 className="text-sm font-semibold text-foreground dark:text-stone-200">Internet Connection Detected</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      You are online and ready to connect. Clicking sign-in will launch your system browser.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <WifiOff className="h-5 w-5 text-amber-600 mt-0.5 shrink-0 animate-pulse" />
                  <div>
                    <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-500">No Internet Connection</h4>
                    <p className="text-xs text-amber-600/90 dark:text-amber-500/90 mt-0.5 font-medium">
                      Please connect to the internet to sign in and upload your local data.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-4">
              <p className="text-sm text-muted-foreground dark:text-stone-400 text-center">
                When you connect, all categories, products, and orders created in offline mode will automatically be uploaded and merged into your cloud account.
              </p>

              <Button
                onClick={handleSignInViaBrowser}
                disabled={!isOnline}
                className="w-full h-12 bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl font-medium shadow-md flex items-center justify-center gap-2 transition-all duration-300"
              >
                <span>Sign In via Browser</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
