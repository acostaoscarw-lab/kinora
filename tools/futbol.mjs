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
// Imágenes para las tarjetas (una vez al día): fondo y camiseta de cada equipo y la foto recortada de su goleador.
// Equipos y jugadores: TheSportsDB (clave gratuita de prueba, máx. 30 consultas por minuto); goleador: plantilla de ESPN.
const art = await buildArt();
async function buildArt() {
  let prev = null;
  try {
    const repo = process.env.GITHUB_REPOSITORY;
    prev = repo ? (await (await fetch(`https://raw.githubusercontent.com/${repo}/epg/futbol.json`)).json()).art
      : JSON.parse((await import('node:fs')).readFileSync(new URL('../futbol.json', import.meta.url), 'utf8')).art;
  } catch (e) { /* primera vez */ }
  const stars = (a) => Object.values((a || {}).t || {}).filter((x) => x.star).length;
  if (prev && prev.at > Date.now() - 20 * 3600e3 && stars(prev) >= 12) return prev;
  const TS = 'https://www.thesportsdb.com/api/v1/json/123/', wait = (ms) => new Promise((r) => setTimeout(r, ms || 3500));
  const tsdb = async (path) => { // respeta el límite de la clave gratuita: si responde con una página de error, espera y reintenta
    for (let i = 0; i < 3; i++) {
      await wait();
      const txt = await (await fetch(TS + path)).text();
      if (txt.trim().startsWith('{')) return JSON.parse(txt);
      await wait(20000);
    }
    throw new Error('TheSportsDB no respondió');
  };
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
  const out = { at: Date.now(), t: {} }, old = (prev || {}).t || {};
  const full = {}; all.filter((m) => m.lg === 'eng.1').forEach((m) => { full[m.h.id] = m.h.full || m.h.n; full[m.a.id] = m.a.full || m.a.n; });
  for (const row of (tables['eng.1'] || {}).rows || []) {
    const name = full[row.id] || row.n, o = {};
    try {
      const d = await tsdb(`searchteams.php?t=${encodeURIComponent(name.replace(/&/g, 'and').replace(/ /g, '_'))}`);
      const t = (d.teams || []).filter((x) => x.strSport === 'Soccer').sort((a, b) => (b.idESPN === row.id) - (a.idESPN === row.id) || (b.strLeague === 'English Premier League') - (a.strLeague === 'English Premier League'))[0];
      if (t) Object.assign(o, { fan: [t.strFanart1, t.strFanart2, t.strFanart3, t.strFanart4].filter(Boolean), kit: t.strEquipment || '', c1: t.strColour1 || '', c2: t.strColour2 || '' });
    } catch (e) { console.error('arte equipo', name, String(e)); if (old[row.id]) Object.assign(o, old[row.id]); }
    try { // goleador del equipo según su plantilla en ESPN
      const r = await (await fetch(`${ESPN}eng.1/teams/${row.id}/roster?lang=es&region=co`)).json();
      const val = (x, n) => { for (const c of ((x.statistics || {}).splits || {}).categories || []) for (const st of c.stats || []) if (st.name === n) return st.value || 0; return 0; };
      const best = (r.athletes || []).map((x) => ({ n: x.displayName, s: val(x, 'totalGoals') * 2 + val(x, 'goalAssists') })).sort((a, b) => b.s - a.s).slice(0, 3);
      for (const b of best) {
        const d = await tsdb(`searchplayers.php?p=${encodeURIComponent(b.n.replace(/ /g, '_'))}`);
        const pl = (d.player || []).find((x) => x.strSport === 'Soccer' && x.strCutout && norm(x.strTeam) === norm(name));
        if (pl) { o.star = { n: b.n, img: pl.strCutout }; break; }
      }
    } catch (e) { console.error('arte jugador', name, String(e)); }
    if (!o.star && (old[row.id] || {}).star) o.star = old[row.id].star; // conserva lo encontrado antes
    out.t[row.id] = o;
  }
  console.log('arte:', Object.values(out.t).filter((x) => x.star).length, 'estrellas,', Object.values(out.t).filter((x) => (x.fan || []).length).length, 'fondos');
  return out;
}
writeFileSync(new URL('../futbol.json', import.meta.url), JSON.stringify({ got: Math.round(Date.now() / 1000), m: all, teams, tables, sum, leaders, scheds, art }));
console.log(all.length, 'partidos');
