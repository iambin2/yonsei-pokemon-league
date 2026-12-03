/* Google OIDC 직접 로그인 도우미.
   Supabase의 /auth/v1/authorize 대신 우리 도메인(league.pokeyonsei.com/)을 redirect_uri로 보내
   구글 로그인 화면에 *.supabase.co가 나타나지 않게 하고, 받은 id_token을 Supabase grant_type=id_token으로 교환한다. */

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";

export function randomToken(bytes = 24) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, b => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

export function buildGoogleOidcUrl({ clientId, redirectUri, hashedNonce, state }) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "id_token",
    scope: "openid email profile",
    nonce: hashedNonce,
    state,
  });
  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

export function parseOidcCallback(hash, expectedState) {
  if (!hash || !hash.startsWith("#")) return null;
  const params = new URLSearchParams(hash.slice(1));
  const error = params.get("error");
  if (error) return { error };
  const idToken = params.get("id_token");
  if (!idToken) return null;
  const state = params.get("state");
  if (!expectedState || state !== expectedState) return { error: "state_mismatch" };
  return { idToken };
}

export function safeReturnUrl(back, origin) {
  if (!back || !origin) return "/";
  try {
    const parsed = new URL(back, origin);
    if (parsed.origin !== origin) return "/";
    return `${parsed.pathname}${parsed.search}` || "/";
  } catch {
    return "/";
  }
}
