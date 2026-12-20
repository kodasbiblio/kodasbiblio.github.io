// Kodas : envoie une notification push aux téléphones/PC de l'admin.
// GET  -> { publicKey }  (clé VAPID publique, créée automatiquement la 1re fois)
// POST { message_id } ou { order_id } -> notifie (appelé seulement par la base, avec le secret x-kodas-hook)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-kodas-hook",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
// Chemin relatif : sw.js le résout sur l'origine où l'admin s'est abonné (GitHub Pages, Vercel, etc.).
const APP = "admin.html#messages";
const KIND: Record<string, string> = { reservation: "Réservation", message: "Message", commande: "Commande" };

async function keys() {
  const { data } = await sb.from("push_config").select("public_key,private_key").eq("id", 1).maybeSingle();
  if (data) return data;
  const k = webpush.generateVAPIDKeys();
  await sb.from("push_config").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
  const { data: again } = await sb.from("push_config").select("public_key,private_key").eq("id", 1).single();
  return again!;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const k = await keys();
    if (req.method === "GET") return json({ publicKey: k.public_key });

    const { data: hook } = await sb.from("push_hook").select("secret").eq("id", 1).maybeSingle();
    if (!hook || req.headers.get("x-kodas-hook") !== hook.secret) return json({ error: "interdit" }, 403);
    const body = await req.json().catch(() => ({}));
    let title = "Kodas", text = "Nouvelle activité", tag = "kodas";
    if (body.message_id || body.commande_id) {
      const t = body.commande_id ? "commandes" : "messages";
      const { data: m } = await sb.from(t).select("*").eq("id", body.commande_id || body.message_id).maybeSingle();
      if (!m || m.notified) return json({ sent: 0, skipped: true });
      await sb.from(t).update({ notified: true }).eq("id", m.id);
      title = `${body.commande_id ? "Commande" : KIND[m.kind] || "Message"} · ${m.name || "Client"}`;
      text = String(m.body || "").slice(0, 180);
      tag = (body.commande_id ? "cmd-" : "msg-") + m.id;
    } else if (body.order_id) {
      const { data: o } = await sb.from("orders").select("data").eq("id", body.order_id).maybeSingle();
      if (!o) return json({ sent: 0, skipped: true });
      const d = o.data || {};
      const items = (d.items || []) as { name: string; qty: number; price: number }[];
      const tot = items.reduce((a, i) => a + (+i.price || 0) * (+i.qty || 0), 0);
      title = `Commande caisse · ${d.table || "?"}` + (d.by ? ` (${d.by})` : "");
      text = items.map((i) => `${i.qty}× ${i.name}`).join(", ").slice(0, 160) + (items.length ? ` · ${Math.round(tot * 100) / 100} DT` : "");
      tag = "order-" + body.order_id;
    } else {
      return json({ error: "message_id, commande_id ou order_id manquant" }, 400);
    }

    webpush.setVapidDetails("https://kodasbiblio.github.io/", k.public_key, k.private_key);
    const { data: subs } = await sb.from("push_subscriptions").select("endpoint,data");
    let sent = 0;
    for (const s of subs || []) {
      try {
        const d = webpush.generateRequestDetails(s.data, JSON.stringify({ title, body: text, url: body.commande_id ? `admin.html#cmd=${body.commande_id}` : body.message_id ? `admin.html#msg=${body.message_id}` : APP, tag }), { TTL: 86400, urgency: "high" });
        const r = await fetch(d.endpoint, { method: d.method, headers: d.headers as Record<string, string>, body: d.body });
        if (r.status === 404 || r.status === 410) await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        else if (r.ok) sent++;
      } catch (e) {
        console.error("push", e);
      }
    }
    return json({ sent });
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
