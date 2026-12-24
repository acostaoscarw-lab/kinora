// Kinora · avisos al celular (Supabase Edge Function «kinora-push»)
// Cada minuto (pg_cron) revisa los partidos de los equipos de cada perfil y los capítulos de sus series,
// y manda avisos push: partido por empezar, goles, final y capítulo nuevo.
// Se pega tal cual en Supabase → Edge Functions → Deploy a new function → Via Editor.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const APP = "https://acostaoscarw-lab.github.io/kinora/";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

type Sub = { endpoint: string; fam: string; prof: string; sub: webpush.PushSubscription; prefs: Prefs };
type Prefs = { goals?: "mine" | "all" | "off"; kick?: boolean; eps?: boolean };
export type Note = { to: string; key: string; t: string; b: string; u: string; tag: string };

async function keys() {
  const { data } = await db.from("kinora_push_vapid").select("pub, priv").eq("id", 1).maybeSingle();
  if (data) return data;
  const k = webpush.generateVAPIDKeys();
  await db.from("kinora_push_vapid").insert({ id: 1, pub: k.publicKey, priv: k.privateKey });
  return { pub: k.publicKey, priv: k.privateKey };
}

// ---------- Qué avisar (sin efectos: fácil de probar) ----------
type Ev = { id: string; st: string; at: number; clock: string; h: { id: string; n: string; g: number }; a: { id: string; n: string; g: number } };
export function events(sb: any): Ev[] {
  return (sb?.events || []).map((e: any) => {
    const c = e.competitions?.[0] || {}, t = c.competitors || [];
    const side = (x: any) => ({ id: String(x?.team?.id || ""), n: x?.team?.shortDisplayName || x?.team?.displayName || "", g: +(x?.score || 0) });
    const h = t.find((x: any) => x.homeAway === "home"), a = t.find((x: any) => x.homeAway === "away");
    return { id: String(e.id), st: e.status?.type?.state || "pre", at: Date.parse(e.date), clock: e.status?.displayClock || "", h: side(h), a: side(a) };
  });
}
export function plan(subs: Sub[], fams: Record<string, any>, evs: Ev[], prev: Record<string, { h: number; a: number }>, eps: Record<string, any>, now: number): Note[] {
  const out: Note[] = [];
  for (const s of subs) {
    const fam = fams[s.fam]; if (!fam) continue;
    const p = s.prefs || {}, goals = p.goals || "mine";
    const mine = new Set(((fam.teams || {})[s.prof] || []).map((x: any) => String(x.id)));
    const name = ((fam.profiles || []).find((x: any) => x.id === s.prof) || {}).name || "";
    for (const e of evs) {
      const isMine = mine.has(e.h.id) || mine.has(e.a.id);
      const vs = `${e.h.n} vs ${e.a.n}`, u = APP + "#futbol";
      if (isMine && p.kick !== false && e.st === "pre" && e.at - now <= 15 * 60e3 && e.at - now > 0)
        out.push({ to: s.endpoint, key: `kick:${e.id}`, t: `⚽ En ${Math.max(1, Math.round((e.at - now) / 60e3))} min: ${vs}`, b: "Premier League · Disney+ Premium (ESPN)", u, tag: "m" + e.id });
      if (goals === "off" || (goals === "mine" && !isMine)) continue;
      const was = prev[e.id] || { h: 0, a: 0 };
      if (e.st === "in" || e.st === "post") {
        if (e.h.g > was.h || e.a.g > was.a) {
          const who = e.h.g > was.h ? e.h.n : e.a.n;
          out.push({ to: s.endpoint, key: `gol:${e.id}:${e.h.g}-${e.a.g}`, t: `⚽ ¡Gol de ${who}!`, b: `${e.h.n} ${e.h.g}-${e.a.g} ${e.a.n}${e.clock ? " (" + e.clock + ")" : ""}`, u, tag: "m" + e.id });
        }
      }
      if (e.st === "post" && isMine)
        out.push({ to: s.endpoint, key: `fin:${e.id}`, t: `Final: ${e.h.n} ${e.h.g}-${e.a.g} ${e.a.n}`, b: "Mira el resumen y las estadísticas en Kinora", u, tag: "m" + e.id });
    }
    if (p.eps !== false) for (const f of (fam.follow || {})[s.prof] || []) {
      const sh = eps[String(f.id)]; const ep = sh?._embedded?.previousepisode; if (!ep?.airstamp) continue;
      const when = Date.parse(ep.airstamp);
      if (now >= when && now - when < 3 * 3600e3)
        out.push({ to: s.endpoint, key: `ep:${ep.id}`, t: `Capítulo nuevo de ${sh.name}`, b: `T${ep.season} E${ep.number}${ep.name ? " · " + ep.name : ""}${f.plat ? " · " + f.plat : ""}${name ? " · para " + name : ""}`, u: APP + "#mi-lista", tag: "e" + ep.id });
    }
  }
  return out;
}

// ---------- Cada minuto ----------
async function tick() {
  const { data: subs } = await db.from("kinora_push_subs").select("endpoint, fam, prof, sub, prefs");
  if (!subs?.length) return { subs: 0, sent: 0 };
  const famIds = [...new Set(subs.map((s) => s.fam))];
  const { data: rows } = await db.from("kinora_family").select("id, data").in("id", famIds);
  const fams: Record<string, any> = {}; for (const r of rows || []) fams[r.id] = r.data;

  const sb = await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?lang=es&region=co").then((r) => r.json()).catch(() => null);
  const evs = events(sb);
  const { data: st } = await db.from("kinora_push_state").select("id, v").in("id", evs.map((e) => "ev:" + e.id).concat(["eps"]));
  const prev: Record<string, { h: number; a: number }> = {}; let eps: Record<string, any> = {}, epsAt = 0;
  for (const r of st || []) { if (r.id === "eps") { eps = r.v.d || {}; epsAt = r.v.at || 0; } else prev[r.id.slice(3)] = r.v; }

  const now = Date.now();
  if (now - epsAt > 10 * 60e3) { // las series se revisan cada 10 minutos
    const ids = new Set<string>(); for (const f of Object.values(fams)) for (const l of Object.values((f as any).follow || {})) for (const x of l as any[]) ids.add(String(x.id));
    eps = {};
    for (const id of [...ids].slice(0, 60)) { const d = await fetch(`https://api.tvmaze.com/shows/${id}?embed=previousepisode`).then((r) => r.ok ? r.json() : null).catch(() => null); if (d) eps[id] = { name: d.name, _embedded: d._embedded }; }
    await db.from("kinora_push_state").upsert({ id: "eps", v: { at: now, d: eps } });
  }

  const notes = plan(subs as Sub[], fams, evs, prev, eps, now);
  let sent = 0;
  if (notes.length) {
    const { data: done } = await db.from("kinora_push_sent").select("key").in("key", notes.map((n) => n.to.slice(-40) + "|" + n.key));
    const seen = new Set((done || []).map((d) => d.key));
    const k = await keys(); webpush.setVapidDetails(APP, k.pub, k.priv);
    const subOf = Object.fromEntries(subs.map((s) => [s.endpoint, s.sub]));
    for (const n of notes) {
      const id = n.to.slice(-40) + "|" + n.key; if (seen.has(id)) continue; seen.add(id);
      await db.from("kinora_push_sent").insert({ key: id });
      try { await webpush.sendNotification(subOf[n.to], JSON.stringify({ t: n.t, b: n.b, u: n.u, tag: n.tag }), { TTL: 3600, urgency: "high" }); sent++; }
      catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("kinora_push_subs").delete().eq("endpoint", n.to); }
    }
  }
  if (evs.length) await db.from("kinora_push_state").upsert(evs.filter((e) => e.st !== "pre").map((e) => ({ id: "ev:" + e.id, v: { h: e.h.g, a: e.a.g } })));
  if (new Date(now).getUTCMinutes() === 7) await db.from("kinora_push_sent").delete().lt("at", new Date(now - 4 * 864e5).toISOString());
  return { subs: subs.length, sent };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const b = await req.json().catch(() => ({}));
  try {
    if (b.cron) return json(await tick());
    if (b.vapid) return json({ pub: (await keys()).pub });
    const fam = String(b.fam || "");
    if (fam.length < 20) return json({ error: "fam" }, 400);
    const { data: f } = await db.from("kinora_family").select("id").eq("id", fam).maybeSingle();
    if (!f) return json({ error: "fam" }, 403); // solo dispositivos de una familia conectada
    if (b.unsub) { await db.from("kinora_push_subs").delete().eq("endpoint", String(b.unsub)).eq("fam", fam); return json({ ok: true }); }
    const sub = b.sub;
    if (!sub?.endpoint || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh) return json({ error: "sub" }, 400);
    await db.from("kinora_push_subs").upsert({ endpoint: sub.endpoint, fam, prof: String(b.prof || ""), sub, prefs: b.prefs || {} });
    if (b.test) { const k = await keys(); webpush.setVapidDetails(APP, k.pub, k.priv); await webpush.sendNotification(sub, JSON.stringify({ t: "Kinora", b: "¡Listo! Los avisos están activados en este celular.", u: APP, tag: "hola" })).catch(() => {}); }
    return json({ ok: true });
  } catch (e) { return json({ error: String(e) }, 500); }
});
