// Genera futbol.json: partidos de los últimos 8 días y los próximos 30 de los torneos que muestra Kinora (datos públicos de ESPN).
// La app los pide directo a ESPN para tener marcadores al minuto; este archivo es el respaldo si ese pedido falla.
// Lo corre GitHub Actions cada hora (ver .github/workflows/epg.yml). Sin dependencias: Node 18+.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../espn.js'); // mismo formato compacto que usa la app

// Mismos torneos que LEAGUES en app.js · only: solo partidos de ese equipo (208 = Selección Colombia)
const LEAGUES = [['col.1'], ['col.copa'], ['fifa.world'], ['fifa.worldq.conmebol', '208'], ['conmebol.america'], ['fifa.friendly', '208'],
  ['conmebol.libertadores'], ['conmebol.sudamericana'], ['uefa.champions'], ['uefa.europa'], ['eng.1'], ['esp.1'], ['ita.1'], ['ger.1']];
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
const ym = (d) => d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0');

function matchOf(e, lg, only) {
  const c = (e.competitions || [])[0];
  if (!c || !c.competitors || c.competitors.length < 2) return null;
  const side = (ha) => {
    const t = c.competitors.find((x) => x.homeAway === ha) || c.competitors[ha === 'home' ? 0 : 1];
    return { id: String(t.team.id), n: t.team.shortDisplayName || t.team.displayName, full: t.team.displayName, logo: t.team.logo || '', g: t.score != null ? String(t.score) : '', win: !!t.winner, c: t.team.color || '', c2: t.team.alternateColor || '' };
  };
  const h = side('home'), a = side('away');
  if (only && h.id !== only && a.id !== only) return null;
  const st = (e.status || {}).type || {};
  return { id: e.id, lg, at: +new Date(e.date), h, a, st: st.state || 'pre', det: st.shortDetail || st.detail || '', name: st.name || '',
    clock: (e.status || {}).displayClock || '', venue: (c.venue || {}).fullName || '', note: ((c.notes || [])[0] || {}).headline || '' };
}

const now = new Date(), months = [ym(new Date(now - 45 * 864e5)), ym(new Date(now - 8 * 864e5)), ym(now), ym(new Date(+now + 30 * 864e5))].filter((m, i, l) => l.indexOf(m) === i);
const all = [], seen = new Set();
let ok = 0;
for (const [lg, only] of LEAGUES) {
  for (const m of months) {
    try {
      const r = await fetch(`${ESPN}${lg}/scoreboard?dates=${m}&limit=500&lang=es&region=co`);
      if (!r.ok) throw new Error(r.status);
      const d = await r.json(); ok++;
      for (const e of d.events || []) {
        const x = matchOf(e, lg, only);
        if (x && !seen.has(x.id) && x.at > now - (lg === 'eng.1' ? 45 : 8) * 864e5 && x.at < +now + 30 * 864e5) { seen.add(x.id); all.push(x); } // Premier: más historia para «Últimos 5»
      }
    } catch (err) { console.error(lg, m, String(err)); }
  }
}
if (!ok) { console.error('ESPN no respondió'); process.exit(1); }
all.sort((x, y) => x.at - y.at);
const teams = {}; // para elegir equipos si ESPN no responde a la app
for (const lg of ['col.1', 'eng.1', 'esp.1', 'ita.1', 'ger.1']) {
  try {
    const d = await (await fetch(`${ESPN}${lg}/teams?lang=es&region=co`)).json();
    teams[lg] = d.sports[0].leagues[0].teams.map(({ team: t }) => ({ id: String(t.id), n: t.shortDisplayName || t.displayName, logo: ((t.logos || [])[0] || {}).href || '' }));
  } catch (err) { console.error('equipos', lg, String(err)); }
}
// Premier League: tabla y ficha de los partidos de los últimos 3 días, de hoy y en juego
const tables = {}, sum = {}, leaders = {}, scheds = {};
for (const lg of ['eng.1']) {
  try { tables[lg] = C.table(await (await fetch(`${ESPN.replace('/site/v2/', '/v2/')}${lg}/standings?lang=es&region=co`)).json()); } catch (err) { console.error('tabla', lg, String(err)); }
  try { leaders[lg] = C.leaders(await (await fetch(`${ESPN}${lg}/statistics?lang=es&region=co`)).json()); } catch (err) { console.error('goleadores', lg, String(err)); }
  scheds[lg] = {};
  for (const row of (tables[lg] || {}).rows || []) { // calendario de cada equipo, para su página
    try { scheds[lg][row.id] = C.schedule(await (await fetch(`${ESPN}${lg}/teams/${row.id}/schedule?lang=es&region=co`)).json()); } catch (err) { console.error('calendario', row.id, String(err)); }
  }
  for (const m of all.filter((x) => x.lg === lg && (x.st === 'in' || Math.abs(x.at - Date.now()) < 3 * 864e5))) {
    try { sum[m.id] = C.summary(await (await fetch(`${ESPN}${lg}/summary?event=${m.id}&lang=es&region=co`)).json()); } catch (err) { console.error('ficha', m.id, String(err)); }
  }
}
writeFileSync(new URL('../futbol.json', import.meta.url), JSON.stringify({ got: Math.round(Date.now() / 1000), m: all, teams, tables, sum, leaders, scheds }));
console.log(all.length, 'partidos');
