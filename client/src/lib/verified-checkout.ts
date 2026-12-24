// Server-verified Razorpay checkout.
// 1. `verify-payment` edge function creates a Razorpay order (server sets the amount).
// 2. Razorpay Checkout collects the payment.
// 3. The signature is sent back to `verify-payment`, which checks it with the
//    key secret and only then activates the plan in the database.
// The browser never writes plan_type / plan_end_date in this flow.
import { supabase } from "@/lib/supabase";

export type VerifiedPlanType = "basic" | "standard" | "scale" | "pro";
export type VerifiedBillingCycle = "monthly" | "yearly";

interface CreateOrderResponse {
  order_id: string;
  amount: number; // paise
  currency: string;
  key_id: string;
  description: string;
}

export interface VerifiedPlanResult {
  plan_type: VerifiedPlanType;
  plan_end_date: string;
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("verify-payment", { body });
  if (error) {
    const ctx = (error as { context?: unknown }).context;
    let message = "Payment service is unavailable. Please try again.";
    if (ctx instanceof Response) {
      try {
        const payload = await ctx.json();
        if (payload?.message) message = payload.message;
      } catch {
        /* keep default message */
      }
    }
    throw new Error(message);
  }
  return data as T;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    // Razorpay is injected on window by checkout.js
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PLAN_NAMES: Record<VerifiedPlanType, string> = { basic: "Starter", standard: "Growth", scale: "Scale", pro: "Ultra Pro" };

/** 'test' until Razorpay is connected (system_settings.payments_mode), then 'live'. */
export async function getPaymentsMode(): Promise<"test" | "live"> {
  const { data, error } = await (supabase as any).rpc("payments_mode");
  if (error) return "live";
  return data === "test" ? "test" : "live";
}

/**
 * Opens Razorpay Checkout for a server-created order and resolves once the
 * payment has been verified server-side and the plan is active.
 * Rejects with Error("dismissed") if the owner closes the checkout.
 */
export async function startVerifiedCheckout(opts: {
  planType: VerifiedPlanType;
  billingCycle?: VerifiedBillingCycle;
  prefill?: { email?: string; name?: string };
  themeColor?: string;
}): Promise<VerifiedPlanResult> {
  // Test mode (before Razorpay is connected): no real payment, the plan is activated by the database.
  if ((await getPaymentsMode()) === "test") {
    const cycle = opts.billingCycle ?? "monthly";
    const ok = window.confirm(
      `Test mode: payments are not connected yet.\n\nActivate the ${PLAN_NAMES[opts.planType]} plan (${cycle}) without paying?`,
    );
    if (!ok) throw new Error("dismissed");
    const { data, error } = await (supabase as any).rpc("activate_plan_test_mode", {
      p_plan_type: opts.planType,
      p_billing_cycle: cycle,
    });
    if (error) throw new Error(error.message || "Could not activate the plan");
    return { plan_type: data.plan_type, plan_end_date: data.plan_end_date };
  }

  const loaded = await loadRazorpayScript();
  if (!loaded) throw new Error("Failed to load payment gateway. Please try again.");

  const order = await call<CreateOrderResponse>({
    action: "create_order",
    plan_type: opts.planType,
    billing_cycle: opts.billingCycle ?? "monthly",
  });

  return new Promise<VerifiedPlanResult>((resolve, reject) => {
    const RazorpayCtor = (window as any).Razorpay;
    const rzp = new RazorpayCtor({
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency,
      name: "Digital Menu",
      description: order.description,
      prefill: opts.prefill ?? {},
      theme: { color: opts.themeColor ?? "#b45309" },
      handler: (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        call<VerifiedPlanResult>({
          action: "verify",
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        }).then(resolve, reject);
      },
      modal: { ondismiss: () => reject(new Error("dismissed")) },
    });
    rzp.open();
  });
}
