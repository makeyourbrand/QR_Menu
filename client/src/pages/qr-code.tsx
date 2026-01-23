import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Download, Share2, Copy, Check, Lightbulb } from "lucide-react";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { QRCodeCanvas } from "qrcode.react";
import { SubscriptionGuard } from "@/components/subscription-guard";

// Preset color themes
const COLOR_PRESETS = [
  { id: "black", name: "Classic", fg: "#000000", bg: "#FFFFFF" },
  { id: "blue", name: "Ocean", fg: "#1E40AF", bg: "#FFFFFF" },
  { id: "green", name: "Forest", fg: "#166534", bg: "#FFFFFF" },
  { id: "purple", name: "Royal", fg: "#7C3AED", bg: "#FFFFFF" },
  { id: "red", name: "Ruby", fg: "#DC2626", bg: "#FFFFFF" },
  { id: "orange", name: "Sunset", fg: "#EA580C", bg: "#FFFFFF" },
  { id: "teal", name: "Teal", fg: "#0D9488", bg: "#FFFFFF" },
  { id: "pink", name: "Pink", fg: "#DB2777", bg: "#FFFFFF" },
];

export default function QRCodePage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const qrRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // QR customization state
  const [selectedColor, setSelectedColor] = useState("black");
  const [customFgColor, setCustomFgColor] = useState("#000000");
  const [customBgColor, setCustomBgColor] = useState("#FFFFFF");
  const [useCustomColors, setUseCustomColors] = useState(false);
  const [includeLogo, setIncludeLogo] = useState(false);
  const [qrSize, setQrSize] = useState(256);

  // Fetch user's restaurant
  const { data: restaurants = [] } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];
  const menuUrl = restaurant
    ? `${window.location.origin}/menu/${restaurant.id}`
    : "";
  const logoUrl = restaurant?.logo_url;

  // Get current colors
  const currentColors = useCustomColors
    ? { fg: customFgColor, bg: customBgColor }
    : COLOR_PRESETS.find((c) => c.id === selectedColor) || COLOR_PRESETS[0];

  const handleDownloadPNG = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;

    // Create a new canvas with padding
    const padding = 40;
    const newCanvas = document.createElement("canvas");
    newCanvas.width = canvas.width + padding * 2;
    newCanvas.height = canvas.height + padding * 2;
    const ctx = newCanvas.getContext("2d");

    if (ctx) {
      // Fill background
      ctx.fillStyle = useCustomColors ? customBgColor : currentColors.bg;
      ctx.fillRect(0, 0, newCanvas.width, newCanvas.height);

      // Draw QR code
      ctx.drawImage(canvas, padding, padding);

      // Download
      const link = document.createElement("a");
      link.download = `${restaurant?.name || "menu"}-qr-code.png`;
      link.href = newCanvas.toDataURL("image/png");
      link.click();
    }

    toast({
      title: "Downloaded!",
      description: "QR code has been saved as PNG.",
    });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Link Copied!",
        description: "Menu link has been copied to clipboard.",
      });
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${restaurant?.name} Menu`,
          text: `Check out our digital menu!`,
          url: menuUrl,
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      handleCopyLink();
    }
  };

  if (!restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary/30 via-background to-secondary/20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <SubscriptionGuard>
      <DashboardLayout
        title="QR Code Generator"
        description="Create and customize your restaurant's QR code"
      >
      <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
        {/* QR Code Preview */}
        <Card className="order-1 lg:order-1">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Preview</CardTitle>
            <CardDescription>
              This is how your QR code will look
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-6">
            <div
              ref={qrRef}
              className="p-4 md:p-6 bg-white rounded-2xl shadow-lg border"
              style={{
                backgroundColor: useCustomColors
                  ? customBgColor
                  : currentColors.bg,
              }}
            >
              <QRCodeCanvas
                value={menuUrl}
                size={qrSize}
                level="H"
                marginSize={2}
                fgColor={useCustomColors ? customFgColor : currentColors.fg}
                bgColor={useCustomColors ? customBgColor : currentColors.bg}
                imageSettings={
                  includeLogo && logoUrl
                    ? {
                        src: logoUrl,
                        height: qrSize * 0.2,
                        width: qrSize * 0.2,
                        excavate: true,
                      }
                    : undefined
                }
              />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-medium text-base md:text-lg">
                {restaurant.name}
              </h3>
              <p className="text-muted-foreground text-sm">Scan to view menu</p>
            </div>

            {/* Menu URL */}
            <div className="w-full p-3 bg-secondary rounded-lg flex items-center gap-2">
              <input
                type="text"
                value={menuUrl}
                readOnly
                className="flex-1 bg-transparent text-xs md:text-sm truncate outline-none"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyLink}
                className="shrink-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <Button onClick={handleDownloadPNG} className="flex-1">
                <Download className="mr-2 h-4 w-4" />
                Download PNG
              </Button>
              <Button
                variant="outline"
                onClick={handleShare}
                className="flex-1"
              >
                <Share2 className="mr-2 h-4 w-4" />
                Share
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Customization Options */}
        <div className="space-y-4 md:space-y-6 order-2 lg:order-2">
          {/* Size */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base md:text-lg">Size</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-2 md:gap-3">
                {[200, 256, 320, 400].map((size) => (
                  <Button
                    key={size}
                    variant={qrSize === size ? "default" : "outline"}
                    onClick={() => setQrSize(size)}
                    className="text-xs md:text-sm"
                    size="sm"
                  >
                    {size}px
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Color Presets */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base md:text-lg">
                Color Theme
              </CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Choose a preset or use custom colors
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Preset Colors */}
              <div className="grid grid-cols-4 gap-2 md:gap-3">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color.id}
                    onClick={() => {
                      setSelectedColor(color.id);
                      setUseCustomColors(false);
                    }}
                    className={`p-2 md:p-3 rounded-lg border-2 transition-all ${
                      !useCustomColors && selectedColor === color.id
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-transparent hover:border-muted"
                    }`}
                    style={{ backgroundColor: color.bg }}
                  >
                    <div
                      className="w-full h-6 md:h-8 rounded"
                      style={{ backgroundColor: color.fg }}
                    />
                    <p className="text-[10px] md:text-xs mt-1 text-center truncate">
                      {color.name}
                    </p>
                  </button>
                ))}
              </div>

              {/* Custom Colors Toggle */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div>
                  <Label className="text-sm">Custom Colors</Label>
                  <p className="text-xs text-muted-foreground">Pick your own</p>
                </div>
                <Switch
                  checked={useCustomColors}
                  onCheckedChange={setUseCustomColors}
                />
              </div>

              {/* Custom Color Pickers */}
              {useCustomColors && (
                <div className="grid grid-cols-2 gap-3 md:gap-4 pt-4">
                  <div className="space-y-2">
                    <Label className="text-xs md:text-sm">QR Color</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={customFgColor}
                        onChange={(e) => setCustomFgColor(e.target.value)}
                        className="w-10 h-10 rounded cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={customFgColor}
                        onChange={(e) => setCustomFgColor(e.target.value)}
                        className="flex-1 px-2 py-1 border rounded-md text-xs uppercase"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs md:text-sm">Background</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={customBgColor}
                        onChange={(e) => setCustomBgColor(e.target.value)}
                        className="w-10 h-10 rounded cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={customBgColor}
                        onChange={(e) => setCustomBgColor(e.target.value)}
                        className="flex-1 px-2 py-1 border rounded-md text-xs uppercase"
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Logo */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base md:text-lg">
                Restaurant Logo
              </CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Add your logo to the center of the QR code
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 md:gap-4">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo"
                      className="w-10 h-10 md:w-12 md:h-12 rounded-lg object-cover border"
                    />
                  ) : (
                    <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground text-xs">
                      No logo
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-sm">Include Logo</p>
                    <p className="text-xs text-muted-foreground">
                      {logoUrl ? "Logo in center" : "Add logo in profile"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={includeLogo}
                  onCheckedChange={setIncludeLogo}
                  disabled={!logoUrl}
                />
              </div>
            </CardContent>
          </Card>

          {/* Tips */}
          <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <CardContent className="pt-4 md:pt-6">
              <div className="flex items-start gap-3">
                <Lightbulb className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-sm mb-2">
                    Tips for best results
                  </h4>
                  <ul className="text-xs md:text-sm text-muted-foreground space-y-1">
                    <li>• Use high contrast colors for better scanning</li>
                    <li>• Test the QR code before printing</li>
                    <li>• Larger sizes work better for posters</li>
                    <li>• Keep the logo small to maintain scannability</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      </DashboardLayout>
    </SubscriptionGuard>
  );
}
