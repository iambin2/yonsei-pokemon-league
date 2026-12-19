const ALLOWED_ORIGINS = new Set([
  "https://league.pokeyonsei.com",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);

const DEFAULT_ORIGIN = "https://league.pokeyonsei.com";

export function resolveOrigin(req?: Request): string {
  const origin = req?.headers?.get("Origin") ?? "";
  return ALLOWED_ORIGINS.has(origin) ? origin : DEFAULT_ORIGIN;
}

export const DEFAULT_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": DEFAULT_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-ypl-internal-secret",
  "Vary": "Origin",
};

export function createResponder(extraCors: Record<string, string> = {}) {
  const CORS = { ...DEFAULT_CORS, ...extraCors };
  const corsFor = (req?: Request): Record<string, string> => ({
    ...CORS,
    "Access-Control-Allow-Origin": resolveOrigin(req),
  });
  const replyFor = (req: Request | undefined, status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsFor(req), "Content-Type": "application/json" },
    });
  const reply = (status: number, body: unknown) => replyFor(undefined, status, body);
  return { CORS, reply, corsFor, replyFor };
}
