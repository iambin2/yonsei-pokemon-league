// Disposable PostgreSQL check of docs/db/autonomous_ops.sql. Never connects to Supabase.
//   node scripts/verify-autonomous-ops-db.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const pg = new PGlite();
const q = async (query, params = []) => (await pg.query(query, params)).rows;
const one = async (query, params) => (await q(query, params))[0];
let checks = 0;
async function check(name, run) { await run(); checks++; console.log(`PASS ${name}`); }

await pg.exec(`
  create role anon;
  create role authenticated;
  create role service_role bypassrls;

  create table public.battles (
    id text primary key,
    kind text not null default 'friendly',
    status text not null default 'waiting',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    ended_at timestamptz,
    log text,
    spectator_log text,
    input_log text
  );
  create table public.battle_secrets (
    battle_id text primary key references public.battles(id) on delete cascade,
    state jsonb,
    pending jsonb not null default '{}'::jsonb
  );
  create table public.cpu_battles (
    id text primary key,
    format_id text not null,
    engine text not null,
    winner text not null,
    ended_by text not null,
    turns integer not null,
    input_log text not null,
    level text,
    created_at timestamptz not null default now()
  );
  create table public.site_data (
    key text primary key,
    value jsonb not null default '{}'::jsonb
  );
  create table public.client_errors (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    message text not null
  );
  create schema ypl_audit;
  create table ypl_audit.change_log (
    id bigint generated always as identity primary key,
    at timestamptz not null default now(),
    table_name text not null
  );
`);

const sql = readFileSync("docs/db/autonomous_ops.sql", "utf8");
await pg.exec(sql);
await pg.exec(sql); // idempotent

await check("battle_housekeeping trims >180d ended friendly logs while keeping input_log and official logs", async () => {
  await pg.exec(`
    insert into public.battles (id, kind, status, created_at, updated_at, ended_at, log, spectator_log, input_log) values
      ('wait-old', 'friendly', 'waiting', now() - interval '2 days', now() - interval '2 days', null, null, null, null),
      ('stall-old', 'friendly', 'active', now() - interval '3 days', now() - interval '3 days', null, 'a', 'b', 'c'),
      ('friendly-180d', 'friendly', 'ended', now() - interval '200 days', now() - interval '200 days', now() - interval '200 days', 'big-log', 'big-spec', 'keep-input'),
      ('official-180d', 'official', 'ended', now() - interval '200 days', now() - interval '200 days', now() - interval '200 days', 'keep-log', 'keep-spec', 'keep-input');
    insert into public.battle_secrets (battle_id, state, pending) values
      ('friendly-180d', '{"turn":5}'::jsonb, '{"p1":"move 1"}'::jsonb),
      ('official-180d', '{"turn":5}'::jsonb, '{}'::jsonb);
  `);
  const res = (await one(`select public.battle_housekeeping() as r`)).r;
  assert.equal(res.waiting_deleted, 1);
  assert.equal(res.stalled_deleted, 1);
  assert.equal(res.states_cleared, 2);
  assert.equal(res.friendly_logs_trimmed, 1);

  const f = await one(`select log, spectator_log, input_log from public.battles where id = 'friendly-180d'`);
  assert.equal(f.log, null);
  assert.equal(f.spectator_log, null);
  assert.equal(f.input_log, "keep-input");

  const o = await one(`select log, spectator_log from public.battles where id = 'official-180d'`);
  assert.equal(o.log, "keep-log");
  assert.equal(o.spectator_log, "keep-spec");
});

await check("cpu_battles_housekeeping keeps only the newest N rows", async () => {
  for (let i = 1; i <= 5; i++) {
    await q(`
      insert into public.cpu_battles (id, format_id, engine, winner, ended_by, turns, input_log, level, created_at)
      values ($1, 'gen9champions', 'sim', 'p1', 'battle', 5, 'log', 'normal', now() - make_interval(days => $2))
    `, [String(i).padStart(64, "0"), 10 - i]);
  }
  const deleted = (await one(`select public.cpu_battles_housekeeping(3) as n`)).n;
  assert.equal(deleted, 2);
  const remaining = await q(`select id from public.cpu_battles order by created_at desc`);
  assert.equal(remaining.length, 3);
  assert.equal(remaining[0].id, String(5).padStart(64, "0"));
});

await check("audit_housekeeping removes entries older than p_days", async () => {
  await pg.exec(`
    insert into ypl_audit.change_log (at, table_name) values
      (now() - interval '400 days', 'events'),
      (now() - interval '10 days', 'events');
  `);
  const deleted = (await one(`select public.audit_housekeeping(365) as n`)).n;
  assert.equal(deleted, 1);
  assert.equal((await one(`select count(*)::int as c from ypl_audit.change_log`)).c, 1);
});

await check("system_health returns telemetry and locks out anon/authenticated", async () => {
  await q(`insert into public.site_data values ('ypl_data_v4', '{"announcements":[]}'::jsonb)`);
  await q(`insert into public.client_errors (message) values ('boom')`);
  const h = (await one(`select public.system_health() as h`)).h;
  assert.ok(h.db_bytes > 0);
  assert.ok(h.site_data_bytes > 0);
  assert.equal(h.cpu_battles_count, 3);
  assert.equal(h.client_errors_24h, 1);
  assert.equal(h.cron_failures_24h, 0);

  for (const fn of [
    "public.system_health()",
    "public.battle_housekeeping()",
    "public.cpu_battles_housekeeping(integer)",
    "public.audit_housekeeping(integer)",
  ]) {
    assert.equal((await one(`select has_function_privilege('anon', $1, 'execute') as ok`, [fn])).ok, false, `anon must not execute ${fn}`);
    assert.equal((await one(`select has_function_privilege('authenticated', $1, 'execute') as ok`, [fn])).ok, false, `authenticated must not execute ${fn}`);
    assert.equal((await one(`select has_function_privilege('service_role', $1, 'execute') as ok`, [fn])).ok, true, `service_role must execute ${fn}`);
  }
});

console.log(`ALL ${checks} checks passed.`);
