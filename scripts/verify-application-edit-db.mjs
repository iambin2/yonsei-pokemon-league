// 신청과 신청 수정의 본인 확인을 실제 SQL과 실제 화면 쪽 코드로 잇는다. Never connects to Supabase.
//   node scripts/verify-application-edit-db.mjs
// normalizedCompetitionService.js and visitorAuth.js run as they are; only the transport is replaced, by a disposable PostgreSQL that
// reads the visitor from the request's Authorization header the way PostgREST does (none: anon). 2026-12-24: the page sent no login,
// so an entry tied to a Google account could not be edited by its own owner, and an entry by name had no PIN to be edited with.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const pg = new PGlite();
const sql = file => readFileSync(`docs/db/${file}`, "utf8");
const q = async (query, params = []) => (await pg.query(query, params)).rows;
let checks = 0;
async function check(name, run) { await run(); checks++; console.log(`PASS ${name}`); }

await pg.exec(`create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema ypl_schema_validation;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  grant usage on schema auth, ypl_schema_validation to anon, authenticated;
  set search_path = ypl_schema_validation, public;`);
await pg.exec(sql("normalized_schema_v1.sql").replace("create extension if not exists pgcrypto;", ""));
await pg.exec(sql("normalized_bracket_runtime.sql"));
const lockdown = sql("access_lockdown.sql");
await pg.exec(lockdown.slice(lockdown.indexOf("create or replace function"), lockdown.indexOf("-- A2.")));

const [master, rookie, player, owner, other] = Array.from({ length: 5 }, randomUUID);
await pg.exec("create table public.site_data (key text primary key, value jsonb not null); grant select on public.site_data to anon, authenticated;");
await q("insert into public.site_data values ('ypl_data_v4', $1)", [{ announcements: [{ id: "ann", form: { enabled: true, eventId: master,
  fields: [{ id: "ban", public: true }, { id: "phone" }] } }] }]);
await pg.exec(sql("backend_hardening.sql"));
await pg.exec(sql("competition_editions.sql"));
await pg.exec(sql("league_intake.sql"));
const gates = sql("visitor_gates.sql");
await pg.exec(gates.slice(0, gates.indexOf("-- 2.")));
await pg.exec("create table public.push_subscriptions (endpoint text primary key, p256dh text, auth text, created_at timestamptz default now());");
for (const file of ["application_close.sql", "private_answers.sql", "player_accounts.sql", "application_edit.sql", "security_hardening.sql"]) await pg.exec(sql(file));
await pg.exec("grant select on all tables in schema ypl_schema_validation to anon, authenticated;");

const [season] = await q("insert into seasons (code, name, series, status) values ('t', 'T', 'ypl', 'current') returning id");
await q("insert into auth.users values ($1), ($2)", [owner, other]);
await q("insert into players (id, display_name) values ($1, '이제빈')", [player]);
await q("insert into public.player_accounts (auth_user_id, requested_name, player_id, status) values ($1, '이제빈', $2, 'approved')", [owner, player]);
const intake = randomUUID();
await pg.exec("set session_replication_role = replica"); // the pair is made whole by save_league_intake; here only its rows are needed
for (const [id, division] of [[master, "master"], [rookie, "rookie"]]) await q(
  `insert into events (id, season_id, name, event_type, division, status, date_precision, registration_settings) values ($1, $2, $3, 'pokecup', $3, 'open', 'unknown', $4)`,
  [id, season.id, division, { announcementId: "ann", leagueIntakeId: intake }]);
await q("insert into league_intakes (id, announcement_id, master_event_id, rookie_event_id) values ($1, 'ann', $2, $3)", [intake, master, rookie]);
await pg.exec("set session_replication_role = origin");

/* ---------- the transport ---------- */
async function send(role, sub, query, params) {
  await q("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(sub ? { role, sub } : { role })]);
  await pg.exec(`set role ${role}`);
  try { return { data: await q(query, params), error: null }; }
  catch (error) { return { data: null, error: { code: error.code, message: error.message } }; }
  finally { await pg.exec("reset role"); }
}
const bearerRole = bearer => (bearer ? ["authenticated", bearer] : ["anon", null]);
const call = (schema, name, args, bearer) => send(...bearerRole(bearer),
  `select * from ${schema}.${name}(${Object.keys(args).map((k, i) => `${k} => $${i + 1}`).join(", ")})`, Object.values(args));
class Rpc {
  constructor(schema, name, args) { Object.assign(this, { schema, name, args }); }
  setHeader(key, value) { if (key === "Authorization") this.bearer = value.replace("Bearer ", ""); return this; }
  async run() {
    const out = await call(this.schema, this.name, this.args, this.bearer);
    return out.data && Object.keys(out.data[0] || {})[0] === this.name ? { data: out.data[0][this.name], error: null } : out;
  }
  then(ok, no) { return this.run().then(ok, no); }
}
class Select {
  constructor(table) { this.table = table; this.where = []; this.params = []; }
  select() { return this; }
  order() { return this; }
  limit() { return this; }
  range(from) { this.from = from; return this; }
  eq(key, value) { this.params.push(value); this.where.push(`${key} = $${this.params.length}`); return this; }
  in(key, values) { this.params.push(values); this.where.push(`${key}::text = any($${this.params.length}::text[])`); return this; }
  single() { this.one = true; return this; }
  maybeSingle() { return this.single(); }
  async run() {
    const out = await send("anon", null, `select * from ypl_schema_validation.${this.table}${this.where.length ? ` where ${this.where.join(" and ")}` : ""}`, this.params);
    return this.one && out.data ? { data: out.data[0] || null, error: null } : out;
  }
  then(ok, no) { return this.run().then(ok, no); }
}
globalThis.__supa = { schema: schema => ({ from: table => new Select(table), rpc: (name, args) => new Rpc(schema, name, args) }), rpc: (name, args) => new Rpc("public", name, args) };
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.window = Object.assign(new EventTarget(), { localStorage: globalThis.localStorage, location: { href: "https://test/" } });
globalThis.fetch = async (url, { body, headers }) => {
  const { data, error } = await call("public", String(url).split("/rpc/")[1], JSON.parse(body), headers.Authorization?.replace("Bearer ", ""));
  return new Response(JSON.stringify(error || data), { status: error ? 400 : 200 });
};
const env = '({VITE_YPL_DATA_SCHEMA:"ypl_schema_validation",VITE_SUPABASE_URL:"https://test",VITE_SUPABASE_ANON_KEY:"anon"})';
const base = new URL("../src/services/", import.meta.url);
const load = (file, swap = {}) => {
  let text = readFileSync(new URL(file, base), "utf8").replaceAll("import.meta.env", env);
  for (const [from, to] of Object.entries(swap)) text = text.replaceAll(`"${from}"`, `"${to}"`);
  text = text.replace(/from "(\.[^"]+)"/g, (_, path) => `from "${new URL(path, base).href}"`);
  return `data:text/javascript;base64,${Buffer.from(text).toString("base64")}`;
};
const storage = `data:text/javascript,${encodeURIComponent("export const supa = globalThis.__supa; export const setAccountToken = () => {}; export const callFunction = () => {};")}`;
const authUrl = load("visitorAuth.js", { "../storage.js": storage });
const auth = await import(authUrl);
const service = await import(load("normalizedCompetitionService.js", { "../storage.js": storage, "./visitorAuth.js": authUrl,
  "./normalizedDb.js": load("normalizedDb.js", { "../storage.js": storage }),
  "./normalizedParticipantService.js": load("normalizedParticipantService.js", { "../storage.js": storage, "./normalizedDb.js": load("normalizedDb.js", { "../storage.js": storage }) }) }));
const SESSION = readFileSync(new URL("visitorAuth.js", base), "utf8").match(/const STORE = "([^"]+)"/)[1];
const signIn = id => store.set(SESSION, JSON.stringify({ access: id, refresh: "r", until: Date.now() + 3600000 }));
const signOut = () => store.delete(SESSION);
const apply = (registrationName, answers, more = {}) => service.submitEventApplication({ eventId: master, registrationName, registrationData: { answers, announcementId: "ann" }, ...more });

/* ---------- the checks ---------- */
let mine, named;
await check("an account applies, then opens and edits its entry with the login alone, hidden answers included", async () => {
  signIn(owner);
  assert.equal(auth.visitorSignedIn(), true);
  await apply("", { ban: "한카리아스", phone: "010" }, { account: true });
  mine = await service.openEventApplication({ eventId: master, registrationName: "이제빈", playerId: player });
  assert.deepEqual(mine.answers, { ban: "한카리아스", phone: "010" });
  await service.editEventApplication({ registrationId: mine.id, registrationName: mine.registrationName, answers: { ban: "망나뇽", phone: "011" } });
  assert.deepEqual((await service.openEventApplication({ eventId: master, registrationName: "이제빈", playerId: player })).answers, { ban: "망나뇽", phone: "011" });
});

await check("nobody else opens or edits the account's entry: signed out, with a PIN, or on another account", async () => {
  for (const who of [signOut, () => signIn(other)]) {
    who();
    await assert.rejects(service.openEventApplication({ eventId: master, registrationName: "이제빈", pin: "1234" }), /구글 로그인 후/);
    await assert.rejects(service.editEventApplication({ registrationId: mine.id, registrationName: "이제빈", answers: { ban: "x" }, pin: "1234" }), /구글 로그인 후/);
  }
  signIn(other);
  await assert.rejects(service.openEventApplication({ eventId: master, registrationName: "", playerId: randomUUID() }), /이 구글 계정으로 접수된 신청이 없습니다/);
});

await check("an entry by name sets its PIN as it is made and is edited with that PIN only", async () => {
  signOut();
  await apply("지나가던트레이너", { ban: "따라큐" }, { pin: "2468" });
  await assert.rejects(service.openEventApplication({ eventId: master, registrationName: "지나가던트레이너", pin: "1111" }), /일치하지 않습니다/);
  named = await service.openEventApplication({ eventId: master, registrationName: "지나가던트레이너", pin: "2468" });
  await service.editEventApplication({ registrationId: named.id, registrationName: named.registrationName, answers: { ban: "루카리오" }, pin: "2468" });
  assert.deepEqual((await service.openEventApplication({ eventId: master, registrationName: "지나가던트레이너", pin: "2468" })).answers, { ban: "루카리오" });
});

await check("no PIN, a second entry, and an account's name typed by someone else are refused", async () => {
  await assert.rejects(apply("새사람", {}, { pin: "" }), /숫자 4자리/);
  await assert.rejects(apply("지나가던트레이너", {}, { pin: "2468" }), /이미 신청된 참가자/);
  await q("delete from event_registrations where id = $1", [mine.id]);
  await assert.rejects(apply("이제빈", {}, { pin: "2468" }), /구글 계정과 연결된 트레이너/);
});

await check("an older entry with no PIN says how to get one", async () => {
  await q("delete from public.visitor_pins");
  await assert.rejects(service.openEventApplication({ eventId: master, registrationName: "지나가던트레이너", pin: "2468" }), /팀 빌더에서 파티를 제출하면/);
});

await check("a rookie still applies once the master event is over, by name and by account", async () => {
  await q("update events set status = 'completed' where id = $1", [master]);
  await apply("늦은루키", {}, { pin: "1357" });
  signIn(owner);
  await apply("", {}, { account: true });
  assert.deepEqual((await q("select distinct event_id from event_registrations")).map(r => r.event_id), [rookie]);
  await q("update events set status = 'completed' where id = $1", [rookie]);
  await assert.rejects(apply("", {}, { account: true }), /신청을 받고 있는 대회가 아닙니다/);
});

console.log(`\n${checks} checks passed`);
