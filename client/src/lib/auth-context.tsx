import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase, type Restaurant } from "./supabase";
import { queryClient } from "./queryClient";
import type { User, Session } from "@supabase/supabase-js";
import {
  getLocalRestaurant,
  saveLocalRestaurant,
  saveLocalCategories,
  saveLocalProducts,
  saveLocalOrders,
  initLocalImageMap,
} from "./offline-db";

const mockUser = {
  id: "local-user-id",
  email: "offline@local.com",
  user_metadata: { full_name: "Local Owner" },
  app_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
} as any;

const mockSession = {
  access_token: "local-session-token",
  token_type: "bearer",
  expires_in: 3600,
  refresh_token: "local-refresh-token",
  user: mockUser,
} as any;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isLocalMode: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  enterLocalMode: (restaurantName?: string) => void;
  exitLocalMode: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isLocalMode, setIsLocalMode] = useState(
    () => localStorage.getItem("is_local_mode") === "true"
  );
  
  // Track current user ID to prevent unnecessary re-renders
  // when Supabase fires INITIAL_SESSION on tab focus
  const currentUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const syncUserAndProfile = async (currentSession: Session | null) => {
      // Local mode on top of a real signed-in account, with the saved copy being that
      // account's own cloud restaurant: that is a stale leftover, not a local-only cafe.
      // Use the real account so plan changes and new orders show up.
      if (localStorage.getItem("is_local_mode") === "true" && currentSession?.user) {
        const cached = getLocalRestaurant() as any;
        const demo = (() => {
          try {
            return sessionStorage.getItem("mab_ultra_demo") === "1";
          } catch {
            return false;
          }
        })();
        if (!demo && cached && cached.id !== "local-restaurant-id" && cached.owner_id === currentSession.user.id) {
          localStorage.removeItem("is_local_mode");
          setIsLocalMode(false);
        }
      }

      // If we are in local mode, ignore the Supabase session and use local mock
      if (localStorage.getItem("is_local_mode") === "true") {
        setSession(mockSession);
        setUser(mockUser);
        setIsAdmin(false);
        setLoading(false);
        initLocalImageMap(); // Initialize local image URLs
        return;
      }

      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      
      const userId = currentSession?.user?.id ?? null;
      currentUserIdRef.current = userId;

      if (userId && currentSession?.user) {
        localStorage.setItem("offline_user", JSON.stringify(currentSession.user));
        try {
          const { data, error } = await (supabase as any)
            .from("profiles")
            .select("is_admin")
            .eq("id", userId)
            .single();
          setIsAdmin(data?.is_admin ?? false);
        } catch {
          setIsAdmin(false);
        }
      } else {
        localStorage.removeItem("offline_user");
        setIsAdmin(false);
      }
      setLoading(false);
    };

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      syncUserAndProfile(session);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Ignore session changes if we are currently in local mode
      if (localStorage.getItem("is_local_mode") === "true") {
        return;
      }

      const newUserId = session?.user?.id ?? null;
      
      if (newUserId !== currentUserIdRef.current || event === "SIGNED_OUT") {
        setLoading(true);
        syncUserAndProfile(session);
        
        if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
          queryClient.clear();
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (isLocalMode) {
      exitLocalMode();
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const enterLocalMode = (name: string = "Offline Restaurant") => {
    localStorage.setItem("is_local_mode", "true");
    setIsLocalMode(true);
    setUser(mockUser);
    setSession(mockSession);
    setIsAdmin(false);

    // Ensure we have a local restaurant profile
    let currentRest = getLocalRestaurant();
    if (!currentRest) {
      const newRest = {
        id: "local-restaurant-id",
        owner_id: "local-user-id",
        name: name,
        logo_url: "",
        cover_image_url: "",
        banner_url: "",
        plan_type: "standard", // Unlocks growth plan features locally
        plan_start_date: new Date().toISOString(),
        plan_end_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        instagram_url: "",
        facebook_url: "",
        created_at: new Date().toISOString(),
      } as Restaurant;
      saveLocalRestaurant(newRest);
      saveLocalCategories([]);
      saveLocalProducts([]);
      saveLocalOrders([]);
    }
    
    // Initialize standard image mapping
    initLocalImageMap();
    queryClient.clear();
  };

  const exitLocalMode = () => {
    localStorage.removeItem("is_local_mode");
    setIsLocalMode(false);
    setUser(null);
    setSession(null);
    setIsAdmin(false);

    // Clear offline cache
    localStorage.removeItem("offline_restaurant");
    localStorage.removeItem("offline_categories");
    localStorage.removeItem("offline_products");
    localStorage.removeItem("offline_orders");
    localStorage.removeItem("offline_sync_queue");
    
    queryClient.clear();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin,
        isLocalMode,
        signUp,
        signIn,
        signOut,
        enterLocalMode,
        exitLocalMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

