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
import { Input } from "@/components/ui/input";
import {
  Download,
  Share2,
  Copy,
  Check,
  Lightbulb,
  Plus,
  Trash2,
  Lock,
  ArrowRight,
  Grid3X3,
} from "lucide-react";
import { useState, useRef, useCallback, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import * as api from "@/lib/api";
import { encryptTableNumber } from "@/lib/table-cipher";
import { QRCodeCanvas } from "qrcode.react";
import { SubscriptionGuard } from "@/components/subscription-guard";
import { useSubscription } from "@/hooks/use-subscription";
import { Link } from "wouter";
import JSZip from "jszip";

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
  const hiddenQrContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // QR customization state
  const [selectedColor, setSelectedColor] = useState("black");
  const [customFgColor, setCustomFgColor] = useState("#000000");
  const [customBgColor, setCustomBgColor] = useState("#FFFFFF");
  const [useCustomColors, setUseCustomColors] = useState(false);
  const [includeLogo, setIncludeLogo] = useState(false);
  const [qrSize, setQrSize] = useState(256);

  // Table number state
  const [tableNumbers, setTableNumbers] = useState<number[]>([1]);
  const [activeTable, setActiveTable] = useState<number>(1);
  const [tableCountInput, setTableCountInput] = useState<string>("1");
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);

  // Subscription
  const { isStandardOrHigher } = useSubscription();

  // Fetch user's restaurant
  const { data: restaurants = [] } = useQuery({
    queryKey: ["restaurants"],
    queryFn: api.getMyRestaurants,
    enabled: !!user,
  });

  const restaurant = restaurants[0];

  const queryClient = useQueryClient();

  // Load QR settings from restaurant on mount
  useEffect(() => {
    if (restaurant) {
      if (restaurant.qr_selected_preset) setSelectedColor(restaurant.qr_selected_preset);
      if (restaurant.qr_fg_color) setCustomFgColor(restaurant.qr_fg_color);
      if (restaurant.qr_bg_color) setCustomBgColor(restaurant.qr_bg_color);
      if (restaurant.qr_use_custom !== undefined) setUseCustomColors(!!restaurant.qr_use_custom);
      if (restaurant.qr_include_logo !== undefined) setIncludeLogo(!!restaurant.qr_include_logo);
      if (restaurant.qr_size) setQrSize(restaurant.qr_size);
      if (restaurant.qr_tables && restaurant.qr_tables.length > 0) {
        setTableNumbers(restaurant.qr_tables);
        setActiveTable(restaurant.qr_tables[0]);
        setTableCountInput(restaurant.qr_tables.length.toString());
      }
    }
  }, [restaurant]);

  const saveSettingsMutation = useMutation({
    mutationFn: (updates: any) => api.updateRestaurant(restaurant.id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Settings Saved",
        description: "QR code customization settings have been saved successfully.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Save Failed",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  const handleSaveSettings = () => {
    if (!restaurant) return;
    saveSettingsMutation.mutate({
      qr_tables: tableNumbers,
      qr_fg_color: customFgColor,
      qr_bg_color: customBgColor,
      qr_use_custom: useCustomColors,
      qr_selected_preset: selectedColor,
      qr_include_logo: includeLogo,
      qr_size: qrSize,
    });
  };

  // Build menu URL with optional table number
  const buildMenuUrl = (tableNum?: number) => {
    if (!restaurant) return "";
    const base = `${window.location.origin}/menu/${restaurant.id}`;
    if (isStandardOrHigher && tableNum) {
      const cipherText = encryptTableNumber(tableNum, restaurant.id);
      return `${base}?table=${cipherText}`;
    }
    return base;
  };

  const menuUrl = buildMenuUrl(isStandardOrHigher ? activeTable : undefined);
  const logoUrl = restaurant?.logo_url;

  // Get current colors
  const currentColors = useCustomColors
    ? { fg: customFgColor, bg: customBgColor }
    : COLOR_PRESETS.find((c) => c.id === selectedColor) || COLOR_PRESETS[0];

  const fgColor = useCustomColors ? customFgColor : currentColors.fg;
  const bgColor = useCustomColors ? customBgColor : currentColors.bg;

  const handleAddTable = () => {
    const nextNum =
      tableNumbers.length > 0 ? Math.max(...tableNumbers) + 1 : 1;
    setTableNumbers([...tableNumbers, nextNum]);
    setActiveTable(nextNum);
    toast({
      title: "Table Added",
      description: `Table ${nextNum} has been created.`,
    });
  };

  const handleRemoveTable = (num: number) => {
    if (tableNumbers.length <= 1) {
      toast({
        title: "Cannot Remove",
        description: "You need at least one table.",
        variant: "destructive",
      });
      return;
    }
    const updated = tableNumbers.filter((t) => t !== num);
    setTableNumbers(updated);
    if (activeTable === num) {
      setActiveTable(updated[0]);
    }
    toast({
      title: "Table Removed",
      description: `Table ${num} has been removed.`,
    });
  };

  const handleSetTableCount = () => {
    const count = parseInt(tableCountInput, 10);
    if (isNaN(count) || count < 1) {
      toast({
        title: "Invalid Number",
        description: "Please enter a number of 1 or more.",
        variant: "destructive",
      });
      return;
    }
    if (count > 50) {
      toast({
        title: "Too Many Tables",
        description: "Maximum 50 tables allowed.",
        variant: "destructive",
      });
      return;
    }
    const tables = Array.from({ length: count }, (_, i) => i + 1);
    setTableNumbers(tables);
    setActiveTable(1);
    setTableCountInput(String(count));
    toast({
      title: "Tables Updated",
      description: `Set to ${count} table${count > 1 ? "s" : ""}.`,
    });
  };

  // Helper: create a branded canvas from a source QR canvas
  const createBrandedCanvas = useCallback(
    (sourceCanvas: HTMLCanvasElement, tableNum?: number) => {
      const padding = 40;
      const brandingHeight = 32;
      const tableHeight = tableNum != null ? 32 : 0;
      const out = document.createElement("canvas");
      out.width = sourceCanvas.width + padding * 2;
      out.height =
        sourceCanvas.height + padding * 2 + brandingHeight + tableHeight;
      const ctx = out.getContext("2d")!;

      // Background
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, out.width, out.height);

      // "makeabrand" branding at top
      ctx.fillStyle = fgColor;
      ctx.font = "bold 16px 'Inter', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("makeabrand", out.width / 2, padding + 18);

      // QR code
      ctx.drawImage(sourceCanvas, padding, padding + brandingHeight);

      // "Table No. X" at bottom
      if (tableNum != null) {
        ctx.fillStyle = fgColor;
        ctx.font = "bold 18px 'Inter', 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `Table No. ${tableNum}`,
          out.width / 2,
          padding + brandingHeight + sourceCanvas.height + 24
        );
      }

      return out;
    },
    [fgColor, bgColor]
  );

  const handleDownloadPNG = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;

    const branded = createBrandedCanvas(
      canvas,
      isStandardOrHigher ? activeTable : undefined
    );

    const link = document.createElement("a");
    const tableLabel = isStandardOrHigher ? `-table-${activeTable}` : "";
    link.download = `${restaurant?.name || "menu"}${tableLabel}-qr-code.png`;
    link.href = branded.toDataURL("image/png");
    link.click();

    toast({
      title: "Downloaded!",
      description: `QR code${isStandardOrHigher ? ` for Table ${activeTable}` : ""} has been saved as PNG.`,
    });
  };

  // Button just sets the flag — the actual download happens in useEffect below
  const handleDownloadAllPNG = () => {
    if (!restaurant) return;
    setIsDownloadingAll(true);
  };

  // Once isDownloadingAll is true, React renders the hidden QR canvases.
  // This effect fires after that render, creates a ZIP with individual PNGs.
  useEffect(() => {
    if (!isDownloadingAll || !restaurant) return;

    const timer = setTimeout(async () => {
      try {
        const container = hiddenQrContainerRef.current;
        if (!container) throw new Error("Hidden container not found");

        const canvases = container.querySelectorAll("canvas");
        if (canvases.length === 0) throw new Error("No QR canvases rendered");

        const zip = new JSZip();

        tableNumbers.forEach((tableNum, i) => {
          if (!canvases[i]) return;
          const branded = createBrandedCanvas(canvases[i], tableNum);
          // Convert canvas to base64 PNG data (strip the data:image/png;base64, prefix)
          const dataUrl = branded.toDataURL("image/png");
          const base64 = dataUrl.split(",")[1];
          zip.file(`Table-${tableNum}-qr.png`, base64, { base64: true });
        });

        // Generate and download ZIP
        const blob = await zip.generateAsync({ type: "blob" });
        const link = document.createElement("a");
        link.download = `${restaurant.name}-table-qr-codes.zip`;
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);

        toast({
          title: "All QR Codes Downloaded!",
          description: `${tableNumbers.length} table QR codes saved as a ZIP folder.`,
        });
      } catch (err) {
        console.error("Failed to generate QR ZIP:", err);
        toast({
          title: "Download Failed",
          description: "Could not generate QR codes. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsDownloadingAll(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [isDownloadingAll]);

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
              {/* Table Selector — Growth/Ultra Pro only */}
              {isStandardOrHigher && (
                <div className="w-full">
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-sm font-medium">Select Table</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAddTable}
                      className="gap-1 h-8 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Table
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tableNumbers.map((num) => (
                      <div key={num} className="relative group">
                        <button
                          onClick={() => setActiveTable(num)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            activeTable === num
                              ? "bg-primary text-primary-foreground shadow-md"
                              : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                          }`}
                        >
                          Table {num}
                        </button>
                        {tableNumbers.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveTable(num);
                            }}
                            className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* QR Code with Branding */}
              <div
                ref={qrRef}
                className="p-4 md:p-6 bg-white rounded-2xl shadow-lg border"
                style={{ backgroundColor: bgColor }}
              >
                {/* makeabrand branding - top */}
                <p
                  className="text-center font-bold text-sm tracking-wider mb-3"
                  style={{
                    color: fgColor,
                    fontFamily: "'Inter', 'Segoe UI', sans-serif",
                  }}
                >
                  makeabrand
                </p>

                <QRCodeCanvas
                  value={menuUrl}
                  size={qrSize}
                  level="H"
                  marginSize={2}
                  fgColor={fgColor}
                  bgColor={bgColor}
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

                {/* Table No. label - bottom (Growth/Ultra Pro only) */}
                {isStandardOrHigher && (
                  <p
                    className="text-center font-bold text-base mt-3"
                    style={{
                      color: fgColor,
                      fontFamily: "'Inter', 'Segoe UI', sans-serif",
                    }}
                  >
                    Table No. {activeTable}
                  </p>
                )}
              </div>

              <div className="text-center space-y-1">
                <h3 className="font-medium text-base md:text-lg">
                  {restaurant.name}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {isStandardOrHigher
                    ? `Scan to view menu — Table ${activeTable}`
                    : "Scan to view menu"}
                </p>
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

              {/* Table Count + Download All — Growth/Ultra Pro only */}
              {isStandardOrHigher && (
                <div className="w-full space-y-3">
                  {/* How many tables? */}
                  <div className="flex items-center gap-3">
                    <Label className="text-sm font-medium whitespace-nowrap">
                      How many tables?
                    </Label>
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={tableCountInput}
                        onChange={(e) => setTableCountInput(e.target.value)}
                        className="w-20 h-9 px-3 text-sm border rounded-lg text-center outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSetTableCount}
                        className="h-9"
                      >
                        Set
                      </Button>
                    </div>
                  </div>

                  {/* Download All */}
                  <Button
                    variant="outline"
                    onClick={handleDownloadAllPNG}
                    disabled={isDownloadingAll}
                    className="w-full gap-2"
                  >
                    {isDownloadingAll ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Generating {tableNumbers.length} QR codes...
                      </>
                    ) : (
                      <>
                        <Grid3X3 className="h-4 w-4" />
                        Download All {tableNumbers.length} Table QR Codes
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Upgrade Prompt for Starter users */}
              {!isStandardOrHigher && (
                <div className="w-full p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                      <Lock className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm text-amber-900">
                        Unlock Table-wise QR Codes
                      </p>
                      <p className="text-xs text-amber-700 mt-0.5">
                        Upgrade to Growth plan to create unique QR codes for
                        each table
                      </p>
                      <Link href="/dashboard/subscription">
                        <Button
                          size="sm"
                          className="mt-2 h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white gap-1"
                        >
                          Upgrade Now
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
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
                    <p className="text-xs text-muted-foreground">
                      Pick your own
                    </p>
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
                      <div className="flex items-center gap-2">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden border shrink-0">
                          <input
                            type="color"
                            value={customFgColor}
                            onChange={(e) => setCustomFgColor(e.target.value)}
                            className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
                          />
                        </div>
                        <Input
                          type="text"
                          value={customFgColor}
                          onChange={(e) => setCustomFgColor(e.target.value)}
                          className="flex-1 uppercase font-mono text-xs h-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs md:text-sm">Background</Label>
                      <div className="flex items-center gap-2">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden border shrink-0">
                          <input
                            type="color"
                            value={customBgColor}
                            onChange={(e) => setCustomBgColor(e.target.value)}
                            className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
                          />
                        </div>
                        <Input
                          type="text"
                          value={customBgColor}
                          onChange={(e) => setCustomBgColor(e.target.value)}
                          className="flex-1 uppercase font-mono text-xs h-10"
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
                      <li>
                        • Keep the logo small to maintain scannability
                      </li>
                      {isStandardOrHigher && (
                        <li>
                          • Print table-specific QR codes for each table
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Save Settings */}
            <Button
              className="w-full h-11 text-sm font-semibold shadow-sm"
              onClick={handleSaveSettings}
              disabled={saveSettingsMutation.isPending}
            >
              {saveSettingsMutation.isPending ? "Saving Settings..." : "Save QR Code Settings"}
            </Button>
          </div>
        </div>

        {/* Hidden QR canvases for bulk download */}
        {isStandardOrHigher && isDownloadingAll && (
          <div
            ref={hiddenQrContainerRef}
            style={{
              position: "absolute",
              left: "-9999px",
              top: "-9999px",
              opacity: 0,
              pointerEvents: "none",
            }}
          >
            {tableNumbers.map((num) => (
              <div key={num} data-table={num}>
                <QRCodeCanvas
                  value={buildMenuUrl(num)}
                  size={qrSize}
                  level="H"
                  marginSize={2}
                  fgColor={fgColor}
                  bgColor={bgColor}
                />
              </div>
            ))}
          </div>
        )}
      </DashboardLayout>
    </SubscriptionGuard>
  );
}
