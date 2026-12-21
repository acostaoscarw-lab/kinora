/* Kinora Player: reproductor propio (HLS adaptable, subtítulos, miniaturas, saltar intro, siguiente, gestos y control remoto). */
(function () {
  'use strict';
  var SVG = {
    play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" stroke="none"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    rew: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 3v4.5h4.5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">10</text>',
    fwd: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 3v4.5h-4.5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">10</text>',
    vol: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
    cc: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 10.2a2.5 2.5 0 1 0 0 3.6M17 10.2a2.5 2.5 0 1 0 0 3.6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    pip: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    unfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    next: '<path d="M5 5l10 7-10 7z" fill="currentColor"/><path d="M19 5v14"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A4.6 4.6 0 0 1 21 18.6"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 3v4.5h4.5"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG[n] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + x).slice(-2);
  }
  var PREF_KEY = 'kinora.player';
  function prefs() { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch (e) { return {}; } }
  function savePrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) {} }
  var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var touch = 'ontouchstart' in window;

  var P = null; // reproductor abierto

  function open(film, opts) {
    if (!film.src && film.hls && !window.Hls && window.KinoraLoadHls && !document.createElement('video').canPlayType('application/vnd.apple.mpegurl')) {
      window.KinoraLoadHls().then(function () { open(film, opts); }); return;
    }
    if (P) close(true);
    opts = opts || {};
    var pf = prefs();
    var root = document.createElement('div');
    root.className = 'kp ui loading';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Reproduciendo ' + film.title);
    var subs = film.subs || [];
    root.innerHTML =
      '<video playsinline webkit-playsinline preload="auto" x-webkit-airplay="allow"' + (film.back ? ' poster="' + esc(film.back) + '"' : '') + '>' +
        '</video>' +
      '<div class="kp-cap" aria-live="off"></div>' +
      '<div class="kp-tap"></div>' +
      '<div class="kp-rip l"><span>' + ic('rew') + '<b></b></span></div><div class="kp-rip r"><span>' + ic('fwd') + '<b></b></span></div>' +
      '<div class="kp-spin" aria-hidden="true"></div>' +
      '<div class="kp-top"><button class="kp-b" data-k="close" aria-label="Volver">' + ic('back') + '</button><div class="kp-ttl"><b>' + esc(film.title) + '</b><small>' + esc(film.sub || '') + '</small></div>' +
        (opts.party ? '<button class="kp-b kp-party" data-k="party" aria-label="Ver juntos">' + ic('people') + '<span class="kp-pl2">Ver juntos</span><i class="kp-pc" hidden></i></button>' : '') + '</div>' +
      '<div class="kp-note" hidden aria-live="polite"></div>' +
      '<div class="kp-mid"><button class="kp-b kp-sm" data-k="rew" aria-label="Retroceder 10 segundos">' + ic('rew') + '</button><button class="kp-b kp-big" data-k="play" aria-label="Reproducir">' + ic('play') + '</button><button class="kp-b kp-sm" data-k="fwd" aria-label="Adelantar 10 segundos">' + ic('fwd') + '</button></div>' +
      '<div class="kp-bot">' +
        '<div class="kp-bar" tabindex="0" role="slider" aria-label="Posición" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="kp-trk"><i class="kp-buf"></i><i class="kp-pl"></i><i class="kp-kn"></i></div>' +
          '<div class="kp-prev"><div class="kp-th"></div><span>0:00</span></div></div>' +
        '<div class="kp-row">' +
          '<button class="kp-b" data-k="play" aria-label="Reproducir">' + ic('play') + '</button>' +
          '<button class="kp-b kp-d" data-k="rew" aria-label="Retroceder 10 segundos">' + ic('rew') + '</button>' +
          '<button class="kp-b kp-d" data-k="fwd" aria-label="Adelantar 10 segundos">' + ic('fwd') + '</button>' +
          '<span class="kp-vol kp-d"><button class="kp-b" data-k="mute" aria-label="Silenciar">' + ic('vol') + '</button><input type="range" min="0" max="1" step="0.05" aria-label="Volumen"></span>' +
          '<span class="kp-time">0:00</span><span class="kp-grow"></span>' +
          (opts.next ? '<button class="kp-b" data-k="next" aria-label="Siguiente película">' + ic('next') + '</button>' : '') +
          (subs.length ? '<button class="kp-b" data-k="menu" data-m="subs" aria-label="Subtítulos">' + ic('cc') + '</button>' : '') +
          '<button class="kp-b" data-k="menu" data-m="set" aria-label="Velocidad y calidad">' + ic('gear') + '</button>' +
          (document.pictureInPictureEnabled || isIOS ? '<button class="kp-b kp-d" data-k="pip" aria-label="Imagen en imagen">' + ic('pip') + '</button>' : '') +
          '<button class="kp-b" data-k="fs" aria-label="Pantalla completa">' + ic('full') + '</button>' +
        '</div></div>' +
      '<div class="kp-menu" hidden></div>' +
      '<button class="kp-skip" hidden data-k="skip">Saltar intro</button>' +
      '<div class="kp-next" hidden></div>' +
      '<div class="kp-err" hidden></div>';
    document.body.appendChild(root);
    document.body.classList.add('kp-open');
    window.KinoraPlayerOpen = true;

    var v = root.querySelector('video');
    var st = { film: film, opts: opts, root: root, v: v, hls: null, hideT: 0, rate: 1, sub: null, nextDismissed: false, countdown: 0, lastSave: 0, scrub: false, retried: 0 };
    P = st;

    // fuente: hls.js donde se pueda (también iPhone con iOS 17.1+), si no HLS nativo
    var native = !!v.canPlayType('application/vnd.apple.mpegurl');
    if (window.ManagedMediaSource && !window.MediaSource) v.disableRemotePlayback = true;
    if (film.src) {
      v.src = film.src;
      v.addEventListener('loadedmetadata', function once() { v.removeEventListener('loadedmetadata', once); if (opts.start) v.currentTime = opts.start; });
    } else if (window.Hls && window.Hls.isSupported()) {
      var hls = st.hls = new window.Hls({ startPosition: opts.start || -1, capLevelToPlayerSize: true, maxBufferLength: 30, enableWorker: true });
      hls.on(window.Hls.Events.ERROR, function (e, d) {
        if (!d.fatal) return;
        if (d.type === 'networkError' && st.retried++ < 3) hls.startLoad();
        else if (d.type === 'mediaError' && st.retried++ < 3) hls.recoverMediaError();
        else fail();
      });
      hls.on(window.Hls.Events.LEVEL_SWITCHED, function () { if (!root.querySelector('.kp-menu').hidden) drawMenu(st.menu); });
      hls.loadSource(film.hls);
      hls.attachMedia(v);
    } else if (native) {
      v.src = film.hls;
      v.addEventListener('loadedmetadata', function once() { v.removeEventListener('loadedmetadata', once); if (opts.start) v.currentTime = opts.start; });
    } else { fail(); }
    v.volume = pf.vol == null ? 1 : pf.vol;
    v.muted = !!pf.muted;
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { root.classList.remove('loading'); sync(); });

    // subtítulos: se descargan como texto y se cargan como pistas; preferencia guardada, si no español
    var want = pf.sub === undefined ? 'es' : pf.sub;
    loadSubs(st, subs, function () { if (P === st) setSub(subs.some(function (s) { return s.lang === want; }) ? want : null, true); });

    wire(st);
    mediaSession(st);
    showUI();
    setTimeout(function () { var b = root.querySelector('.kp-bar'); if (b && !touch) b.focus({ preventScroll: true }); }, 50);
    if (opts.onOpen) setTimeout(function () { if (P === st) opts.onOpen(api(st)); }, 0);
    return st;
  }

  function fail() {
    if (!P) return;
    var e = P.root.querySelector('.kp-err');
    e.hidden = false;
    e.innerHTML = '<div><h3>No pudimos reproducir esta película</h3><p>Revisa tu conexión a internet e inténtalo otra vez.</p><button class="kp-btn" data-k="retry">Reintentar</button> <button class="kp-btn ghost" data-k="close">Volver</button></div>';
    P.root.classList.remove('loading');
  }

  function parseVtt(txt) {
    var out = [], blocks = String(txt).replace(/\r/g, '').split(/\n\n+/);
    function sec(t) { var p = t.trim().split(':'), n = 0; for (var i = 0; i < p.length; i++) n = n * 60 + parseFloat(p[i].replace(',', '.')); return n; }
    for (var i = 0; i < blocks.length; i++) {
      var lines = blocks[i].split('\n'), k = 0;
      while (k < lines.length && lines[k].indexOf('-->') < 0) k++;
      if (k >= lines.length) continue;
      var tm = lines[k].split('-->'), text = lines.slice(k + 1).join('\n').trim();
      if (text) out.push({ s: sec(tm[0]), e: sec(tm[1].trim().split(/\s+/)[0]), t: text });
    }
    return out;
  }
  function loadSubs(st, subs, done) {
    var left = subs.length; if (!left) return done();
    subs.forEach(function (s) {
      fetch(s.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (txt) {
        if (P !== st) return;
        var tr = st.v.addTextTrack('subtitles', s.label, s.lang); tr.mode = 'disabled';
        parseVtt(txt).forEach(function (c) { try { tr.addCue(new (window.VTTCue || window.TextTrackCue)(c.s, c.e, c.t)); } catch (e) {} });
      }).catch(function () {}).then(function () { if (--left === 0) done(); });
    });
  }
  function setSub(lang, quiet) {
    var st = P; if (!st) return;
    var tracks = st.v.textTracks;
    for (var i = 0; i < tracks.length; i++) tracks[i].mode = 'disabled';
    st.sub = null;
    st.root.querySelector('.kp-cap').innerHTML = '';
    if (lang) for (var j = 0; j < tracks.length; j++) if (tracks[j].language === lang) {
      var t = tracks[j]; t.mode = 'hidden'; st.sub = lang;
      t.oncuechange = function () { if (P === st && st.sub === lang) renderCue(t); };
    }
    if (!quiet) { var p = prefs(); p.sub = lang; savePrefs(p); }
    var cc = st.root.querySelector('[data-k=menu][data-m=subs]'); if (cc) cc.classList.toggle('on', !!lang);
  }
  function renderCue(t) {
    var out = [], cues = t.activeCues || [];
    for (var i = 0; i < cues.length; i++) out.push(esc(String(cues[i].text).replace(/<[^>]+>/g, '')).replace(/\n/g, '<br>'));
    P.root.querySelector('.kp-cap').innerHTML = out.length ? '<span>' + out.join('<br>') + '</span>' : '';
  }

  function sync() {
    var st = P; if (!st) return;
    var v = st.v, d = v.duration || st.film.dur || 0, t = v.currentTime || 0, r = st.root;
    var paused = v.paused;
    r.classList.toggle('paused', paused);
    var pb = r.querySelectorAll('[data-k=play]');
    for (var i = 0; i < pb.length; i++) { pb[i].innerHTML = ic(paused ? 'play' : 'pause'); pb[i].setAttribute('aria-label', paused ? 'Reproducir' : 'Pausar'); }
    if (!st.scrub) setBar(d ? t / d : 0);
    var buf = 0;
    for (var k = 0; k < v.buffered.length; k++) if (v.buffered.start(k) <= t + 1) buf = Math.max(buf, v.buffered.end(k));
    r.querySelector('.kp-buf').style.width = (d ? Math.min(100, buf / d * 100) : 0) + '%';
    r.querySelector('.kp-time').textContent = window.innerWidth < 600 ? '-' + fmt(d - t) : fmt(t) + ' / ' + fmt(d);
    var mb = r.querySelector('[data-k=mute]');
    if (mb) { mb.innerHTML = ic(v.muted || v.volume === 0 ? 'mute' : 'vol'); r.querySelector('.kp-vol input').value = v.muted ? 0 : v.volume; }
    // saltar intro
    var f = st.film, sk = r.querySelector('.kp-skip');
    sk.hidden = !(f.intro && t >= f.intro[0] && t < f.intro[1] - 1);
    // siguiente película
    var nx = r.querySelector('.kp-next');
    var credits = f.credits || (d ? d - 20 : 0);
    if (st.opts.next && d && t >= credits && !st.nextDismissed && !v.paused) {
      if (nx.hidden) {
        st.countdown = 10; nx.hidden = false; drawNext();
        st.cdT = setInterval(function () { if (!P || P !== st) return; if (st.v.paused) return; st.countdown--; drawNext(); if (st.countdown <= 0) goNext(); }, 1000);
      }
    } else if (!nx.hidden && (t < credits || st.nextDismissed)) { nx.hidden = true; clearInterval(st.cdT); }
    // progreso
    if (st.opts.onTime && Math.abs(t - st.lastSave) >= 5) { st.lastSave = t; st.opts.onTime(t, d); }
    if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && d && isFinite(d)) {
      try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: v.playbackRate }); } catch (e) {}
    }
  }
  function setBar(p) {
    p = Math.max(0, Math.min(1, p));
    var r = P.root;
    r.querySelector('.kp-pl').style.width = p * 100 + '%';
    r.querySelector('.kp-kn').style.left = p * 100 + '%';
    r.querySelector('.kp-bar').setAttribute('aria-valuenow', Math.round(p * 100));
    r.querySelector('.kp-bar').setAttribute('aria-valuetext', fmt(p * (P.v.duration || 0)));
  }
  function drawNext() {
    var st = P, n = st.opts.next, nx = st.root.querySelector('.kp-next');
    nx.innerHTML = '<div class="kp-nth" style="background-image:url(\'' + esc(n.back || n.poster) + '\')"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="kp-ring" cx="20" cy="20" r="17" style="stroke-dashoffset:' + (106.8 * (1 - st.countdown / 10)) + '"/></svg><b>' + st.countdown + '</b></div>' +
      '<div class="kp-ntx"><small>A continuación</small><b>' + esc(n.title) + '</b><span><button class="kp-btn" data-k="next">' + ic('play') + 'Ver ahora</button><button class="kp-btn ghost" data-k="credits">Ver créditos</button></span></div>';
  }
  function goNext() {
    var st = P; if (!st) return;
    clearInterval(st.cdT);
    var cb = st.opts.onNext;
    close(true);
    if (cb) cb();
  }
  function seek(t) {
    var st = P, d = st.v.duration || 0;
    st.v.currentTime = Math.max(0, Math.min(d ? d - 0.5 : t, t));
    sync();
  }
  function jump(dt, side) {
    seek(P.v.currentTime + dt);
    var rip = P.root.querySelector('.kp-rip.' + side);
    P.acc = (P.accSide === side && P.accT > Date.now() - 900 ? P.acc : 0) + Math.abs(dt);
    P.accSide = side; P.accT = Date.now();
    rip.querySelector('b').textContent = P.acc + ' s';
    rip.classList.remove('go'); void rip.offsetWidth; rip.classList.add('go');
  }
  function toggle() {
    var v = P.v;
    if (v.paused || v.ended) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause();
    showUI();
  }
  function showUI(keep) {
    var st = P; if (!st) return;
    st.root.classList.add('ui');
    clearTimeout(st.hideT);
    if (!keep) st.hideT = setTimeout(function () {
      if (P === st && !st.v.paused && st.root.querySelector('.kp-menu').hidden && !st.scrub) {
        st.root.classList.remove('ui');
        var a = document.activeElement; if (a && st.root.contains(a) && a.classList.contains('kp-b')) st.root.querySelector('.kp-bar').focus({ preventScroll: true });
      }
    }, touch ? 3500 : 3000);
  }

  /* menú de subtítulos / velocidad / calidad */
  function drawMenu(which) {
    var st = P, m = st.root.querySelector('.kp-menu'), html = '';
    st.menu = which;
    function item(k, val, label, on) { return '<button class="kp-mi' + (on ? ' on' : '') + '" data-k="' + k + '" data-v="' + esc(val) + '" role="menuitemradio" aria-checked="' + !!on + '">' + esc(label) + '</button>'; }
    if (which === 'subs') {
      html = '<h4>Subtítulos</h4>' + item('sub', '', 'Desactivados', !st.sub) + (st.film.subs || []).map(function (s) { return item('sub', s.lang, s.label, st.sub === s.lang); }).join('');
    } else {
      html = '<h4>Velocidad</h4><div class="kp-rates">' + [0.5, 0.75, 1, 1.25, 1.5, 2].map(function (r) { return item('rate', r, r === 1 ? 'Normal' : r + '×', st.v.playbackRate === r); }).join('') + '</div>';
      html += '<h4>Calidad</h4>';
      if (st.hls && st.hls.levels && st.hls.levels.length) {
        var cur = st.hls.levels[st.hls.currentLevel], auto = st.hls.autoLevelEnabled;
        html += item('q', -1, 'Automática' + (auto && cur ? ' (' + cur.height + 'p)' : ''), auto);
        html += st.hls.levels.map(function (l, i) { return { l: l, i: i }; }).sort(function (a, b) { return b.l.height - a.l.height; })
          .map(function (o) { return item('q', o.i, (o.l.width >= 1200 ? 'HD · ' : '') + o.l.height + 'p', !auto && st.hls.currentLevel === o.i); }).join('');
      } else html += item('q', -1, 'Automática', true) + '<p class="kp-note">Tu dispositivo ajusta la calidad según tu conexión.</p>';
    }
    m.innerHTML = html;
  }
  function openMenu(which) {
    var m = P.root.querySelector('.kp-menu');
    if (!m.hidden && P.menu === which) { closeMenu(); return; }
    drawMenu(which); m.hidden = false; showUI(true);
    var f = m.querySelector('.kp-mi.on') || m.querySelector('.kp-mi'); if (f) f.focus({ preventScroll: true });
  }
  function closeMenu() {
    var st = P; var m = st.root.querySelector('.kp-menu'); if (m.hidden) return false;
    m.hidden = true; showUI();
    var b = st.root.querySelector('[data-k=menu][data-m=' + st.menu + ']'); if (b) b.focus({ preventScroll: true });
    return true;
  }

  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function toggleFs() {
    var r = P.root, v = P.v;
    if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    var req = r.requestFullscreen || r.webkitRequestFullscreen;
    if (req) {
      var p = req.call(r);
      var lock = function () { try { screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} };
      if (p && p.then) p.then(lock, function () { if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }); else lock();
    } else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  }
  function togglePip() {
    var v = P.v;
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(function () {});
    else if (v.requestPictureInPicture) v.requestPictureInPicture().catch(function () {});
    else if (v.webkitSetPresentationMode) v.webkitSetPresentationMode(v.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture');
  }

  function mediaSession(st) {
    if (!('mediaSession' in navigator)) return;
    try {
      var art = st.film.poster ? [{ src: new URL(st.film.poster, location.href).href, sizes: '480x720', type: 'image/jpeg' }] : [];
      navigator.mediaSession.metadata = new window.MediaMetadata({ title: st.film.title, artist: 'Kinora', album: st.film.sub || '', artwork: art });
      var h = { play: function () { st.v.play(); }, pause: function () { st.v.pause(); }, seekbackward: function () { jump(-10, 'l'); }, seekforward: function () { jump(10, 'r'); },
        seekto: function (d) { seek(d.seekTime); }, nexttrack: st.opts.next ? goNext : null };
      for (var k in h) try { navigator.mediaSession.setActionHandler(k, h[k]); } catch (e) {}
    } catch (e) {}
  }

  function wire(st) {
    var r = st.root, v = st.v, bar = r.querySelector('.kp-bar'), prev = r.querySelector('.kp-prev'), th = r.querySelector('.kp-th');
    ['timeupdate', 'progress', 'play', 'pause', 'durationchange', 'volumechange', 'ratechange'].forEach(function (e) { v.addEventListener(e, sync); });
    v.addEventListener('waiting', function () { r.classList.add('loading'); });
    v.addEventListener('seeking', function () { r.classList.add('loading'); });
    ['playing', 'canplay', 'seeked'].forEach(function (e) { v.addEventListener(e, function () { r.classList.remove('loading'); }); });
    v.addEventListener('pause', function () { showUI(true); if (st.opts.onTime) st.opts.onTime(v.currentTime, v.duration); });
    v.addEventListener('play', function () { showUI(); });
    v.addEventListener('ended', function () {
      if (st.opts.onTime) st.opts.onTime(v.duration, v.duration);
      if (st.opts.next && !st.nextDismissed) { goNext(); return; }
      var e = r.querySelector('.kp-err'); e.hidden = false;
      e.innerHTML = '<div><h3>' + esc(st.film.title) + '</h3><p>Fin. Gracias por ver.</p><button class="kp-btn" data-k="replay">' + ic('replay') + 'Ver de nuevo</button> <button class="kp-btn ghost" data-k="close">Volver</button></div>';
    });
    v.addEventListener('error', function () { if (!st.hls) fail(); });
    // subtítulos en pantalla completa nativa de iPhone
    v.addEventListener('webkitbeginfullscreen', function () { var t = v.textTracks; for (var i = 0; i < t.length; i++) if (t[i].language === st.sub) t[i].mode = 'showing'; });
    v.addEventListener('webkitendfullscreen', function () { setSub(st.sub, true); });
    document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange);
    function fsChange() { if (P !== st) return; var b = r.querySelector('[data-k=fs]'); if (b) b.innerHTML = ic(fsEl() ? 'unfull' : 'full'); }

    // clics en botones
    r.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k');
      e.stopPropagation();
      if (k === 'play') toggle();
      else if (k === 'rew') jump(-10, 'l');
      else if (k === 'fwd') jump(10, 'r');
      else if (k === 'mute') { v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 0.5; savePref(); }
      else if (k === 'menu') openMenu(b.getAttribute('data-m'));
      else if (k === 'sub') { setSub(b.getAttribute('data-v') || null); drawMenu('subs'); }
      else if (k === 'rate') { v.playbackRate = +b.getAttribute('data-v'); drawMenu('set'); }
      else if (k === 'q') { var q = +b.getAttribute('data-v'); if (st.hls) st.hls.currentLevel = q; drawMenu('set'); }
      else if (k === 'fs') toggleFs();
      else if (k === 'pip') togglePip();
      else if (k === 'skip') { seek(st.film.intro[1]); showUI(); }
      else if (k === 'next') goNext();
      else if (k === 'credits') { st.nextDismissed = true; sync(); }
      else if (k === 'replay') { r.querySelector('.kp-err').hidden = true; seek(0); v.play(); }
      else if (k === 'retry') { var f = st.film, o = st.opts; o.start = v.currentTime || o.start; close(true); open(f, o); }
      else if (k === 'close') close();
      else if (k === 'party' && st.opts.party) st.opts.party(api(st));
    });
    function savePref() { var p = prefs(); p.vol = v.volume; p.muted = v.muted; savePrefs(p); }
    r.querySelector('.kp-vol input').addEventListener('input', function (e) { v.volume = +e.target.value; v.muted = v.volume === 0; savePref(); showUI(); });

    // toques y gestos: un toque muestra/oculta controles, doble toque a los lados salta 10 s
    var lastTap = 0, tapT = 0, tap = r.querySelector('.kp-tap');
    tap.addEventListener('click', function (e) {
      if (!r.querySelector('.kp-menu').hidden) { closeMenu(); return; }
      var now = Date.now(), x = e.clientX / r.clientWidth;
      if (now - lastTap < 300) {
        clearTimeout(tapT);
        if (x < 0.38) jump(-10, 'l'); else if (x > 0.62) jump(10, 'r'); else if (!touch) toggleFs();
        lastTap = 0; return;
      }
      lastTap = now;
      tapT = setTimeout(function () {
        if (!touch) { toggle(); return; }
        if (r.classList.contains('ui') && !v.paused) { r.classList.remove('ui'); clearTimeout(st.hideT); } else showUI();
      }, touch ? 260 : 220);
    });
    r.addEventListener('mousemove', function () { showUI(); });
    r.addEventListener('touchstart', function () { if (r.classList.contains('ui')) showUI(); }, { passive: true });

    // barra de progreso con vista previa de miniaturas
    var f = st.film, T = f.thumbs;
    if (T) { th.style.backgroundImage = 'url("' + T.src + '")'; th.style.width = T.w + 'px'; th.style.height = T.h + 'px'; th.style.backgroundSize = T.w * T.cols + 'px auto'; }
    else th.style.display = 'none';
    function pct(e) { var b = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); }
    function preview(p) {
      var d = v.duration || f.dur || 0, t = p * d;
      prev.querySelector('span').textContent = fmt(t);
      if (T) { var i = Math.min(Math.floor(t / T.every), T.count - 1); th.style.backgroundPosition = -(i % T.cols) * T.w + 'px ' + -Math.floor(i / T.cols) * T.h + 'px'; }
      var bw = bar.clientWidth, pw = prev.offsetWidth || 170;
      prev.style.left = Math.max(pw / 2, Math.min(bw - pw / 2, p * bw)) + 'px';
    }
    bar.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || st.scrub) { r.classList.add('peek'); preview(pct(e)); if (st.scrub) setBar(pct(e)); } });
    bar.addEventListener('pointerleave', function () { if (!st.scrub) r.classList.remove('peek'); });
    bar.addEventListener('pointerdown', function (e) {
      st.scrub = true; r.classList.add('peek', 'scrub'); showUI(true);
      try { bar.setPointerCapture(e.pointerId); } catch (x) {}
      preview(pct(e)); setBar(pct(e));
    });
    function endScrub(e) {
      if (!st.scrub) return;
      st.scrub = false; r.classList.remove('peek', 'scrub');
      seek(pct(e) * (v.duration || 0)); showUI();
    }
    bar.addEventListener('pointerup', endScrub);
    bar.addEventListener('pointercancel', function () { st.scrub = false; r.classList.remove('peek', 'scrub'); });

    // teclado y control remoto (se adelanta a la navegación general)
    st.key = function (e) {
      if (P !== st) return;
      var k = e.key, code = e.keyCode, a = document.activeElement;
      var inMenu = a && a.classList && a.classList.contains('kp-mi');
      var inRow = a && a.closest && a.closest('.kp-row');
      var handled = true;
      if (k === 'Escape' || code === 8 || code === 461 || code === 10009 || k === 'GoBack' || k === 'BrowserBack') {
        if (a && a.tagName === 'INPUT' && code === 8) return;
        if (!closeMenu()) { if (fsEl()) toggleFs(); else close(); }
      } else if (inMenu && (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowLeft' || k === 'ArrowRight')) {
        var items = Array.prototype.slice.call(r.querySelectorAll('.kp-mi')), i = items.indexOf(a);
        var n = items[Math.max(0, Math.min(items.length - 1, i + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1)))];
        if (n) n.focus({ preventScroll: true });
      } else if (inRow && (k === 'ArrowLeft' || k === 'ArrowRight')) {
        var bs = Array.prototype.filter.call(r.querySelectorAll('.kp-row .kp-b'), function (b) { return b.offsetParent; }), j = bs.indexOf(a);
        var nb = bs[Math.max(0, Math.min(bs.length - 1, j + (k === 'ArrowRight' ? 1 : -1)))]; if (nb) nb.focus({ preventScroll: true });
        showUI();
      } else if (inRow && k === 'ArrowUp') { bar.focus({ preventScroll: true }); showUI(); }
      else if (k === 'ArrowDown' && !inRow && !inMenu) { var pb = r.querySelector('.kp-row .kp-b'); if (pb) pb.focus({ preventScroll: true }); showUI(); }
      else if (k === 'ArrowUp' && !inRow && !inMenu) { var nxb = r.querySelector('.kp-next:not([hidden]) .kp-btn, .kp-skip:not([hidden])'); if (nxb) nxb.focus({ preventScroll: true }); showUI(); }
      else if ((k === 'Enter' || k === ' ') && a && a !== bar && a.tagName === 'BUTTON' && r.contains(a)) { handled = false; }
      else if (k === ' ' || k === 'k' || k === 'K' || k === 'Enter' || k === 'MediaPlayPause' || code === 415 || code === 19) toggle();
      else if (code === 415) { v.play(); } else if (code === 19) { v.pause(); }
      else if (k === 'ArrowLeft' || k === 'j' || k === 'J' || code === 412) jump(-10, 'l');
      else if (k === 'ArrowRight' || k === 'l' || k === 'L' || code === 417) jump(10, 'r');
      else if (k === 'f' || k === 'F') toggleFs();
      else if (k === 'm' || k === 'M') { v.muted = !v.muted; }
      else if (k === 'c' || k === 'C') { var s = st.film.subs || []; setSub(st.sub ? null : (s[0] && s[0].lang)); }
      else if (k === 'n' || k === 'N' || k === 'MediaTrackNext') { if (st.opts.next) goNext(); }
      else if (/^[0-9]$/.test(k)) seek((v.duration || 0) * (+k) / 10);
      else handled = false;
      if (handled) { e.preventDefault(); e.stopPropagation(); showUI(); }
    };
    window.addEventListener('keydown', st.key, true);
  }

  // lo que ven los módulos externos (Ver juntos)
  function api(st) {
    return {
      v: st.v, root: st.root,
      note: function (txt) {
        if (P !== st) return;
        var n = st.root.querySelector('.kp-note'); n.textContent = txt; n.hidden = false;
        clearTimeout(st.noteT); st.noteT = setTimeout(function () { n.hidden = true; }, 3500);
      },
      people: function (list) {
        if (P !== st) return;
        var b = st.root.querySelector('.kp-party'); if (!b) return;
        var c = b.querySelector('.kp-pc'); c.hidden = list.length < 1; c.textContent = list.length;
        b.classList.toggle('on', list.length > 0);
        b.setAttribute('aria-label', list.length > 1 ? 'Viendo juntos: ' + list.join(', ') : 'Ver juntos');
        b.querySelector('.kp-pl2').textContent = list.length > 1 ? list.length + ' viendo' : 'Ver juntos';
      }
    };
  }
  function close(silent) {
    var st = P; if (!st) return;
    P = null;
    clearInterval(st.cdT); clearTimeout(st.hideT); clearTimeout(st.noteT);
    if (st.opts.onBeforeClose) try { st.opts.onBeforeClose(); } catch (e) {}
    window.removeEventListener('keydown', st.key, true);
    var t = st.v.currentTime, d = st.v.duration;
    if (st.opts.onTime && d) st.opts.onTime(t, d);
    try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
    try { if (document.pictureInPictureElement) document.exitPictureInPicture(); } catch (e) {}
    if (st.hls) { try { st.hls.destroy(); } catch (e) {} }
    try { st.v.pause(); st.v.removeAttribute('src'); st.v.load(); } catch (e) {}
    st.root.remove();
    document.body.classList.remove('kp-open');
    window.KinoraPlayerOpen = false;
    if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = null; } catch (e) {}
    if (!silent && st.opts.onClose) st.opts.onClose(t, d);
  }

  window.KinoraPlayer = { open: open, close: close, isOpen: function () { return !!P; }, api: function () { return P ? api(P) : null; } };
})();
