import type { Restaurant } from "@/lib/supabase";

// Theme type
export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
}

// Theme presets - Shared across themes.tsx and public-menu
export const PRESET_THEMES: Record<string, ThemeColors> = {
  default: { primary: "#2C5F2D", secondary: "#F5F5F5", accent: "#DAA520", background: "#FFFFFF" },
  classic_elegance: { primary: "#8B4513", secondary: "#F5F5DC", accent: "#DAA520", background: "#FFFAF0" },
  modern_minimal: { primary: "#1A1A1A", secondary: "#F8F8F8", accent: "#FF6B35", background: "#FFFFFF" },
  rustic_charm: { primary: "#5D4037", secondary: "#EFEBE9", accent: "#8BC34A", background: "#FFF8E1" },
  ocean_breeze: { primary: "#0077B6", secondary: "#CAF0F8", accent: "#00B4D8", background: "#F0F9FF" },
  nightlife: { primary: "#7C3AED", secondary: "#1F1F1F", accent: "#F472B6", background: "#0F0F0F" },
  fresh_garden: { primary: "#2E7D32", secondary: "#E8F5E9", accent: "#FFC107", background: "#FAFAFA" },
  spice_market: { primary: "#D84315", secondary: "#FBE9E7", accent: "#FF9800", background: "#FFF3E0" },
  tokyo_night: { primary: "#E91E63", secondary: "#FCE4EC", accent: "#00BCD4", background: "#FAFAFA" },
};

// Get theme colors for a restaurant
export function getRestaurantTheme(restaurant: Restaurant): ThemeColors {
  if (restaurant.use_custom_theme && restaurant.custom_primary_color) {
    return {
      primary: restaurant.custom_primary_color,
      secondary: restaurant.custom_secondary_color || "#F5F5F5",
      accent: restaurant.custom_accent_color || "#DAA520",
      background: restaurant.custom_background_color || "#FFFFFF",
    };
  }
  return PRESET_THEMES[restaurant.theme_preset || "default"] || PRESET_THEMES.default;
}
