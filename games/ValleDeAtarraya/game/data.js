// Valle de Atarraya — contenido (datos puros). Formato de loseta: ver CONTRACT.md y systems/tiles.js.
// segs: C poblado · R camino · F chacra (campo) · M ermita (centro) · W quebrada (río). pen = estandarte.
const B_ = (n, e, s, w) => n + e + s + w;
const W_ = { t: 'W' };
const T_ = (id, name, count, segs, slots) => ({ id, name, count, segs, slots });
const C0 = { t: 'C' }, C1 = { t: 'C', pen: 1 }, R_ = { t: 'R' }, F_ = { t: 'F' };
const DATA = {
  startId: 'D', goalVecinos: 7,
  tiles: [
    T_('A', 'Ermita con senda', 2, { m: { t: 'M' }, r: R_, f: F_ }, B_('fff', 'fff', 'frf', 'fff')),
    T_('B', 'Ermita en la chacra', 4, { m: { t: 'M' }, f: F_ }, B_('fff', 'fff', 'fff', 'fff')),
    T_('C', 'Poblado completo con estandarte', 1, { c: C1 }, B_('ccc', 'ccc', 'ccc', 'ccc')),
    T_('D', 'Poblado y senda cruzada', 4, { c: C0, r: R_, a: F_, b: F_, d: F_ }, B_('ccc', 'arb', 'bbb', 'brd')),
    T_('E', 'Poblado en el cerro', 5, { c: C0, f: F_ }, B_('ccc', 'fff', 'fff', 'fff')),
    T_('F', 'Muralla de lado a lado con estandarte', 2, { c: C1, f: F_, g: F_ }, B_('fff', 'ccc', 'ggg', 'ccc')),
    T_('G', 'Muralla de lado a lado', 1, { c: C0, f: F_, g: F_ }, B_('fff', 'ccc', 'ggg', 'ccc')),
    T_('H', 'Dos poblados enfrentados', 3, { c: C0, d: C0, f: F_, g: F_ }, B_('fff', 'ccc', 'ggg', 'ddd')),
    T_('I', 'Dos poblados en esquina', 2, { c: C0, d: C0, f: F_ }, B_('ccc', 'fff', 'fff', 'ddd')),
    T_('J', 'Poblado y curva a la derecha', 3, { c: C0, r: R_, a: F_, b: F_ }, B_('ccc', 'arb', 'bra', 'aaa')),
    T_('K', 'Poblado y curva a la izquierda', 3, { c: C0, r: R_, a: F_, b: F_ }, B_('ccc', 'aaa', 'arb', 'bra')),
    T_('L', 'Poblado y encrucijada', 3, { c: C0, r: R_, s: R_, t: R_, a: F_, b: F_, e: F_, d: F_ }, B_('ccc', 'arb', 'bse', 'etd')),
    T_('M', 'Esquina amurallada con estandarte', 2, { c: C1, f: F_ }, B_('ccc', 'fff', 'fff', 'ccc')),
    T_('N', 'Esquina amurallada', 3, { c: C0, f: F_ }, B_('ccc', 'fff', 'fff', 'ccc')),
    T_('O', 'Esquina con camino y estandarte', 2, { c: C1, r: R_, a: F_, b: F_ }, B_('ccc', 'arb', 'bra', 'ccc')),
    T_('P', 'Esquina con camino', 3, { c: C0, r: R_, a: F_, b: F_ }, B_('ccc', 'arb', 'bra', 'ccc')),
    T_('Q', 'Plaza de tres lados con estandarte', 1, { c: C1, f: F_ }, B_('ccc', 'ccc', 'fff', 'ccc')),
    T_('R', 'Plaza de tres lados', 3, { c: C0, f: F_ }, B_('ccc', 'ccc', 'fff', 'ccc')),
    T_('S', 'Plaza con salida y estandarte', 2, { c: C1, r: R_, a: F_, b: F_ }, B_('ccc', 'ccc', 'arb', 'ccc')),
    T_('T', 'Plaza con salida', 1, { c: C0, r: R_, a: F_, b: F_ }, B_('ccc', 'ccc', 'arb', 'ccc')),
    T_('U', 'Camino recto', 8, { w: F_, e: F_, r: R_ }, B_('wre', 'eee', 'erw', 'www')),
    T_('V', 'Camino en curva', 9, { o: F_, i: F_, r: R_ }, B_('ooo', 'ooo', 'ori', 'iro')),
    T_('W', 'Bifurcación', 4, { a: F_, b: F_, c: F_, r: R_, s: R_, t: R_ }, B_('aaa', 'arb', 'bsc', 'cta')),
    T_('X', 'Cruce de cuatro caminos', 1, { a: F_, b: F_, c: F_, d: F_, r: R_, s: R_, t: R_, u: R_ }, B_('dra', 'asb', 'btc', 'cud')),
  ],
  // Módulo Quebrada (río propio): empieza el manantial; la laguna cierra. 12 losetas.
  river: [
    T_('q0', 'Manantial', 1, { w: W_, f: F_ }, B_('fff', 'fff', 'fwf', 'fff')),
    T_('q1', 'Quebrada recta', 3, { w: W_, f: F_, g: F_ }, B_('fwg', 'ggg', 'gwf', 'fff')),
    T_('q2', 'Quebrada en curva', 5, { w: W_, f: F_, g: F_ }, B_('fwg', 'gwf', 'fff', 'fff')),
    T_('q3', 'Puente de la quebrada', 2, { w: W_, f: F_, g: F_, h: F_, i: F_, r: R_ }, B_('fwg', 'grh', 'hwi', 'irf')),
    T_('q4', 'Laguna', 1, { w: W_, f: F_ }, B_('fwf', 'fff', 'fff', 'fff')),
  ],
  characters: [
    { id: 'anil', name: 'Añil', color: '#3a63c9' }, { id: 'ocre', name: 'Ocre', color: '#d29a2e' },
    { id: 'cochinilla', name: 'Cochinilla', color: '#c2403a' }, { id: 'quinua', name: 'Quinua', color: '#4aa65a' },
    { id: 'chicha', name: 'Chicha', color: '#8a52b8' },
  ],
  help: [
    { h: 'Tu turno', p: 'Roba una loseta del mazo y colócala junto a las que ya están. Los bordes deben coincidir: camino con camino, poblado con poblado, chacra con chacra. Puedes girarla.' },
    { h: 'Vecinos', p: 'Después puedes poner un vecino de tu reserva sobre la loseta que acabas de colocar: en un camino, un poblado, una ermita o una chacra, siempre que ese tramo (completo, aunque siga en otras losetas) no tenga ya ningún vecino.' },
    { h: 'Puntos al cerrar', p: 'Camino cerrado: 1 por loseta. Poblado cerrado: 2 por loseta y 2 por cada estandarte. Ermita rodeada de 8 losetas: 9. Gana los puntos quien tenga más vecinos allí (si empatan, todos los empatados); los vecinos vuelven a la reserva.' },
    { h: 'Chacras', p: 'Los vecinos de las chacras se quedan hasta el final. Allí dan 3 puntos por cada poblado completo que toque su chacra al terminar la partida; manda quien tenga más vecinos.' },
    { h: 'Final', p: 'Al agotarse las losetas se puntúa lo que quede: camino o poblado sin cerrar 1 por loseta (y por estandarte), ermita 1 más sus vecinas. Gana el que más puntos tenga.' },
    { h: 'Quebrada (opcional)', p: 'Si se activa, la partida empieza con la quebrada: 12 losetas de agua que se colocan primero, una tras otra, desde el manantial hasta la laguna. Luego se juega con las demás.' },
  ],
};
