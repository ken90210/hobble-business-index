// HBI 3D shop uploads. No Supabase login: the owner's private key (sent in the body) is hashed and checked by hbi_shop_admin.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const BUCKET: Record<string, string> = { photo: "hbi-shop-photos", front: "hbi-shop-photos", inside: "hbi-shop-photos", video: "hbi-shop-video" };
const EXT: Record<string, string> = { "image/jpeg": "jpg", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return reply({ error: "Not found" }, 404);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply({ error: "Bad request" }, 400); }
  const key = String(b?.key ?? ""), action = String(b?.action ?? "");
  if (!/^[0-9a-f]{64}$/.test(key)) return reply({ error: "This link has expired. Ask Hobble for a new one." }, 401);
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const run = async (a: string, p: Record<string, unknown> = {}) => {
    const { data, error } = await db.rpc("hbi_shop_admin", { p_hash: hash, p_action: a, p });
    if (error) throw Object.assign(new Error(error.code === "P0001" ? error.message : "Something went wrong. Please try again."), { mine: error.code === "P0001" });
    return data;
  };
  try {
    if (action === "open" || action === "edit") return reply(await run(action, b));
    if (action === "upload") {
      const kind = String(b.kind), type = String(b.type).split(";")[0];
      if (!BUCKET[kind] || !EXT[type] || type.startsWith("video") !== (kind === "video")) return reply({ error: "That type of file can't be used here." }, 400);
      const { folder } = await run("upload", { kind });
      const path = `${folder}/${crypto.randomUUID()}.${EXT[type]}`;
      const { data, error } = await db.storage.from(BUCKET[kind]).createSignedUploadUrl(path);
      if (error) throw error;
      return reply({ path, url: data.signedUrl });
    }
    if (action === "add") {
      const kind = String(b.kind), path = String(b.path);
      if (!BUCKET[kind]) return reply({ error: "Bad request" }, 400);
      const { data: there } = await db.storage.from(BUCKET[kind]).exists(path);
      if (!there) return reply({ error: "The upload didn't finish. Please try again." }, 400);
      const r = await run("add", { kind, path, title: b.title, price: b.price, look: b.look });
      if (r.old?.length) await db.storage.from(BUCKET[kind]).remove(r.old);
      return reply({ ok: true });
    }
    if (action === "remove") {
      const r = await run("remove", { id: b.id });
      if (r.path) await db.storage.from(BUCKET[r.kind]).remove([r.path]);
      return reply({ ok: true });
    }
    return reply({ error: "Bad request" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: (e as { mine?: boolean }).mine ? (e as Error).message : "Something went wrong. Please try again." }, 400);
  }
});
