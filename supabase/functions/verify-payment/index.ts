// Server-verified Razorpay plan payments — Supabase Edge Function (Deno).
//
// Two actions (POST JSON, caller must be signed in):
//   { action: "create_order", plan_type: "basic" | "standard" | "pro", billing_cycle?: "monthly" | "yearly" }
//      -> server decides the amount, creates a Razorpay order, stores it in plan_payments.
//      <- { order_id, amount, currency, key_id, plan_type, billing_cycle }
//   { action: "verify", razorpay_order_id, razorpay_payment_id, razorpay_signature }
//      -> checks HMAC-SHA256(order_id|payment_id, RAZORPAY_KEY_SECRET), checks the payment
//         with Razorpay, marks the order paid exactly once, then activates/extends the plan
//         on public.restaurants with the service role.
//      <- { plan_type, plan_start_date, plan_end_date }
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

type PlanType = "basic" | "standard" | "pro";
type Billing = "monthly" | "yearly";

// Prices in INR. Must match what the UI shows (subscription.tsx / pricing.tsx).
// Ultra Pro ('pro') is monthly only for now.
const PRICES: Record<PlanType, Partial<Record<Billing, number>>> = {
  basic: { monthly: 199, yearly: Math.round(199 * 12 * 0.8) }, // 1910
  standard: { monthly: 499, yearly: Math.round(499 * 12 * 0.8) }, // 4790
  pro: { monthly: 10000 },
};
const PLAN_LABEL: Record<PlanType, string> = { basic: "Starter", standard: "Growth", pro: "Ultra Pro" };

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

function isLeapYear(y: number) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function addPeriod(from: Date, billing: Billing): Date {
  const d = new Date(from.getTime());
  if (billing === "yearly") {
    // Same rule as the existing client code: 365 or 366 days depending on the current year.
    d.setUTCDate(d.getUTCDate() + (isLeapYear(new Date().getUTCFullYear()) ? 366 : 365));
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return d;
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
      const amountInr = PRICES[planType]?.[billing];
      if (!amountInr) throw new HttpError(400, "bad_request", "Unknown plan or billing cycle");

      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: { Authorization: rzp.header, "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountInr * 100,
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
      const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: rzp.header },
      });
      if (!payRes.ok) {
        console.error("Razorpay payment fetch failed", payRes.status);
        throw new HttpError(502, "payment_provider_error", "Could not confirm the payment. Please contact support.");
      }
      const payment = await payRes.json() as { order_id?: string; amount?: number; status?: string; currency?: string };
      if (
        payment.order_id !== orderId ||
        payment.amount !== row.amount_inr * 100 ||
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
          body: JSON.stringify({ amount: row.amount_inr * 100, currency: "INR" }),
        });
        if (!capRes.ok) {
          console.error("Razorpay capture failed", capRes.status, (await capRes.text()).slice(0, 300));
          throw new HttpError(502, "capture_failed", "Could not complete the payment. Please contact support.");
        }
      }

      // 3. Work out the new plan window.
      const now = new Date();
      const planType = row.plan_type as PlanType;
      const billing = row.billing_cycle as Billing;
      const currentEnd = restaurant.plan_end_date ? new Date(restaurant.plan_end_date) : null;
      const extendsCurrent = restaurant.plan_type === planType && currentEnd && currentEnd > now;
      const endDate = addPeriod(extendsCurrent ? currentEnd! : now, billing);

      // 4. Mark paid exactly once (guards against replay / concurrent verify calls).
      const { data: claimed, error: claimError } = await admin
        .from("plan_payments")
        .update({
          status: "paid",
          razorpay_payment_id: paymentId,
          paid_at: now.toISOString(),
          plan_end_date: endDate.toISOString(),
        })
        .eq("id", row.id)
        .eq("status", "created")
        .select("id");
      if (claimError) throw new HttpError(500, "db_error", "Could not record the payment");
      if (!claimed || claimed.length === 0) {
        throw new HttpError(409, "already_processed", "This payment is already being processed");
      }

      // 5. Activate the plan (service role — passes the Ultra Pro guard trigger).
      const update = {
        plan_type: planType,
        plan_start_date: now.toISOString(),
        plan_end_date: endDate.toISOString(),
        razorpay_payment_id: paymentId,
        last_payment_amount: row.amount_inr,
      };
      const { error: updError } = await admin.from("restaurants").update(update).eq("id", restaurant.id);
      if (updError) {
        console.error("restaurant plan update failed after verified payment:", updError.message, { orderId });
        throw new HttpError(500, "activation_failed", "Payment received but the plan could not be activated. Please contact support.");
      }

      return json({ plan_type: planType, plan_start_date: update.plan_start_date, plan_end_date: update.plan_end_date });
    }

    throw new HttpError(400, "bad_request", "Unknown action");
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status);
    console.error("verify-payment unexpected error:", e instanceof Error ? e.message : e);
    return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
  }
});
