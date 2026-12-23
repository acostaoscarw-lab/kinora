/* Convierte las respuestas públicas de ESPN (en español) a datos compactos para Kinora.
   Lo usan la app (window.KinoraESPN) y tools/futbol.mjs, que guarda una copia de respaldo cada hora. */
(function (root) {
  var STATS = ['possessionPct', 'totalShots', 'shotsOnTarget', 'wonCorners', 'foulsCommitted', 'yellowCards', 'redCards', 'offsides', 'saves', 'accuratePasses', 'passPct'];
  var ZONE = { Relegation: 'Descenso', 'Champions League': 'Champions League', 'Europa League': 'Europa League', 'Conference League': 'Conference League' };
  var KEEP = /^(goal|own-goal|penalty---scored|yellow-card|red-card|substitution|halftime|end-regular-time|var)/;

  function names(k) { return (k.participants || []).map(function (p) { return (p.athlete || {}).displayName || ''; }).filter(Boolean); }

  function summary(d) {
    if (!d) return null;
    var ev = (d.keyEvents || []).filter(function (k) { return KEEP.test(((k.type || {}).type) || ''); }).map(function (k) {
      return { t: (k.type || {}).type, tx: (k.type || {}).text || '', m: (k.clock || {}).displayValue || '', tm: String((k.team || {}).id || ''), p: names(k), g: k.scoringPlay ? 1 : 0, x: k.text || '' };
    });
    var lu = (d.rosters || []).map(function (r) {
      return { id: String(r.team.id), f: r.formation || '', pl: (r.roster || []).map(function (p) {
        return { n: (p.athlete || {}).displayName || '', j: p.jersey || '', pos: (p.position || {}).abbreviation || '', s: p.starter ? 1 : 0, i: p.subbedIn ? 1 : 0, o: p.subbedOut ? 1 : 0, fp: +p.formationPlace || 0 };
      }) };
    });
    var st = ((d.boxscore || {}).teams || []).map(function (t) {
      var o = {}; (t.statistics || []).forEach(function (s) { if (STATS.indexOf(s.name) >= 0) o[s.name] = s.displayValue; });
      return { id: String(t.team.id), s: o };
    });
    var fo = (d.lastFiveGames || []).map(function (l) {
      return { id: String(l.team.id), r: (l.events || []).map(function (e) { return { r: e.gameResult || '', s: e.score || '', o: (e.opponent || {}).displayName || '', v: e.atVs || '' }; }) };
    });
    var cm = (d.commentary || []).slice(-45).reverse().map(function (c) { return { m: (c.time || {}).displayValue || '', x: c.text || '' }; }).filter(function (c) { return c.x; });
    var v = (d.videos || [])[0], gi = d.gameInfo || {};
    return {
      ev: ev, lu: lu, st: st, fo: fo, cm: cm,
      vd: v ? { h: v.headline || '', u: ((v.links || {}).web || {}).href || '', img: v.thumbnail || '' } : null,
      ve: ((gi.venue || {}).fullName || '') + (((gi.venue || {}).address || {}).city ? ', ' + gi.venue.address.city : ''),
      at: gi.attendance || 0
    };
  }

  function table(d) {
    var ch = ((d || {}).children || [])[0] || {}, en = ((ch.standings || {}).entries) || [];
    var rows = en.map(function (e) {
      var s = {}; (e.stats || []).forEach(function (x) { s[x.name] = x.value != null ? x.value : x.displayValue; });
      return { id: String(e.team.id), n: e.team.shortDisplayName || e.team.displayName, ab: e.team.abbreviation || '', logo: ((e.team.logos || [])[0] || {}).href || '',
        r: +s.rank || 0, pj: +s.gamesPlayed || 0, g: +s.wins || 0, e: +s.ties || 0, p: +s.losses || 0, gf: +s.pointsFor || 0, gc: +s.pointsAgainst || 0, dg: +s.pointDifferential || 0, pts: +s.points || 0,
        z: ZONE[(e.note || {}).description] || (e.note || {}).description || '', zc: String((e.note || {}).color || '').replace(/^#+/, '#') };
    });
    rows.sort(function (a, b) { return a.r - b.r; });
    return { name: ch.name || (d || {}).name || '', season: ((ch.standings || {}).seasonDisplayName) || '', rows: rows };
  }

  var api = { summary: summary, table: table };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KinoraESPN = api;
})(typeof window !== 'undefined' ? window : this);
