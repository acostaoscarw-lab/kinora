/* Navegación con control remoto (flechas / D-pad) para Samsung, LG, Android TV y teclado. */
(function () {
  var SEL = 'a[href],button:not([disabled]),input,select,textarea,summary,[tabindex="0"]';
  var DIRS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Left: 'l', Right: 'r', Up: 'u', Down: 'd' };
  var KEYCODES = { 37: 'l', 38: 'u', 39: 'r', 40: 'd' };
  var BACK = { 8: 1, 27: 1, 461: 1, 10009: 1 }; // Backspace, Esc, LG back, Samsung back

  function scope() {
    var layer = document.getElementById('layer');
    return layer && !layer.hidden ? layer : document.body;
  }
  function visible(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    // lo que está dentro de un desplegable cerrado no se puede enfocar (antes el foco se quedaba trabado)
    for (var d = el.parentNode; d && d !== document; d = d.parentNode) {
      if (d.tagName === 'DETAILS' && !d.open && !(el.tagName === 'SUMMARY' && el.parentNode === d)) return false;
    }
    var s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  }
  function list() {
    var all = scope().querySelectorAll(SEL), out = [];
    for (var i = 0; i < all.length; i++) if (visible(all[i])) out.push(all[i]);
    return out;
  }
  function center(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  function move(dir) {
    var items = list();
    var cur = document.activeElement;
    if (!cur || cur === document.body || items.indexOf(cur) < 0) {
      if (items[0]) focus(items[0]);
      return;
    }
    // Inicio a pantalla completa: subir desde la primera fila vuelve al destacado visible (no al menú)
    if (dir === 'u' && cur.closest && cur.closest('.row.lift')) {
      var sl = document.getElementById('slides'), w = sl && sl.clientWidth;
      var slide = sl && sl.children[Math.round(sl.scrollLeft / (w || 1))], btn = slide && slide.querySelector('.acts .btn');
      if (btn) { window.scrollTo({ top: 0, behavior: 'smooth' }); focus(btn); return; }
    }
    var a = cur.getBoundingClientRect(), ca = center(a);
    var best = null, bestScore = Infinity;
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      if (el === cur) continue;
      var b = el.getBoundingClientRect(), cb = center(b);
      var dx = cb.x - ca.x, dy = cb.y - ca.y, main, cross;
      if (dir === 'r') { if (b.left < a.right - 4) continue; main = b.left - a.right; cross = Math.abs(dy); }
      else if (dir === 'l') { if (b.right > a.left + 4) continue; main = a.left - b.right; cross = Math.abs(dy); }
      // arriba/abajo: también vale lo que se superpone (un botón fijo encima de la última fila) si su centro está más allá
      else if (dir === 'd') { if (b.top < a.bottom - 4 && !(dy > a.height / 2 && b.bottom > a.bottom)) continue; main = b.top >= a.bottom - 4 ? b.top - a.bottom : dy / 2; cross = Math.abs(dx); }
      else { if (b.bottom > a.top + 4 && !(dy < -a.height / 2 && b.top < a.top)) continue; main = b.bottom <= a.top + 4 ? a.top - b.bottom : -dy / 2; cross = Math.abs(dx); }
      var score = Math.max(main, 0) + cross * (dir === 'u' || dir === 'd' ? 0.6 : 3);
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) { focus(best); return; }
    // nada más abajo/arriba para enfocar: desplaza la pantalla para que se vea el resto del texto
    if (dir === 'd' || dir === 'u') {
      var box = scope() === document.body ? null : scope(), h = (box ? box.clientHeight : window.innerHeight) * 0.6 * (dir === 'd' ? 1 : -1);
      if (box) box.scrollBy({ top: h, behavior: 'smooth' }); else window.scrollBy({ top: h, behavior: 'smooth' });
    }
  }
  function focus(el) {
    var prev = document.querySelector('.kf');
    if (prev) prev.classList.remove('kf');
    el.classList.add('kf');
    el.focus({ preventScroll: true });
    var slide = el.closest && el.closest('.slide'); // carrusel destacado: mostrar la diapositiva del botón elegido
    if (slide && slide.parentNode) { slide.parentNode.scrollTo({ left: slide.offsetLeft, behavior: 'smooth' }); return; }
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }
    catch (e) { el.scrollIntoView(false); }
    if (el.classList.contains('has-bk')) setTimeout(function () { // la tarjeta crece al elegirla: se vuelve a acomodar cuando termina
      if (document.activeElement === el) try { el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }, 320);
  }

  document.addEventListener('keydown', function (e) {
    if (window.KinoraPlayerOpen) return;
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
    var dir = DIRS[e.key] || KEYCODES[e.keyCode];
    if (dir) {
      if (typing && (dir === 'l' || dir === 'r') && t.type !== 'checkbox') return;
      if (t && t.tagName === 'VIDEO') return;
      e.preventDefault();
      move(dir);
      return;
    }
    // Botón central sobre un campo de texto vacío (TV): abrir el teclado en vez de enviar el formulario vacío
    if (typing && t.tagName === 'INPUT' && (e.key === 'Enter' || e.keyCode === 13) && !t.value && /KinoraTV\//.test(navigator.userAgent)) {
      e.preventDefault(); t.blur(); setTimeout(function () { t.focus(); t.click(); }, 0); return;
    }
    var ch = { 33: -1, 34: 1, 427: 1, 428: -1 }[e.keyCode];
    if (ch && !typing && window.KinoraChannel && window.KinoraChannel(ch)) { e.preventDefault(); return; }
    if ((BACK[e.keyCode] || e.key === 'GoBack' || e.key === 'BrowserBack') && !(typing && e.keyCode === 8)) {
      if (window.KinoraBack && window.KinoraBack()) e.preventDefault();
    }
  });
  document.addEventListener('pointerdown', function () {
    var prev = document.querySelector('.kf');
    if (prev) prev.classList.remove('kf');
  });
  window.KinoraFocusFirst = function () {
    var items = list();
    if (items.length) focus(items[0]);
  };
})();
