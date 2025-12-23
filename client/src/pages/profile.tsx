import { Sidebar } from "@/components/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Save, Instagram, Facebook, ImageIcon } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";

export default function ProfilePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Form state
  const [ownerName, setOwnerName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoPreview, setLogoPreview] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");

  // Fetch user's restaurant
  const { data: restaurants = [], isLoading } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];

  // Update restaurant mutation
  const updateRestaurantMutation = useMutation({
    mutationFn: (data: {
      name?: string;
      logo_url?: string | null;
      banner_url?: string | null;
      instagram_url?: string | null;
      facebook_url?: string | null;
    }) => api.updateRestaurant(restaurant.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Profile Updated",
        description: "Your restaurant profile has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  // Initialize form with existing data
  useEffect(() => {
    if (restaurant) {
      setRestaurantName(restaurant.name || "");
      setLogoUrl(restaurant.logo_url || "");
      setLogoPreview(restaurant.logo_url || "");
      setBannerUrl(restaurant.banner_url || "");
      setBannerPreview(restaurant.banner_url || "");
      setInstagramUrl(restaurant.instagram_url || "");
      setFacebookUrl(restaurant.facebook_url || "");
    }
    if (user?.user_metadata?.owner_name) {
      setOwnerName(user.user_metadata.owner_name);
    }
  }, [restaurant, user]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setLogoUrl(url);
    setLogoPreview(url);
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setBannerUrl(url);
    setBannerPreview(url);
  };

  const handleSave = () => {
    if (!restaurantName.trim()) {
      toast({
        title: "Missing Information",
        description: "Restaurant name is required.",
        variant: "destructive",
      });
      return;
    }

    updateRestaurantMutation.mutate({
      name: restaurantName,
      logo_url: logoUrl || null,
      banner_url: bannerUrl || null,
      instagram_url: instagramUrl || null,
      facebook_url: facebookUrl || null,
    });
  };

  if (isLoading || !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="flex min-h-screen bg-secondary/20">
      <Sidebar />

      <main className="flex-1 ml-64 p-8">
        <header className="mb-8">
          <h1 className="text-3xl font-heading font-bold text-foreground">
            Restaurant Profile
          </h1>
          <p className="text-muted-foreground">
            Manage your restaurant information and settings
          </p>
        </header>

        <div className="grid gap-6 max-w-2xl">
          {/* Banner Section */}
          <Card>
            <CardHeader>
              <CardTitle>Restaurant Banner</CardTitle>
              <CardDescription>
                Add a banner image that will be displayed on your public menu
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Banner Preview */}
              <div className="relative w-full h-40 rounded-lg overflow-hidden bg-secondary border">
                {bannerPreview ? (
                  <img
                    src={bannerPreview}
                    alt="Banner preview"
                    className="w-full h-full object-cover"
                    onError={() => setBannerPreview("")}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <ImageIcon className="h-10 w-10 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No banner image</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="bannerUrl">Banner Image URL</Label>
                <Input
                  id="bannerUrl"
                  type="url"
                  placeholder="https://example.com/banner.jpg"
                  value={bannerUrl}
                  onChange={handleBannerChange}
                />
                <p className="text-xs text-muted-foreground">
                  Recommended size: 1200x400 pixels. This will appear at the top
                  of your menu.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Logo Section */}
          <Card>
            <CardHeader>
              <CardTitle>Restaurant Logo</CardTitle>
              <CardDescription>
                Add a logo to make your menu more recognizable
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={logoPreview} alt={restaurantName} />
                <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                  {getInitials(restaurantName || "R")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Label htmlFor="logoUrl">Logo URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="logoUrl"
                    type="url"
                    placeholder="https://example.com/logo.png"
                    value={logoUrl}
                    onChange={handleLogoChange}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter a URL to your restaurant logo image
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Restaurant Details */}
          <Card>
            <CardHeader>
              <CardTitle>Restaurant Details</CardTitle>
              <CardDescription>
                Basic information about your restaurant
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="restaurantName">Restaurant Name *</Label>
                <Input
                  id="restaurantName"
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  placeholder="My Amazing Restaurant"
                />
              </div>
            </CardContent>
          </Card>

          {/* Social Media Links */}
          <Card>
            <CardHeader>
              <CardTitle>Social Media</CardTitle>
              <CardDescription>
                Add your social media links to display on your public menu
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label
                  htmlFor="instagramUrl"
                  className="flex items-center gap-2"
                >
                  <Instagram className="h-4 w-4 text-pink-500" />
                  Instagram
                </Label>
                <Input
                  id="instagramUrl"
                  type="url"
                  placeholder="https://instagram.com/yourrestaurant"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="facebookUrl"
                  className="flex items-center gap-2"
                >
                  <Facebook className="h-4 w-4 text-blue-600" />
                  Facebook
                </Label>
                <Input
                  id="facebookUrl"
                  type="url"
                  placeholder="https://facebook.com/yourrestaurant"
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Owner Details */}
          <Card>
            <CardHeader>
              <CardTitle>Owner Information</CardTitle>
              <CardDescription>Your personal account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ownerName">Owner Name</Label>
                <Input
                  id="ownerName"
                  value={ownerName}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Name cannot be changed after signup
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={user?.email || ""}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-between pb-8">
            <Button
              onClick={handleSave}
              disabled={updateRestaurantMutation.isPending}
            >
              <Save className="mr-2 h-4 w-4" />
              {updateRestaurantMutation.isPending
                ? "Saving..."
                : "Save Changes"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
