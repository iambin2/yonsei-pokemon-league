# Supabase CLI Migrations

This directory supports automated schema deployments via `.github/workflows/db-migrate.yml` when migrations are pushed to `main`.

## Initial Baseline Capture (run once by project owner)

```powershell
npx supabase db dump --db-url "<prod DB URL>" -f supabase/migrations/00000000000000_baseline.sql
```

Commit `00000000000000_baseline.sql` and ensure `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` are set in GitHub repository secrets. After that, any new `supabase/migrations/<timestamp>_<name>.sql` file pushed to `main` is applied automatically.
