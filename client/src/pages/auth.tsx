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
import burgerImage from "@assets/generated_images/gourmet_burger.png";
import { assets } from "@/assets/assets";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const [isRegister, setIsRegister] = useState(
    searchParams.get("mode") === "register"
  );
  const { toast } = useToast();

  // Sign in form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign up form state
  const [ownerName, setOwnerName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);

  // Check if user is already logged in
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        setLocation("/dashboard");
      }
    };
    checkUser();
  }, []);

  // Update isRegister when URL changes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setIsRegister(params.get("mode") === "register");
  }, [window.location.search]);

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
      setLocation("/dashboard");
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
      // Sign up the user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            owner_name: ownerName,
            restaurant_name: restaurantName,
          },
        },
      });

      if (authError) throw authError;

      // Check if user was created and session exists (auto-confirmed)
      if (authData.user && authData.session) {
        // User is auto-confirmed, create restaurant
        const { error: restaurantError } = await supabase
          .from("restaurants")
          .insert({
            owner_id: authData.user.id,
            name: restaurantName,
          });

        if (restaurantError) {
          console.error("Restaurant creation error:", restaurantError);
        }

        toast({
          title: "Account created!",
          description: "Welcome! Redirecting to dashboard...",
        });

        setTimeout(() => {
          setLocation("/dashboard");
        }, 500);
      } else if (authData.user && !authData.session) {
        // Email confirmation is required - inform user
        toast({
          title: "Check your email",
          description:
            "We sent you a confirmation link. Please verify your email to continue.",
        });
      }
    } catch (error: any) {
      console.error("Signup error:", error);
      toast({
        title: "Sign up failed",
        description:
          error.message || "Failed to create account. Please try again.",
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

  return (
    <div className="min-h-screen w-full flex">
      {/* Left Side - Image */}
      <div className="hidden lg:flex w-1/2 bg-black relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/20 mix-blend-overlay z-10" />
        <img
          src={burgerImage}
          alt="Login Visual"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="relative z-20 p-12 flex flex-col justify-end h-full text-white">
          <h2 className="text-4xl font-heading font-bold mb-4">
            Manage your restaurant with elegance.
          </h2>
          <p className="text-lg opacity-90">
            Join 10,000+ restaurant owners who trust us for their digital
            presence.
          </p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <Card className="w-full max-w-md border-0 shadow-none bg-transparent">
          <CardHeader className="space-y-1 px-0">
            <CardTitle className="text-3xl font-heading font-bold">
              {isRegister ? "Create your restaurant account" : "Welcome back"}
            </CardTitle>
            <CardDescription>
              {isRegister
                ? "Enter your details below to get started with your digital menu"
                : "Enter your email to sign in to your account"}
            </CardDescription>
          </CardHeader>

          {isRegister ? (
            <form onSubmit={handleSignUp}>
              <CardContent className="grid gap-4 px-0">
                <div className="grid gap-2">
                  <Label htmlFor="ownerName">Your Name *</Label>
                  <Input
                    id="ownerName"
                    type="text"
                    placeholder="John Doe"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="restaurantName">Restaurant Name *</Label>
                  <Input
                    id="restaurantName"
                    type="text"
                    placeholder="My Amazing Restaurant"
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="signupEmail">Email *</Label>
                  <Input
                    id="signupEmail"
                    type="email"
                    placeholder="john@restaurant.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="signupPassword">Password *</Label>
                  <Input
                    id="signupPassword"
                    type="password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    required
                    minLength={6}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4 px-0">
                <Button
                  type="submit"
                  className="w-full h-11 text-base"
                  disabled={loading}
                >
                  {loading ? "Creating account..." : "Create Account"}
                </Button>

                <div className="text-center text-sm">
                  Already have an account?{" "}
                  <span
                    onClick={switchToLogin}
                    className="underline cursor-pointer font-medium hover:text-primary"
                  >
                    Sign in
                  </span>
                </div>
              </CardFooter>
            </form>
          ) : (
            <form onSubmit={handleSignIn}>
              <CardContent className="grid gap-4 px-0">
                <div className="grid gap-2">
                  <Label htmlFor="loginEmail">Email</Label>
                  <Input
                    id="loginEmail"
                    type="email"
                    placeholder="m@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="loginPassword">Password</Label>
                  <Input
                    id="loginPassword"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4 px-0">
                <Button
                  type="submit"
                  className="w-full h-11 text-base"
                  disabled={loading}
                >
                  {loading ? "Signing in..." : "Sign In"}
                </Button>

                <div className="relative w-full">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      Or
                    </span>
                  </div>
                </div>

                <div className="text-center text-sm">
                  Don't have an account?{" "}
                  <span
                    onClick={switchToRegister}
                    className="underline cursor-pointer font-medium hover:text-primary"
                  >
                    Sign up
                  </span>
                </div>
              </CardFooter>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
