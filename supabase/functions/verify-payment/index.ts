// Server-verified Razorpay plan payments — Supabase Edge Function (Deno).
//
// Two actions (POST JSON, caller must be signed in):
//   { action: "create_order", plan_type: "basic" | "standard" | "scale" | "pro", billing_cycle?: "monthly" | "yearly" }
//      -> server decides the amount, creates a Razorpay order, stores it in plan_payments.
//      <- { order_id, amount, currency, key_id, plan_type, billing_cycle }
//   { action: "verify", razorpay_order_id, razorpay_payment_id, razorpay_signature }
//      -> checks HMAC-SHA256(order_id|payment_id, RAZORPAY_KEY_SECRET), checks the payment
//         (order, amount, currency, state) with Razorpay, captures it if only authorized,
//         then calls public.apply_plan_payment() (service role only) which marks the order
//         paid exactly once and activates/extends the plan in one transaction.
//      <- { plan_type, plan_start_date, plan_end_date, already_applied }
//
// Used for every paid plan: Starter ('basic'), Growth ('standard'), Scale ('scale'), Ultra Pro ('pro').
// The DB trigger restaurants_guard_plan stops owners writing plan fields themselves
// (migration 20261222000200_verified_payments_all_plans.sql).
//
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (never sent to the browser except key_id,
// which is public anyway).
import {
  adminClient,
  corsHeaders,
  getCallerRestaurant,
  HttpError,
  json,
} from "../_shared/auth.ts";

type PlanType = "basic" | "standard" | "scale" | "pro";
type Billing = "monthly" | "yearly";

// Server-side prices in PAISE (₹1 = 100 paise). These are the only amounts the
// server will charge; the browser never sends an amount. They must match what
// the UI shows (client/src/pages/pricing.tsx, subscription.tsx,
// components/subscription-guard.tsx, components/ultra-pro-plan-card.tsx):
//   Starter  ₹199/mo, yearly = round(199 × 12 × 0.9) = ₹2,149
//   Growth   ₹499/mo, yearly = round(499 × 12 × 0.9) = ₹5,389
//   Ultra Pro ₹9,999/mo, yearly ₹99,999
const PRICES_PAISE: Record<PlanType, Partial<Record<Billing, number>>> = {
  basic: { monthly: 19_900, yearly: 214_900 },
  standard: { monthly: 49_900, yearly: 538_900 },
  scale: { monthly: 289_900, yearly: 3_130_900 },
  pro: { monthly: 999_900, yearly: 9_999_900 },
};
const PLAN_LABEL: Record<PlanType, string> = { basic: "Starter", standard: "Growth", scale: "Scale", pro: "Ultra Pro" };

function priceInPaise(plan: unknown, billing: Billing): number | null {
  if (plan !== "basic" && plan !== "standard" && plan !== "scale" && plan !== "pro") return null;
  const paise = PRICES_PAISE[plan][billing];
  return typeof paise === "number" && Number.isInteger(paise) && paise > 0 ? paise : null;
}

function razorpayAuth(): { keyId: string; header: string; secret: string } {
  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const secret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !secret) {
    throw new HttpError(500, "payments_not_configured", "Online payment is not configured yet");
  }
  return { keyId, secret, header: "Basic " + btoa(`${keyId}:${secret}`) };
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

interface RazorpayPayment {
  order_id?: string;
  amount?: number;
  status?: string;
  currency?: string;
}

async function fetchPayment(authHeader: string, paymentId: string): Promise<RazorpayPayment> {
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: authHeader },
  });
  if (!res.ok) {
    console.error("Razorpay payment fetch failed", res.status);
    throw new HttpError(502, "payment_provider_error", "Could not confirm the payment. Please contact support.");
  }
  return await res.json() as RazorpayPayment;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    // deno-lint-ignore no-explicit-any
    let body: any;
    try {
      body = await req.json();
    } catch {
      throw new HttpError(400, "bad_request", "Request body must be JSON");
    }

    const admin = adminClient();
    const { restaurant } = await getCallerRestaurant(req, admin);
    const rzp = razorpayAuth();

    // ------------------------------------------------------------------ create_order
    if (body?.action === "create_order") {
      const planType = body.plan_type as PlanType;
      const billing: Billing = body.billing_cycle === "yearly" ? "yearly" : "monthly";
      const amountPaise = priceInPaise(planType, billing);
      if (!amountPaise) throw new HttpError(400, "bad_request", "Unknown plan or billing cycle");
      const amountInr = amountPaise / 100;

      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: { Authorization: rzp.header, "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `plan_${restaurant.id.slice(0, 8)}_${Date.now()}`.slice(0, 40),
          notes: { restaurant_id: restaurant.id, plan_type: planType, billing_cycle: billing },
        }),
      });
      if (!res.ok) {
        console.error("Razorpay order create failed", res.status, (await res.text()).slice(0, 300));
        throw new HttpError(502, "payment_provider_error", "Could not start the payment. Please try again.");
      }
      const order = await res.json() as { id: string; amount: number; currency: string };
      if (order.amount !== amountPaise || order.currency !== "INR") {
        console.error("Razorpay order amount mismatch", { expected: amountPaise, got: order.amount });
        throw new HttpError(502, "payment_provider_error", "Could not start the payment. Please try again.");
      }

      const { error } = await admin.from("plan_payments").insert({
        restaurant_id: restaurant.id,
        plan_type: planType,
        billing_cycle: billing,
        amount_inr: amountInr,
        razorpay_order_id: order.id,
      });
      if (error) {
        console.error("plan_payments insert failed:", error.message);
        throw new HttpError(500, "db_error", "Could not start the payment. Please try again.");
      }

      return json({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: rzp.keyId,
        plan_type: planType,
        billing_cycle: billing,
        description: `${PLAN_LABEL[planType]} Plan - ${billing === "yearly" ? "Yearly" : "Monthly"} Subscription`,
      });
    }

    // ------------------------------------------------------------------ verify
    if (body?.action === "verify") {
      const orderId = String(body.razorpay_order_id ?? "");
      const paymentId = String(body.razorpay_payment_id ?? "");
      const signature = String(body.razorpay_signature ?? "");
      if (!orderId || !paymentId || !signature) {
        throw new HttpError(400, "bad_request", "Missing payment details");
      }

      const { data: row, error: rowError } = await admin
        .from("plan_payments")
        .select("id, restaurant_id, plan_type, billing_cycle, amount_inr, status, razorpay_payment_id, plan_end_date")
        .eq("razorpay_order_id", orderId)
        .eq("restaurant_id", restaurant.id)
        .maybeSingle();
      if (rowError) throw new HttpError(500, "db_error", "Could not verify the payment");
      if (!row) throw new HttpError(404, "order_not_found", "Payment order not found");

      // 1. Signature check (proves Razorpay issued this payment for this order).
      const expected = await hmacSha256Hex(rzp.secret, `${orderId}|${paymentId}`);
      if (!timingSafeEqual(expected, signature)) {
        throw new HttpError(400, "invalid_signature", "Payment could not be verified");
      }

      // Idempotent: the same verified payment may be sent twice (double click / retry).
      if (row.status === "paid") {
        if (row.razorpay_payment_id !== paymentId) {
          throw new HttpError(409, "already_paid", "This order was already paid");
        }
        return json({ plan_type: row.plan_type, plan_end_date: row.plan_end_date, already_applied: true });
      }

      // 2. Ask Razorpay about the payment (amount + state), not just the signature.
      const expectedPaise = row.amount_inr * 100;
      let payment = await fetchPayment(rzp.header, paymentId);
      if (
        payment.order_id !== orderId ||
        payment.amount !== expectedPaise ||
        payment.currency !== "INR" ||
        !["captured", "authorized"].includes(String(payment.status))
      ) {
        console.error("Payment mismatch", { orderId, status: payment.status, amount: payment.amount });
        throw new HttpError(400, "payment_mismatch", "Payment details did not match. Please contact support.");
      }

      // If the Razorpay account does not auto-capture, capture now so the money is actually taken.
      if (payment.status === "authorized") {
        const capRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`, {
          method: "POST",
          headers: { Authorization: rzp.header, "Content-Type": "application/json" },
          body: JSON.stringify({ amount: expectedPaise, currency: "INR" }),
        });
        if (!capRes.ok) {
          // A concurrent verify call may have captured it already.
          console.error("Razorpay capture failed", capRes.status, (await capRes.text()).slice(0, 300));
          payment = await fetchPayment(rzp.header, paymentId);
          if (payment.status !== "captured") {
            throw new HttpError(502, "capture_failed", "Could not complete the payment. Please contact support.");
          }
        }
      }

      // 3. Mark paid exactly once and activate/extend the plan in one DB transaction
      //    (row locks; a retry with the same payment returns the stored result).
      const { data: applied, error: applyError } = await admin.rpc("apply_plan_payment", {
        p_payment_row_id: row.id,
        p_razorpay_payment_id: paymentId,
      });
      if (applyError) {
        const msg = applyError.message ?? "";
        if (msg.includes("already_paid")) {
          throw new HttpError(409, "already_paid", "This order was already paid");
        }
        console.error("apply_plan_payment failed after verified payment:", msg, { orderId });
        throw new HttpError(500, "activation_failed", "Payment received but the plan could not be activated. Please try again or contact support.");
      }

      return json(applied as Record<string, unknown>);
    }

    throw new HttpError(400, "bad_request", "Unknown action");
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status);
    console.error("verify-payment unexpected error:", e instanceof Error ? e.message : e);
    return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
  }
});
