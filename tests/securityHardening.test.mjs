import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url);
const read = rel => readFileSync(new URL(rel, ROOT), "utf8");

function walkFiles(dirUrl) {
  const out = [];
  for (const entry of readdirSync(dirUrl)) {
    const full = new URL(entry, dirUrl);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walkFiles(new URL(`${entry}/`, dirUrl)));
    else out.push(full);
  }
  return out;
}

test("service worker verifies same-origin on notificationclick and parses push safely", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /resolved\.origin === self\.location\.origin/);

  const listeners = {};
  const opened = [];
  vm.runInNewContext(sw, {
    URL,
    self: {
      location: { origin: "https://league.pokeyonsei.com", hostname: "league.pokeyonsei.com" },
      registration: {
        scope: "https://league.pokeyonsei.com/",
        showNotification: async () => {},
      },
      clients: {
        matchAll: async () => [],
        openWindow: async url => { opened.push(url); },
      },
      addEventListener(type, fn) { listeners[type] = fn; },
    },
  });

  // Malformed push payload does not throw
  assert.doesNotThrow(() => listeners.push({ data: { json() { throw new Error("bad json"); } }, waitUntil() {} }));

  // External origin URL in notification data falls back to scope
  listeners.notificationclick({
    notification: { close() {}, data: { url: "https://evil.example/phish" } },
    waitUntil(p) { return p; },
  });
  listeners.notificationclick({
    notification: { close() {}, data: { url: "?view=news&notice=n1" } },
    waitUntil(p) { return p; },
  });
  return new Promise(resolve => setImmediate(() => {
    assert.equal(opened[0], "https://league.pokeyonsei.com/");
    assert.equal(opened[1], "https://league.pokeyonsei.com/?view=news&notice=n1");
    resolve();
  }));
});

test("security_hardening.sql closes pre-PIN hijacking and enforces audit logs and push limits", () => {
  const sql = read("docs/db/security_hardening.sql");
  const gate = sql.slice(
    sql.indexOf("create or replace function ypl_schema_validation.application_edit_gate"),
    sql.indexOf("create or replace function public.apply_event_with_pin"),
  );
  assert.match(gate, /if v_status = 'no_pin' then[\s\S]*return 'no_pin';/);
  assert.doesNotMatch(gate, /insert into public\.visitor_pins/);
  assert.match(gate, /from public\.player_accounts/);
  assert.match(gate, /auth\.uid\(\)/);

  assert.match(sql, /create table if not exists public\.admin_audit_logs/);
  assert.match(sql, /alter table public\.admin_audit_logs enable row level security/);
  assert.match(sql, /create policy admin_audit_logs_read on public\.admin_audit_logs\s+for select to authenticated/);
  assert.doesNotMatch(sql, /create policy [^;]* on public\.admin_audit_logs\s+for (insert|update|delete)/i);

  // one save_push_subscription only, the one the site calls, and the limits are in it (scripts/verify-push-db.mjs runs them)
  assert.doesNotMatch(sql, /function public\.save_push_subscription/);
  const followup = read("docs/db/security_followup.sql");
  assert.match(followup, /drop function if exists public\.save_push_subscription\(text, text, text\);/);
  assert.match(followup, /interval '1 minute'/);
});

test("Edge Functions shared CORS helper restricts origin allowlist and sets Vary: Origin", () => {
  const http = read("supabase/functions/_shared/http.ts");
  assert.doesNotMatch(http, /"Access-Control-Allow-Origin":\s*"\*"/);
  assert.match(http, /https:\/\/league\.pokeyonsei\.com/);
  assert.match(http, /"Vary":\s*"Origin"/);
});

test("src/ contains no dangerous DOM or dynamic code execution sinks", () => {
  const srcFiles = walkFiles(new URL("src/", ROOT)).filter(f => /\.(js|jsx)$/.test(path.basename(f.pathname)));
  const forbidden = /\b(dangerouslySetInnerHTML|eval|new\s+Function)\b|\.(outerHTML)\s*=|document\.write\s*\(/;
  const innerHtmlAssign = /\.innerHTML\s*=/;
  const allowInnerHtml = new Set(["/src/pages/battle/changeover.js", "/src/pages/battle/tower.js"]);
  for (const file of srcFiles) {
    const content = readFileSync(file, "utf8");
    assert.doesNotMatch(content, forbidden, `Forbidden sink found in ${file.pathname}`);
    if (![...allowInnerHtml].some(suffix => file.pathname.endsWith(suffix))) {
      assert.doesNotMatch(content, innerHtmlAssign, `Unexpected innerHTML assignment in ${file.pathname}`);
    }
  }
  assert.match(read("src/pages/battle/tower.js"), /escapeHTML\(/);
});
