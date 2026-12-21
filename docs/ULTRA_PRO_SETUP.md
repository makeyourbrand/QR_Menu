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
| Verified Razorpay checkout | `supabase/functions/verify-payment/index.ts` |
| Shared auth helper | `supabase/functions/_shared/auth.ts` (not deployed on its own) |
| Migration: AI usage + Ultra Pro guard | `supabase/migrations/20261222000000_ai_usage_and_ultra_pro.sql` |
| Migration: verified payments table | `supabase/migrations/20261222000100_plan_payments.sql` |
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
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — needed by `verify-payment` (Ultra Pro checkout).
  Use the same key id as `VITE_RAZORPAY_KEY_ID`. Use `rzp_test_...` keys first.

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to edge functions automatically.

## 2. Deploy

```bash
supabase link --project-ref <your-project-ref>   # once
supabase db push                                  # applies the two new migrations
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

(The SQL editor runs without a user JWT, so the Ultra Pro guard allows it. Owners cannot do this from
the browser — they get "Ultra Pro can only be activated … after a verified payment".)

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

- **Existing Starter/Growth activation is client-side only.** After Razorpay checkout the browser itself
  writes `plan_type`, `plan_end_date`, `razorpay_payment_id` (`subscription.tsx`, `subscription-guard.tsx`
  → `api.updateRestaurant`). No order id, no signature check, and the RLS policy
  "Owners can update own restaurants" allows any column. Any signed-in owner can run
  `supabase.from('restaurants').update({ plan_type: 'standard', plan_end_date: '2099-01-01' }).eq('id', myId)`
  from the browser console and get Growth for free. `createRestaurant` also inserts 30 days of
  `standard` from the browser.
- **Ultra Pro is protected:** it can only be activated through `verify-payment` (server creates the
  Razorpay order with a server-side price, checks the HMAC signature with the key secret, checks the
  payment amount/status with Razorpay, marks the order paid exactly once, then updates the plan with the
  service role). The DB trigger `restaurants_guard_ultra_pro` blocks owners from setting or extending
  `pro` themselves. Admins and the service role are allowed.
- **Minimal fix for Starter/Growth** (not done, to avoid breaking the current flow during the redesign):
  1. Replace the two Razorpay handlers with `startVerifiedCheckout({ planType: 'basic' | 'standard', billingCycle })`
     from `client/src/lib/verified-checkout.ts` — `verify-payment` already supports both plans at the same prices.
  2. Then extend `guard_ultra_pro_plan()` to block browser changes to all plan columns
     (`plan_type`, `plan_start_date`, `plan_end_date`, `razorpay_payment_id`, `last_payment_amount`) for
     non-admins, and give new restaurants their free trial from a DB default/trigger instead of the client.
  3. Optional: add a Razorpay `payment.captured` webhook so a plan is still activated if the owner closes
     the tab between paying and the verify call (today that payment would need a manual fix by an admin;
     its row stays in `plan_payments` with status `created`).
- Other things noticed: `restaurants` is readable by anyone (exposes payment id/amount and plan dates);
  the admin action password defaults to `admin123` in `20260724000000_create_profiles_and_admin.sql`
  (change it); anyone can insert orders, so spam orders can distort analytics and AI answers (the AI
  context strips control characters from item names and treats data as data, not instructions).

## Not changed (follow-ups)

`landing.tsx`, `terms.tsx`, `refund.tsx`, `analytics.tsx` copy and the admin panel labels still say
"Scale". They were left alone to avoid conflicts with the UI redesign.
