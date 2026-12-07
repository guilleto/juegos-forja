/* systems/board.js — tableros como grafos: anillos, rejillas, hexágonos, islas/mares. Solo adyacencia y caminos (la geometría 3D la pone el juego).
   B = Forja.board.graph(); B.node(id,data); B.link(a,b); B.neighbors(id); B.path(a,b); B.within(id,n) … */
(function (F) {
  const board = F.board = {};
  board.graph = function () {
    const nodes = {}, adj = {};
    const api = {
      nodes, adj,
      node(id, data) { nodes[id] = Object.assign({ id }, data || {}); adj[id] = adj[id] || []; return nodes[id]; },
      link(a, b, oneWay) { if (!adj[a].includes(b)) adj[a].push(b); if (!oneWay && !adj[b].includes(a)) adj[b].push(a); },
      neighbors: id => adj[id].slice(),
      has: id => !!nodes[id],
      /** camino más corto (BFS) con filtro opcional passable(id) → array de ids incluyendo origen y destino, o null */
      path(a, b, passable) { const prev = { [a]: null }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) { const out = []; for (let x = b; x != null; x = prev[x]) out.unshift(x); return out; } for (const n of adj[c]) if (!(n in prev) && (!passable || passable(n) || n === b)) { prev[n] = c; q.push(n); } } return null; },
      distance(a, b, passable) { const p = api.path(a, b, passable); return p ? p.length - 1 : Infinity; },
      /** nodos alcanzables en ≤ n pasos → {id: distancia} */
      within(a, n, passable) { const d = { [a]: 0 }, q = [a]; while (q.length) { const c = q.shift(); if (d[c] >= n) continue; for (const x of adj[c]) if (!(x in d) && (!passable || passable(x))) { d[x] = d[c] + 1; q.push(x); } } return d; },
      /** componentes conexos de nodos que cumplen pred (p. ej. islas = tierra conectada) */
      components(pred) { const seen = new Set(), out = []; Object.keys(nodes).filter(id => !pred || pred(nodes[id])).forEach(id => { if (seen.has(id)) return; const comp = [], q = [id]; seen.add(id); while (q.length) { const c = q.shift(); comp.push(c); adj[c].forEach(n => { if (!seen.has(n) && (!pred || pred(nodes[n]))) { seen.add(n); q.push(n); } }); } out.push(comp); }); return out; }
    };
    return api;
  };
  /** anillo de n espacios con ids prefijo+i; bidireccional si !oneWay */
  board.ring = function (g, prefix, n, o) { o = o || {}; for (let i = 0; i < n; i++) g.node(prefix + i, Object.assign({ ring: prefix, idx: i }, o.data || {})); for (let i = 0; i < n; i++) g.link(prefix + i, prefix + ((i + 1) % n), !!o.oneWay); return g; };
  /** rejilla w×h con ids "x,y"; diag=true añade diagonales */
  board.grid = function (g, w, h, o) { o = o || {}; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.node(x + ',' + y, { x, y }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x + 1 < w) g.link(x + ',' + y, (x + 1) + ',' + y); if (y + 1 < h) g.link(x + ',' + y, x + ',' + (y + 1)); if (o.diag) { if (x + 1 < w && y + 1 < h) g.link(x + ',' + y, (x + 1) + ',' + (y + 1)); if (x > 0 && y + 1 < h) g.link(x + ',' + y, (x - 1) + ',' + (y + 1)); } } return g; };
  /** hexágonos con coordenadas axiales q,r (radio R): ids "q,r" */
  board.hexes = function (g, R) { const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]; for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) g.node(q + ',' + r, { q, r }); Object.keys(g.nodes).forEach(id => { const n = g.nodes[id]; dirs.forEach(([dq, dr]) => { const k = (n.q + dq) + ',' + (n.r + dr); if (g.has(k)) g.link(id, k); }); }); return g; };
  /** Mueve k pasos por un anillo dirigido (idx+k mod n); dir=±1 */
  board.ringStep = (idx, k, n, dir) => (((idx + (dir || 1) * k) % n) + n) % n;
})(globalThis.Forja = globalThis.Forja || {});
