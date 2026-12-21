import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Check, Palette, Loader2, Eye, Sparkles, Search } from "lucide-react";
import * as api from "@/lib/api";
import { SubscriptionGuard } from "@/components/subscription-guard";

// Preset themes from documentation
const PRESET_THEMES = [
  {
    id: "default",
    name: "Default",
    primary: "#2C5F2D",
    secondary: "#F5F5F5",
    accent: "#DAA520",
    background: "#FFFFFF",
  },
  {
    id: "classic_elegance",
    name: "Classic Elegance",
    primary: "#8B4513",
    secondary: "#F5F5DC",
    accent: "#DAA520",
    background: "#FFFAF0",
  },
  {
    id: "modern_minimal",
    name: "Modern Minimal",
    primary: "#1A1A1A",
    secondary: "#F8F8F8",
    accent: "#FF6B35",
    background: "#FFFFFF",
  },
  {
    id: "rustic_charm",
    name: "Rustic Charm",
    primary: "#5D4037",
    secondary: "#EFEBE9",
    accent: "#8BC34A",
    background: "#FFF8E1",
  },
  {
    id: "ocean_breeze",
    name: "Ocean Breeze",
    primary: "#0077B6",
    secondary: "#CAF0F8",
    accent: "#00B4D8",
    background: "#F0F9FF",
  },
  {
    id: "nightlife",
    name: "Nightlife",
    primary: "#7C3AED",
    secondary: "#1F1F1F",
    accent: "#F472B6",
    background: "#0F0F0F",
    dark: true,
  },
  {
    id: "fresh_garden",
    name: "Fresh Garden",
    primary: "#2E7D32",
    secondary: "#E8F5E9",
    accent: "#FFC107",
    background: "#FAFAFA",
  },
  {
    id: "spice_market",
    name: "Spice Market",
    primary: "#D84315",
    secondary: "#FBE9E7",
    accent: "#FF9800",
    background: "#FFF3E0",
  },
  {
    id: "tokyo_night",
    name: "Tokyo Night",
    primary: "#E91E63",
    secondary: "#FCE4EC",
    accent: "#00BCD4",
    background: "#FAFAFA",
  },
];

export default function ThemesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch restaurant
  const { data: restaurants = [], isLoading } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
  });

  const restaurant = restaurants[0];

  // Local state for theme selection
  const [selectedPreset, setSelectedPreset] = useState("default");
  const [useCustom, setUseCustom] = useState(false);
  const [customColors, setCustomColors] = useState({
    primary: "#2C5F2D",
    secondary: "#F5F5F5",
    accent: "#DAA520",
    background: "#FFFFFF",
  });

  // Initialize from restaurant data
  useEffect(() => {
    if (restaurant) {
      setSelectedPreset(restaurant.theme_preset || "default");
      setUseCustom(restaurant.use_custom_theme || false);
      if (restaurant.custom_primary_color) {
        setCustomColors({
          primary: restaurant.custom_primary_color || "#2C5F2D",
          secondary: restaurant.custom_secondary_color || "#F5F5F5",
          accent: restaurant.custom_accent_color || "#DAA520",
          background: restaurant.custom_background_color || "#FFFFFF",
        });
      }
    }
  }, [restaurant]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: any) => api.updateRestaurant(restaurant!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Theme saved!",
        description: "Your menu theme has been updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save theme",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!restaurant) return;

    const themeData = {
      theme_preset: selectedPreset,
      use_custom_theme: useCustom,
      custom_primary_color: useCustom ? customColors.primary : null,
      custom_secondary_color: useCustom ? customColors.secondary : null,
      custom_accent_color: useCustom ? customColors.accent : null,
      custom_background_color: useCustom ? customColors.background : null,
    };

    updateMutation.mutate(themeData);
  };

  // Get current preview theme
  const getPreviewTheme = () => {
    if (useCustom) {
      return customColors;
    }
    return PRESET_THEMES.find((t) => t.id === selectedPreset) || PRESET_THEMES[0];
  };

  const previewTheme = getPreviewTheme();

  // Helper: is the theme dark-toned (for text contrast)
  const isDark = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  };

  const textColor = isDark(previewTheme.background) ? '#fff' : '#333';

  if (isLoading) {
    return (
      <DashboardLayout title="Menu Theme" description="Customize your public menu appearance">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Menu Theme" description="Customize your public menu appearance">
      <SubscriptionGuard>
        <div className="space-y-6">
          {/* Header */}
          {/* Page title comes from DashboardLayout; keep only the action row here */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border bg-card px-4 py-3 md:px-5 shadow-xs">
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary shrink-0" />
              Pick a preset or your own colours, then save to update your live menu.
            </p>
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="w-full sm:w-auto"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Theme"
              )}
            </Button>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Theme Selection */}
            <div className="lg:col-span-2 space-y-6">
              {/* Preset Themes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    Preset Themes
                  </CardTitle>
                  <CardDescription>
                    Choose from our professionally designed themes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {PRESET_THEMES.map((theme) => (
                      <button
                        key={theme.id}
                        onClick={() => {
                          setSelectedPreset(theme.id);
                          setUseCustom(false);
                        }}
                        className={`relative group rounded-xl overflow-hidden border-2 transition-all ${
                          selectedPreset === theme.id && !useCustom
                            ? "border-primary ring-2 ring-primary/20"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        {/* Theme Preview */}
                        <div
                          className="h-24 p-3 flex flex-col justify-between"
                          style={{ backgroundColor: theme.background }}
                        >
                          <div
                            className="h-3 w-12 rounded"
                            style={{ backgroundColor: theme.primary }}
                          />
                          <div className="flex gap-2">
                            <div
                              className="h-6 w-6 rounded"
                              style={{ backgroundColor: theme.secondary }}
                            />
                            <div
                              className="h-6 w-6 rounded"
                              style={{ backgroundColor: theme.accent }}
                            />
                          </div>
                        </div>
                        {/* Theme Name */}
                        <div className="p-2 bg-background border-t">
                          <span className="text-sm font-medium">{theme.name}</span>
                        </div>
                        {/* Selected Check */}
                        {selectedPreset === theme.id && !useCustom && (
                          <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Custom Colors */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Palette className="h-5 w-5" />
                        Custom Colors
                      </CardTitle>
                      <CardDescription>
                        Create your own color scheme
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="use-custom" className="text-sm">
                        Use Custom
                      </Label>
                      <Switch
                        id="use-custom"
                        checked={useCustom}
                        onCheckedChange={setUseCustom}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div
                    className={`grid grid-cols-2 gap-4 ${
                      !useCustom ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="primary">Primary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="primary"
                          type="color"
                          value={customColors.primary}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, primary: e.target.value })
                          }
                          className="w-12 h-10 p-1 cursor-pointer"
                        />
                        <Input
                          type="text"
                          value={customColors.primary}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, primary: e.target.value })
                          }
                          className="font-mono"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="secondary">Secondary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="secondary"
                          type="color"
                          value={customColors.secondary}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, secondary: e.target.value })
                          }
                          className="w-12 h-10 p-1 cursor-pointer"
                        />
                        <Input
                          type="text"
                          value={customColors.secondary}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, secondary: e.target.value })
                          }
                          className="font-mono"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="accent">Accent Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="accent"
                          type="color"
                          value={customColors.accent}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, accent: e.target.value })
                          }
                          className="w-12 h-10 p-1 cursor-pointer"
                        />
                        <Input
                          type="text"
                          value={customColors.accent}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, accent: e.target.value })
                          }
                          className="font-mono"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="background">Background Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="background"
                          type="color"
                          value={customColors.background}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, background: e.target.value })
                          }
                          className="w-12 h-10 p-1 cursor-pointer"
                        />
                        <Input
                          type="text"
                          value={customColors.background}
                          onChange={(e) =>
                            setCustomColors({ ...customColors, background: e.target.value })
                          }
                          className="font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Live Preview — Matches actual public menu layout */}
            <div className="lg:col-span-1">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Live Preview
                  </CardTitle>
                  <CardDescription>
                    Exactly how your menu will look
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Menu Preview — mirrors public-menu.tsx structure */}
                  <div
                    className="rounded-xl overflow-hidden border shadow-lg"
                    style={{ backgroundColor: previewTheme.background }}
                  >
                    {/* Hero Banner — same as public-menu.tsx */}
                    <div className="relative h-28 bg-gray-900 text-white overflow-hidden rounded-b-2xl">
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
                      <div className="absolute inset-0 bg-black/40" />
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                        <h3
                          className="text-lg font-serif italic text-white drop-shadow-lg"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          {restaurant?.name || "Restaurant"}
                        </h3>
                        <p className="text-[10px] text-gray-200 tracking-wide mt-0.5">
                          Premium Digital Menu
                        </p>
                      </div>
                    </div>

                    {/* Overlapping Category Pills — same as public-menu.tsx */}
                    <div className="relative -mt-4 mx-3 z-10">
                      <div
                        className="flex overflow-x-auto gap-1 p-1 rounded-full shadow-sm"
                        style={{ backgroundColor: `${previewTheme.background}dd` }}
                      >
                        <div
                          className="px-3 py-1.5 rounded-full text-[10px] font-medium text-white whitespace-nowrap"
                          style={{ backgroundColor: previewTheme.primary }}
                        >
                          Starters
                        </div>
                        <div
                          className="px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap"
                          style={{ color: previewTheme.primary }}
                        >
                          Main Course
                        </div>
                        <div
                          className="px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap"
                          style={{ color: previewTheme.primary }}
                        >
                          Desserts
                        </div>
                      </div>
                    </div>

                    {/* Search Bar — same as public-menu.tsx */}
                    <div className="px-3 pt-3 pb-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
                        <div
                          className="w-full h-7 rounded-lg pl-7 text-[10px] flex items-center border"
                          style={{
                            backgroundColor: previewTheme.secondary,
                            borderColor: 'rgba(0,0,0,0.08)',
                            color: 'rgba(0,0,0,0.35)'
                          }}
                        >
                          Search dishes...
                        </div>
                      </div>
                    </div>

                    {/* Category Header — same as public-menu.tsx */}
                    <div className="px-3 pb-1">
                      <p
                        className="text-xs font-bold"
                        style={{ color: previewTheme.primary }}
                      >
                        Starters <span className="text-gray-400 font-normal">(3)</span>
                      </p>
                    </div>

                    {/* Product Cards — matches ProductCard.tsx + AddToCartButton.tsx */}
                    <div className="px-3 pb-3 space-y-2">
                      {[
                        { name: "Paneer Tikka", price: 250, veg: true },
                        { name: "Chicken Wings", price: 320, veg: false },
                      ].map((item, i) => (
                        <div
                          key={i}
                          className="flex gap-3 p-2 rounded-xl"
                          style={{
                            backgroundColor: previewTheme.secondary,
                            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                          }}
                        >
                          {/* Image placeholder */}
                          <div className="h-14 w-14 rounded-lg bg-gray-200 shrink-0 overflow-hidden">
                            <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                            <div>
                              <p
                                className="text-xs font-semibold line-clamp-1"
                                style={{ color: previewTheme.primary }}
                              >
                                {item.name}
                              </p>
                              <p
                                className="text-xs font-semibold mt-0.5"
                                style={{ color: previewTheme.primary }}
                              >
                                ₹{item.price}
                              </p>
                            </div>
                            <div className="flex justify-between items-center mt-1">
                              {/* Veg Indicator */}
                              <div
                                className="w-3.5 h-3.5 rounded border-2 flex items-center justify-center"
                                style={{
                                  borderColor: item.veg ? '#22c55e' : '#ef4444',
                                }}
                              >
                                <div
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{
                                    backgroundColor: item.veg ? '#22c55e' : '#ef4444',
                                  }}
                                />
                              </div>

                              {/* ADD Button — matches AddToCartButton.tsx */}
                              <div
                                className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[9px] font-bold text-white"
                                style={{ backgroundColor: previewTheme.primary }}
                              >
                                <span className="text-[10px] leading-none">+</span>
                                <span>ADD</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Theme Info */}
                  <div className="mt-4 flex items-center justify-center">
                    <Badge variant="secondary">
                      {useCustom ? "Custom Theme" : PRESET_THEMES.find(t => t.id === selectedPreset)?.name}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </SubscriptionGuard>
    </DashboardLayout>
  );
}
