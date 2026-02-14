/**
 * Dynamic QR Code Configuration
 * 
 * The QR code always points to a fixed redirect route (/qr).
 * Change the targetPath below to redirect the QR code to a different page.
 * The QR code image itself never needs to change.
 * 
 * Examples:
 *   "/demo"           → Demo menu page
 *   "/menu/abc123"    → A specific restaurant's menu
 *   "/pricing"        → Pricing page
 *   "https://..."     → Any external URL
 */
export const QR_CONFIG = {
  /** The path/URL that scanning the QR code will redirect to */
  targetPath: "/demo",
  
  /** Restaurant name shown on the QR display page */
  restaurantName: "MakeYourBrand",
  
  /** Tagline shown below QR code */
  tagline: "Scan to view our digital menu",
};
