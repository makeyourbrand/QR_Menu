import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { QrCode, ChefHat, LayoutDashboard, Menu, User, LogOut } from "lucide-react";

export function Sidebar() {
  return (
    <div className="h-screen w-64 border-r bg-card flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b flex items-center gap-2">
        <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
          <ChefHat className="h-5 w-5" />
        </div>
        <span className="font-heading font-bold text-xl">QRMaker</span>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        <Link href="/dashboard">
          <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer data-[active=true]:bg-secondary data-[active=true]:text-primary">
            <LayoutDashboard className="h-4 w-4" />
            Overview
          </div>
        </Link>
        <Link href="/dashboard/menu">
          <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer">
            <Menu className="h-4 w-4" />
            Menu Management
          </div>
        </Link>
        <Link href="/dashboard/qr">
          <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer">
            <QrCode className="h-4 w-4" />
            QR Codes
          </div>
        </Link>
        <Link href="/dashboard/settings">
          <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer">
            <User className="h-4 w-4" />
            Restaurant Profile
          </div>
        </Link>
      </nav>

      <div className="p-4 border-t">
        <Link href="/">
          <Button variant="ghost" className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive">
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b h-16">
      <div className="container mx-auto px-4 h-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
            <ChefHat className="h-5 w-5" />
          </div>
          <span className="font-heading font-bold text-xl">QRMaker</span>
        </div>

        <nav className="hidden md:flex items-center gap-8">
          <a href="/#features" className="text-sm font-medium text-muted-foreground hover:text-foreground">Features</a>
          <Link href="/pricing">
            <span className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer">Pricing</span>
          </Link>
          <a href="/menu/demo" className="text-sm font-medium text-muted-foreground hover:text-foreground">Demo</a>
        </nav>

        <div className="flex items-center gap-4">
          <Link href="/auth">
            <Button variant="ghost">Log In</Button>
          </Link>
          <Link href="/auth?mode=register">
            <Button>Get Started</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
