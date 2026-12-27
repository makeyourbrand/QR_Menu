-- OPTIONAL — run only after the edge functions are deployed and WhatsApp is connected.
-- Schedules the daily brief (checked every hour, sent at each owner's chosen hour) and
-- birthday offers (every morning at 8:05 IST). Needs the pg_cron and pg_net extensions
-- (Supabase dashboard → Database → Extensions) and two values you fill in below:
--   <PROJECT_REF>   your Supabase project ref (adyzowqrzribvknbymiw)
--   <CRON_SECRET>   the same random text you set as the CRON_SECRET function secret
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule('mab-daily-brief', '1 * * * *', $$
  SELECT net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/owner-whatsapp',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "<CRON_SECRET>"}'::jsonb,
    body := '{"action": "brief_cron"}'::jsonb);
$$);

-- 02:35 UTC = 08:05 IST
SELECT cron.schedule('mab-birthdays', '35 2 * * *', $$
  SELECT net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/guest-messages',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "<CRON_SECRET>"}'::jsonb,
    body := '{"action": "daily_cron"}'::jsonb);
$$);
