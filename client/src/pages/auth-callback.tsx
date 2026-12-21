import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function AuthCallbackPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [status, setStatus] = useState("Connecting to database...");

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const hash = window.location.hash;
        // Wouter uses hash routing, so the hash will contain the pathname and search/query params
        // e.g., #/auth-callback?access_token=...&refresh_token=...
        const searchIndex = hash.indexOf("?");
        if (searchIndex === -1) {
          throw new Error("No token parameters found in the callback URL.");
        }
        
        const searchParams = new URLSearchParams(hash.substring(searchIndex));
        const accessToken = searchParams.get("access_token");
        const refreshToken = searchParams.get("refresh_token");
        
        if (!accessToken || !refreshToken) {
          throw new Error("Required credentials (tokens) are missing in the callback URL.");
        }

        setStatus("Setting up session...");
        
        // Connect and sign in the Supabase client using the tokens
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) throw error;
        if (!data.session) throw new Error("Could not restore authenticated session.");

        // If transitioning from local/offline mode, we want to reload so all states sync online
        if (localStorage.getItem("is_local_mode") === "true") {
          setStatus("Exiting local mode and preparing database sync...");
          localStorage.removeItem("is_local_mode");
          localStorage.setItem("should_sync_after_signin", "true");
          
          // Reloading the page clears all local caches (react-query status, etc.)
          // and re-initializes AuthProvider in online mode with the set session.
          window.location.href = `${window.location.origin}/#/dashboard`;
          window.location.reload();
          return;
        }

        toast({
          title: "Session restored",
          description: "Successfully authenticated with the cloud database.",
        });
        
        setLocation("/dashboard");
      } catch (err: any) {
        console.error("Auth callback error:", err);
        toast({
          title: "Authentication Failed",
          description: err.message || "Failed to authenticate with database.",
          variant: "destructive",
        });
        setLocation("/auth");
      }
    };

    handleCallback();
  }, [setLocation, toast]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/50 dark:bg-stone-950 p-4">
      <div className="flex flex-col items-center space-y-4 max-w-sm text-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <h2 className="text-xl font-bold text-foreground dark:text-stone-200">Connecting Account</h2>
        <p className="text-sm text-muted-foreground dark:text-stone-400">{status}</p>
      </div>
    </div>
  );
}
