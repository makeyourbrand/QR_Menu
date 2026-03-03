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
import { Check, Palette, Loader2, Eye, Sparkles } from "lucide-react";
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold font-heading flex items-center gap-2">
                <Palette className="h-6 w-6" />
                Menu Theme
              </h1>
              <p className="text-muted-foreground mt-1">
                Customize the look of your public menu
              </p>
            </div>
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

            {/* Live Preview */}
            <div className="lg:col-span-1">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Live Preview
                  </CardTitle>
                  <CardDescription>
                    How your menu will look
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Menu Preview Mock */}
                  <div
                    className="rounded-xl overflow-hidden border shadow-lg"
                    style={{ backgroundColor: previewTheme.background }}
                  >
                    {/* Header */}
                    <div
                      className="h-16 flex items-center justify-center"
                      style={{ backgroundColor: previewTheme.primary }}
                    >
                      <span className="text-white font-bold text-lg">
                        {restaurant?.name || "Restaurant"}
                      </span>
                    </div>

                    {/* Category Pills */}
                    <div className="p-3 flex gap-2">
                      <div
                        className="px-3 py-1 rounded-full text-xs text-white"
                        style={{ backgroundColor: previewTheme.primary }}
                      >
                        Starters
                      </div>
                      <div
                        className="px-3 py-1 rounded-full text-xs"
                        style={{
                          backgroundColor: previewTheme.secondary,
                          color: previewTheme.primary,
                        }}
                      >
                        Main
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="p-3 space-y-3">
                      {["Paneer Tikka", "Butter Naan"].map((item, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-2 rounded-lg"
                          style={{ backgroundColor: previewTheme.secondary }}
                        >
                          <div>
                            <div
                              className="text-sm font-medium"
                              style={{ color: previewTheme.primary }}
                            >
                              {item}
                            </div>
                            <div className="text-xs text-gray-500">
                              ₹{150 + i * 50}
                            </div>
                          </div>
                          <div
                            className="px-2 py-1 rounded text-xs text-white"
                            style={{ backgroundColor: previewTheme.accent }}
                          >
                            ADD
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
