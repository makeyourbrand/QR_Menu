import { useState, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, Share2, Copy, Check, ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QR_CONFIG } from "./qr-config";
import { Link } from "wouter";

/**
 * Demo QR Code Display Page
 * 
 * Shows a beautiful, downloadable QR code that always points to
 * the /qr redirect route. The redirect destination is configured
 * in demo/qr-config.ts — change the targetPath there to make the
 * same QR code point anywhere, without regenerating it.
 */
export default function DemoQRPage() {
  const qrRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [qrSize] = useState(280);

  // The QR code always encodes the redirect route
  const qrUrl = `${window.location.origin}/qr`;
  const { restaurantName, tagline, targetPath } = QR_CONFIG;

  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;

    const padding = 48;
    const textHeight = 80;
    const newCanvas = document.createElement("canvas");
    newCanvas.width = canvas.width + padding * 2;
    newCanvas.height = canvas.height + padding * 2 + textHeight;
    const ctx = newCanvas.getContext("2d");

    if (ctx) {
      // Background
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, newCanvas.width, newCanvas.height);

      // QR code
      ctx.drawImage(canvas, padding, padding);

      // Restaurant name
      ctx.fillStyle = "#2C5F2D";
      ctx.font = "bold 22px 'Inter', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(restaurantName, newCanvas.width / 2, canvas.height + padding + 36);

      // Tagline
      ctx.fillStyle = "#6B7280";
      ctx.font = "14px 'Inter', 'Segoe UI', sans-serif";
      ctx.fillText(tagline, newCanvas.width / 2, canvas.height + padding + 58);

      // Download
      const link = document.createElement("a");
      link.download = `${restaurantName.replace(/\s+/g, "-").toLowerCase()}-qr-code.png`;
      link.href = newCanvas.toDataURL("image/png");
      link.click();
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select and copy
      const input = document.createElement("input");
      input.value = qrUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${restaurantName} - Digital Menu`,
          text: tagline,
          url: qrUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 via-white to-[#2C5F2D]/5 flex flex-col">
      {/* Header */}
      <div className="p-4 flex items-center justify-between max-w-lg mx-auto w-full">
        <Link href="/demo">
          <button className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Demo
          </button>
        </Link>
        <Link href="/">
          <button className="text-sm text-[#2C5F2D] font-medium hover:underline">
            MakeYourBrand
          </button>
        </Link>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-sm w-full space-y-8">
          {/* QR Card */}
          <div className="bg-white rounded-3xl shadow-xl shadow-black/5 border border-gray-100 overflow-hidden">
            {/* Green Header Accent */}
            <div className="h-2 bg-gradient-to-r from-[#2C5F2D] via-[#3d7a3e] to-[#2C5F2D]" />
            
            <div className="p-8 flex flex-col items-center space-y-6">
              {/* QR Code */}
              <div
                ref={qrRef}
                className="p-4 bg-white rounded-2xl"
              >
                <QRCodeCanvas
                  value={qrUrl}
                  size={qrSize}
                  level="H"
                  marginSize={2}
                  fgColor="#2C5F2D"
                  bgColor="#FFFFFF"
                />
              </div>

              {/* Info */}
              <div className="text-center space-y-1">
                <h1 className="text-2xl font-bold text-[#2C5F2D]">
                  {restaurantName}
                </h1>
                <p className="text-gray-500 text-sm">{tagline}</p>
              </div>

              {/* URL Display */}
              <div className="w-full p-3 bg-gray-50 rounded-xl flex items-center gap-2 border border-gray-100">
                <ExternalLink className="h-4 w-4 text-gray-400 shrink-0" />
                <span className="flex-1 text-xs text-gray-600 truncate font-mono">
                  {qrUrl}
                </span>
                <button
                  onClick={handleCopy}
                  className="shrink-0 p-1 hover:bg-gray-200 rounded transition-colors"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4 text-gray-500" />
                  )}
                </button>
              </div>

              {/* Currently redirects to */}
              <div className="w-full text-center">
                <p className="text-xs text-gray-400">
                  Currently redirects to: <span className="text-[#2C5F2D] font-medium">{targetPath}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleDownload}
              className="flex-1 h-12 bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl shadow-lg shadow-[#2C5F2D]/20 transition-all"
            >
              <Download className="mr-2 h-4 w-4" />
              Download QR
            </Button>
            <Button
              variant="outline"
              onClick={handleShare}
              className="flex-1 h-12 border-2 border-gray-200 hover:border-gray-300 rounded-xl transition-all"
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
          </div>

          {/* Info Note */}
          <div className="bg-[#2C5F2D]/5 border border-[#2C5F2D]/10 rounded-xl p-4">
            <p className="text-xs text-gray-600 leading-relaxed">
              <span className="font-semibold text-[#2C5F2D]">💡 Dynamic QR Code:</span>{" "}
              This QR code always points to <code className="bg-white px-1 py-0.5 rounded text-[10px]">/qr</code> which
              redirects to the configured page. Change the destination anytime in{" "}
              <code className="bg-white px-1 py-0.5 rounded text-[10px]">demo/qr-config.ts</code> without
              reprinting the QR code.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
