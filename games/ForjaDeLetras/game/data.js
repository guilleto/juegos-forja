// Contenido del juego (datos puros). Distribución y casillas según la especificación (ver docs/reglas/forja-letras.md).
const DATA = (() => {
  const prem = {
    TW: 'A1 A8 A15 H1 H15 O1 O8 O15',
    DW: 'B2 C3 D4 E5 H8 K11 L12 M13 N14 B14 C13 D12 E11 K5 L4 M3 N2',
    TL: 'B6 B10 F2 F6 F10 F14 J2 J6 J10 J14 N6 N10',
    DL: 'A4 A12 C7 C9 D1 D8 D15 G3 G7 G9 G13 H4 H12 I3 I7 I9 I13 L1 L8 L15 M7 M9 O4 O12',
  };
  // [ficha, cantidad, puntos] en orden alfabético ('?' = comodín)
  const tiles = [['A',12,1],['B',2,3],['C',4,3],['CH',1,5],['D',5,2],['E',12,1],['F',1,4],['G',2,2],['H',2,4],['I',6,1],['J',1,8],['L',4,1],['LL',1,8],['M',2,3],['N',5,1],['Ñ',1,8],['O',9,1],['P',2,3],['Q',1,5],['R',5,1],['RR',1,8],['S',6,1],['T',4,1],['U',5,1],['V',1,4],['X',1,8],['Y',1,4],['Z',1,10],['?',2,0]];
  return {
    rack: 7, bonus: 50, penalty: 10, turnSeconds: 180,
    premiums: Object.fromEntries(Object.entries(prem).map(([k, v]) => [k, v.split(' ')])),
    tiles,
    levels: [['facil', 'Fácil'], ['medio', 'Medio'], ['dificil', 'Difícil'], ['experto', 'Experto']],
    characters: [
      { id: 'rojo', name: 'Granate', color: '#d64545' }, { id: 'azul', name: 'Añil', color: '#3a6fd8' },
      { id: 'verde', name: 'Musgo', color: '#3fae5a' }, { id: 'dorado', name: 'Ámbar', color: '#e0b13e' },
    ],
  };
})();
