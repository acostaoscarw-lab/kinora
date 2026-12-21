// Genera epg.json: la programación de hoy y mañana de los canales colombianos que publica mi.tv.
// Lo corre GitHub Actions cada 6 horas (ver .github/workflows/epg.yml). Sin dependencias: Node 18+.
import { writeFileSync } from 'node:fs';

// clave = id que usa Kinora (ver EPG_IDS en app.js) · valor = id del canal en mi.tv
const CHANNELS = {
  'senal-colombia': 'senal-colombia',
  'canal-institucional': 'senal-institucional-rtvc',
  'caracol': 'caracol',
  'rcn': 'canal-rcn-hd',
  'canal-1': 'canal-uno',
  'canal-capital': 'canal-capital'
};
const TZ = -5; // Colombia: UTC−5 todo el año (las horas de mi.tv vienen en UTC)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0 Safari/537.36';

const pad = (n) => String(n).padStart(2, '0');
function bogotaDate(offsetDays) {
  const d = new Date(Date.now() + TZ * 3600e3 + offsetDays * 86400e3);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
const clean = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

function parse(html, day) {
  const out = [];
  const [y, m, d] = day.split('-').map(Number), base = Date.UTC(y, m - 1, d);
  let prev = -1, extra = 0; // extra: minutos que se suman al pasar la medianoche
  for (const li of html.split('<li').slice(1)) {
    const tm = li.match(/<span class="time">\s*(\d{1,2}):(\d{2})\s*(am|pm)/i);
    const ti = li.match(/<h2>([\s\S]*?)<\/h2>/);
    if (!tm || !ti) continue;
    let h = +tm[1] % 12; if (tm[3].toLowerCase() === 'pm') h += 12;
    const raw = h * 60 + +tm[2];
    if (prev >= 0 && raw < prev) extra += 1440;
    prev = raw;
    const mins = raw + extra;
    const sub = li.match(/<span class="sub-title">([\s\S]*?)<\/span>/);
    out.push({ s: Math.round((base + mins * 60e3) / 1000), t: clean(ti[1]), d: sub ? clean(sub[1]) : '' });
  }
  return out;
}

async function grab(id, day) {
  const r = await fetch(`https://mi.tv/co/async/channel/${id}/${day}/0`, { headers: { 'User-Agent': UA, 'Accept-Language': 'es' } });
  if (!r.ok) throw new Error(id + ' ' + r.status);
  return parse(await r.text(), day);
}

const now = Math.floor(Date.now() / 1000), out = { updated: now, ch: {} };
for (const [key, id] of Object.entries(CHANNELS)) {
  let list = [];
  for (const off of [-1, 0, 1]) { try { list = list.concat(await grab(id, bogotaDate(off))); } catch (e) { console.error(String(e)); } }
  list.sort((a, b) => a.s - b.s);
  const seen = new Set(), uniq = list.filter((p) => !seen.has(p.s) && seen.add(p.s));
  uniq.forEach((p, i) => { p.e = uniq[i + 1] ? uniq[i + 1].s : p.s + 3600; });
  out.ch[key] = uniq.filter((p) => p.e > now - 3600 && p.s < now + 36 * 3600);
  console.log(key, out.ch[key].length, 'programas');
}
writeFileSync(new URL('../epg.json', import.meta.url), JSON.stringify(out));
