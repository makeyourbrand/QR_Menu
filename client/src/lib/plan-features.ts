// What each plan includes. One source for the pricing cards and the comparison table.
export type PlanKey = "starter" | "growth" | "scale" | "ultra";

export const PLAN_ORDER: PlanKey[] = ["starter", "growth", "scale", "ultra"];

export const PLAN_LABELS: Record<PlanKey, string> = {
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
  ultra: "Ultra Pro",
};

/** Card copy: what you get (in plain words) and what you don't. */
export const PLAN_CARDS: Record<PlanKey, { tagline: string; heading?: string; includes: string[]; missing: string[] }> = {
  starter: {
    tagline: "Your digital QR menu",
    includes: [
      "1 QR code menu for your cafe",
      "Edit items, prices and photos anytime",
      "Add food photos",
      "Availability toggles: sold-out items are shown as unavailable",
      "Unlimited products",
      "First month free",
    ],
    missing: ["Multiple QR codes", "Custom themes", "Table ordering", "Takeout orders"],
  },
  growth: {
    tagline: "Menu plus table ordering",
    heading: "Everything in Starter, plus",
    includes: [
      "Multiple QR codes: one for every table",
      "Table ordering: orders arrive with the table number",
      "Takeout orders",
      "Custom themes and colours",
      "Order management dashboard with live alerts",
      "Order tickets with a unique token per order",
      "WhatsApp order updates to guests",
      "Online payment options for guests",
      "Analytics dashboard",
    ],
    missing: ["Inventory management", "Staff accounts", "Priority support", "AI assistant"],
  },
  scale: {
    tagline: "For busier cafes and restaurants",
    heading: "Everything in Growth, plus",
    includes: [
      "Priority support",
      "Advanced order and ticket management",
      "Counter-only items (cigarettes, drinks) on the bill",
      "Daily sales reports and Excel export",
      "Discounts and offer codes",
      "Guest feedback and ratings",
    ],
    missing: ["Kitchen screen, inventory and staff logins", "More than one outlet", "Guest offers on WhatsApp", "AI assistant"],
  },
  ultra: {
    tagline: "For chains and busy kitchens, run with AI",
    heading: "Everything in Scale, plus",
    includes: [
      "Staff logins with roles: manager, kitchen, cashier",
      "Kitchen screen that reads new tickets aloud",
      "Inventory with recipes: stock goes down as orders come in",
      "Low-stock alerts and supplier orders on WhatsApp",
      "More than one outlet, with combined sales",
      "Guest list with welcome and birthday offers",
      "WhatsApp offer campaigns to your guests",
      "Order alerts, daily brief and a chat bot on your WhatsApp",
      "AI assistant connected to your business",
      "Custom theme designed around your restaurant's look",
    ],
    missing: [],
  },
};

/** Comparison table: each row says which plans include it (true), or a short value. */
export type Cell = boolean | string;
export const COMPARE: { group: string; rows: { label: string; cells: Record<PlanKey, Cell> }[] }[] = [
  {
    group: "Menu",
    rows: [
      { label: "QR code menu", cells: { starter: "1 QR code", growth: "One per table", scale: "One per table", ultra: "One per table" } },
      { label: "Unlimited products", cells: { starter: true, growth: true, scale: true, ultra: true } },
      { label: "Edit items anytime", cells: { starter: true, growth: true, scale: true, ultra: true } },
      { label: "Food photos", cells: { starter: true, growth: true, scale: true, ultra: true } },
      { label: "Availability toggles", cells: { starter: true, growth: true, scale: true, ultra: true } },
      { label: "Custom themes and colours", cells: { starter: false, growth: true, scale: true, ultra: "AI-made for you" } },
    ],
  },
  {
    group: "Orders",
    rows: [
      { label: "Table ordering", cells: { starter: false, growth: true, scale: true, ultra: true } },
      { label: "Takeout orders", cells: { starter: false, growth: true, scale: true, ultra: true } },
      { label: "Order management dashboard", cells: { starter: false, growth: true, scale: "Advanced", ultra: "Advanced" } },
      { label: "Order tickets and tokens", cells: { starter: false, growth: true, scale: true, ultra: true } },
      { label: "WhatsApp order updates", cells: { starter: false, growth: true, scale: true, ultra: true } },
      { label: "Kitchen screen with read-aloud", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Counter-only items on the bill", cells: { starter: false, growth: false, scale: true, ultra: true } },
      { label: "Online payment options", cells: { starter: false, growth: true, scale: true, ultra: true } },
    ],
  },
  {
    group: "Running the business",
    rows: [
      { label: "Analytics dashboard", cells: { starter: false, growth: true, scale: true, ultra: true } },
      { label: "Inventory with recipes and live stock", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Supplier orders on WhatsApp", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Staff logins with roles", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "More than one outlet", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Guest list, welcome and birthday offers", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "WhatsApp offer campaigns", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Owner WhatsApp: order alerts, brief, bot", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Sales reports and Excel export", cells: { starter: false, growth: false, scale: true, ultra: true } },
      { label: "Discounts and offer codes", cells: { starter: false, growth: false, scale: true, ultra: true } },
      { label: "Guest feedback and ratings", cells: { starter: false, growth: false, scale: true, ultra: true } },
      { label: "Priority support", cells: { starter: false, growth: false, scale: true, ultra: true } },
    ],
  },
  {
    group: "AI",
    rows: [
      { label: "AI daily brief", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "AI menu insights", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "AI inventory alerts", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "AI menu descriptions", cells: { starter: false, growth: false, scale: false, ultra: true } },
      { label: "Ask AI about your sales", cells: { starter: false, growth: false, scale: false, ultra: true } },
    ],
  },
];
