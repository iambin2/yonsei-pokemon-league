export const DEFAULT_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};

export function createResponder(extraCors: Record<string, string> = {}) {
  const CORS = { ...DEFAULT_CORS, ...extraCors };
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
  return { CORS, reply };
}
