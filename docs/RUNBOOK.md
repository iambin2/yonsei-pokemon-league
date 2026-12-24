# Troubleshooting and operations

Work through these checks from top to bottom by symptom. Account owners and secret locations are listed in [HANDOVER.md](HANDOVER.md).

## Initial checks

1. Check repository Issues for `"자동 작업 실패: ..."` (hourly uptime monitoring checks the site, battle function, and database).
2. Check recent runs in the repository Actions tab.
3. Open the Supabase dashboard and check whether the project is Paused, storage usage under Database, Reports, and Edge Functions, Logs.

## Site unreachable

| Check | Action |
|---|---|
| Does `https://league.pokeyonsei.com/version.json` load? | If not, check GitHub Pages or DNS. Verify the custom domain and "DNS check successful" under repo Settings, Pages, and confirm the `league` CNAME in Cloudflare is intact |
| Did the last deployment fail? | Check "Deploy to GitHub Pages" in Actions. Failed tests block deployment and leave the previous site running |
| Loads as a blank white screen | If a recent deployment caused it, follow Rollback below |

## Save failures and missing records

| Check | Action |
|---|---|
| Supabase project is Paused | Click Restore in the dashboard. Hourly uptime checks normally prevent this |
| Operator session expired | Sessions end when the tab closes. Sign in again |
| `"다른 곳에서 먼저 저장했습니다"` | Another operator edited the same record first. Refresh and retry |
| `site_data` save fails | The database rejects rows over 512KB or containing embedded images. Link images instead |

## Notifications not arriving

1. Check whether "Push sweep" in Actions succeeds every 15 minutes.
2. Check Logs for `notify-announcement` under Supabase Edge Functions.
3. Verify the device has notifications enabled on the alerts screen. On iOS, push works only inside the web app added to the home screen.
4. Confirm `VAPID_KEYS` was not rotated. Rotating it forces every device to re-subscribe.

## Frozen battles and missing official results

- If the match sheet shows a recording failure reason, click `다시 넣기`. If that still fails, click `배틀 무효` and enter the winner manually (OPERATOR.md section 5).
- If the function itself is down, inspect `battle` under Supabase Edge Functions, Logs. For a broken deploy, re-run "Deploy functions" via Run workflow in Actions.
- If `"배틀 저장 공간이 가득 찼습니다"` appears, finished friendly battles have hit the 5000-game limit. Delete old completed friendly battles:
  ```sql
  -- Only friendly battles ended more than 30 days ago. Leaves official, tower, and active games untouched.
  delete from public.battles where kind = 'friendly' and status = 'ended' and updated_at < now() - interval '30 days';
  ```
  Run `select count(*)` with the same `where` clause first to verify how many rows will be deleted.

## Rollback

- Site: revert the offending commit with `git revert <commit>` and push. GitHub Pages has no button to roll back to an earlier build.
- Functions: pushing that revert to `main` makes "Deploy functions" redeploy the previous code. In an emergency, click Re-run on the prior successful run in Actions.
- SQL: database changes do not roll back automatically. Find the previous function definition in an earlier file under `docs/db` or via `git log -p -- docs/db/<file>`, then run that definition again.

## Backups

- Every Sunday at 03:00 KST, `backup.yml` exports all tables (plus `board` storage files via `--with-storage`, and an atomic `pg_dump` when `SUPABASE_DB_URL` is set), encrypts them with `BACKUP_PASSPHRASE`, keeps the archive in workflow Artifacts for 90 days, and uploads to Cloudflare R2 when `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET` are set.
- Autonomous ops optional secrets: `SUPABASE_SERVICE_ROLE_KEY` (also powers `system_health` telemetry in `uptime.yml`), `SUPABASE_DB_URL` (atomic `pg_dump`), `SUPABASE_DB_PASSWORD` (`.github/workflows/db-migrate.yml`), and `YPL_INTERNAL_SECRET` (Supabase Edge Function + Vault secret protecting internal `notify-announcement` sweep calls).
- External 5-minute uptime monitor: `infra/uptime-worker/` (Cloudflare Workers Cron Trigger; deploy with `wrangler deploy`).
- To run a backup immediately, open Actions, "Weekly backup", and click Run workflow.
- For archives you want to keep longer than 90 days (end of semester or before handover), download the encrypted file and store it in the club's shared drive.

## Recovery

1. Download and unzip the `ypl-backup` artifact from the desired "Weekly backup" run in Actions.
2. Decrypt and unpack: `gpg --decrypt ypl-backup-YYYYMMDD.tar.gz.gpg > backup.tar.gz` (enter `BACKUP_PASSPHRASE`), then `tar -xzf backup.tar.gz`.
3. Each `backup/<schema>.<table>.json` file holds every row of one table. `README.txt` lists row counts per table.
4. Generate a foreign-key-ordered restore script from the unpacked folder:
   ```powershell
   npm run restore:plan -- backup --out restore.sql
   # Or for a single table:
   npm run restore:plan -- backup --table ypl_schema_validation.matches --out restore.sql
   ```
   Review `restore.sql` (wrapped in a transaction with `on conflict do nothing`) and run it in the Supabase SQL Editor. To replace an entire table instead of filling missing rows, take a fresh backup first, clear the table, and run the single-table script.
5. Backups exclude `auth.users` (login accounts). Supabase manages auth separately, so you only need it if the entire project is lost.

Once per semester, practice steps 1 through 3 and verify the row counts.

## Audit log and restoring deleted notices

Since `docs/db/change_log.sql` was applied, every write to tournament records and `site_data` (notices, titles, Hall of Fame) is logged in `ypl_audit.change_log`. Check recent entries under `최근 변경` at the bottom of the `운영` screen, or inspect full details in the SQL Editor.

```sql
-- All changes to a single match (winner entry, edits, deletes)
select at, actor_email, op, old, new from ypl_audit.change_log where table_name = 'matches' and row_id = '<match id>' order by at;
-- Deleted notices: prior notice arrays from saves that modified notices
select id, at, actor_email, jsonb_array_length(old -> 'announcements') from ypl_audit.change_log
 where table_name = 'site_data' and old ? 'announcements' order by at desc limit 20;
```

The deleted notice lives in `old -> 'announcements'` from that save. Pull that single notice out and append it back to the current list:

```sql
update public.site_data set value = jsonb_set(value, '{announcements}', (value -> 'announcements') || (
  select a from ypl_audit.change_log c, jsonb_array_elements(c.old -> 'announcements') a where c.id = <log id> and a ->> 'id' = '<notice id>'))
 where key = 'ypl_data_v4';
```

Refresh the site to confirm restoration. Titles (`titleGroups`) and Hall of Fame (`champions`) restore the same way.

## Ranker teams

Run this after a `포켓몬 챔피언스` season ends to update the top-team data used by `도전의 탑` opponent builders:

```powershell
node scripts/build-ranker-teams.mjs
```

The script automatically fetches published season files within `SEASON_RANGE` and skips unreleased seasons. It updates `src/data/ranker-teams.json` (and rewrites `src/data/tower-tiers.json`, which follows the usage order of `random-sets.json`); run tests, commit, and deploy. If the upstream site disappears, the site continues running on the committed data.

## Regulation updates

Switching to a new regulation:

1. Register the new regulation pool in `src/data/teamBuilderRegulations.js` (and update `DEFAULT_REGULATION_ID`).
2. If an engine upgrade is needed, follow Engine upgrades below.
3. Run the unified rollover command (use `--dry-run` first to preview):
   ```powershell
   npm run regulation:rollover -- --reg m-d --seasons 9-11
   ```
   This runs `data:champions`, `build-ranker-teams.mjs --reg ... --seasons ...`, `check-sets.mjs`, and `npm test` in order.
4. When rebuilding ladder sample sets from scratch for a brand-new meta, also run `tune-sets`, `curate-sets`, `render-sample-sets`, and `rate-species` in the order listed at the top of `CLAUDE.md`.
5. Update any tests with `RegulationMC` in their names to match the new regulation.

## Engine upgrades

Dependabot skips `@pkmn/sim` and `@pkmn/mods`. To upgrade them manually:

1. Bump both versions together in `package.json` and run `npm install`.
2. Run `npm test` and `npm run build:battle` (the build script verifies the bundle loads cleanly).
3. Run `npm run bench:cpu -- --games 300` to confirm CPU strength has not regressed (see `docs/BATTLE_COMPUTER.md`).
4. Deploy on a day with no active tournament, since in-progress battles replay logs written by the older engine.

## External data sources

| Source | Used by | If unavailable |
|---|---|---|
| Showdown, PokeAPI | `npm run data:champions` (weekly) | The weekly PR fails and alerts; the site keeps running on committed data |
| champs.pokedb.tokyo | Ranker teams | Same as above |
| PokeOS sprites and cries | `scripts/build-sprites.py`, `build-cries.py` | Generated assets are committed in `public/`, so the site is unaffected. Only new Pokémon assets cannot be generated until another source URL is wired into the scripts |

## Personal data deletion requests

With `docs/db/account_self.sql` applied, users can run `기록 연결 해제` and `계정 삭제` themselves under `내 기록 찾기` on the `기록` screen. Operators can undo a wrongly approved link under `연결된 계정` on the `운영` screen. For requests a user cannot complete themselves (such as name-only registrations without an account):

1. Delete the Google account under Supabase Authentication, Users. This cascades to account links (`player_accounts`), saved teams (`account_teams`), and board authorship links (`community_authors`), and clears the account column on battle records.
2. Delete remaining name-based board posts from the UI, and let operators clean up registrations.
3. Because tournament results (placements and brackets) are competition records, operators decide whether to rename the player to a placeholder such as `"탈퇴한 트레이너"`.
4. Notify the requester of the completion date.

## Project storage

Monitor database size under Database, Reports (28MB as of 2026-11-22, against a 500MB free-tier limit). `battles` and `battle_secrets` grow fastest, followed by `cpu_battles`.

## Asset, audio, font, and data pipelines

Specialized rebuild and snapshot scripts (kept here rather than in `CLAUDE.md` day-to-day commands):

```bash
npm run backup -- [output-dir]  # read-only Supabase snapshot (one JSON per table)
npm run data:champions          # rebuild src/data/champions-data.json from Showdown + PokeAPI
STATS_CACHE=<dir> node scripts/tune-sets.mjs  # M-C sample sets: ladder (random-sets.ladder.json) -> random-sets.json; then curate-sets.mjs and render-sample-sets.mjs
node scripts/rate-species.mjs --play --draw sets --games 6000 --out g.jsonl  # measure sample set win share (docs/BATTLE_STREAK.md 19장), then --fit g.jsonl -> species-power.json (ordinary computer battles)
node scripts/rate-species.mjs --tiers  # tower-tiers.json: 도전의 탑's six tiers by ladder usage, 25 ranks each (docs/BATTLE_STREAK.md 21장); rerun after random-sets.json is rebuilt
node scripts/build-ranker-teams.mjs  # rebuild ranker-teams.json from champs.pokedb.tokyo (docs/BATTLE_STREAK.md 14장)
node scripts/check-sets.mjs     # validate sample sets (enforced by tests/sampleSets.test.mjs)
npm run data:cpu-learn          # blend players' parties into src/data/random-sets.json (run weekly by learn-cpu-sets.yml)
npm run data:battle-info        # rebuild src/data/battle-info-ko.json (official Korean move/ability/item text)
python scripts/compose-music.py # compose public/music/*.m4a and public/sfx/{win,lose,draw}.m4a (--draft <dir> to listen)
python scripts/build-sfx.py <dir>      # rebuild public/sfx/sprite.m4a and src/pages/battle/sfxSprite.js from CC0 packs
<earshot's python> scripts/check-sfx-voice.py  # verify no SFX take reads as a creature voice (scripts/data/sfx-voice.json)
python scripts/build-cry-levels.py     # rebuild src/pages/battle/cryLevels.js (-22 LUFS gain per cry)
node scripts/build-sprite-ink.cjs      # rebuild src/data/sprite-ink.json (Pokémon ink bounds)
python scripts/build-albert-sans.py <AlbertSans[wght].ttf>  # rebuild Latin font with tabular digits
npm run font:slices             # re-cut Freesentation & Noto JP into unicode-range slices (deploy.yml reruns automatically)
python scripts/build-title-engravings.py [slug]  # engrave the title seals' Pokémon into public/brand/engravings/ (focus in src/data/title-engravings.json)
```
