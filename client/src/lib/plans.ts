// One place for plan names and what each plan unlocks.
// Stored plan_type values: basic = Starter, standard = Growth, scale = Scale, pro = Ultra Pro.
export type PlanType = "basic" | "standard" | "scale" | "pro";

export const PLAN_NAMES: Record<PlanType, string> = {
  basic: "Starter",
  standard: "Growth",
  scale: "Scale",
  pro: "Ultra Pro",
};

// Monthly and yearly prices in ₹ (yearly = 20% off; Ultra Pro is monthly only).
export const PLAN_PRICES: Record<PlanType, { monthly: number; yearly?: number }> = {
  basic: { monthly: 199, yearly: 1910 },
  standard: { monthly: 499, yearly: 4790 },
  scale: { monthly: 2899, yearly: 27830 },
  pro: { monthly: 10000 },
};

/** Table ordering, order board, WhatsApp updates, themes, analytics. */
export const hasOrdering = (plan?: string | null) => plan === "standard" || plan === "scale" || plan === "pro";
export const isPaidPlan = (plan?: string | null) => plan === "basic" || hasOrdering(plan);
export const planName = (plan?: string | null) => (plan && (PLAN_NAMES as Record<string, string>)[plan]) || "Starter";
