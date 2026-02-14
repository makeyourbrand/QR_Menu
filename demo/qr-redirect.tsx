import { useEffect } from "react";
import { QR_CONFIG } from "@demo/qr-config";

/**
 * QR Redirect Page
 * 
 * This page acts as the permanent target for the QR code.
 * When scanned, it reads the targetPath from qr-config.ts
 * and redirects the user accordingly.
 * 
 * To change where the QR code redirects to, just update
 * the targetPath in demo/qr-config.ts — no need to
 * regenerate or reprint the QR code.
 */
export default function QRRedirectPage() {
  useEffect(() => {
    const { targetPath } = QR_CONFIG;
    
    // If it's an external URL, redirect directly
    if (targetPath.startsWith("http://") || targetPath.startsWith("https://")) {
      window.location.href = targetPath;
    } else {
      // Internal path — use window.location for full page navigation
      window.location.href = targetPath;
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#2C5F2D]/5 via-white to-[#2C5F2D]/10">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#2C5F2D] mx-auto" />
        <p className="text-gray-600 text-sm">Redirecting to menu...</p>
      </div>
    </div>
  );
}
