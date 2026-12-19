# YPL 5-Minute External Uptime Worker

Independent Cloudflare Worker cron monitor (`*/5 * * * *`) that checks:
1. `https://league.pokeyonsei.com/version.json`
2. Supabase REST `site_data`
3. Supabase Edge Function `battle` (`{"action":"warm"}`)

Unlike GitHub Actions schedules, Cloudflare Cron Triggers run on exact 5-minute intervals without queue delays.

## Deploy (3 steps)

```powershell
cd infra/uptime-worker
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_ANON_KEY
npx wrangler secret put DISCORD_ALERT_WEBHOOK
npx wrangler deploy
```
