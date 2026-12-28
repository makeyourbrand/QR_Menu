// One place for plan names and what each plan unlocks.
// Stored plan_type values: basic = Starter, standard = Growth, scale = Scale, pro = Ultra Pro.
export type PlanType = "basic" | "standard" | "scale" | "pro";

export const PLAN_NAMES: Record<PlanType, string> = {
  basic: "Starter",
  standard: "Growth",
  scale: "Scale",
  pro: "Ultra Pro",
};

// Monthly and yearly prices in ₹ (yearly = 10% off; Ultra Pro yearly = ₹99,999).
export const PLAN_PRICES: Record<PlanType, { monthly: number; yearly?: number }> = {
  basic: { monthly: 199, yearly: 2149 },
  standard: { monthly: 499, yearly: 5389 },
  scale: { monthly: 2899, yearly: 31309 },
  pro: { monthly: 9999, yearly: 99999 },
};

/** Table ordering, order board, WhatsApp updates, themes, analytics. */
export const hasOrdering = (plan?: string | null) => plan === "standard" || plan === "scale" || plan === "pro";
export const isPaidPlan = (plan?: string | null) => plan === "basic" || hasOrdering(plan);
export const planName = (plan?: string | null) => (plan && (PLAN_NAMES as Record<string, string>)[plan]) || "Starter";
