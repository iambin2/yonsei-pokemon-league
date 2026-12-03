import test from "node:test";
import assert from "node:assert/strict";
import { buildGoogleOidcUrl, parseOidcCallback, safeReturnUrl, sha256Hex } from "../src/services/googleOidc.js";

test("buildGoogleOidcUrl targets Google OIDC directly with our own redirect_uri", () => {
  const url = new URL(buildGoogleOidcUrl({
    clientId: "123456.apps.googleusercontent.com",
    redirectUri: "https://league.pokeyonsei.com/",
    hashedNonce: "a".repeat(64),
    state: "state-token-1",
  }));
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.pathname, "/o/oauth2/v2/auth");
  assert.equal(url.searchParams.get("client_id"), "123456.apps.googleusercontent.com");
  assert.equal(url.searchParams.get("redirect_uri"), "https://league.pokeyonsei.com/");
  assert.equal(url.searchParams.get("response_type"), "id_token");
  assert.equal(url.searchParams.get("scope"), "openid email profile");
  assert.equal(url.searchParams.get("nonce"), "a".repeat(64));
  assert.equal(url.searchParams.get("state"), "state-token-1");
  assert.ok(!url.href.includes("supabase.co"));
});

test("sha256Hex matches standard SHA-256 hex output for nonce hashing", async () => {
  assert.equal(
    await sha256Hex("hello"),
    "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
  );
});

test("parseOidcCallback validates state and extracts id_token or error", () => {
  assert.deepEqual(
    parseOidcCallback("#id_token=jwt.body.sig&state=abc123&token_type=Bearer", "abc123"),
    { idToken: "jwt.body.sig" }
  );
  assert.deepEqual(
    parseOidcCallback("#id_token=jwt.body.sig&state=wrong", "abc123"),
    { error: "state_mismatch" }
  );
  assert.deepEqual(
    parseOidcCallback("#error=access_denied&state=abc123", "abc123"),
    { error: "access_denied" }
  );
  assert.equal(parseOidcCallback("#access_token=supa&refresh_token=r", "abc123"), null);
  assert.equal(parseOidcCallback("", "abc123"), null);
});

test("safeReturnUrl preserves same-origin path and query, and rejects foreign origins", () => {
  assert.equal(safeReturnUrl("https://league.pokeyonsei.com/?view=records&trainer=a#old", "https://league.pokeyonsei.com"), "/?view=records&trainer=a");
  assert.equal(safeReturnUrl("https://evil.example/?view=records", "https://league.pokeyonsei.com"), "/");
  assert.equal(safeReturnUrl("", "https://league.pokeyonsei.com"), "/");
});
