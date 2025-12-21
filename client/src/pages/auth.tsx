import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import burgerImage from "@assets/generated_images/gourmet_burger.png";

export default function AuthPage() {
  const [location, setLocation] = useLocation();
  const isRegister = location.includes("register");
  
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
          <h2 className="text-4xl font-heading font-bold mb-4">Manage your restaurant with elegance.</h2>
          <p className="text-lg opacity-90">Join 10,000+ restaurant owners who trust QRMaker for their digital presence.</p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <Card className="w-full max-w-md border-0 shadow-none bg-transparent">
          <CardHeader className="space-y-1 px-0">
            <CardTitle className="text-3xl font-heading font-bold">
              {isRegister ? "Create an account" : "Welcome back"}
            </CardTitle>
            <CardDescription>
              {isRegister 
                ? "Enter your email below to create your account" 
                : "Enter your email to sign in to your account"}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 px-0">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@example.com" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 px-0">
            <Link href="/dashboard">
              <Button className="w-full h-11 text-base">
                {isRegister ? "Sign Up" : "Sign In"}
              </Button>
            </Link>
            
            <div className="relative w-full">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Or continue with
                </span>
              </div>
            </div>

            <div className="text-center text-sm">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link href="/auth">
                    <span className="underline cursor-pointer font-medium hover:text-primary">Sign in</span>
                  </Link>
                </>
              ) : (
                <>
                  Don't have an account?{" "}
                  <Link href="/auth?mode=register">
                    <span className="underline cursor-pointer font-medium hover:text-primary">Sign up</span>
                  </Link>
                </>
              )}
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
