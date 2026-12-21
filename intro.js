/* Kinora: logo animado de apertura con sonido y pantalla «¿Quién va a ver?».
   El sonido se genera con Web Audio (sin archivos). Los navegadores solo permiten sonido
   después de un toque, por eso la intro arranca al elegir el perfil. */
(function () {
  'use strict';

  var MARK =
    '<svg class="ki-mark" viewBox="0 0 512 512" aria-hidden="true"><defs>' +
    '<linearGradient id="kiS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a59"/><stop offset=".55" stop-color="#ff3d5e"/><stop offset="1" stop-color="#e0205f"/></linearGradient>' +
    '<linearGradient id="kiU" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff3d5e"/><stop offset="1" stop-color="#ffa95a"/></linearGradient>' +
    '<linearGradient id="kiL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4206f"/><stop offset=".6" stop-color="#9b28d8"/><stop offset="1" stop-color="#6a35ff"/></linearGradient>' +
    '<linearGradient id="kiD" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#1a0410" stop-opacity=".6"/><stop offset="1" stop-color="#1a0410" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="kiH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="kiW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="kiC"><path d="M140 100h86v312h-86zM226 210h88l102 202h-98zM226 312V208L318 100h102z"/></clipPath>' +
    '</defs><g transform="translate(-14 0)">' +
    '<g class="ki-s"><path d="M140 100h86v312h-86z" fill="url(#kiS)"/><path d="M140 100h22v312h-22z" fill="url(#kiH)"/></g>' +
    '<g class="ki-l"><path d="M226 210h88l102 202h-98z" fill="url(#kiL)"/><path d="M226 210h88l34 68-122 54z" fill="url(#kiD)"/></g>' +
    '<g class="ki-u"><path d="M226 312V208L318 100h102z" fill="url(#kiU)"/></g>' +
    '<g clip-path="url(#kiC)"><rect class="ki-sweep" x="-220" y="60" width="160" height="400" fill="url(#kiW)" transform="skewX(-18)"/></g>' +
    '</g></svg>';

  var uid = 0;
  function logo(cls) {
    var p = 'k' + (++uid) + '_';
    return '<div class="ki-logo ' + (cls || '') + '">' + MARK.replace(/ki([SULDHWC])\b/g, p + '$1') + '<span class="ki-word" aria-label="Kinora">' +
      'INORA'.split('').map(function (c, i) { return '<i style="--i:' + i + '">' + c + '</i>'; }).join('') + '</span></div>';
  }

  /* ---------- sonido ---------- */
  var ctx = null;
  function audio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { return null; } }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return ctx;
  }
  // se llama dentro del toque para que iPhone desbloquee el audio
  function unlock() {
    var c = audio(); if (!c) return;
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {}
  }
  function impulse(c, secs, decay) {
    var n = Math.floor(c.sampleRate * secs), buf = c.createBuffer(2, n, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return buf;
  }
  function noise(c, secs) {
    var n = Math.floor(c.sampleRate * secs), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function env(g, t, a, peak, dec, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    if (end) g.gain.setValueAtTime(0, t + a + dec + 0.01);
  }
  function play() {
    var c = audio(); if (!c || c.state !== 'running') return;
    var t0 = c.currentTime + 0.04;
    var master = c.createGain(); master.gain.value = 0.8;
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    var rev = c.createConvolver(); rev.buffer = impulse(c, 2.6, 2.4);
    var wet = c.createGain(); wet.gain.value = 0.32;
    master.connect(comp); comp.connect(c.destination); master.connect(rev); rev.connect(wet); wet.connect(comp);

    function boom(t, lvl) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.45);
      env(g, t, 0.008, lvl, 1.3); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.5);
      var n = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain();
      n.buffer = noise(c, 0.6); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.35);
      env(gn, t, 0.004, lvl * 0.55, 0.45); n.connect(f); f.connect(gn); gn.connect(master); n.start(t); n.stop(t + 0.6);
    }
    // acorde de Re mayor con novena: crece y se abre
    function swell(t) {
      var f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(3800, t + 1.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 1.0); g.gain.setValueAtTime(0.16, t + 1.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      f.connect(g); g.connect(master);
      [73.42, 146.83, 220, 277.18, 329.63, 440, 554.37].forEach(function (hz) {
        [-7, 7].forEach(function (cents) {
          var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = cents;
          var v = c.createGain(); v.gain.value = hz < 100 ? 0.22 : 0.1; o.connect(v); v.connect(f); o.start(t); o.stop(t + 3.3);
        });
      });
    }
    function sparkle(t) {
      [1318.5, 1760, 2217.5, 2637].forEach(function (hz, i) {
        var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = hz;
        var s = t + i * 0.07; env(g, s, 0.006, 0.06, 1.1); o.connect(g); g.connect(master); o.start(s); o.stop(s + 1.2);
      });
    }
    boom(t0, 0.9); swell(t0 + 0.2); sparkle(t0 + 0.85); boom(t0 + 1.15, 0.55);
  }

  /* ---------- animación ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function run(sound, done) {
    var el = document.createElement('div');
    el.className = 'ki';
    el.setAttribute('role', 'presentation');
    el.innerHTML = '<div class="ki-glow"></div>' + logo('ki-big');
    document.body.appendChild(el);
    document.body.classList.add('ki-on');
    var finished = false, total = reduce ? 900 : 2900;
    function end() {
      if (finished) return; finished = true;
      el.classList.add('ki-out');
      setTimeout(function () { el.remove(); document.body.classList.remove('ki-on'); }, 600);
      document.removeEventListener('keydown', skip, true);
      if (done) done();
    }
    function skip(e) { if (e) { e.preventDefault(); e.stopPropagation(); } end(); }
    el.addEventListener('click', skip);
    document.addEventListener('keydown', skip, true);
    // dos cuadros para que el navegador pinte el estado inicial antes de animar
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('ki-go'); if (sound) play(); }); });
    setTimeout(end, total);
  }

  /* ---------- ¿Quién va a ver? ---------- */
  function who(o) {
    var el = document.createElement('div');
    el.className = 'ki ki-who';
    el.innerHTML = logo('ki-small') +
      '<h1>¿Quién va a ver?</h1><div class="ki-profs">' +
      o.profiles.map(function (p) {
        return '<button class="ki-p" data-id="' + esc(p.id) + '"><span style="background:' + esc(p.color) + '">' + esc(String(p.name || '?').trim().charAt(0).toUpperCase()) + '</span><b>' + esc(p.name) + '</b></button>';
      }).join('') +
      '</div><button class="ki-manage">Administrar perfiles</button>';
    document.body.appendChild(el);
    document.body.classList.add('ki-on');
    window.KinoraPlayerOpen = true; // el control remoto se maneja aquí mientras tanto
    var btns = [].slice.call(el.querySelectorAll('button'));
    var start = Math.max(0, o.profiles.map(function (p) { return p.id; }).indexOf(o.cur));
    setTimeout(function () { btns[start].focus(); }, 60);
    function close() { el.remove(); document.removeEventListener('keydown', key, true); window.KinoraPlayerOpen = false; }
    function key(e) {
      var i = btns.indexOf(document.activeElement), k = e.keyCode;
      if (k === 37 || k === 38) { btns[Math.max(0, i - 1)].focus(); e.preventDefault(); }
      else if (k === 39 || k === 40) { btns[Math.min(btns.length - 1, i + 1)].focus(); e.preventDefault(); }
    }
    document.addEventListener('keydown', key, true);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ki-manage')) { close(); document.body.classList.remove('ki-on'); o.onManage(); return; }
      if (o.sound) unlock();
      close();
      o.onPick(b.getAttribute('data-id'));
      run(o.sound, o.onDone);
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  window.KinoraIntro = {
    who: who,
    // para iniciar la intro desde un toque (por ejemplo al terminar la bienvenida)
    play: function (sound, done) { if (sound) unlock(); run(sound, done); },
    logo: logo
  };
})();
