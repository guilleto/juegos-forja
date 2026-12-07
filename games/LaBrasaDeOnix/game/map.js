// Grafo del mundo (datos puros, sin nada de 3D). Coordenadas en un lienzo 1000 x 880 (x oeste→este, y norte→sur).
const MAP = (() => {
  const REGIONS = [
    { id: 'valle', name: 'Valle de Lumbre' }, { id: 'salmuera', name: 'Costa de Salmuera' }, { id: 'ulm', name: 'Páramo de Ulm' },
    { id: 'colmillo', name: 'Sierra Colmillo' }, { id: 'fronda', name: 'Fronda Umbría' }, { id: 'hulm', name: 'Honduras de Hulm' },
    { id: 'cobre', name: 'Estepa de Cobre' }, { id: 'ocre', name: 'Yermos de Ocre' }, { id: 'faro', name: 'Marca del Faro' },
    { id: 'ribera', name: 'Ribera Rota' }, { id: 'arenales', name: 'Arenales del Sur' }, { id: 'cicatriz', name: 'La Cicatriz' },
  ];
  // [id, nombre, región, x, y, extra]  extra: refugio, faccion (recluta), tropas (amigas iniciales), sombra (tropas iniciales), bastion
  const L = (id, name, region, x, y, e = {}) => ({ id, name, region, x, y, ...e });
  const LOCATIONS = [
    L('lumbre', 'Aldea Lumbre', 'valle', 140, 160, { refugio: true }),
    L('mojon', 'Mojón Blanco', 'valle', 260, 195),
    L('vado_escarcha', 'Vado de Escarcha', 'valle', 195, 280),
    L('cala_velada', 'Cala Velada', 'salmuera', 60, 250, { refugio: true, faccion: 'veladores', tropas: 1 }),
    L('picos_romos', 'Picos Romos', 'salmuera', 65, 90, { faccion: 'canteros', tropas: 1 }),
    L('acantilados', 'Acantilados', 'salmuera', 70, 390),
    L('tumulos', 'Túmulos', 'ulm', 300, 85),
    L('cruce', 'Tres Vientos', 'ulm', 335, 270),
    L('colina_ahorcados', 'Cerro del Cuervo', 'ulm', 235, 380, { sombra: 1 }),
    L('puente_hundido', 'Puente Hundido', 'ulm', 160, 465),
    L('claustro', 'Claustro Alto', 'colmillo', 425, 95, { refugio: true, faccion: 'veladores', tropas: 1 }),
    L('paso', 'Paso Colmillo', 'colmillo', 440, 200),
    L('mina', 'Mina Ciega', 'colmillo', 455, 300, { sombra: 2, bastion: true }),
    L('laderas', 'Laderas Grises', 'colmillo', 385, 380),
    L('copa', 'Copa Antigua', 'fronda', 590, 65, { refugio: true, faccion: 'veladores', tropas: 1 }),
    L('senda', 'Senda Vieja', 'fronda', 645, 160),
    L('claro', 'Claro de Hongos', 'fronda', 565, 235),
    L('lago', 'Lago Espejo', 'fronda', 535, 360, { refugio: true, faccion: 'veladores', tropas: 1 }),
    L('nido', 'Nido de Espinas', 'fronda', 640, 300, { sombra: 1, bastion: true }),
    L('hondacantera', 'Hondacantera', 'hulm', 755, 65, { refugio: true, faccion: 'canteros', tropas: 1 }),
    L('yunques', 'Los Yunques', 'hulm', 900, 100, { faccion: 'canteros', tropas: 1 }),
    L('cadenas', 'Puente de Cadenas', 'hulm', 805, 180),
    L('torre_astillada', 'Torre Astillada', 'cobre', 305, 465, { sombra: 1, bastion: true }),
    L('colinas_viento', 'Colinas del Viento', 'cobre', 420, 470),
    L('campamento', 'Campamento Rojo', 'cobre', 505, 450, { faccion: 'lanceros', tropas: 1 }),
    L('torre_cobre', 'Torre de Cobre', 'cobre', 320, 575, { refugio: true, faccion: 'lanceros', tropas: 1 }),
    L('vado_potros', 'Vado de los Potros', 'cobre', 450, 560, { faccion: 'lanceros', tropas: 1 }),
    L('mercado', 'Mercado Perdido', 'ocre', 775, 275),
    L('tiendas', 'Tiendas Pardas', 'ocre', 925, 365, { sombra: 3 }),
    L('piedras', 'Piedras Cantoras', 'ocre', 690, 385),
    L('huesos', 'Llano de Huesos', 'ocre', 640, 470),
    L('aldea', 'Aldea del Trigo', 'faro', 190, 600),
    L('puerto_nacar', 'Puerto Nácar', 'faro', 215, 730, { refugio: true, faccion: 'faro', tropas: 2 }),
    L('acueducto', 'El Acueducto', 'faro', 340, 665),
    L('faro_blanco', 'Faro Blanco', 'faro', 455, 665, { refugio: true, faccion: 'faro', tropas: 2 }),
    L('muelle', 'Muelle Viejo', 'ribera', 460, 765, { faccion: 'faro', tropas: 1 }),
    L('orilla_norte', 'Orilla Norte', 'ribera', 565, 540),
    L('arcada', 'Ruinas de la Arcada', 'ribera', 565, 640),
    L('orilla_sur', 'Orilla Sur', 'ribera', 580, 745),
    L('puerto_corsario', 'Puerto Corsario', 'arenales', 400, 845, { sombra: 1, bastion: true }),
    L('oasis', 'Oasis Amargo', 'arenales', 520, 840),
    L('dunas', 'Dunas Hondas', 'arenales', 665, 835, { sombra: 2 }),
    L('puerta', 'Puerta del Lamento', 'cicatriz', 685, 635, { sombra: 2, bastion: true }),
    L('boca', 'Boca de Hierro', 'cicatriz', 710, 520, { bastion: true }),
    L('planicie', 'Planicie de Ceniza', 'cicatriz', 830, 620),
    L('trono', 'Trono sin Rostro', 'cicatriz', 855, 495, { sombra: 2, bastion: true }),
    L('salitrales', 'Salitrales Negros', 'cicatriz', 945, 655, { sombra: 3 }),
    L('forja', 'Forja Primera', 'cicatriz', 790, 740, { final: true }),
  ];
  // Líneas de batalla: del origen sombrío a un refugio. Las tropas de sombra avanzan en ese sentido; los héroes en ambos.
  const LINE = (id, color, ...path) => ({ id, color, path });
  const LINES = [
    LINE('N1', 'azul', 'colina_ahorcados', 'cruce', 'mojon', 'lumbre'),
    LINE('N2', 'violeta', 'colina_ahorcados', 'puente_hundido', 'acantilados', 'cala_velada'),
    LINE('N3', 'verde', 'mina', 'paso', 'claustro'),
    LINE('N4', 'azul', 'mina', 'paso', 'cruce', 'vado_escarcha', 'cala_velada'),
    LINE('N5', 'ambar', 'mina', 'lago'),
    LINE('C1', 'rojo', 'torre_astillada', 'colinas_viento', 'vado_potros', 'torre_cobre'),
    LINE('C2', 'violeta', 'torre_astillada', 'puente_hundido', 'aldea', 'puerto_nacar'),
    LINE('F1', 'verde', 'nido', 'claro', 'senda', 'copa'),
    LINE('F2', 'turquesa', 'nido', 'lago'),
    LINE('F3', 'rojo', 'nido', 'piedras', 'huesos', 'campamento', 'colinas_viento', 'torre_cobre'),
    LINE('E1', 'ambar', 'tiendas', 'mercado', 'cadenas', 'hondacantera'),
    LINE('E2', 'turquesa', 'tiendas', 'mercado', 'senda', 'copa'),
    LINE('S1', 'violeta', 'puerta', 'orilla_sur', 'muelle', 'faro_blanco'),
    LINE('S2', 'ambar', 'puerta', 'arcada', 'orilla_norte', 'vado_potros', 'torre_cobre'),
    LINE('S3', 'verde', 'trono', 'boca', 'huesos', 'piedras', 'lago'),
    LINE('S4', 'turquesa', 'salitrales', 'planicie', 'puerta', 'arcada', 'faro_blanco'),
    LINE('S5', 'azul', 'puerto_corsario', 'muelle', 'acueducto', 'puerto_nacar'),
    LINE('S6', 'rojo', 'dunas', 'oasis', 'orilla_sur', 'arcada', 'faro_blanco'),
  ];
  const ROADS = `lumbre picos_romos|lumbre cala_velada|lumbre vado_escarcha|picos_romos cala_velada|mojon vado_escarcha|mojon tumulos|tumulos claustro|tumulos cruce|
    acantilados vado_escarcha|cruce laderas|laderas torre_astillada|laderas lago|laderas campamento|campamento lago|claro lago|senda cadenas|cadenas yunques|yunques hondacantera|
    yunques mercado|mercado piedras|huesos orilla_norte|puente_hundido torre_cobre|torre_cobre aldea|aldea acueducto|acueducto faro_blanco|faro_blanco orilla_norte|muelle orilla_sur|
    oasis puerto_corsario|trono planicie|boca puerta|trono forja`.split('|').map(s => s.trim().split(' '));
  // Sendas especiales (solo con coste en símbolos).
  const SPECIAL = [
    ['claustro', 'copa', { sigilo: 1 }], ['paso', 'claro', { coraje: 1 }], ['copa', 'hondacantera', { lealtad: 1 }], ['vado_potros', 'acueducto', { lealtad: 1 }],
    ['cala_velada', 'puerto_nacar', { temple: 2 }], ['dunas', 'salitrales', { temple: 2 }], ['boca', 'forja', { sigilo: 3 }], ['planicie', 'forja', { sigilo: 2 }],
  ];
  // Peaje sobre tramos normales o de línea que entran en La Cicatriz (se paga en ambos sentidos).
  const TOLLS = [['huesos', 'boca', { sigilo: 4 }], ['arcada', 'puerta', { sigilo: 2 }], ['huesos', 'orilla_norte', { sigilo: 1 }]];
  const RIDERS = { valle: 2, ulm: 1, colmillo: 1, faro: 1, cicatriz: 4 };
  return { W: 1000, H: 880, REGIONS, LOCATIONS, LINES, ROADS, SPECIAL, TOLLS, RIDERS, START_MOON: 'valle', LAIR: 'cicatriz' };
})();
if (typeof module !== 'undefined') module.exports = MAP;
