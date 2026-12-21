# Ultra Pro (AI Assistant) — Setup, Deploy & Test

Ultra Pro is the top plan (replaces "Scale"): **₹10,000/month, monthly billing only**.
It includes everything in Growth plus an AI assistant (Claude, via the Anthropic API) at `/dashboard/ai`.

## Plan mapping

| Plan      | `restaurants.plan_type` | Price              |
|-----------|-------------------------|--------------------|
| Starter   | `basic`                 | ₹199/mo            |
| Growth    | `standard`              | ₹499/mo            |
| Ultra Pro | `pro`                   | ₹10,000/mo         |

`pro` was already wired through the app as the "Scale" tier (`use-subscription.tsx`, `layout.tsx`,
`public-menu.tsx` and the admin panel all treat `pro` as "Growth or higher"), and `plan_type` is free
TEXT with no CHECK constraint, so Ultra Pro reuses `pro` and needs no data migration. Existing `pro`
restaurants (set by an admin as "Scale (Pro)") automatically become Ultra Pro.

## What was added

| Piece | Path |
|---|---|
| AI edge function | `supabase/functions/ai-assistant/` (`index.ts`, `context.ts`, `prompts.ts`) |
| Verified Razorpay checkout (all plans) | `supabase/functions/verify-payment/index.ts` |
| Shared auth helper | `supabase/functions/_shared/auth.ts` (not deployed on its own) |
| Migration: AI usage + Ultra Pro guard | `supabase/migrations/20261222000000_ai_usage_and_ultra_pro.sql` |
| Migration: verified payments table | `supabase/migrations/20261222000100_plan_payments.sql` |
| Migration: all-plan guard, one-time trial, `apply_plan_payment` | `supabase/migrations/20261222000200_verified_payments_all_plans.sql` |
| AI page | `client/src/pages/ai-assistant.tsx` (route `/dashboard/ai`) |
| Client helpers | `client/src/lib/ai-assistant.ts`, `client/src/lib/verified-checkout.ts` |
| Ultra Pro card | `client/src/components/ultra-pro-plan-card.tsx`, `client/src/components/ai/ai-text.tsx` |

AI actions (all build their data on the server from the caller's own restaurant only):

- `daily_brief` — today so far, yesterday (vs same weekday last week), best sellers, items with no orders
  in 7 days, busiest hours, menu scans vs orders → 3 concrete things to do today.
- `menu_insights` — last 30 days per item (qty, revenue, price, category, days on menu, last sold) →
  promote / check the price / remove or rethink.
- `write_description` — short menu description in English, optionally also Hindi or Bengali.
- `ask` — free-form question answered only from a 30-day data summary (daily series, weekday & hour
  patterns, item stats). The system prompt forbids invented numbers and asks Claude to say when the data
  isn't enough.
- `usage` — returns `{ plan_active, used, cap, month }` (no AI call, not counted).

Months and days are counted in India time (IST). Revenue = all non-cancelled QR orders.

## 1. Secrets

```bash
supabase secrets set \
  ANTHROPIC_API_KEY=sk-ant-... \
  ANTHROPIC_MODEL=claude-sonnet-5-6 \
  AI_MONTHLY_REQUEST_CAP=300 \
  RAZORPAY_KEY_ID=rzp_live_or_test_... \
  RAZORPAY_KEY_SECRET=...
```

- `ANTHROPIC_API_KEY` — only stored as a function secret; never sent to the browser.
- `ANTHROPIC_MODEL` — optional. The code default is `claude-sonnet-5-5`. Anthropic's models page lists
  "Sonnet 5.5" by name but the newest confirmed API ID is `claude-sonnet-5-6` (same listed price), so
  setting it explicitly is recommended. Check https://platform.claude.com/docs/en/models/overview.
- `AI_MONTHLY_REQUEST_CAP` — optional, default `300` requests per restaurant per month.
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — needed by `verify-payment` (checkout for every paid plan).
  Use `rzp_test_...` keys first.

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to edge functions automatically.

## 2. Deploy

```bash
supabase link --project-ref <your-project-ref>   # once
supabase db push                                  # applies the new migrations
supabase functions deploy ai-assistant
supabase functions deploy verify-payment
```

Then build/deploy the frontend as usual (`npm run build`).

## 3. Test

### a) Turn on Ultra Pro for a test restaurant
Either pay through **Dashboard → Subscription → Ultra Pro** with Razorpay **test** keys
(test card 4111 1111 1111 1111, any future expiry/CVV), or in the Supabase SQL editor:

```sql
update public.restaurants
set plan_type = 'pro', plan_start_date = now(), plan_end_date = now() + interval '30 days'
where id = '<restaurant-id>';
```

(The SQL editor runs as `postgres`, so the plan guard allows it. Owners cannot do this from
the browser — they get "Plans can only be activated or extended after a verified payment".)

### b) Use the page
Open `/dashboard/ai`: usage meter, Daily brief, Menu insights, Ask, Description writer.
A non-Ultra account sees the upgrade prompt instead.

### c) Call the function directly

```bash
# ACCESS_TOKEN = a signed-in owner's session access_token (e.g. from supabase.auth.getSession())
curl -s -X POST "https://<project-ref>.supabase.co/functions/v1/ai-assistant" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "apikey: <anon-key>" -H "Content-Type: application/json" \
  -d '{"action":"daily_brief"}'

curl ... -d '{"action":"write_description","item_name":"Kolkata Chicken Roll","notes":"egg paratha, spicy","language":"bn"}'
curl ... -d '{"action":"ask","question":"Which day of the week is my busiest?"}'
curl ... -d '{"action":"usage"}'
```

Expected errors: `401 unauthorized` (no/expired token), `403 upgrade_required` (not on active Ultra Pro),
`429 limit_reached` (monthly cap hit), `503 ai_busy` (Anthropic overloaded — the request is not counted).

### d) Check the cap and token usage

```sql
select r.name, u.month, u.request_count, u.input_tokens, u.output_tokens,
       round(u.input_tokens::numeric / nullif(u.request_count, 0)) as avg_input_tokens,
       round(u.output_tokens::numeric / nullif(u.request_count, 0)) as avg_output_tokens
from public.ai_usage u join public.restaurants r on r.id = u.restaurant_id
order by u.updated_at desc;
```

Each AI call also logs `{"ai_request":{"action":…,"input_tokens":…,"output_tokens":…}}` in the
function logs. No per-request cost estimate is given here because no real token counts were measured
during development (no API key was available); after a few real requests, multiply the averages above by
the model's per-token price from Anthropic's pricing page.

To test the cap quickly: `supabase secrets set AI_MONTHLY_REQUEST_CAP=2`, make 3 requests.

## Security notes

- **All paid plans are server-verified** (since `20261222000200_verified_payments_all_plans.sql`).
  Starter, Growth and Ultra Pro all go through `verify-payment`; the browser can no longer write
  `plan_type`, `plan_start_date`, `plan_end_date`, `razorpay_payment_id` or `last_payment_amount`
  (trigger `restaurants_guard_plan`). See "Payments for all plans" below.
- **Owners could make themselves admin** through the "Users can update own profile" policy
  (`update profiles set is_admin = true`). The same migration adds `profiles_guard_admin_flag`, so only an
  admin (or server-side code) can change `is_admin`.
- Optional: add a Razorpay `payment.captured` webhook so a plan is still activated if the owner closes
  the tab between paying and the verify call (today that payment needs a manual fix by an admin;
  its row stays in `plan_payments` with status `created`).
- Other things noticed: `restaurants` is readable by anyone (exposes payment id/amount and plan dates);
  the admin action password defaults to `admin123` in `20260724000000_create_profiles_and_admin.sql`
  (change it); anyone can insert orders, so spam orders can distort analytics and AI answers (the AI
  context strips control characters from item names and treats data as data, not instructions).

## Payments for all plans

### What runs where

| Plan | `plan_type` | Monthly | Yearly (20% off) | Charged by |
|---|---|---|---|---|
| Starter | `basic` | ₹199 (19,900 paise) | ₹1,910 (191,000 paise) | `verify-payment` |
| Growth | `standard` | ₹499 (49,900 paise) | ₹4,790 (479,000 paise) | `verify-payment` |
| Ultra Pro | `pro` | ₹10,000 (1,000,000 paise) | — | `verify-payment` |

The prices live in `PRICES_PAISE` in `supabase/functions/verify-payment/index.ts`. If you change a price in
the UI (`pricing.tsx`, `subscription.tsx`, `subscription-guard.tsx`, `ultra-pro-plan-card.tsx`), change it
there too — the server only ever charges its own number.

Flow: the browser asks `verify-payment` to `create_order` → the server creates the Razorpay order for the
server-side price and stores it in `plan_payments` → Razorpay Checkout → the browser sends the order id,
payment id and signature to `verify` → the server checks the HMAC signature, fetches the payment from
Razorpay (order id, amount, INR, captured/authorized; captures it if only authorized) → the SQL function
`apply_plan_payment` (service role only) marks the order paid **once** and activates the plan in one
transaction. Sending the same verified payment again returns `already_applied: true` and changes nothing;
a different payment id for an already-paid order is refused.

Period rules (same as the old browser code): renewing the same plan while active extends it; Starter bought
while any plan (e.g. the free trial) is active starts when that period ends; moving up to Growth/Ultra Pro
starts today.

### Who can change a plan

- **Owners (browser):** cannot. New restaurants inserted from the browser get `plan_type = 'free'` and
  empty plan dates whatever the client sends; plan changes on `UPDATE` are rejected.
- **Free first month:** `select start_free_trial('<restaurant-id>')` (SECURITY DEFINER, called by the app
  right after sign-up / restaurant creation / offline sync). It gives **Growth (`standard`) for 30 days** —
  the same trial the app granted before — **once per owner account** (recorded in `public.free_trials`)
  and only to a restaurant that has no plan yet. A second restaurant, or deleting and re-creating one,
  does not get another trial. All owners that existed when the migration ran are marked as having used it.
- **Admins:** the admin panel keeps working unchanged — it updates `restaurants` directly with the
  admin's session (`api.updateRestaurantSubscription`), and the guard lets `public.is_admin()` through.
- **Service role / SQL editor:** allowed (edge functions, manual fixes).

### Deploy order

Deploy in this order, close together (old frontends can't activate paid plans once the migration is live,
and their sign-ups would get no trial until the new frontend is out):

1. **Migration** — `supabase db push` (applies `20261222000200_verified_payments_all_plans.sql`; needs
   `20261222000100_plan_payments.sql` first if it isn't applied yet).
2. **Function** — `supabase functions deploy verify-payment`.
3. **Frontend** — `npm run build` and deploy as usual.

Restaurants that signed up between steps 1 and 3 can be given their trial by an admin (admin panel) or
with `start_free_trial` while signed in as that owner.

### Razorpay secrets

```bash
supabase secrets set RAZORPAY_KEY_ID=rzp_test_... RAZORPAY_KEY_SECRET=...
```

- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — edge-function secrets for `verify-payment` (order creation,
  signature check, payment fetch/capture). The secret never reaches the browser.
- `VITE_RAZORPAY_KEY_ID` is no longer read by the checkout (the key id now comes back from `create_order`),
  so it can be removed from the frontend env once nothing else uses it.
- Test with `rzp_test_...` keys first (card 4111 1111 1111 1111, any future expiry/CVV), then switch both
  secrets to live keys.

### Quick checks after deploying

```sql
-- latest payments and what they activated
select p.created_at, r.name, p.plan_type, p.billing_cycle, p.amount_inr, p.status, p.plan_end_date
from public.plan_payments p join public.restaurants r on r.id = p.restaurant_id
order by p.created_at desc limit 20;

-- paid at Razorpay but never verified (owner closed the tab) -> fix by hand
select * from public.plan_payments where status = 'created' and created_at < now() - interval '1 hour';
```

## Not changed (follow-ups)

`landing.tsx`, `terms.tsx`, `refund.tsx`, `analytics.tsx` copy and the admin panel labels still say
"Scale". They were left alone to avoid conflicts with the UI redesign.
