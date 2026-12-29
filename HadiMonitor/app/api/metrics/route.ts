import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const KEY = "hadimonitor:latest:v1";
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function config() {
  const agent = process.env.HADIMONITOR_AGENT_TOKEN;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redis = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!agent || agent.length < 32 || !url || !redis || process.env.HADIMONITOR_PUBLIC_METRICS !== "true") return null;
  try {
    const endpoint = new URL(url);
    if (endpoint.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && endpoint.hostname === "localhost" && endpoint.protocol === "http:")) return null;
  } catch { return null; }
  return { agent, url, redis };
}
type Config = NonNullable<ReturnType<typeof config>>;
async function command(c: Config, args: string[]) {
  const response = await fetch(c.url, {
    method: "POST",
    headers: { Authorization: "Bearer " + c.redis, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store", signal: AbortSignal.timeout(5000), redirect: "error"
  });
  if (!response.ok) throw new Error("storage unavailable");
  const value = await response.json();
  if (value.error || !("result" in value)) throw new Error("storage unavailable");
  return value.result as unknown;
}
function authorized(header: string | null, secret: string) {
  const token = Buffer.from(header || "");
  const expected = Buffer.from("Bearer " + secret);
  return token.length === expected.length && timingSafeEqual(token, expected);
}
function percentage(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 100;
}
async function smallBody(request: Request) {
  if (!request.body) throw new Error("missing body");
  const reader = request.body.getReader();
  let length = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 1024) { await reader.cancel(); throw new Error("body too large"); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally { reader.releaseLock(); }
}
export async function GET() {
  const c = config();
  if (!c) return json({ state: "disabled" });
  try {
    const result = await command(c, ["GET", KEY]);
    if (result === null) return json({ state: "waiting" });
    if (typeof result !== "string") throw new Error("bad sample");
    const value = JSON.parse(result);
    if (!percentage(value.cpu) || !percentage(value.ram) || !Number.isFinite(value.receivedAt)) throw new Error("bad sample");
    // Whitelist only anonymous aggregate metrics. Never expose IP, hostname, or credentials.
    return json({ state: Date.now() - value.receivedAt > 150000 ? "stale" : "live",
      cpu: value.cpu, ram: value.ram, receivedAt: value.receivedAt });
  } catch { return json({ state: "unavailable" }, 503); }
}
export async function POST(request: Request) {
  const c = config();
  if (!c) return json({ error: "metrics disabled" }, 503);
  if (!authorized(request.headers.get("authorization"), c.agent)) return json({ error: "unauthorized" }, 401);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return json({ error: "JSON required" }, 415);
  let sample;
  try {
    const body = await smallBody(request);
    if (!body || !percentage(body.cpu) || !percentage(body.ram)) throw new Error("invalid sample");
    sample = { cpu: Math.round(body.cpu * 10) / 10, ram: Math.round(body.ram * 10) / 10, receivedAt: Date.now() };
  } catch { return json({ error: "invalid sample" }, 400); }
  try {
    // At most one latest sample; automatically expires after one day.
    const result = await command(c, ["SET", KEY, JSON.stringify(sample), "EX", "86400"]);
    if (result !== "OK") throw new Error("write failed");
    return json({ ok: true }, 201);
  } catch { return json({ error: "storage unavailable" }, 503); }
}
