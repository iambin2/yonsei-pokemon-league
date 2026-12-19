const SITE_URL = "https://league.pokeyonsei.com/version.json";

async function checkEndpoint(name, url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`${name} HTTP ${res.status}`);
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      const failures = [];
      try {
        await checkEndpoint("Site", SITE_URL);
      } catch (err) {
        failures.push(`Site: ${err.message}`);
      }
      if (env.SUPABASE_URL && env.SUPABASE_ANON_KEY) {
        try {
          await checkEndpoint(
            "Database",
            `${env.SUPABASE_URL}/rest/v1/site_data?select=key&limit=1`,
            { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` } },
          );
        } catch (err) {
          failures.push(`Database: ${err.message}`);
        }
        try {
          await checkEndpoint(
            "Battle function",
            `${env.SUPABASE_URL}/functions/v1/battle`,
            {
              method: "POST",
              headers: { apikey: env.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
              body: JSON.stringify({ action: "warm" }),
            },
          );
        } catch (err) {
          failures.push(`Battle function: ${err.message}`);
        }
      }
      if (failures.length && env.DISCORD_ALERT_WEBHOOK) {
        await fetch(env.DISCORD_ALERT_WEBHOOK, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: `[YPL 5분 감시 경보]\n${failures.map(f => `- ${f}`).join("\n")}`,
          }),
        }).catch(() => {});
      }
    })());
  },
};
