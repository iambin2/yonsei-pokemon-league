import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = process.cwd();
const sha256 = t => createHash("sha256").update(String(t)).digest("hex");

const origFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith("https://example.supabase.co/")) {
    return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
  }
  return origFetch(input, init);
};

async function loadEdgeHandler(entryRel, mocks) {
  let handler = null;
  globalThis.Deno = {
    env: {
      get: k => ({
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
        VAPID_KEYS: JSON.stringify({ kty: "EC", x: "x", y: "y", d: "d" }),
      }[k]),
    },
    serve: fn => { handler = fn; },
  };
  globalThis.__EDGE_MOCKS__ = mocks;

  const mockPlugin = {
    name: "edge-lab-mocks",
    setup(b) {
      b.onResolve({ filter: /^npm:@supabase\/supabase-js@2$/ }, () => ({ path: "supabase-mock", namespace: "edge-mock" }));
      b.onResolve({ filter: /^jsr:@negrel\/webpush@0\.5\.0$/ }, () => ({ path: "webpush-mock", namespace: "edge-mock" }));
      b.onResolve({ filter: /^\.\/engine\.bundle\.mjs$/ }, () => ({
        path: path.resolve(ROOT, "supabase/functions/battle/server.mjs"),
      }));
      b.onLoad({ filter: /^supabase-mock$/, namespace: "edge-mock" }, () => ({
        contents: `export function createClient() { return globalThis.__EDGE_MOCKS__.createClient(); }`,
        loader: "js",
      }));
      b.onLoad({ filter: /^webpush-mock$/, namespace: "edge-mock" }, () => ({
        contents: `
          export class PushMessageError extends Error {
            constructor(status) { super("push " + status); this.response = { status }; }
          }
          export const Urgency = { High: "high", Normal: "normal" };
          export async function importVapidKeys(k) { return globalThis.__EDGE_MOCKS__.importVapidKeys(k); }
          export const ApplicationServer = {
            async new(opts) { return globalThis.__EDGE_MOCKS__.createAppServer(opts); }
          };
        `,
        loader: "js",
      }));
    },
  };

  const res = await build({
    entryPoints: [path.resolve(ROOT, entryRel)],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    plugins: [mockPlugin],
    logLevel: "silent",
  });
  const code = res.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
  await import(dataUrl);
  assert.ok(handler, `Deno.serve handler was registered for ${entryRel}`);
  return handler;
}

function makeBattleDbMock() {
  const battles = new Map();
  const secrets = new Map();
  const queries = [];

  const client = {
    auth: {
      async getClaims() { return { data: null, error: null }; },
      async getUser() { return { data: { user: null }, error: null }; },
    },
    schema() { return client; },
    from(table) {
      const state = { table, selectCols: null, filters: [] };
      const q = {
        select(cols) { state.selectCols = cols; return q; },
        eq(col, val) { state.filters.push([col, val]); return q; },
        in() { return q; },
        like() { return q; },
        limit() { return q; },
        async maybeSingle() {
          queries.push({ table: state.table, select: state.selectCols, filters: [...state.filters] });
          const idFilter = state.filters.find(([c]) => c === "id" || c === "battle_id")?.[1];
          if (state.table === "battles") {
            const row = battles.get(idFilter);
            if (!row) return { data: null, error: null };
            const out = { ...row };
            if (String(state.selectCols || "").includes("battle_secrets(*)")) {
              out.battle_secrets = secrets.get(idFilter) || null;
            }
            return { data: out, error: null };
          }
          if (state.table === "battle_secrets") {
            return { data: secrets.get(idFilter) || null, error: null };
          }
          return { data: null, error: null };
        },
      };
      return q;
    },
    async rpc(name, args) {
      queries.push({ rpc: name });
      if (name === "battle_create") {
        battles.set(args.p_id, {
          id: args.p_id,
          kind: "friendly",
          status: "waiting",
          version: 1,
          format_id: args.p_format_id,
          regulation: args.p_regulation,
          p1_name: args.p_p1_name,
          p2_name: null,
          winner: null,
          room: null,
          run_id: null,
          deadline_at: null,
        });
        secrets.set(args.p_id, {
          battle_id: args.p_id,
          p1_token_hash: args.p_p1_token_hash,
          p2_token_hash: null,
          p1_team: args.p_p1_team,
          state: null,
          pending: {},
        });
        return { data: true, error: null };
      }
      if (name === "battle_save") {
        const b = battles.get(args.p_id);
        const s = secrets.get(args.p_id);
        if (!b || !s || b.version !== args.p_version) return { data: false, error: null };
        b.version += 1;
        if (args.p_status != null) b.status = args.p_status;
        if (args.p_p2_name != null) b.p2_name = args.p_p2_name;
        if (args.p_winner != null) b.winner = args.p_winner;
        if (args.p_ended_by != null) b.ended_by = args.p_ended_by;
        if (args.p_p2_token_hash != null) s.p2_token_hash = args.p_p2_token_hash;
        if (args.p_state != null) s.state = args.p_state;
        if (args.p_pending != null) s.pending = args.p_pending;
        return { data: true, error: null };
      }
      return { data: null, error: null };
    },
  };

  return { client, battles, secrets, queries };
}

const jsonReq = (body, method = "POST", headers = {}) =>
  new Request("https://example.supabase.co/functions/v1/test", {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: method === "POST" ? JSON.stringify(body) : undefined,
  });

test("battle Edge Function lab: blocks prototype/private dispatch, avoids extra timeout query, and runs full battle lifecycle", async () => {
  const dbMock = makeBattleDbMock();
  const handler = await loadEdgeHandler("supabase/functions/battle/index.ts", {
    createClient: () => dbMock.client,
  });

  // 1. Prototype pollution & private helper dispatch blocked
  for (const badAction of ["toString", "constructor", "rematchSeat", "officialSeat"]) {
    const res = await handler(jsonReq({ action: badAction }));
    assert.equal(res.status, 400, `action=${badAction} must be rejected with 400`);
  }

  // 2. Full create -> join -> choose -> forfeit lifecycle with real Showdown engine
  const createdRes = await handler(jsonReq({
    action: "create",
    regulation: "m-c",
    battleFormat: "singles",
    name: "Red",
    team: "random",
  }));
  assert.equal(createdRes.status, 200);
  const created = await createdRes.json();
  assert.ok(created.id && created.token);

  const joinedRes = await handler(jsonReq({
    action: "join",
    id: created.id,
    name: "Blue",
    team: "random",
  }));
  assert.equal(joinedRes.status, 200);
  const joined = await joinedRes.json();
  assert.equal(joined.side, "p2");
  assert.equal(joined.status, "active");

  // Both sides submit team preview order
  const p1Lead = await handler(jsonReq({ action: "choose", id: created.id, token: created.token, choice: "team 123" }));
  assert.equal(p1Lead.status, 200);
  const p2Lead = await handler(jsonReq({ action: "choose", id: created.id, token: joined.token, choice: "team 123" }));
  assert.equal(p2Lead.status, 200);

  // 3. timeout: verify only 1 battles read occurs when deadline_at is checked
  dbMock.queries.length = 0;
  dbMock.battles.get(created.id).deadline_at = new Date(Date.now() + 60_000).toISOString();
  const timeoutRes = await handler(jsonReq({ action: "timeout", id: created.id, token: created.token }));
  assert.equal(timeoutRes.status, 409);
  const battleReads = dbMock.queries.filter(q => q.table === "battles");
  assert.equal(battleReads.length, 1, "timeout must reuse battle.deadline_at from read() instead of querying battles twice");

  // 4. Forfeit cleanly ends the battle
  const forfeitRes = await handler(jsonReq({ action: "forfeit", id: created.id, token: created.token }));
  assert.equal(forfeitRes.status, 200);
  const forfeitBody = await forfeitRes.json();
  assert.equal(forfeitBody.status, "ended");
  assert.equal(forfeitBody.winner, "p2");
});

test("notify-announcement Edge Function lab: method guard, empty token short-circuit, null due safety, and VAPID key caching", async () => {
  let authGetUserCalls = 0;
  let vapidImportCalls = 0;
  let dueQueue = null;
  let pushStatus = 201;

  const client = {
    auth: {
      async getUser() {
        authGetUserCalls += 1;
        return { data: { user: null }, error: null };
      },
    },
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        delete() { return { in: async () => ({ error: null }) }; },
        async single() { return { data: { value: { announcements: [] } }, error: null }; },
      };
    },
    async rpc(name) {
      if (name === "push_take") return { data: dueQueue, error: null };
      return { data: null, error: null };
    },
  };

  const handler = await loadEdgeHandler("supabase/functions/notify-announcement/index.ts", {
    createClient: () => client,
    importVapidKeys: async k => {
      vapidImportCalls += 1;
      return k;
    },
    createAppServer: () => ({
      subscribe: () => ({
        pushTextMessage: async () => {
          if (pushStatus >= 400) {
            const { PushMessageError } = await Promise.resolve({
              PushMessageError: class extends Error {
                constructor(status) { super("err"); this.response = { status }; }
              },
            });
            throw new PushMessageError(pushStatus);
          }
        },
      }),
    }),
  });

  // 1. GET rejected with 405
  const getRes = await handler(jsonReq(null, "GET"));
  assert.equal(getRes.status, 405);

  // 2. Empty token rejected with 403 and 0 auth.getUser calls
  const unauthRes = await handler(jsonReq({ id: "notice-1" }, "POST"));
  assert.equal(unauthRes.status, 403);
  assert.equal(authGetUserCalls, 0);

  // 3. null due handled safely
  dueQueue = null;
  const nullDueRes = await handler(jsonReq({ sweep: true }, "POST"));
  assert.equal(nullDueRes.status, 200);
  assert.deepEqual(await nullDueRes.json(), { sent: 0, failed: 0, removed: 0 });

  // 4. Two consecutive push sends import VAPID keys only once
  dueQueue = [{ kind: "notice", endpoint: "https://push.example/1", p256dh: "k", auth: "a", title: "T", body: "B", url: "/" }];
  const send1 = await handler(jsonReq({}, "POST"));
  assert.equal(send1.status, 200);
  assert.equal((await send1.json()).sent, 1);

  const send2 = await handler(jsonReq({}, "POST"));
  assert.equal(send2.status, 200);
  assert.equal((await send2.json()).sent, 1);
  assert.equal(vapidImportCalls, 1, "VAPID keys must be imported once per warm worker");
});
