/* systems/tiles.js — colocación de losetas en rejilla infinita (genérico: nada de un juego concreto).
   Loseta (def) = { id, segs:{letra:{t:'C'|'R'|'F'|'M'|…, pen?:n}}, slots:'12 letras' }.
   12 ranuras en sentido horario: N0 N1 N2 E0 E1 E2 S0 S1 S2 W0 W1 W2 (N izq→der, E arriba→abajo, S der→izq, W abajo→arriba).
   Segmentos con la misma letra dentro de una loseta están conectados. Tipos 'M' (centro) no aparecen en slots.
   Coincidencia: ranura j del lado s ↔ ranura 2-j del lado opuesto, mismo tipo. Rotación r (0..3, horaria) desplaza 3·r ranuras.
   Tipos con borde abierto cuentan en `open`: 'C' y 'R' (ranura central de cada lado); los demás no tienen cierre por bordes.
   T = Forja.tiles.create(defs, cells?) — cells = estado JSON {"x,y": {id, rot, m?}} (se comparte, no se copia). */
(function (F) {
  const tiles = F.tiles = {};
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], key = (x, y) => x + ',' + y;
  tiles.DX = DX; tiles.DY = DY;
  tiles.create = function (defs, cells) {
    const cell = cells || {};
    let ver = 0, cache = null;
    const T = { cells: cell, defs };
    const seg = (id, rot, k) => defs[id].slots[(k - 3 * rot + 120) % 12];
    const typ = (id, l) => defs[id].segs[l].t;
    T.slotSeg = seg;
    T.get = (x, y) => cell[key(x, y)] || null;
    T.size = () => Object.keys(cell).length;
    T.neighbors8 = (x, y) => { let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if ((dx || dy) && cell[key(x + dx, y + dy)]) n++; return n; };
    /** ¿encaja la loseta def en (x,y) con rotación rot? (casilla libre, ≥1 vecina, todos los bordes coinciden) */
    T.canPlace = (def, x, y, rot) => {
      const id = typeof def === 'string' ? def : def.id; if (cell[key(x, y)]) return false; let any = false;
      for (let s = 0; s < 4; s++) {
        const nb = cell[key(x + DX[s], y + DY[s])]; if (!nb) continue; any = true; const o = (s + 2) % 4;
        for (let j = 0; j < 3; j++) if (typ(id, seg(id, rot, s * 3 + j)) !== typ(nb.id, seg(nb.id, nb.rot, o * 3 + 2 - j))) return false;
      }
      return any || T.size() === 0;
    };
    T.anchors = () => { const out = {}; const ks = Object.keys(cell); if (!ks.length) return [{ x: 0, y: 0 }]; ks.forEach(k => { const [x, y] = k.split(',').map(Number); for (let s = 0; s < 4; s++) { const kk = key(x + DX[s], y + DY[s]); if (!cell[kk]) out[kk] = { x: x + DX[s], y: y + DY[s] }; } }); return Object.values(out); };
    /** todas las colocaciones legales [{x,y,rot}] (rotaciones idénticas de losetas simétricas se deduplican) */
    T.legalMoves = def => {
      const id = typeof def === 'string' ? def : def.id, d = defs[id], sigs = [], rots = [];
      for (let r = 0; r < 4; r++) { const sg = Array.from({ length: 12 }, (_, k) => d.segs[seg(id, r, k)].t + seg(id, r, k)).join(''); if (!sigs.includes(sg)) { sigs.push(sg); rots.push(r); } }
      const out = []; T.anchors().forEach(a => rots.forEach(r => { if (T.canPlace(id, a.x, a.y, r)) out.push({ x: a.x, y: a.y, rot: r }); })); return out;
    };
    T.place = (id, x, y, rot, m) => { if (!T.canPlace(id, x, y, rot)) throw new Error('colocación ilegal ' + id + ' en ' + x + ',' + y + ' rot ' + rot); cell[key(x, y)] = m ? { id, rot, m } : { id, rot }; ver++; return cell[key(x, y)]; };
    /** rasgos conexos: {id, t, nodes:[{x,y,s}], tiles, open, pens} (id = clave canónica) */
    T.features = () => {
      if (cache && cache.ver === ver) return cache.f;
      const par = {}, find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[b] = a; };
      const nk = (x, y, l) => x + ',' + y + ',' + l;
      Object.keys(cell).forEach(k => { const [x, y] = k.split(',').map(Number), c = cell[k]; Object.keys(defs[c.id].segs).forEach(l => { par[nk(x, y, l)] = nk(x, y, l); }); });
      Object.keys(cell).forEach(k => { const [x, y] = k.split(',').map(Number), c = cell[k];
        for (let s = 1; s <= 2; s++) { const nb = cell[key(x + DX[s], y + DY[s])]; if (!nb) continue; const o = (s + 2) % 4; for (let j = 0; j < 3; j++) uni(nk(x, y, seg(c.id, c.rot, s * 3 + j)), nk(x + DX[s], y + DY[s], seg(nb.id, nb.rot, o * 3 + 2 - j))); } });
      const f = {};
      Object.keys(par).forEach(n => { const r = find(n), [x, y, l] = n.split(','), c = cell[x + ',' + y], sd = defs[c.id].segs[l];
        const ft = f[r] = f[r] || { id: r, t: sd.t, nodes: [], cells: new Set(), open: 0, pens: 0 }; ft.nodes.push({ x: +x, y: +y, s: l }); ft.cells.add(x + ',' + y); ft.pens += sd.pen || 0; });
      Object.values(f).forEach(ft => { ft.tiles = ft.cells.size; if (ft.t === 'C' || ft.t === 'R' || ft.t === 'W') ft.nodes.forEach(n => { const c = cell[key(n.x, n.y)]; for (let s = 0; s < 4; s++) if (seg(c.id, c.rot, s * 3 + 1) === n.s && !cell[key(n.x + DX[s], n.y + DY[s])]) ft.open++; }); });
      cache = { ver, f }; return f;
    };
    T.featureAt = (x, y, l) => { const f = T.features(); const k = x + ',' + y + ',' + l; for (const id in f) if (f[id].nodes.some(n => n.x === x && n.y === y && n.s === l)) return f[id]; return null; };
    /** rasgos de la loseta (x,y): uno por segmento */
    T.featuresOfTile = (x, y) => { const c = cell[key(x, y)]; if (!c) return []; const seen = new Set(), out = []; Object.keys(defs[c.id].segs).forEach(l => { const f = T.featureAt(x, y, l); if (f && !seen.has(f.id)) { seen.add(f.id); out.push(f); } }); return out; };
    /** cerrado: C/R sin bordes abiertos; 'M' (centro) con 8 vecinas; los demás nunca */
    T.closed = f => f.t === 'M' ? T.neighbors8(f.nodes[0].x, f.nodes[0].y) === 8 : (f.t === 'C' || f.t === 'R' || f.t === 'W') ? f.open === 0 : false;
    /** rasgos de tipo `ctype` (p. ej. 'C') adyacentes a un rasgo (p. ej. campo): ranuras vecinas en el anillo de 12 de cada loseta del rasgo */
    T.adjacent = (f, ctype) => {
      const out = new Set();
      f.nodes.forEach(n => { const c = cell[key(n.x, n.y)]; for (let k = 0; k < 12; k++) if (seg(c.id, c.rot, k) === n.s) [(k + 11) % 12, (k + 1) % 12].forEach(q => { const l = seg(c.id, c.rot, q); if (l !== n.s && typ(c.id, l) === ctype) { const g = T.featureAt(n.x, n.y, l); if (g) out.add(g.id); } }); });
      return [...out].map(id => T.features()[id]);
    };
    return T;
  };
})(globalThis.Forja = globalThis.Forja || {});
