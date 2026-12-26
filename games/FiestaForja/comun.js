/* Utilidades compartidas entre la TV y los celulares. Sin innerHTML con datos de usuarios. */
'use strict';
var FF = {};
(function () {
  FF.COLORS = [
    '#1b1b2f', '#5f6475', '#a9adbd', '#ffffff', '#e8304f', '#9b1b30', '#ff8a1e', '#ffd21e',
    '#27b35a', '#12703a', '#9bd94a', '#58c7f3', '#1683e0', '#1b3a8f', '#7b3fe4', '#ff6fb5',
    '#ffe0c4', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3317', '#ffb3b3', '#00a6a6'];
  var SIZES = [7, 16, 34], ERASE = [24, 50, 100];

  FF.h = function (tag, props) {
    var el = document.createElement(tag), k;
    for (k in (props || {})) {
      var v = props[k];
      if (v === undefined || v === null || v === false) continue;
      if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  };
  function append(el, c) {
    if (c === undefined || c === null || c === false) return;
    if (Array.isArray(c)) return c.forEach(function (x) { append(el, x); });
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  FF.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); };
  FF.plus = function (n) { return (n < 0 ? '−' : '+') + Math.abs(n); }; // puntos ganados o perdidos

  FF.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } },
  };

  FF.post = function (url, data, headers) {
    var h = { 'Content-Type': 'application/json' }, k;
    for (k in (headers || {})) h[k] = headers[k];
    return fetch(url, { method: 'POST', headers: h, body: JSON.stringify(data) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || 'No se pudo'); e.status = r.status; e.gone = j.gone; throw e; }
        return j;
      });
    });
  };

  /* Reloj del servidor: todas las pantallas cuentan con la misma hora */
  var offset = 0, bestRtt = 1e9, syncedAt = 0;
  FF.sync = function () {
    var tries = 0; bestRtt = 1e9; syncedAt = Date.now();
    (function one() {
      var t0 = Date.now();
      fetch('/api/time', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var t1 = Date.now(), rtt = t1 - t0;
        if (rtt < bestRtt) { bestRtt = rtt; offset = j.now + rtt / 2 - t1; }
        if (++tries < 5) setTimeout(one, 120);
      }).catch(function () { });
    })();
  };
  FF.remaining = function (timer) {
    if (!timer) return null;
    if (!timer.end) return timer.left;
    return Math.max(0, timer.end - (Date.now() + offset));
  };

  /* Conexión SSE que se recupera sola (celular dormido, WiFi inestable) */
  FF.connect = function (url, handlers, onStatus) {
    var es = null, last = 0, closed = false;
    function open() {
      if (closed) return;
      if (es) es.close();
      last = Date.now();
      es = new EventSource(url);
      es.onopen = function () { last = Date.now(); onStatus(true); FF.sync(); };
      es.onerror = function () { onStatus(false); };
      Object.keys(handlers).concat(['ping']).forEach(function (name) {
        es.addEventListener(name, function (ev) {
          last = Date.now(); onStatus(true);
          if (!handlers[name]) return;
          var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
          if (d && d.v) { if (FF.version && FF.version !== d.v) { closed = true; es.close(); return location.reload(); } FF.version = d.v; }
          try { handlers[name](d); } catch (e) { console.error(e); }
        });
      });
    }
    var watch = setInterval(function () {
      if (Date.now() - last > 20000) { onStatus(false); open(); }
      else if (Date.now() - syncedAt > 60000) FF.sync();
    }, 3000);
    function vis() { if (!document.hidden && !closed) open(); }
    document.addEventListener('visibilitychange', vis);
    open();
    return { close: function () { closed = true; clearInterval(watch); document.removeEventListener('visibilitychange', vis); if (es) es.close(); } };
  };

  /* Dibujo: coordenadas 1000 x 750 */
  FF.stroke = function (ctx, s, from, scale) {
    var k = scale || ctx.canvas.width / 1000, p = s.p, n = p.length;
    if (!n) return;
    var color = s.e ? '#ffffff' : s.c;
    var w = (s.e ? ERASE : SIZES)[s.w] * k;
    var i = from || 0;
    if (n === 2) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, w / 2, 0, 7); ctx.fill(); return; }
    if (s.f) { // figura rellena
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(p[0] * k, p[1] * k);
      for (var q = 2; q < n; q += 2) ctx.lineTo(p[q] * k, p[q + 1] * k);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(p[i] * k, p[i + 1] * k);
    if (i + 2 >= n) ctx.lineTo(p[i] * k + 0.1, p[i + 1] * k);
    for (var j = i + 2; j < n; j += 2) ctx.lineTo(p[j] * k, p[j + 1] * k);
    ctx.stroke();
  };
  /* Figuras: puntos del contorno entre donde empezó (a) y donde va el dedo (b). Círculo y cuadrado guardan proporción */
  FF.shape = function (kind, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, p = [], i, t;
    if (kind === 'linea') p = [a.x, a.y, b.x, b.y];
    else {
      if (kind === 'circulo' || kind === 'cuadrado' || kind === 'estrella') { t = Math.max(Math.abs(dx), Math.abs(dy)); dx = dx < 0 ? -t : t; dy = dy < 0 ? -t : t; }
      var x = a.x, y = a.y, cx = x + dx / 2, cy = y + dy / 2;
      if (kind === 'circulo' || kind === 'ovalo') for (i = 0; i <= 48; i++) { t = i / 48 * Math.PI * 2; p.push(cx + dx / 2 * Math.cos(t), cy + dy / 2 * Math.sin(t)); }
      else if (kind === 'triangulo') p = [cx, y, x + dx, y + dy, x, y + dy, cx, y];
      else if (kind === 'estrella') for (i = 0; i <= 10; i++) { t = -Math.PI / 2 + i * Math.PI / 5; var r = i % 2 ? 0.4 : 1; p.push(cx + Math.abs(dx) / 2 * r * Math.cos(t), cy + Math.abs(dy) / 2 * r * Math.sin(t)); }
      else p = [x, y, x + dx, y, x + dx, y + dy, x, y + dy, x, y];
    }
    return p.map(function (v, j) { return Math.max(0, Math.min(j % 2 ? 750 : 1000, Math.round(v))); });
  };
  FF.paint = function (canvas, strokes) {
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    (strokes || []).forEach(function (s) { FF.stroke(ctx, s); });
  };
  FF.picture = function (strokes, width) {
    var c = FF.h('canvas', { class: 'draw', width: width || 600, height: (width || 600) * 0.75 });
    FF.paint(c, strokes);
    return c;
  };

  /* Rayitas de una palabra, con la primera letra si ya salió */
  FF.blanks = function (lens, first) {
    return lens.map(function (n, i) { return i || !first ? new Array(n + 1).join('_') : first.toUpperCase() + new Array(n).join('_'); }).join(' ');
  };
  /* Sonido: el navegador solo lo permite después de un toque, por eso se "destraba" en el primero */
  var ac = null;
  function unlock() {
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { }
  }
  ['pointerdown', 'touchend', 'keydown'].forEach(function (n) { document.addEventListener(n, unlock, true); });
  FF.beep = function (notes, dur, type, vol) {
    try {
      if (!ac || ac.state !== 'running') return false;
      notes.forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * (dur || 0.12);
        o.type = type || 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(vol || 0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + (dur || 0.12) * 1.6);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + (dur || 0.12) * 1.7);
      });
      return true;
    } catch (e) { return false; }
  };
  /* Cuenta regresiva: tic en los últimos 10 s, más agudo en los últimos 5, doble en los 3 y chicharra al llegar a cero.
     Se llama seguido con lo que queda (ms) y si a esta pantalla le toca sonar. */
  FF.countdown = function () {
    var last = null, sec = null, done = true;
    return function (rem, on) {
      // se acabó: llegó a cero, o el servidor ya cambió de fase cuando quedaba menos de un segundo
      if (!done && ((rem !== null && rem <= 120) || (last !== null && last < 900 && (rem === null || rem > last + 700)))) { done = true; FF.beep([150, 110], 0.3, 'sawtooth', 0.3); }
      if (rem !== null && on && rem > 120) {
        var s = Math.ceil(rem / 1000);
        if (s <= 10) {
          done = false;
          if (s !== sec) {
            if (s <= 3) FF.beep([1320, 1320], 0.09, 'square', 0.14);
            else if (s <= 5) FF.beep([990], 0.09, 'square', 0.12);
            else FF.beep([520], 0.06);
          }
          sec = s;
        } else { done = true; sec = null; }
      } else if (rem === null || !on) { if (!on) done = true; sec = null; }
      last = on ? rem : null;
    };
  };

  FF.confetti = function (n) {
    var colors = ['#ffcf3f', '#ff5d8f', '#58c7f3', '#3ddc84', '#b06cff', '#ffffff'];
    for (var i = 0; i < (n || 90); i++) {
      var d = FF.h('div', { class: 'confetti', style: 'left:' + Math.random() * 100 + 'vw;background:' + colors[i % colors.length] + ';animation-duration:' + (2.2 + Math.random() * 2.5) + 's;animation-delay:' + Math.random() * 0.8 + 's' });
      d.style.setProperty('--dx', (Math.random() * 30 - 15) + 'vw');
      document.body.appendChild(d);
      (function (el) { setTimeout(function () { el.remove(); }, 6000); })(d);
    }
  };
})();
