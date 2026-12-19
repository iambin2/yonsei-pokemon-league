// Disposable PostgreSQL check of docs/db/announcement_responses.sql. Never connects to Supabase.
//   node scripts/verify-announcement-responses-db.mjs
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
  create schema ypl_schema_validation;
  create table public.admin_switch (on_ boolean);
  insert into public.admin_switch values (true);
  create function ypl_schema_validation.is_ypl_admin() returns boolean language sql as $$ select on_ from public.admin_switch $$;

  create table public.site_data (
    key text primary key,
    value jsonb not null default '{}'::jsonb
  );
  insert into public.site_data values (
    'ypl_data_v4',
    '{
      "announcements": [
        {
          "id": "ann-1",
          "form": {
            "enabled": true,
            "eventId": null,
            "responses": [
              {"id": "resp-old", "createdAt": "2026-11-01T00:00:00.000Z", "answers": {"name": "지우"}}
            ]
          }
        },
        {
          "id": "ann-closed",
          "form": { "enabled": false, "eventId": null, "responses": [] }
        },
        {
          "id": "ann-event",
          "form": { "enabled": true, "eventId": "ev-1", "responses": [] }
        }
      ]
    }'::jsonb
  );
`);

const sql = readFileSync("docs/db/announcement_responses.sql", "utf8");
await pg.exec(sql);
await pg.exec(sql); // idempotent

await check("backfills existing non-event responses into announcement_form_responses", async () => {
  const rows = await q(`select id, announcement_id, answers from public.announcement_form_responses`);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, "resp-old");
  assert.equal(rows[0].announcement_id, "ann-1");
  assert.deepEqual(rows[0].answers, { name: "지우" });
});

await check("submit_announcement_response inserts into table without mutating site_data", async () => {
  const beforeSite = (await one(`select value::text as t from public.site_data where key = 'ypl_data_v4'`)).t;
  await q(`select public.submit_announcement_response('ann-1', '{"name":"웅이"}'::jsonb)`);
  const afterSite = (await one(`select value::text as t from public.site_data where key = 'ypl_data_v4'`)).t;
  assert.equal(beforeSite, afterSite);

  const rows = await q(`select id, answers from public.announcement_form_responses where announcement_id = 'ann-1' order by created_at asc`);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1].answers, { name: "웅이" });
});

await check("rejects disabled, event-linked, or oversized answers", async () => {
  await assert.rejects(q(`select public.submit_announcement_response('ann-closed', '{"a":1}'::jsonb)`), /응답할 수 없습니다/);
  await assert.rejects(q(`select public.submit_announcement_response('ann-event', '{"a":1}'::jsonb)`), /응답할 수 없습니다/);
  await assert.rejects(q(`select public.submit_announcement_response('ann-1', $1::jsonb)`, [JSON.stringify({ big: "x".repeat(9000) })]), /너무 길어/);
});

console.log(`ALL ${checks} checks passed.`);
