# Ultra Pro milestone: setup

Branch `milestone-ultra`. Nothing here is on makeabrand.in until it is merged into `main`.

## 1. Database (needed to try anything)

Run `migrations/20261227000000_ultra_milestone.sql` in the Supabase SQL editor of the live project.
It only adds tables, columns, functions and policies, so the live site keeps working. It is safe to run twice.

## 2. Edge functions (needed for the bot test chat, campaigns, owner alerts and supplier sends)

```
supabase functions deploy owner-whatsapp --no-verify-jwt
supabase functions deploy guest-messages
supabase functions deploy ai-assistant
```

`owner-whatsapp` uses `--no-verify-jwt` because WhatsApp's webhook and new orders on the public menu call it without a login. It checks callers itself.

## 3. Secrets (add when ready; until then every message is logged as a test send)

| Secret | What it is |
| --- | --- |
| `AUTHKEY_WID_OWNER_ORDER` | Authkey template id: new order alert to the owner |
| `AUTHKEY_WID_DAILY_BRIEF` | Authkey template id: morning brief |
| `AUTHKEY_WID_BIRTHDAY` | Authkey template id: birthday offer (marketing) |
| `AUTHKEY_WID_CAMPAIGN` | Authkey template id: campaign offer (marketing) |
| `AUTHKEY_WID_RESTOCK` | Authkey template id: order to a supplier |
| `WA_CLOUD_TOKEN`, `WA_PHONE_NUMBER_ID`, `WA_VERIFY_TOKEN`, `WA_APP_SECRET` | Meta WhatsApp Cloud API, only for the two-way bot |
| `CRON_SECRET` | any long random text, used by the schedule below |

`AUTHKEY_API_KEY` and `ANTHROPIC_API_KEY` are already used by the existing functions.

## 4. Templates to submit for approval (through Authkey)

| Kind | Category | Text |
| --- | --- | --- |
| Owner order | Utility | New order at {{1}}: #{{2}}, {{3}}. {{4}}. Total {{5}}. |
| Daily brief | Utility | Good morning! Your {{1}} summary: {{2}} |
| Birthday | Marketing | Happy birthday, {{1}}! Enjoy {{3}}% off at {{2}}, valid till {{4}}. Order with this WhatsApp number. Reply STOP to stop offers. |
| Campaign | Marketing | {{1}}: {{2}} {{3}} Reply STOP to stop offers. |
| Restock | Utility | Hi {{1}}, {{2}} needs: {{3}}. Please deliver today. Reply OK to confirm. |

## 5. Schedule (after 2 and 3)

`ultra_schedule_OPTIONAL.sql` sets up the hourly daily-brief check and the 8:05 am birthday run.
