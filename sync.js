/* Kinora en la nube: sincroniza perfiles, listas y «Seguir viendo» entre dispositivos y permite «Ver juntos».
   Usa un proyecto gratuito de Supabase de la propia familia (base de datos + tiempo real), sin librerías:
   llamadas REST a dos funciones y el protocolo de Realtime por WebSocket. */
(function () {
  'use strict';

  // Código que se pega una sola vez en Supabase → SQL Editor (también está en supabase/setup.sql).
  var SQL = [
    '-- Kinora: datos compartidos de la familia (perfiles, listas y progreso).',
    'create table if not exists public.kinora_family (',
    '  id text primary key check (char_length(id) between 20 and 64),',
    '  data jsonb not null default \'{}\'::jsonb,',
    '  updated_at timestamptz not null default now()',
    ');',
    '-- Nadie puede leer la tabla directamente: solo con el código secreto de la familia.',
    'alter table public.kinora_family enable row level security;',
    '',
    'create or replace function public.kinora_get(fam text) returns jsonb',
    'language sql security definer set search_path = public as $$',
    '  select data from public.kinora_family where id = fam;',
    '$$;',
    '',
    'create or replace function public.kinora_put(fam text, body jsonb) returns void',
    'language plpgsql security definer set search_path = public as $$',
    'begin',
    '  if char_length(fam) < 20 or octet_length(body::text) > 300000 then',
    '    raise exception \'datos no válidos\';',
    '  end if;',
    '  insert into public.kinora_family (id, data, updated_at) values (fam, body, now())',
    '  on conflict (id) do update set data = excluded.data, updated_at = now();',
    'end $$;',
    '',
    'revoke all on function public.kinora_get(text) from public;',
    'revoke all on function public.kinora_put(text, jsonb) from public;',
    'grant execute on function public.kinora_get(text) to anon, authenticated;',
    'grant execute on function public.kinora_put(text, jsonb) to anon, authenticated;'
  ].join('\n');

  function base(cfg) { return String(cfg.u || '').trim().replace(/\/+$/, ''); }
  function headers(cfg) {
    var h = { apikey: cfg.k, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(cfg.k)) h.Authorization = 'Bearer ' + cfg.k; // claves «anon» antiguas (JWT)
    return h;
  }
  function rpc(cfg, fn, args) {
    return fetch(base(cfg) + '/rest/v1/rpc/' + fn, { method: 'POST', headers: headers(cfg), body: JSON.stringify(args) }).then(function (r) {
      if (r.ok) return r.status === 204 ? null : r.text().then(function (t) { return t ? JSON.parse(t) : null; });
      return r.text().then(function (t) {
        var e = new Error(r.status === 404 ? 'nosql' : r.status === 401 || r.status === 403 ? 'badkey' : 'http' + r.status);
        e.detail = t.slice(0, 200); throw e;
      });
    });
  }
  function rnd(n) {
    var abc = 'abcdefghijkmnpqrstuvwxyz23456789', out = '', a = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < n; i++) out += abc.charAt(a[i] % abc.length);
    return out;
  }
  function pack(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
  function validUrl(u) { return /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(String(u).trim()); }

  /* ---------- Canal en tiempo real (protocolo Phoenix de Supabase Realtime) ---------- */
  function Channel(cfg, name, presenceKey, meta, on) {
    var url = base(cfg).replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.k) + '&vsn=1.0.0';
    var topic = 'realtime:' + name, ref = 0, joinRef = null, ws = null, hb = 0, closed = false, joined = false, queue = [], tries = 0, members = {};
    function raw(t, event, payload, jr) {
      var m = JSON.stringify({ topic: t, event: event, payload: payload, ref: String(++ref), join_ref: jr || null });
      if (ws && ws.readyState === 1) ws.send(m);
    }
    function connect() {
      if (closed) return;
      try { ws = new WebSocket(url); } catch (e) { retry(); return; }
      ws.onopen = function () {
        tries = 0; joinRef = String(ref + 1);
        var p = { config: { broadcast: { self: false, ack: false }, presence: { key: presenceKey, enabled: true }, postgres_changes: [], private: false } };
        if (/^eyJ/.test(cfg.k)) p.access_token = cfg.k;
        raw(topic, 'phx_join', p, joinRef);
        clearInterval(hb); hb = setInterval(function () { raw('phoenix', 'heartbeat', {}); }, 25000);
      };
      ws.onmessage = function (ev) {
        var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.topic !== topic) return;
        if (m.event === 'phx_reply' && m.ref === joinRef) {
          if (m.payload && m.payload.status === 'ok') {
            joined = true;
            raw(topic, 'presence', { type: 'presence', event: 'track', payload: meta }, joinRef);
            while (queue.length) send(queue.shift());
            if (on.joined) on.joined();
          } else if (on.error) on.error(m.payload && m.payload.response);
        } else if (m.event === 'broadcast' && m.payload) { if (on.msg) on.msg(m.payload.payload || {}); }
        else if (m.event === 'presence_state') { members = {}; for (var k in m.payload) members[k] = m.payload[k].metas; count(); }
        else if (m.event === 'presence_diff') {
          var d = m.payload || {}, j = d.joins || {}, l = d.leaves || {};
          for (var a in j) members[a] = j[a].metas;
          for (var b in l) delete members[b];
          count();
        } else if (m.event === 'phx_error' || m.event === 'phx_close') { joined = false; }
      };
      ws.onclose = function () { joined = false; clearInterval(hb); retry(); };
      ws.onerror = function () {};
    }
    function retry() { if (closed) return; tries++; setTimeout(connect, Math.min(15000, 1000 * Math.pow(2, tries))); if (tries === 3 && on.error) on.error('offline'); }
    function count() {
      var list = [], full = [];
      for (var k in members) { var mt = (members[k] || [])[0] || {}; list.push(mt.name || 'Alguien'); full.push(mt); }
      if (on.people) on.people(list);
      if (on.members) on.members(full);
    }
    function send(payload) {
      if (!joined) { if (queue.length < 20) queue.push(payload); return; }
      raw(topic, 'broadcast', { type: 'broadcast', event: 'kinora', payload: payload }, joinRef);
    }
    connect();
    return {
      send: send,
      close: function () {
        closed = true; clearInterval(hb);
        try { if (joined) raw(topic, 'phx_leave', {}, joinRef); ws.close(); } catch (e) {}
      }
    };
  }

  /* ---------- Ver juntos: sincroniza reproducir, pausa y posición del reproductor de Kinora ---------- */
  // api = { v: <video>, root, note(texto), people(lista) } · o = { cfg, code, film, name, host }
  function together(api, o) {
    var v = api.v, me = rnd(10), lastInput = 0, hb = 0, warned = false;
    function user() { lastInput = Date.now(); }
    api.root.addEventListener('pointerdown', user, true);
    window.addEventListener('keydown', user, true);
    function state(k) { return { k: k, f: o.film, p: !v.paused, t: +v.currentTime.toFixed(2), who: o.name, from: me }; }
    function local(e) { if (Date.now() - lastInput < 900) ch.send(state(e.type)); } // solo lo que hizo la persona, no los ajustes automáticos
    ['play', 'pause', 'seeked'].forEach(function (t) { v.addEventListener(t, local); });
    function apply(m) {
      if (m.f !== o.film) { if (!warned) { warned = true; api.note((m.who || 'Alguien') + ' está viendo otra película'); } return; }
      var target = m.t + (m.p ? 0.3 : 0), drift = Math.abs(v.currentTime - target);
      if (drift > (m.k === 'hb' ? 1.5 : m.p ? 0.6 : 0.2)) { try { v.currentTime = target; } catch (e) {} }
      if (m.p && v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { api.note('Toca ▶ para unirte a ' + (m.who || 'la sala')); }); }
      else if (!m.p && !v.paused) v.pause();
      if (m.k === 'play' || m.k === 'pause') api.note((m.who || 'Alguien') + (m.p ? ' reanudó' : ' pausó'));
      else if (m.k === 'seeked') api.note((m.who || 'Alguien') + ' movió la película');
    }
    var ch = Channel(o.cfg, 'kinora-' + o.code, me, { name: o.name, host: !!o.host }, {
      joined: function () { if (!o.host) ch.send({ k: 'hello', from: me }); },
      msg: function (m) {
        if (m.from === me) return;
        if (m.k === 'hello') { if (o.host || !v.paused) ch.send(state('st')); return; }
        apply(m);
      },
      people: api.people,
      error: function () { api.note('No se pudo conectar la sala. Revisa la conexión.'); }
    });
    hb = setInterval(function () { if (o.host && !v.paused) ch.send(state('hb')); }, 3000);
    return {
      stop: function () {
        clearInterval(hb); ch.close();
        api.root.removeEventListener('pointerdown', user, true);
        window.removeEventListener('keydown', user, true);
        ['play', 'pause', 'seeked'].forEach(function (t) { v.removeEventListener(t, local); });
      }
    };
  }

  window.KinoraCloud = {
    SQL: SQL,
    get: function (cfg) { return rpc(cfg, 'kinora_get', { fam: cfg.f }); },
    put: function (cfg, data) { return rpc(cfg, 'kinora_put', { fam: cfg.f, body: data }); },
    test: function (cfg) { return rpc(cfg, 'kinora_get', { fam: 'prueba-de-conexion-kinora' }); },
    rnd: rnd, pack: pack, unpack: unpack, validUrl: validUrl,
    together: together,
    channel: Channel
  };
})();
