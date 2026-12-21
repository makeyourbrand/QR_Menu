import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { assets } from "@/assets/assets";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { isOffline } from "@/lib/offline-db";
import { startFreeTrial } from "@/lib/api";
import {
  QrCode,
  Smartphone,
  Edit3,
  Check,
  ArrowRight,
  Sparkles,
  Shield,
  Zap,
  ChefHat,
  Coffee,
  UtensilsCrossed,
  Star,
  ArrowLeft,
  Eye,
  EyeOff,
  WifiOff,
} from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const [isRegister, setIsRegister] = useState(
    searchParams.get("mode") === "register"
  );
  const { toast } = useToast();
  const [isDesktopSessionSuccess, setIsDesktopSessionSuccess] = useState(false);
  const isElectron = typeof window !== 'undefined' && window.navigator.userAgent.toLowerCase().includes('electron');

  // Sign in form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign up form state
  const [ownerName, setOwnerName] = useState("");
  const [restaurantName, setRestaurantName] = useState(
    searchParams.get("restaurant") || ""
  );
  const [confirmPassword, setConfirmPassword] = useState("");

  // OTP verification state
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpEmail, setOtpEmail] = useState("");

  const [loading, setLoading] = useState(false);

  // Password visibility state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Check if user is already logged in
  const { enterLocalMode } = useAuth();
  const [offline, setOffline] = useState(isOffline());

  useEffect(() => {
    const checkUser = async () => {
      const isDesktop = searchParams.get("source") === "desktop";
      const {
        data: { session },
      } = await supabase.auth.getSession();
      
      if (session && isDesktop) {
        setIsDesktopSessionSuccess(true);
        return;
      }
      
      // If we are already in local mode, go to dashboard
      if (localStorage.getItem("is_local_mode") === "true") {
        setLocation("/dashboard");
        return;
      }
      if (session) {
        setLocation("/dashboard");
      }
    };
    checkUser();
  }, []);

  useEffect(() => {
    const handleConnectionChange = () => {
      setOffline(isOffline());
    };
    window.addEventListener("online", handleConnectionChange);
    window.addEventListener("offline", handleConnectionChange);
    window.addEventListener("connection-status-change", handleConnectionChange);
    return () => {
      window.removeEventListener("online", handleConnectionChange);
      window.removeEventListener("offline", handleConnectionChange);
      window.removeEventListener("connection-status-change", handleConnectionChange);
    };
  }, []);

  // Update isRegister and pre-fill restaurant when URL changes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setIsRegister(params.get("mode") === "register");
    const rest = params.get("restaurant");
    if (rest) {
      setRestaurantName(rest);
    }
  }, [window.location.search]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const isDesktop = searchParams.get("source") === "desktop";
      const redirectUri = isDesktop 
        ? `${window.location.origin}/auth?source=desktop` 
        : `${window.location.origin}/dashboard`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUri,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Google Sign In failed",
        description: error.message || "Failed to authenticate with Google.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast({
        title: "Missing fields",
        description: "Please enter both email and password.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast({
        title: "Welcome back!",
        description: "You have successfully signed in.",
      });
      
      const isDesktop = searchParams.get("source") === "desktop";
      if (isDesktop) {
        setIsDesktopSessionSuccess(true);
      } else {
        setLocation("/dashboard");
      }
    } catch (error: any) {
      toast({
        title: "Sign in failed",
        description: error.message || "Invalid email or password.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !ownerName ||
      !restaurantName ||
      !email ||
      !password ||
      !confirmPassword
    ) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Password mismatch",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters long.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // 1. Sign up the user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            owner_name: ownerName,
          }
        }
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Could not register user.");

      // 2. Auto login to establish the authenticated session
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) throw signInError;

      // 3. Create the restaurant profile directly (now authenticated, so RLS passes!)
      //    Plan fields are not sent: the database ignores them from the browser.
      const { data: newRestaurant, error: restError } = await supabase
        .from("restaurants")
        .insert({
          owner_id: authData.user.id,
          name: restaurantName,
        })
        .select("id")
        .single();

      if (restError) throw restError;

      // 4. Start the free first month (granted by the database, once per account).
      try {
        await startFreeTrial(newRestaurant.id);
      } catch (trialError: any) {
        console.warn("Free trial not started:", trialError?.message ?? trialError);
      }

      toast({
        title: "Registration successful!",
        description: "Your account and restaurant have been created. Logging in...",
      });

      const isDesktop = searchParams.get("source") === "desktop";
      if (isDesktop) {
        setIsDesktopSessionSuccess(true);
      } else {
        setLocation("/dashboard");
      }
    } catch (error: any) {
      console.error("Signup error:", error);
      let errMsg = error.message || "Failed to sign up. Please try again.";
      if (error.code === "over_email_send_rate_limit" || (error.message && error.message.includes("rate limit"))) {
        errMsg = "Email rate limit exceeded. Since you are running locally, please go to your Supabase Dashboard -> Auth -> Providers -> Email and turn OFF 'Confirm email', or create a user manually in Auth -> Users with 'Auto-confirm' enabled to sign in.";
      }
      toast({
        title: "Sign up failed",
        description: errMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otpCode || otpCode.length !== 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter the 6-digit code sent to your email.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail,
          otpCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to verify OTP");
      }

      // Auto-login with the credentials
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (signInError) {
        throw signInError;
      }

      toast({
        title: "Welcome!",
        description:
          "Your account is ready. Your free 1-month trial has started!",
      });

      // Redirect to dashboard
      const isDesktop = searchParams.get("source") === "desktop";
      if (isDesktop) {
        setIsDesktopSessionSuccess(true);
      } else {
        setLocation("/dashboard");
      }
    } catch (error: any) {
      console.error("OTP verification error:", error);
      toast({
        title: "Verification failed",
        description: error.message || "Invalid or expired OTP.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail,
          ownerName,
          restaurantName,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to resend OTP");
      }

      toast({
        title: "OTP Resent!",
        description: "A new verification code has been sent to your email.",
      });
    } catch (error: any) {
      let errMsg = error.message || "Failed to resend OTP";
      if (errMsg.toLowerCase().includes("rate limit") || errMsg.toLowerCase().includes("limit")) {
        errMsg = "Email rate limit exceeded. Since you are running locally, please go to your Supabase Dashboard -> Auth -> Providers -> Email and turn OFF 'Confirm email', or create a user manually in Auth -> Users with 'Auto-confirm' enabled to sign in.";
      }
      toast({
        title: "Failed to resend",
        description: errMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const switchToRegister = () => {
    setIsRegister(true);
    window.history.pushState({}, "", "/auth?mode=register");
  };

  const switchToLogin = () => {
    setIsRegister(false);
    window.history.pushState({}, "", "/auth");
  };

  if (isDesktopSessionSuccess) {
    const handleOpenDesktop = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const deepLink = `qrmenu://auth-callback?access_token=${session.access_token}&refresh_token=${session.refresh_token}`;
        window.location.href = deepLink;
      }
    };

    // Auto-open desktop on load
    useEffect(() => {
      handleOpenDesktop();
    }, []);

    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-muted via-background to-muted p-6">
        <Card className="max-w-md w-full border-0 shadow-2xl bg-white/80 backdrop-blur-md p-6 text-center space-y-6">
          <div className="mx-auto h-20 w-20 rounded-full bg-green-50 flex items-center justify-center border border-green-100 animate-bounce">
            <Check className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">Successfully Signed In!</h2>
            <p className="text-sm text-muted-foreground">
              Your account has been connected. You can now close this tab and return to the desktop application.
            </p>
          </div>
          <div className="space-y-3 pt-4 border-t">
            <p className="text-xs text-muted-foreground">
              If the desktop app did not open automatically, please click below:
            </p>
            <Button
              onClick={handleOpenDesktop}
              className="w-full h-12 bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl font-medium shadow-md flex items-center justify-center gap-2"
            >
              Open Desktop App
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-gradient-to-br from-muted via-background to-muted">
      {/* Left Side - Animated Showcase */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-[#1a3a1b]">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
              backgroundSize: "40px 40px",
            }}
          />
        </div>

        {/* Gradient Orbs */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />

        <div className="relative z-10 p-12 flex flex-col h-full w-full">
          {/* Logo */}
          <Link href="/">
            <img
              src={assets.logo}
              alt="Logo"
              className="h-32 w-auto brightness-0 invert"
            />
          </Link>

          {/* Main Content */}
          <div className="flex-1 flex items-center justify-center">
            <AuthShowcase />
          </div>

          {/* Bottom Text */}
          <div className="text-white/80 text-sm">
            <p>Digital QR menus for cafés and restaurants · First month free</p>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 relative">
        <div className="absolute top-6 left-6 z-10 animate-in fade-in duration-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                setLocation("/");
              }
            }}
            className="gap-2 text-muted-foreground hover:text-foreground rounded-full"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </div>

        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8 text-center">
            <Link href="/">
              <img
                src={assets.logo}
                alt="Logo"
                className="h-32 w-auto mx-auto"
              />
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {isElectron ? (
              <Card className="border-0 shadow-2xl  bg-white/80 backdrop-blur-sm">
                <CardHeader className="space-y-2 pb-6">
                  <CardTitle className="text-2xl md:text-3xl font-heading font-bold text-foreground">
                    Sign In to Dashboard
                  </CardTitle>
                  <CardDescription className="text-base text-muted-foreground">
                    Secure authentication is completed in your default browser.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pb-6">
                  <Button
                    onClick={() => {
                      const websiteUrl = import.meta.env.VITE_WEBSITE_URL || "http://localhost:5000";
                      window.open(`${websiteUrl}/auth?source=desktop`, "_blank");
                    }}
                    className="w-full h-12 bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl font-medium shadow-md flex items-center justify-center gap-2"
                  >
                    <span>Sign In via Browser</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-0 shadow-2xl  bg-white/80 backdrop-blur-sm">
              <CardHeader className="space-y-2 pb-6">
                <div className="flex items-center gap-2 mb-2"></div>
                <CardTitle className="text-2xl md:text-3xl font-heading font-bold text-foreground">
                  {isRegister ? "Create your account" : "Welcome back"}
                </CardTitle>
                <CardDescription className="text-base text-muted-foreground">
                  {isRegister
                    ? "Start your digital menu journey in minutes"
                    : "Sign in to manage your restaurant menu"}
                </CardDescription>
              </CardHeader>

              <AnimatePresence mode="wait">
                {isRegister ? (
                  showOtpInput ? (
                    <motion.form
                      key="otp"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      onSubmit={handleVerifyOtp}
                    >
                      <CardContent className="grid gap-4">
                        <div className="text-center mb-2">
                          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-4">
                            <Shield className="h-8 w-8 text-primary" />
                          </div>
                          <p className="text-muted-foreground">
                            We sent a 6-digit code to
                          </p>
                          <p className="font-semibold text-foreground">
                            {otpEmail}
                          </p>
                        </div>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="otpCode"
                            className="text-foreground/80 text-center"
                          >
                            Enter Verification Code
                          </Label>
                          <Input
                            id="otpCode"
                            type="text"
                            placeholder="000000"
                            value={otpCode}
                            onChange={(e) =>
                              setOtpCode(
                                e.target.value.replace(/\D/g, "").slice(0, 6)
                              )
                            }
                            disabled={loading}
                            required
                            maxLength={6}
                            className="h-14 text-center text-2xl tracking-[0.5em] font-mono bg-muted/50 border-border focus:border-primary focus:ring-primary/20"
                          />
                        </div>
                      </CardContent>
                      <CardFooter className="flex flex-col gap-4 pt-2">
                        <Button
                          type="submit"
                          className="w-full h-12 text-base font-semibold bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-xl group"
                          disabled={loading || otpCode.length !== 6}
                        >
                          {loading ? "Verifying..." : "Verify & Create Account"}
                          {!loading && (
                            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                          )}
                        </Button>

                        <div className="flex items-center justify-between w-full text-sm">
                          <button
                            type="button"
                            onClick={() => setShowOtpInput(false)}
                            className="text-muted-foreground hover:text-foreground flex items-center gap-1"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            Back
                          </button>
                          <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={loading}
                            className="text-primary font-semibold hover:underline disabled:opacity-50"
                          >
                            Resend Code
                          </button>
                        </div>
                      </CardFooter>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="register"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      onSubmit={handleSignUp}
                    >
                      <CardContent className="grid gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="ownerName" className="text-foreground/80">
                            Your Name
                          </Label>
                          <Input
                            id="ownerName"
                            type="text"
                            placeholder="John Doe"
                            value={ownerName}
                            onChange={(e) => setOwnerName(e.target.value)}
                            disabled={loading}
                            required
                            className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="restaurantName"
                            className="text-foreground/80"
                          >
                            Restaurant Name
                          </Label>
                          <Input
                            id="restaurantName"
                            type="text"
                            placeholder="My Amazing Restaurant"
                            value={restaurantName}
                            onChange={(e) => setRestaurantName(e.target.value)}
                            disabled={loading}
                            required
                            className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="signupEmail"
                            className="text-foreground/80"
                          >
                            Email
                          </Label>
                          <Input
                            id="signupEmail"
                            type="email"
                            placeholder="john@restaurant.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={loading}
                            required
                            className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="signupPassword"
                            className="text-foreground/80"
                          >
                            Password
                          </Label>
                          <div className="relative">
                            <Input
                              id="signupPassword"
                              type={showPassword ? "text" : "password"}
                              placeholder="At least 6 characters"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              disabled={loading}
                              required
                              minLength={6}
                              className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20 pr-12"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/80 hover:text-stone-600 transition-colors cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="h-5 w-5" />
                              ) : (
                                <Eye className="h-5 w-5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="confirmPassword"
                            className="text-foreground/80"
                          >
                            Confirm Password
                          </Label>
                          <div className="relative">
                            <Input
                              id="confirmPassword"
                              type={showConfirmPassword ? "text" : "password"}
                              placeholder="Confirm your password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              disabled={loading}
                              required
                              className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20 pr-12"
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/80 hover:text-stone-600 transition-colors cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-5 w-5" />
                              ) : (
                                <Eye className="h-5 w-5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="flex flex-col gap-4 pt-2">
                        <Button
                          type="submit"
                          className="w-full h-12 text-base font-semibold bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-xl group"
                          disabled={loading}
                        >
                          {loading ? "Creating account..." : "Create Account"}
                          {!loading && (
                            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                          )}
                        </Button>

                        <div className="relative w-full my-1">
                          <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-border" />
                          </div>
                          <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-card px-3 text-muted-foreground/80">
                              Or register with
                            </span>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleGoogleSignIn}
                          className="w-full h-12 text-base font-semibold border border-border hover:bg-muted text-foreground/80 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                          disabled={loading}
                        >
                          <svg className="h-5 w-5 text-muted-foreground" aria-hidden="true" focusable="false" viewBox="0 0 488 512">
                            <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
                          </svg>
                          Sign up with Google
                        </Button>

                        <div className="text-center text-sm text-muted-foreground">
                          Already have an account?{" "}
                          <span
                            onClick={switchToLogin}
                            className="text-primary cursor-pointer font-semibold hover:underline"
                          >
                            Sign in
                          </span>
                        </div>
                      </CardFooter>
                    </motion.form>
                  )
                ) : (
                  <motion.form
                    key="login"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.3 }}
                    onSubmit={handleSignIn}
                  >
                    <CardContent className="grid gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="loginEmail" className="text-foreground/80">
                          Email
                        </Label>
                        <Input
                          id="loginEmail"
                          type="email"
                          placeholder="john@restaurant.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          disabled={loading}
                          required
                          className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label
                          htmlFor="loginPassword"
                          className="text-foreground/80"
                        >
                          Password
                        </Label>
                        <div className="relative">
                          <Input
                            id="loginPassword"
                            type={showLoginPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                            required
                            className="h-12 bg-muted/50 border-border focus:border-primary focus:ring-primary/20 pr-12"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword(!showLoginPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/80 hover:text-stone-600 transition-colors cursor-pointer"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="h-5 w-5" />
                            ) : (
                              <Eye className="h-5 w-5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4 pt-2">
                      <Button
                        type="submit"
                        className="w-full h-12 text-base font-semibold bg-gradient-to-r from-primary to-primary hover:from-primary/90 hover:to-primary text-white rounded-xl shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-xl group"
                        disabled={loading}
                      >
                        {loading ? "Signing in..." : "Sign In"}
                        {!loading && (
                          <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        )}
                      </Button>

                      <div className="relative w-full my-1">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-border" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-card px-3 text-muted-foreground/80">
                            Or continue with
                          </span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleGoogleSignIn}
                        className="w-full h-12 text-base font-semibold border border-border hover:bg-muted text-foreground/80 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                        disabled={loading}
                      >
                        <svg className="h-5 w-5 text-muted-foreground" aria-hidden="true" focusable="false" viewBox="0 0 488 512">
                          <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
                        </svg>
                        Continue with Google
                      </Button>

                      <div className="relative w-full">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-border" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-card px-3 text-muted-foreground/80">
                            New here?
                          </span>
                        </div>
                      </div>

                      <div className="text-center text-sm text-muted-foreground">
                        Don't have an account?{" "}
                        <span
                          onClick={switchToRegister}
                          className="text-primary cursor-pointer font-semibold hover:underline"
                        >
                          Sign up free
                        </span>
                      </div>
                    </CardFooter>
                  </motion.form>
                )}
              </AnimatePresence>
            </Card>
            )}

            {/* Offline Local Mode Bypass */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-6 animate-in fade-in slide-in-from-bottom-3 duration-300"
            >
              <Card className={`border-0 shadow-lg ${
                offline 
                  ? "bg-amber-50/90 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/50" 
                  : "bg-white/50 dark:bg-stone-900/30"
              } backdrop-blur-sm`}>
                <CardContent className="p-5 flex flex-col items-center text-center gap-3">
                  <div className="flex items-center gap-2">
                    <WifiOff className={`h-5 w-5 ${offline ? "text-amber-600 dark:text-amber-500 animate-pulse animate-duration-1000" : "text-muted-foreground"}`} />
                    <h3 className="font-bold text-sm text-foreground dark:text-stone-200">
                      {offline ? "No Internet Connection Detected" : "Want to run offline first?"}
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {offline 
                      ? "You can still run the entire application offline to edit menus, take orders, and make bills. We will sync to your account when you reconnect."
                      : "Work locally without an account. Edit menus, take admin orders, and generate bills. Sync to cloud anytime."}
                  </p>
                  <Button
                    onClick={() => {
                      enterLocalMode(offline ? "Offline Restaurant" : "Local Restaurant");
                      toast({
                        title: "Entered Local Mode",
                        description: "You can now manage menus and orders offline.",
                      });
                      setLocation("/dashboard");
                    }}
                    variant={offline ? "default" : "outline"}
                    className={`w-full max-w-xs h-10 text-xs font-semibold rounded-xl transition-all duration-300 ${
                      offline 
                        ? "bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20" 
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    Enter Offline/Local Mode
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-8 flex items-center justify-center gap-6 text-muted-foreground/80"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <span className="text-xs">Secure</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                <span className="text-xs">Fast Setup</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4" />
                <span className="text-xs">Free Trial</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// Animated Showcase Component for Auth Page
function AuthShowcase() {
  const [activeFeature, setActiveFeature] = useState(0);

  const features = [
    {
      icon: QrCode,
      title: "QR Code Menus",
      description:
        "Generate beautiful QR codes that customers can scan instantly",
    },
    {
      icon: Edit3,
      title: "Easy Updates",
      description:
        "Change prices, add items, or hide sold-out dishes in seconds",
    },
    {
      icon: Smartphone,
      title: "Mobile Friendly",
      description: "Your menu looks perfect on any device, no app needed",
    },
    {
      icon: ChefHat,
      title: "Show Every Dish",
      description: "Add photos and descriptions so guests know what they're ordering",
    },
  ];

  const menuItems = [
    {
      name: "Butter Chicken",
      price: "₹320",
      icon: ChefHat,
      color: "from-orange-400 to-red-500",
    },
    {
      name: "Masala Dosa",
      price: "₹150",
      icon: UtensilsCrossed,
      color: "from-amber-400 to-orange-500",
    },
    {
      name: "Filter Coffee",
      price: "₹80",
      icon: Coffee,
      color: "from-amber-600 to-amber-800",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full max-w-lg">
      {/* Phone Mockup */}
      <div className="relative flex justify-center mb-8">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="relative"
        >
          <div className="w-56 h-[420px] bg-stone-900 rounded-[2.5rem] p-2.5 shadow-2xl shadow-black/30">
            <div className="w-full h-full bg-card rounded-[2rem] overflow-hidden relative">
              {/* Phone Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-stone-900 rounded-b-xl z-10" />

              {/* Screen Content */}
              <div className="pt-8 px-3 h-full bg-gradient-to-b from-muted to-background">
                <div className="text-center mb-3">
                  <h4 className="font-bold text-foreground text-sm">
                    The Garden Cafe
                  </h4>
                  <p className="text-[10px] text-muted-foreground">Digital Menu</p>
                </div>

                <div className="space-y-2">
                  {menuItems.map((item, idx) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.15 }}
                      className="bg-card rounded-lg p-2.5 shadow-sm border border-border flex items-center gap-2"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg bg-gradient-to-br ${item.color} flex items-center justify-center`}
                      >
                        <item.icon className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground text-xs">
                          {item.name}
                        </p>
                      </div>
                      <span className="font-bold text-primary text-xs">
                        {item.price}
                      </span>
                    </motion.div>
                  ))}
                </div>

                {/* QR Code Preview */}
                <motion.div
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="mt-4 mx-auto w-20 h-20 bg-gradient-to-br from-primary to-primary rounded-xl flex items-center justify-center"
                >
                  <div className="grid grid-cols-3 gap-0.5">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="w-2 h-2 bg-card rounded-sm" />
                    ))}
                  </div>
                </motion.div>
                <p className="text-center text-[10px] text-muted-foreground/80 mt-2">
                  Scan to view menu
                </p>
              </div>
            </div>
          </div>

          {/* Floating Elements */}
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute -right-8 top-16 bg-card rounded-xl shadow-xl p-2.5 border border-border"
          >
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-green-100 flex items-center justify-center">
                <Check className="h-3.5 w-3.5 text-primary" />
              </div>
              <div>
                <p className="text-[10px] font-semibold text-foreground">
                  Updated!
                </p>
                <p className="text-[8px] text-muted-foreground">Just now</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
            className="absolute -left-6 bottom-24 bg-card rounded-xl shadow-xl p-2.5 border border-border"
          >
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-amber-100 flex items-center justify-center">
                <Smartphone className="h-3.5 w-3.5 text-amber-600" />
              </div>
              <div>
                <p className="text-[10px] font-semibold text-foreground">
                  No app needed
                </p>
                <p className="text-[8px] text-muted-foreground">Opens in any phone browser</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Feature Carousel */}
      <div className="space-y-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeFeature}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="text-center"
          >
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-white/20 mb-3">
              {(() => {
                const Icon = features[activeFeature].icon;
                return <Icon className="h-6 w-6 text-white" />;
              })()}
            </div>
            <h3 className="text-xl font-bold text-white mb-1">
              {features[activeFeature].title}
            </h3>
            <p className="text-white/70 text-sm">
              {features[activeFeature].description}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-2">
          {features.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveFeature(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === activeFeature ? "w-8 bg-card" : "w-2 bg-white/30"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
