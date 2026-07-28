import { DashboardLayout } from "@/components/layout";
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
import {
  Save,
  Instagram,
  Facebook,
  ImageIcon,
  Upload,
  X,
  Link as LinkIcon,
  Cloud,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { supabase } from "@/lib/supabase";
import imageCompression from "browser-image-compression";
import { SubscriptionGuard } from "@/components/subscription-guard";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { isOffline, saveLocalImage } from "@/lib/offline-db";

export default function ProfilePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isLocalMode } = useAuth();
  const [associatedEmail, setAssociatedEmail] = useState<string | null>(null);

  useEffect(() => {
    const offlineUserStr = localStorage.getItem("offline_user");
    if (offlineUserStr) {
      try {
        const parsed = JSON.parse(offlineUserStr);
        if (parsed && parsed.email) {
          setAssociatedEmail(parsed.email);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Form state
  const [ownerName, setOwnerName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoPreview, setLogoPreview] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [logoInputMode, setLogoInputMode] = useState<"url" | "upload">("url");
  const [bannerInputMode, setBannerInputMode] = useState<"url" | "upload">(
    "url"
  );
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  // Crop dialog state
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState("");
  const [cropType, setCropType] = useState<"logo" | "banner">("logo");

  const logoFileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);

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

  // Compress image before upload
  const compressImage = async (
    file: File,
    type: "logo" | "banner"
  ): Promise<File> => {
    const options = {
      maxSizeMB: type === "logo" ? 0.2 : 0.5, // Logo: 200KB, Banner: 500KB
      maxWidthOrHeight: type === "logo" ? 400 : 1200,
      useWebWorker: true,
      fileType: "image/jpeg" as const,
    };

    try {
      const compressedFile = await imageCompression(file, options);
      console.log(
        `Compressed ${type}: ${(file.size / 1024).toFixed(0)}KB -> ${(
          compressedFile.size / 1024
        ).toFixed(0)}KB`
      );
      return compressedFile;
    } catch (error) {
      console.error("Compression failed:", error);
      return file; // Return original if compression fails
    }
  };

  const uploadFile = async (
    file: File,
    type: "logo" | "banner"
  ): Promise<string> => {
    if (!user) throw new Error("Not authenticated");

    // Compress the image first
    const compressedFile = await compressImage(file, type);

    if (isOffline()) {
      const id = self.crypto.randomUUID();
      // Save blob in IndexedDB
      await saveLocalImage(id, compressedFile);
      return `local-image://${id}`;
    }

    const fileName = `${type}-${Date.now()}.jpg`;
    const filePath = `${user.id}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("brand-assets")
      .upload(filePath, compressedFile, {
        upsert: true,
        contentType: "image/jpeg",
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("brand-assets")
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  const openCropDialog = (file: File, type: "logo" | "banner") => {
    const reader = new FileReader();
    reader.onload = () => {
      setCropImageSrc(reader.result as string);
      setCropType(type);
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setCropDialogOpen(false);
    const file = new File([croppedBlob], `${cropType}-cropped.jpg`, {
      type: "image/jpeg",
    });

    if (cropType === "logo") {
      setIsUploadingLogo(true);
      try {
        const url = await uploadFile(file, "logo");
        setLogoUrl(url);
        setLogoPreview(url);
        toast({
          title: "Logo uploaded",
          description:
            "Your logo has been cropped, compressed, and uploaded successfully",
        });
      } catch (error: any) {
        toast({
          title: "Upload failed",
          description: error.message || "Failed to upload logo",
          variant: "destructive",
        });
      } finally {
        setIsUploadingLogo(false);
        if (logoFileRef.current) logoFileRef.current.value = "";
      }
    } else {
      setIsUploadingBanner(true);
      try {
        const url = await uploadFile(file, "banner");
        setBannerUrl(url);
        setBannerPreview(url);
        toast({
          title: "Banner uploaded",
          description:
            "Your banner has been cropped, compressed, and uploaded successfully",
        });
      } catch (error: any) {
        toast({
          title: "Upload failed",
          description: error.message || "Failed to upload banner",
          variant: "destructive",
        });
      } finally {
        setIsUploadingBanner(false);
        if (bannerFileRef.current) bannerFileRef.current.value = "";
      }
    }
  };

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (JPEG, PNG, WebP, or GIF)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (10MB max - will be compressed)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    openCropDialog(file, "logo");
    if (logoFileRef.current) logoFileRef.current.value = "";
  };

  const handleBannerFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (JPEG, PNG, WebP, or GIF)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (10MB max - will be compressed)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    openCropDialog(file, "banner");
    if (bannerFileRef.current) bannerFileRef.current.value = "";
  };

  const clearLogo = () => {
    setLogoUrl("");
    setLogoPreview("");
  };

  const clearBanner = () => {
    setBannerUrl("");
    setBannerPreview("");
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
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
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
    <SubscriptionGuard>
      <DashboardLayout
        title="Restaurant Profile"
        description="Manage your restaurant information and settings"
      >
      <div className="grid gap-4 md:gap-6 max-w-3xl">
        {/* Banner Section */}
        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Restaurant Banner</CardTitle>
            <CardDescription>
              Add a banner image that will be displayed on your public menu
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Banner Preview */}
            <div className="relative w-full h-32 sm:h-40 md:h-48 rounded-xl overflow-hidden bg-gradient-to-r from-secondary to-secondary/50 border">
              {bannerPreview ? (
                <>
                  <img
                    src={bannerPreview}
                    alt="Banner preview"
                    className="w-full h-full object-cover"
                    onError={() => setBannerPreview("")}
                  />
                  <button
                    onClick={clearBanner}
                    className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <ImageIcon className="h-8 w-8 md:h-10 md:w-10 mx-auto mb-2 opacity-50" />
                    <p className="text-xs md:text-sm">No banner image</p>
                  </div>
                </div>
              )}
            </div>

            {/* Input Mode Toggle */}
            <div className="flex items-center gap-2 p-1 bg-secondary/50 rounded-lg w-fit">
              <button
                onClick={() => setBannerInputMode("upload")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  bannerInputMode === "upload"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload
              </button>
              <button
                onClick={() => setBannerInputMode("url")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  bannerInputMode === "url"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LinkIcon className="h-3.5 w-3.5" />
                URL
              </button>
            </div>

            {bannerInputMode === "upload" ? (
              <div className="space-y-2">
                <input
                  ref={bannerFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleBannerFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => bannerFileRef.current?.click()}
                  disabled={isUploadingBanner}
                  className="w-full h-12"
                >
                  {isUploadingBanner ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Choose Banner Image
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Max 5MB. Recommended size: 1200x400 pixels
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="bannerUrl" className="text-sm">
                  Banner Image URL
                </Label>
                <Input
                  id="bannerUrl"
                  type="url"
                  placeholder="https://example.com/banner.jpg"
                  value={bannerUrl}
                  onChange={handleBannerChange}
                  className="text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Recommended size: 1200x400 pixels
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Logo Section */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Restaurant Logo</CardTitle>
            <CardDescription>
              Add a logo to make your menu more recognizable
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              <div className="relative">
                <Avatar className="h-20 w-20 md:h-24 md:w-24 shrink-0">
                  <AvatarImage src={logoPreview} alt={restaurantName} />
                  <AvatarFallback className="text-xl md:text-2xl bg-primary text-primary-foreground">
                    {getInitials(restaurantName || "R")}
                  </AvatarFallback>
                </Avatar>
                {logoPreview && (
                  <button
                    onClick={clearLogo}
                    className="absolute -top-1 -right-1 p-1 bg-destructive hover:bg-destructive/90 rounded-full text-white transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="flex-1 space-y-3 w-full">
                {/* Input Mode Toggle */}
                <div className="flex items-center gap-2 p-1 bg-secondary/50 rounded-lg w-fit">
                  <button
                    onClick={() => setLogoInputMode("upload")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      logoInputMode === "upload"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload
                  </button>
                  <button
                    onClick={() => setLogoInputMode("url")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      logoInputMode === "url"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                    URL
                  </button>
                </div>

                {logoInputMode === "upload" ? (
                  <div className="space-y-2">
                    <input
                      ref={logoFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => logoFileRef.current?.click()}
                      disabled={isUploadingLogo}
                      className="w-full h-10"
                    >
                      {isUploadingLogo ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-2" />
                          Choose Logo Image
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Max 5MB. Square image recommended
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="logoUrl" className="text-sm">
                      Logo URL
                    </Label>
                    <Input
                      id="logoUrl"
                      type="url"
                      placeholder="https://example.com/logo.png"
                      value={logoUrl}
                      onChange={handleLogoChange}
                      className="text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Enter a URL to your restaurant logo image
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Restaurant Details */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Restaurant Details</CardTitle>
            <CardDescription>
              Basic information about your restaurant
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="restaurantName" className="text-sm">
                Restaurant Name *
              </Label>
              <Input
                id="restaurantName"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="My Amazing Restaurant"
                className="text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {/* Social Media Links */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Social Media</CardTitle>
            <CardDescription>
              Add your social media links to display on your public menu
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="instagramUrl"
                className="flex items-center gap-2 text-sm"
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
                className="text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="facebookUrl"
                className="flex items-center gap-2 text-sm"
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
                className="text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {/* Cloud Connection / Online Account Sync */}
        <Card className="border border-stone-200 dark:border-stone-800 bg-gradient-to-r from-stone-50/50 via-white to-stone-50/50 dark:from-stone-900/10 dark:via-stone-900/30 dark:to-stone-900/10">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <Cloud className="h-5 w-5 text-[#2C5F2D] dark:text-[#3d7a3e]" />
              <CardTitle className="text-lg">Cloud Sync & Connection</CardTitle>
            </div>
            <CardDescription>
              Connect this offline application to the online version to backup data and access it anywhere.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLocalMode ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border bg-amber-50/40 dark:bg-amber-950/10 border-amber-200/60 dark:border-amber-900/30">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 shrink-0">
                      <Cloud className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Running in Local Mode (Offline App)
                      </h4>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                        Your changes are saved locally to this device. You can link this app to a cloud account to backup and sync your menus and orders.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Associated Cloud Account
                    </Label>
                    <p className="text-sm font-medium mt-1 text-stone-800 dark:text-stone-200">
                      {associatedEmail ? (
                        <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                          {associatedEmail}
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-500 font-medium">
                          No account connected
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Link href="/dashboard/signin">
                      <Button variant="outline" className="w-full sm:w-auto h-10 border-[#2C5F2D] text-[#2C5F2D] hover:bg-[#2C5F2D]/10 dark:border-[#3d7a3e] dark:text-[#3d7a3e] dark:hover:bg-[#3d7a3e]/10">
                        {associatedEmail ? "Connect & Sync" : "Connect Account"}
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border bg-green-50/40 dark:bg-green-950/10 border-green-200/60 dark:border-green-900/30">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 shrink-0">
                      <Cloud className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Running in Cloud Mode (Online)
                      </h4>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                        Your data is automatically synced to the cloud. You are connected to the online version.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Connected Account
                    </Label>
                    <p className="text-sm font-semibold mt-1 text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      {user?.email}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Owner Details */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Owner Information</CardTitle>
            <CardDescription>Your personal account details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ownerName" className="text-sm">
                  Owner Name
                </Label>
                <Input
                  id="ownerName"
                  value={ownerName}
                  disabled
                  className="bg-muted text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm">
                  Email
                </Label>
                <Input
                  id="email"
                  value={user?.email || ""}
                  disabled
                  className="bg-muted text-sm"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Contact details cannot be changed after signup
            </p>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end pb-8">
          <Button
            onClick={handleSave}
            disabled={updateRestaurantMutation.isPending}
            className="w-full sm:w-auto"
            size="lg"
          >
            <Save className="mr-2 h-4 w-4" />
            {updateRestaurantMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

       {/* Image Crop Dialog */}
       <ImageCropDialog
         open={cropDialogOpen}
         imageSrc={cropImageSrc}
         aspect={cropType === "banner" ? 3 : 1}
         cropShape={cropType === "logo" ? "round" : "rect"}
         title={cropType === "banner" ? "Crop Banner Image" : "Crop Logo Image"}
         onClose={() => {
           setCropDialogOpen(false);
           setCropImageSrc("");
         }}
         onCropComplete={handleCropComplete}
       />
      </DashboardLayout>
    </SubscriptionGuard>
  );
}
