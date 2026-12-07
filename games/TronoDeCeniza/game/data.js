// El Trono de Ceniza — datos de contenido (original). Script plano, sin import/export.
const DATA = (() => {
const G = (stat, n) => ({ op: 'gain', stat, n });
const L = (stat, n) => ({ op: 'lose', stat, n });
const LOG = (text) => ({ op: 'log', text });
const R = (min, max, ...ops) => ({ min, max, ops });

return {
  board: {
    outer: [
      { id: 'aldea', name: 'Aldea de Brezo', terrain: 'aldea', draw: 0,
        text: 'Inicio y reaparición. Elige: Sanador (paga 1 oro: curas 1 vida), Herrero (paga 3 oro: recibes una Espada de Hierro) o sigue tu camino.',
        ops: [{ op: 'choice', prompt: 'La aldea te recibe con brezo y humo de leña.', options: [
          { label: 'Sanador (1 oro: +1 vida)', cost: { gold: 1 }, ops: [{ op: 'heal', n: 1 }] },
          { label: 'Herrero (3 oro: espada de hierro)', cost: { gold: 3 }, ops: [{ op: 'gainCard', deck: 'adventure', id: 'ob_espada_hierro' }] },
          { label: 'Seguir tu camino', ops: [] } ] }] },
      { id: 'llanura_alba', name: 'Llanura del Alba Gris', terrain: 'llanura', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'bosque_umbrio', name: 'Bosque Umbrío', terrain: 'bosque', draw: 0,
        text: 'Tira 1 dado: 1, una rama te hiere (−1 vida); 2–3, no pasa nada; 4–5, ganas 1 oro; 6, robas 1 carta de Aventura y la resuelves.',
        ops: [{ op: 'roll', dice: 1, table: [
          R(1, 1, L('life', 1), LOG('Una rama traicionera te araña.')),
          R(2, 3, LOG('Solo oyes el crujir de hojas secas.')),
          R(4, 5, G('gold', 1)),
          R(6, 6, { op: 'draw', deck: 'adventure', n: 1 }) ] }] },
      { id: 'campos_trigo', name: 'Campos de Trigo Quemado', terrain: 'campo', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'capilla_alba', name: 'Capilla del Alba', terrain: 'templo', draw: 0,
        text: 'Si eres Bueno, curas 2 vidas. Si eres Malvado, pierdes 1 vida. Si eres Neutral, no pasa nada.',
        ops: [{ op: 'if', cond: { align: 'bueno' }, then: [{ op: 'heal', n: 2 }],
          else: [{ op: 'if', cond: { align: 'malvado' }, then: [L('life', 1), LOG('La luz del alba te quema.')], else: [LOG('Rezas en silencio y sigues.')] }] }] },
      { id: 'colinas_ceniza', name: 'Colinas de Ceniza', terrain: 'colinas', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'puente', name: 'Puente del Gólem Vigía', terrain: 'rio', draw: 0,
        text: 'Si tu tirada pasa más allá del puente, puedes parar y combatir al Gólem Vigía (Fuerza 9). Si ganas o evades, sigues por el Altiplano; si pierdes, −1 vida y acabas aquí. Caer justo aquí no lo despierta.',
        ops: [] },
      { id: 'pantano_velos', name: 'Pantano de Velos', terrain: 'pantano', draw: 0,
        text: 'Tira 1 dado: 1, te hundes y pierdes tu próximo turno; 2, pierdes 1 oro; 3–5, no pasa nada; 6, ganas 2 oro.',
        ops: [{ op: 'roll', dice: 1, table: [
          R(1, 1, { op: 'missTurn', n: 1 }, LOG('El fango te traga hasta la cintura.')),
          R(2, 2, L('gold', 1)),
          R(3, 5, LOG('Sorteas charcos de bruma sin incidentes.')),
          R(6, 6, G('gold', 2)) ] }] },
      { id: 'camino_real', name: 'Camino Real Agrietado', terrain: 'llanura', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'taberna', name: 'Taberna del Cuervo Tuerto', terrain: 'aldea', draw: 0,
        text: 'Tira 1 dado: 1, pelea (−1 vida); 2, pagas una ronda (−1 oro); 3, solo rumores; 4, ganas 1 oro; 5, ganas 2 oro; 6, ganas 1 Destino.',
        ops: [{ op: 'roll', dice: 1, table: [
          R(1, 1, L('life', 1), LOG('Una silla vuela hacia tu cabeza.')),
          R(2, 2, L('gold', 1), LOG('Pagas una ronda que no pediste.')),
          R(3, 3, LOG('Escuchas rumores y nada más.')),
          R(4, 4, G('gold', 1)),
          R(5, 5, G('gold', 2)),
          R(6, 6, G('fate', 1), LOG('Un viejo marinero te brinda su amuleto de la suerte.')) ] }] },
      { id: 'camposanto', name: 'Camposanto de los Olvidados', terrain: 'cementerio', draw: 0,
        text: 'Si eres Malvado, ganas 1 vida. Si eres Bueno, pierdes 1 vida. Si eres Neutral, no pasa nada.',
        ops: [{ op: 'if', cond: { align: 'malvado' }, then: [G('life', 1)],
          else: [{ op: 'if', cond: { align: 'bueno' }, then: [L('life', 1), LOG('Manos frías te rozan el cuello.')], else: [LOG('Los muertos te dejan pasar.')] }] }] },
      { id: 'bosque_susurros', name: 'Bosque de los Susurros', terrain: 'bosque', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'ciudad', name: 'Ciudad de Valdemar', terrain: 'ciudad', draw: 0,
        text: 'Elige: Mercado (compras cartas pagando su precio), Médico (paga 1 oro: curas 1 vida), Vender tus objetos por oro, o seguir.',
        ops: [{ op: 'choice', prompt: 'Valdemar bulle de voces y pregones.', options: [
          { label: 'Mercado', ops: [{ op: 'market', deck: 'shop' }] },
          { label: 'Médico (1 oro: +1 vida)', cost: { gold: 1 }, ops: [{ op: 'heal', n: 1 }] },
          { label: 'Vender objetos', ops: [{ op: 'sell' }] },
          { label: 'Seguir', ops: [] } ] }] },
      { id: 'prado_ambar', name: 'Prado de Ámbar', terrain: 'campo', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'cueva_eco_gris', name: 'Cueva del Eco Gris', terrain: 'caverna', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'mercader_reliquias', name: 'Mercader de Reliquias', terrain: 'ciudad', draw: 0,
        text: 'Elige: ver el mercado, o comprar el Fragmento Ceniciento por 15 oro (al activarlo te da un Sello), o marcharte.',
        ops: [{ op: 'choice', prompt: 'El mercader sonríe con dientes de oro viejo.', options: [
          { label: 'Ver mercancías', ops: [{ op: 'market', deck: 'shop' }] },
          { label: 'Comprar Fragmento Ceniciento (15 oro)', cost: { gold: 15 }, ops: [{ op: 'gainCard', deck: 'shop', id: 'sh_fragmento' }] },
          { label: 'Marcharte', ops: [] } ] }] },
      { id: 'llanura_vientos', name: 'Llanura de los Vientos', terrain: 'llanura', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'claro_hongos', name: 'Claro de los Hongos Mudos', terrain: 'bosque', draw: 0,
        text: 'Tira 1 dado: 1, hongos tóxicos (−1 vida); 2–3, no pasa nada; 4–5, curas 1 vida; 6, ganas 1 Destino y robas 1 hechizo.',
        ops: [{ op: 'roll', dice: 1, table: [
          R(1, 1, L('life', 1)),
          R(2, 3, LOG('El claro guarda silencio.')),
          R(4, 5, { op: 'heal', n: 1 }),
          R(6, 6, G('fate', 1), { op: 'draw', deck: 'spell', n: 1 }) ] }] },
      { id: 'colinas_cuervo', name: 'Colinas del Cuervo', terrain: 'colinas', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'vado_espejo', name: 'Vado del Lago Espejo', terrain: 'rio', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'pantano_lamentos', name: 'Pantano de los Lamentos', terrain: 'pantano', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'camino_molinos', name: 'Camino de los Molinos', terrain: 'campo', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'ermita', name: 'Ermita del Peregrino', terrain: 'templo', draw: 0,
        text: 'Si eres Bueno, ganas 1 Destino. Si eres Neutral, curas 1 vida. Si eres Malvado, no pasa nada.',
        ops: [{ op: 'if', cond: { align: 'bueno' }, then: [G('fate', 1)],
          else: [{ op: 'if', cond: { align: 'neutral' }, then: [{ op: 'heal', n: 1 }], else: [LOG('El ermitaño te cierra la puerta.')] }] }] },
      { id: 'llanura_cuervos', name: 'Llanura de los Cuervos', terrain: 'llanura', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] }
    ],
    middle: [
      { id: 'orilla_alta', name: 'Orilla Alta del Río', terrain: 'colinas', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'colinas_vidrio', name: 'Colinas de Vidrio', terrain: 'colinas', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'ruinas_elficas', name: 'Ruinas Élficas de Aelindor', terrain: 'ruinas', draw: 0,
        text: 'Tira 1 dado: 1, una trampa antigua (−1 vida); 2–3, ganas 1 oro; 4–6, robas 1 hechizo.',
        ops: [{ op: 'roll', dice: 1, table: [
          R(1, 1, L('life', 1), LOG('Un glifo olvidado te quema los dedos.')),
          R(2, 3, G('gold', 1)),
          R(4, 6, { op: 'draw', deck: 'spell', n: 1 }) ] }] },
      { id: 'desierto_obsidiana', name: 'Desierto de Obsidiana', terrain: 'desierto', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'torre_oraculo', name: 'Torre del Oráculo Ciego', terrain: 'torre', draw: 0,
        text: 'Elige una misión para ganar un Sello: vence a 4 enemigos y vuelve aquí; o paga 1 Destino y bastan 3 enemigos. O márchate.',
        ops: [{ op: 'choice', prompt: 'Una voz sin rostro susurra: "Gana tu Sello, mortal".', options: [
          { label: 'Misión: vencer 4 enemigos', ops: [{ op: 'quest', kills: 4 }] },
          { label: 'Misión urgente: 3 enemigos (1 destino)', cost: { fate: 1 }, ops: [{ op: 'quest', kills: 3 }] },
          { label: 'Marcharte', ops: [] } ] }] },
      { id: 'meseta_viento', name: 'Meseta del Viento Hueco', terrain: 'colinas', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'fuente_lunar', name: 'Fuente Lunar', terrain: 'templo', draw: 0,
        text: 'Si eres Bueno o Neutral, curas 2 vidas. Si eres Malvado, no pasa nada.',
        ops: [{ op: 'if', cond: { align: 'malvado' }, then: [LOG('El agua se aparta de tus manos.')], else: [{ op: 'heal', n: 2 }] }] },
      { id: 'dunas_vidrio_negro', name: 'Dunas de Vidrio Negro', terrain: 'desierto', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'puerta_runas', name: 'Puerta de las Runas', terrain: 'ruinas', draw: 0,
        text: 'Tira 2 dados: si sacas igual o menos que tu Fuerza o que tu Astucia (tú eliges), pasas a la Llanura de los Ecos. Si no, te quedas aquí.',
        ops: [] },
      { id: 'canada_bruma', name: 'Cañada de la Bruma', terrain: 'caverna', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'altar_quebrado', name: 'Altar Quebrado', terrain: 'ruinas', draw: 0,
        text: 'Elige: ofrecer 1 oro (ganas 1 Destino), ofrecer 1 vida (ganas 1 Astucia) o marcharte.',
        ops: [{ op: 'choice', prompt: 'Un altar partido aún guarda sed.', options: [
          { label: 'Ofrendar 1 oro (+1 destino)', cost: { gold: 1 }, ops: [G('fate', 1)] },
          { label: 'Ofrendar 1 vida (+1 Astucia)', cost: { life: 1 }, ops: [G('craft', 1)] },
          { label: 'Marcharte', ops: [] } ] }] },
      { id: 'campo_geiseres', name: 'Campo de Géiseres', terrain: 'volcan', draw: 0,
        text: 'Tira 1 dado: 1–2, el vapor te quema (−1 vida); 3–4, no pasa nada; 5–6, hallas cristales (ganas 2 oro).',
        ops: [{ op: 'roll', dice: 1, table: [
          R(1, 2, L('life', 1)),
          R(3, 4, LOG('Esquivas los chorros a tiempo.')),
          R(5, 6, G('gold', 2)) ] }] },
      { id: 'cueva_cristales', name: 'Cueva de Cristales Cantores', terrain: 'caverna', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'colinas_halcon', name: 'Colinas del Halcón', terrain: 'colinas', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'hondonada_ardiente', name: 'Hondonada Ardiente', terrain: 'desierto', draw: 2, text: 'Roba cartas de Aventura hasta que haya 2 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] },
      { id: 'paso_ventisca', name: 'Paso de la Ventisca', terrain: 'colinas', draw: 1, text: 'Roba cartas de Aventura hasta que haya 1 en este espacio y resuélvelas una a una (los enemigos primero).', ops: [] }
    ],
    inner: [
      { id: 'llanura_ecos', name: 'Llanura de los Ecos', terrain: 'llanura', draw: 0, text: 'Inicio del Corazón Ardiente. Aquí no pasa nada, pero los jugadores pueden combatir entre sí. Avanzas 1 espacio por turno.', ops: [] },
      { id: 'minas', name: 'Minas Susurrantes', terrain: 'caverna', draw: 0, text: 'Tira 3 dados y réstales tu Astucia: 0 o menos, avanzas; 1–3, te pierdes (pierdes el turno y te quedas); 4 o más, vuelves a la Llanura.', ops: [] },
      { id: 'osario', name: 'Osario Hundido', terrain: 'cementerio', draw: 0, text: 'Tira 3 dados y réstales tu Fuerza: 0 o menos, avanzas; 1–3, te pierdes (pierdes el turno y te quedas); 4 o más, vuelves a la Llanura.', ops: [] },
      { id: 'guarida_huargo', name: 'Guarida del Huargo Rúnico', terrain: 'caverna', draw: 0, text: 'Combate de Fuerza contra el huargo (su Fuerza es la suma de 2 dados). Si ganas y tienes un Sello, avanzas; sin Sello, retrocedes. Si pierdes, −1 vida.', ops: [] },
      { id: 'fosas', name: 'Fosas de los Sombríos', terrain: 'volcan', draw: 0, text: 'Tira 1 dado: ese número de sombríos (Fuerza 4 cada uno); luchas contra ellos de uno en uno. Si los vences y tienes Sello, avanzas; si no, retrocedes. Perder: −1 vida.', ops: [] },
      { id: 'canon_brasas', name: 'Cañón de Brasas', terrain: 'volcan', draw: 0, text: 'Solo entra quien tiene un Sello. Aquí no pasa nada, pero los jugadores pueden combatir entre sí. El siguiente espacio es el Trono.', ops: [] },
      { id: 'trono', name: 'Trono de Ceniza', terrain: 'volcan', draw: 0, text: 'Solo desde el Cañón y con Sello. Combate contra el Wyrm Anciano (Fuerza 10, Astucia 10): eliges Fuerza o Astucia. Si lo vences, ganas la partida. Si pierdes, −1 vida.', ops: [] }
    ]
  },

  characters: [
    { id: 'aldara', name: 'Aldara Vientoclaro', title: 'Arquera de las Tierras Bajas', align: 'bueno',
      str: 3, craft: 4, life: 5, fate: 3, gold: 1, start: 'aldea', color: '#3fae7a',
      look: { body: 'slim', weapon: 'bow', accent: '#d9f2c4' },
      abilities: [
        { hook: 'twoDiceMove', params: {}, text: 'Al moverte tiras 2 dados y eliges cuál usar.' },
        { hook: 'bonusVsType', params: { type: 'animal', n: 1 }, text: 'En combates contra animales sumas +1 a tu tirada.' } ] },
    { id: 'brannoc', name: 'Brannoc Yunque-Firme', title: 'Herrero de Valdemar', align: 'bueno',
      str: 5, craft: 2, life: 6, fate: 2, gold: 1, start: 'colinas_ceniza', color: '#c9792b',
      look: { body: 'hulking', weapon: 'hammer', accent: '#f5c46b' },
      abilities: [
        { hook: 'battleBonus', params: { n: 1 }, text: 'En todos tus combates de Fuerza sumas +1 a tu tirada.' },
        { hook: 'buyDiscount', params: { n: 1 }, text: 'Pagas 1 oro menos al comprar en el mercado (mínimo 1).' } ] },
    { id: 'lirien', name: 'Hermana Lirien', title: 'Custodia del Alba', align: 'bueno',
      str: 2, craft: 5, life: 4, fate: 4, gold: 1, start: 'capilla_alba', color: '#e8e2b0',
      look: { body: 'robed', weapon: 'staff', accent: '#ffd96b' },
      abilities: [
        { hook: 'startSpells', params: { n: 1 }, text: 'Empiezas la partida con 1 hechizo.' },
        { hook: 'healAtTurnStart', params: { max: 1 }, text: 'Al iniciar tu turno recuperas 1 vida si estás herida.' } ] },
    { id: 'pico', name: 'Pico Pasoligero', title: 'Rastreador de Sendas', align: 'bueno',
      str: 3, craft: 3, life: 5, fate: 4, gold: 1, start: 'claro_hongos', color: '#6fb7d9',
      look: { body: 'small', weapon: 'dagger', accent: '#fff3a8' },
      abilities: [
        { hook: 'ignoreTerrain', params: { terrain: 'pantano' }, text: 'Ignoras los efectos negativos de los pantanos.' },
        { hook: 'freeReroll', params: { perTurn: 1 }, text: 'Una vez por turno puedes repetir un dado sin gastar Destino.' } ] },
    { id: 'kael', name: 'Kael Mareafría', title: 'Errante del Camino Real', align: 'neutral',
      str: 4, craft: 3, life: 5, fate: 3, gold: 1, start: 'camino_real', color: '#8a96a8',
      look: { body: 'armored', weapon: 'sword', accent: '#e4e9f0' },
      abilities: [
        { hook: 'extraDrawChoose', params: {}, text: 'En espacios "roba", roba 1 carta extra y descarta 1 sin resolverla.' },
        { hook: 'fateOnTie', params: {}, text: 'Cuando empatas un combate ganas 1 Destino.' } ] },
    { id: 'ysolde', name: 'Ysolde Tejeumbras', title: 'Cartógrafa Arcana', align: 'neutral',
      str: 2, craft: 5, life: 4, fate: 3, gold: 1, start: 'ciudad', color: '#8c5ad6',
      look: { body: 'robed', weapon: 'staff', accent: '#c9a8ff' },
      abilities: [
        { hook: 'spellCapBonus', params: { n: 1 }, text: 'Puedes llevar 1 hechizo más de lo que tu Astucia permite.' },
        { hook: 'drawSpellAtSpace', params: { terrain: 'ruinas' }, text: 'Al terminar en unas ruinas robas 1 hechizo.' } ] },
    { id: 'odrin', name: 'Odrin Piedragris', title: 'Cazador de Bestias', align: 'neutral',
      str: 5, craft: 2, life: 5, fate: 2, gold: 1, start: 'bosque_susurros', color: '#6b8f4e',
      look: { body: 'hulking', weapon: 'axe', accent: '#d8c58a' },
      abilities: [
        { hook: 'bonusVsType', params: { type: 'animal', n: 2 }, text: 'En combates contra animales sumas +2 a tu tirada.' },
        { hook: 'bonusVsType', params: { type: 'monstruo', n: 1 }, text: 'En combates contra monstruos sumas +1 a tu tirada.' } ] },
    { id: 'mirela', name: 'Mirela Doblepaso', title: 'Saltimbanqui Vagabunda', align: 'neutral',
      str: 3, craft: 3, life: 5, fate: 3, gold: 1, start: 'taberna', color: '#e0629a',
      look: { body: 'slim', weapon: 'dagger', accent: '#ffd1e6' },
      abilities: [
        { hook: 'raftWithoutAxe', params: {}, text: 'Construyes balsas sin necesitar hacha.' },
        { hook: 'followerGuard', params: {}, text: 'Un seguidor absorbe la primera vida que pierdas cada turno.' } ] },
    { id: 'vexra', name: 'Vexra Colmillonegro', title: 'Reina de los Cuervos', align: 'malvado',
      str: 4, craft: 3, life: 4, fate: 2, gold: 1, start: 'camposanto', color: '#5b2a7a',
      look: { body: 'hooded', weapon: 'dagger', accent: '#e03a5a' },
      abilities: [
        { hook: 'psychicBonus', params: { n: 1 }, text: 'En todos tus combates de Astucia sumas +1 a tu tirada.' },
        { hook: 'immuneTriton', params: {}, text: 'Nunca te conviertes en Tritón.' } ] },
    { id: 'gorrak', name: 'Gorrak Cenizapuño', title: 'Señor de la Brasa', align: 'malvado',
      str: 5, craft: 1, life: 6, fate: 1, gold: 1, start: 'colinas_cuervo', color: '#b3281f',
      look: { body: 'hulking', weapon: 'axe', accent: '#ff9a3c' },
      abilities: [
        { hook: 'battleBonus', params: { n: 1 }, text: 'En todos tus combates de Fuerza sumas +1 a tu tirada.' },
        { hook: 'goldOnWin', params: { n: 1 }, text: 'Ganas 1 oro cada vez que vences a un enemigo.' } ] },
    { id: 'nefri', name: 'Nefri Voz-de-Humo', title: 'Nigromante del Pantano', align: 'malvado',
      str: 2, craft: 6, life: 4, fate: 2, gold: 1, start: 'pantano_lamentos', color: '#2f8a78',
      look: { body: 'robed', weapon: 'staff', accent: '#9bffd9' },
      abilities: [
        { hook: 'psychicInBattle', params: {}, text: 'Puedes luchar con Astucia contra enemigos de batalla.' },
        { hook: 'trophyAny', params: {}, text: 'Tus trofeos cuentan para Fuerza o para Astucia, a tu elección.' } ] },
    { id: 'dren', name: 'Dren el Pálido', title: 'Ladrón de Sombras', align: 'malvado',
      str: 3, craft: 3, life: 4, fate: 1, gold: 1, start: 'llanura_cuervos', color: '#3c4350',
      look: { body: 'hooded', weapon: 'dagger', accent: '#9aa4b5' },
      abilities: [
        { hook: 'evadeAll', params: {}, text: 'Puedes evadir a cualquier criatura de Tierras Bajas y Altiplano.' },
        { hook: 'stealOnWin', params: {}, text: 'Cuando vences a otro personaje, además del botín normal, le robas 1 oro o 1 objeto más (tú eliges).' } ] }
  ],

  adventure: [
    // ---------- ENEMIGOS (num 2) : 40 copias ----------
    { id: 'en_lobo', name: 'Lobo Ceniciento', cat: 'enemigo', num: 2, count: 3, text: 'Enemigo (Animal). Combate de Fuerza 3: tira 1 dado + tu Fuerza contra 1 dado + 3. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Su pelaje arde sin quemarse.', enemy: { kind: 'batalla', value: 3, type: 'animal' } },
    { id: 'en_jabali', name: 'Jabalí de Escoria', cat: 'enemigo', num: 2, count: 3, text: 'Enemigo (Animal). Combate de Fuerza 2: tira 1 dado + tu Fuerza contra 1 dado + 2. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Colmillos de roca volcánica.', enemy: { kind: 'batalla', value: 2, type: 'animal' } },
    { id: 'en_oso', name: 'Oso Cavernario', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Animal). Combate de Fuerza 4: tira 1 dado + tu Fuerza contra 1 dado + 4. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Despierta de mal humor.', enemy: { kind: 'batalla', value: 4, type: 'animal' } },
    { id: 'en_vibora', name: 'Víbora Rojiza', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Animal). Combate de Fuerza 2: tira 1 dado + tu Fuerza contra 1 dado + 2. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Silba entre las piedras tibias.', enemy: { kind: 'batalla', value: 2, type: 'animal' } },
    { id: 'en_cuervos', name: 'Bandada de Carroñeros', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Animal). Combate de Fuerza 2: tira 1 dado + tu Fuerza contra 1 dado + 2. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Oscurecen el cielo a mediodía.', enemy: { kind: 'batalla', value: 2, type: 'animal' } },
    { id: 'en_arana', name: 'Araña del Zarzal', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Animal). Combate de Fuerza 3: tira 1 dado + tu Fuerza contra 1 dado + 3. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Cada hilo vibra con tu pulso.', enemy: { kind: 'batalla', value: 3, type: 'animal' } },
    { id: 'en_ogro', name: 'Ogro Cenizo', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Monstruo). Combate de Fuerza 5: tira 1 dado + tu Fuerza contra 1 dado + 5. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Se limpia los dientes con huesos.', enemy: { kind: 'batalla', value: 5, type: 'monstruo' } },
    { id: 'en_trasgo', name: 'Trasgo Saqueador', cat: 'enemigo', num: 2, count: 3, text: 'Enemigo (Monstruo). Combate de Fuerza 3: tira 1 dado + tu Fuerza contra 1 dado + 3. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Siempre llega con diez amigos.', enemy: { kind: 'batalla', value: 3, type: 'monstruo' } },
    { id: 'en_gargola', name: 'Gárgola de Ladrillo', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Monstruo). Combate de Fuerza 4: tira 1 dado + tu Fuerza contra 1 dado + 4. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Fue una fuente; ahora tiene hambre.', enemy: { kind: 'batalla', value: 4, type: 'monstruo' } },
    { id: 'en_quimera', name: 'Quimera Renga', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Monstruo). Combate de Fuerza 6: tira 1 dado + tu Fuerza contra 1 dado + 6. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Discuten a quién morder primero.', enemy: { kind: 'batalla', value: 6, type: 'monstruo' } },
    { id: 'en_limo', name: 'Limo de la Ciénaga', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Monstruo). Combate de Fuerza 4: tira 1 dado + tu Fuerza contra 1 dado + 4. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Huele a calcetines y desgracia.', enemy: { kind: 'batalla', value: 4, type: 'monstruo' } },
    { id: 'en_dragon_brasa', name: 'Dragón Joven Brasanegra', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Dragón, rarísimo). Combate de Fuerza 7: tira 1 dado + tu Fuerza contra 1 dado + 7. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Aún aprende a escupir fuego.', enemy: { kind: 'batalla', value: 7, type: 'dragon' } },
    { id: 'en_dragon_ambar', name: 'Draco de Ámbar Hambriento', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Dragón, rarísimo). Combate de Fuerza 8: tira 1 dado + tu Fuerza contra 1 dado + 8. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Duerme sobre un lago de monedas.', enemy: { kind: 'batalla', value: 8, type: 'dragon' } },
    { id: 'en_dragon_obsidiana', name: 'Dragón de Obsidiana', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Dragón, rarísimo). Combate de Fuerza 9: tira 1 dado + tu Fuerza contra 1 dado + 9. Si ganas, lo guardas como trofeo de Fuerza; si pierdes, −1 vida.', flavor: 'Sus escamas cortan el viento.', enemy: { kind: 'batalla', value: 9, type: 'dragon' } },
    { id: 'en_espectro', name: 'Espectro Lloroso', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Espíritu). Combate de Astucia 3: tira 1 dado + tu Astucia contra 1 dado + 3. Si ganas, lo guardas como trofeo de Astucia; si pierdes, −1 vida.', flavor: 'Llora por un reino que olvidó.', enemy: { kind: 'psiquico', value: 3, type: 'espiritu' } },
    { id: 'en_sombra', name: 'Sombra Lamentosa', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Espíritu). Combate de Astucia 4: tira 1 dado + tu Astucia contra 1 dado + 4. Si ganas, lo guardas como trofeo de Astucia; si pierdes, −1 vida.', flavor: 'Repite tus miedos en voz baja.', enemy: { kind: 'psiquico', value: 4, type: 'espiritu' } },
    { id: 'en_planidera', name: 'Plañidera de Niebla', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Espíritu). Combate de Astucia 5: tira 1 dado + tu Astucia contra 1 dado + 5. Si ganas, lo guardas como trofeo de Astucia; si pierdes, −1 vida.', flavor: 'Nadie la oye llegar.', enemy: { kind: 'psiquico', value: 5, type: 'espiritu' } },
    { id: 'en_rey_menor', name: 'Fantasma del Rey Menor', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Espíritu). Combate de Astucia 6: tira 1 dado + tu Astucia contra 1 dado + 6. Si ganas, lo guardas como trofeo de Astucia; si pierdes, −1 vida.', flavor: 'Reinó siete minutos.', enemy: { kind: 'psiquico', value: 6, type: 'espiritu' } },
    { id: 'en_eco', name: 'Eco Devorador', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Espíritu). Combate de Astucia 7: tira 1 dado + tu Astucia contra 1 dado + 7. Si ganas, lo guardas como trofeo de Astucia; si pierdes, −1 vida.', flavor: 'Lo que dices, lo consume.', enemy: { kind: 'psiquico', value: 7, type: 'espiritu' } },
    { id: 'en_bandolero', name: 'Salteador de la Ruta Vieja', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Humano). Combate de Fuerza 3: tira 1 dado + tu Fuerza contra 1 dado + 3. Si ganas, lo guardas como trofeo; si pierdes, −1 vida.', flavor: 'Su espada tiene más historia que filo.', enemy: { kind: 'batalla', value: 3, type: 'humano' } },
    { id: 'en_cazarrecompensas', name: 'Cazarrecompensas', cat: 'enemigo', num: 2, count: 2, text: 'Enemigo (Humano). Combate de Fuerza 4: tira 1 dado + tu Fuerza contra 1 dado + 4. Si ganas, lo guardas como trofeo; si pierdes, −1 vida.', flavor: 'Lleva tu retrato en el bolsillo.', enemy: { kind: 'batalla', value: 4, type: 'humano' } },
    { id: 'en_caballero', name: 'Caballero Renegado', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Humano). Combate de Fuerza 5: tira 1 dado + tu Fuerza contra 1 dado + 5. Si ganas, lo guardas como trofeo; si pierdes, −1 vida.', flavor: 'Juró lealtad a un trono que ya no existe.', enemy: { kind: 'batalla', value: 5, type: 'humano' } },
    { id: 'en_charlatan', name: 'Charlatán Maldito', cat: 'enemigo', num: 2, count: 1, text: 'Enemigo (Humano). Combate de Astucia 4: tira 1 dado + tu Astucia contra 1 dado + 4. Si ganas, lo guardas como trofeo; si pierdes, −1 vida.', flavor: 'Te vende lo que ya es tuyo.', enemy: { kind: 'psiquico', value: 4, type: 'humano' } },

    // ---------- EVENTOS (num 1) : 16 copias ----------
    { id: 'ev_lluvia', name: 'Lluvia de Ceniza', cat: 'evento', num: 1, count: 2, text: 'Evento (tú). Tira 1 dado: 1–2, pierdes 1 oro; 3–6, no pasa nada.', flavor: 'El cielo se desmorona en polvo gris.',
      ops: [{ op: 'roll', dice: 1, table: [R(1, 2, L('gold', 1)), R(3, 6, LOG('Te sacudes y sigues.'))] }] },
    { id: 'ev_charco', name: 'Charco de Espejos Traicioneros', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Prueba de Astucia: tira 2 dados. Si sacas igual o menos que tu Astucia, ganas 1 Destino. Si sacas más, eres Tritón 1 turno (Fuerza 1, Astucia 1, mueves 1).', flavor: 'Tu reflejo sonríe antes que tú.',
      ops: [{ op: 'test', stat: 'craft', dice: 2, success: [G('fate', 1)], fail: [{ op: 'triton', turns: 1 }] }] },
    { id: 'ev_mala_fe', name: 'Maleficio de Mala Fe', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Tira 1 dado: 1–2, un hechizo te convierte en Tritón 1 turno (Fuerza 1, Astucia 1, mueves 1); 3–6, no pasa nada.', flavor: 'Alguien te guarda rencor, y es bueno.',
      ops: [{ op: 'roll', dice: 1, table: [R(1, 2, { op: 'triton', turns: 1 }), R(3, 6, LOG('El maleficio se disipa antes de alcanzarte.'))] }] },
    { id: 'ev_festin', name: 'Festín de Aldeanos', cat: 'evento', num: 1, count: 2, text: 'Evento (tú). Curas 1 vida. Si además eres Bueno, ganas 1 oro.', flavor: 'Nadie pregunta de dónde vienes.',
      ops: [{ op: 'heal', n: 1 }, { op: 'if', cond: { align: 'bueno' }, then: [G('gold', 1)] }] },
    { id: 'ev_ladron', name: 'Ladrón de Bolsas', cat: 'evento', num: 1, count: 2, text: 'Evento (tú). Tira 1 dado: 1, pierdes 2 oro; 2–3, pierdes 1 oro; 4–6, atrapas al ladrón y no pierdes nada.', flavor: 'Tu bolsa ya no está donde la dejaste.',
      ops: [{ op: 'roll', dice: 1, table: [R(1, 1, L('gold', 2)), R(2, 3, L('gold', 1)), R(4, 6, LOG('Lo atrapas por la muñeca. Huye.'))] }] },
    { id: 'ev_rayo', name: 'Rayo de Alba', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Si eres Bueno, ganas 1 vida. Si eres Malvado, pierdes 1 vida. Si eres Neutral, ganas 1 Destino.', flavor: 'El cielo juzga sin pestañear.',
      ops: [{ op: 'if', cond: { align: 'bueno' }, then: [G('life', 1)], else: [{ op: 'if', cond: { align: 'malvado' }, then: [L('life', 1)], else: [G('fate', 1)] }] }] },
    { id: 'ev_pacto', name: 'Pacto de Sombras', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Puedes pagar 1 vida para volverte Malvado y ganar 1 Fuerza. O rechazar el pacto y no pasa nada.', flavor: 'Una voz cálida ofrece poder barato.',
      ops: [{ op: 'choice', prompt: 'La sombra tiende su mano.', options: [
        { label: 'Aceptar (-1 vida)', cost: { life: 1 }, ops: [{ op: 'setAlign', to: 'malvado' }, G('str', 1)] },
        { label: 'Rechazar', ops: [] } ] }] },
    { id: 'ev_temblor', name: 'Temblor Profundo', cat: 'evento', num: 1, count: 1, text: 'Evento (los demás). Todos los demás jugadores pierden 1 oro. Tú no pierdes nada.', flavor: 'El volcán bosteza en sueños.',
      ops: [{ op: 'others', ops: [L('gold', 1)] }] },
    { id: 'ev_estrella', name: 'Estrella Fugaz', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Repones 2 Destino, sin pasar de tu valor inicial.', flavor: 'Pides un deseo y te alcanza.',
      ops: [{ op: 'refillFate', n: 2 }] },
    { id: 'ev_atajo', name: 'Atajo Secreto', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Te mueves a cualquier espacio de las Tierras Bajas (el anillo exterior).', flavor: 'Un sendero que ayer no existía.',
      ops: [{ op: 'teleport', to: 'choose_outer' }] },
    { id: 'ev_cofre', name: 'Cofre Enterrado', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Tira 1 dado: 1, una trampa (−1 vida); 2–5, ganas 2 oro; 6, ganas 2 oro y robas 1 hechizo.', flavor: 'La X marcaba el lugar. La trampa también.',
      ops: [{ op: 'roll', dice: 1, table: [R(1, 1, L('life', 1)), R(2, 5, G('gold', 2)), R(6, 6, G('gold', 2), { op: 'draw', deck: 'spell', n: 1 })] }] },
    { id: 'ev_niebla', name: 'Niebla del Río', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Te pierdes en la niebla: pierdes tu próximo turno.', flavor: 'Hasta tus pasos se disuelven.',
      ops: [{ op: 'missTurn', n: 1 }] },
    { id: 'ev_fragmento', name: 'Fragmento entre Brasas', cat: 'evento', num: 1, count: 1, text: 'Evento (tú). Prueba de Fuerza: tira 2 dados. Si sacas igual o menos que tu Fuerza, ganas un Sello. Si sacas más, pierdes 1 vida.', flavor: 'Un trozo de corona aún late.',
      ops: [{ op: 'test', stat: 'str', dice: 2, success: [{ op: 'gainSello' }], fail: [L('life', 1)] }] },

    // ---------- EXTRAÑOS (num 3) : 10 copias ----------
    { id: 'ex_curandera', name: 'Curandera Errante', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede pagar 1 oro para curar 2 vidas, o marcharse.', flavor: 'Huele a menta y cenizas.',
      ops: [{ op: 'choice', prompt: 'La curandera abre su morral.', options: [
        { label: 'Pagar 1 oro (+2 vidas)', cost: { gold: 1 }, ops: [{ op: 'heal', n: 2 }] }, { label: 'Marcharte', ops: [] }] }] },
    { id: 'ex_buhonero', name: 'Buhonero de Caminos', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede pagar 2 oro para robar 1 carta del mercado sin verla antes, o marcharse.', flavor: 'Su carreta cruje con secretos.',
      ops: [{ op: 'choice', prompt: 'El buhonero ofrece una caja sellada.', options: [
        { label: 'Comprar caja (2 oro)', cost: { gold: 2 }, ops: [{ op: 'draw', deck: 'shop', n: 1 }] }, { label: 'Marcharte', ops: [] }] }] },
    { id: 'ex_ermitano', name: 'Ermitaño Sabio', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede escucharlo: Prueba de Astucia, tira 2 dados. Si saca igual o menos que su Astucia, gana 1 Astucia; si saca más, no pasa nada. O marcharse.', flavor: 'Habla despacio, piensa más despacio.',
      ops: [{ op: 'choice', prompt: 'El ermitaño te invita a sentarte.', options: [
        { label: 'Escuchar sus enseñanzas', ops: [{ op: 'test', stat: 'craft', dice: 2, success: [G('craft', 1)], fail: [LOG('Te quedas dormido a media lección.')] }] },
        { label: 'Marcharte', ops: [] }] }] },
    { id: 'ex_duendecilla', name: 'Duendecilla del Humo', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre es afectado según su alineamiento: Bueno, gana 1 Destino; Neutral, gana 1 oro; Malvado, se convierte en Tritón 1 turno.', flavor: 'Se ríe de todos, pero no con todos.',
      ops: [{ op: 'if', cond: { align: 'bueno' }, then: [G('fate', 1)], else: [{ op: 'if', cond: { align: 'malvado' }, then: [{ op: 'triton', turns: 1 }], else: [G('gold', 1)] }] }] },
    { id: 'ex_herrero', name: 'Herrero Itinerante', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede pagar 2 oro para recibir un Hacha de Leñador (+1 en combates de Fuerza; sirve para construir balsas), o marcharse.', flavor: 'Su yunque viaja en un burro.',
      ops: [{ op: 'choice', prompt: 'El herrero golpea el hierro al rojo.', options: [
        { label: 'Encargar hacha (2 oro)', cost: { gold: 2 }, ops: [{ op: 'gainCard', deck: 'adventure', id: 'ob_hacha' }] }, { label: 'Marcharte', ops: [] }] }] },
    { id: 'ex_viuda', name: 'Viuda del Vigía', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre si es Bueno o Neutral, recibe una misión de Sello: vencer a 4 enemigos y volver a la Torre del Oráculo. Si es Malvado, no pasa nada.', flavor: 'Su esposo guardaba una pieza de la corona.',
      ops: [{ op: 'if', cond: { align: 'malvado' }, then: [LOG('Te mira con desconfianza y cierra la puerta.')], else: [{ op: 'quest', kills: 5 }] }] },
    { id: 'ex_vagabundo', name: 'Vagabundo Hambriento', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede dar 1 oro (si es Bueno gana 1 Destino; si no, cura 1 vida), robarle (se vuelve Malvado y gana 2 oro) o marcharse.', flavor: 'Sus ojos ven más de lo que aparenta.',
      ops: [{ op: 'choice', prompt: 'El vagabundo extiende la mano.', options: [
        { label: 'Darle 1 oro', cost: { gold: 1 }, ops: [{ op: 'if', cond: { align: 'bueno' }, then: [G('fate', 1)], else: [G('life', 1)] }] },
        { label: 'Robarle', ops: [{ op: 'setAlign', to: 'malvado' }, G('gold', 2)] },
        { label: 'Marcharte', ops: [] }] }] },
    { id: 'ex_gitana', name: 'Adivina de Cartas', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre tira 1 dado: 1–2, mal augurio (−1 Destino); 3–4, no pasa nada; 5–6, buen augurio (+1 Destino).', flavor: 'Las cartas nunca mienten, las manos sí.',
      ops: [{ op: 'roll', dice: 1, table: [R(1, 2, L('fate', 1)), R(3, 4, LOG('Las cartas se niegan a hablar.')), R(5, 6, G('fate', 1))] }] },
    { id: 'ex_peregrino', name: 'Peregrino Herido', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre si es Bueno o Neutral, ayuda al peregrino y gana 1 Destino y 1 oro. Si es Malvado, lo ignora y no gana nada.', flavor: 'Camina hacia un lugar que no nombra.',
      ops: [{ op: 'if', cond: { align: 'malvado' }, then: [LOG('Pasas de largo sin mirar atrás.')], else: [G('fate', 1), G('gold', 1)] }] },
    { id: 'ex_duelista', name: 'Duelista Cortés', cat: 'extraño', num: 3, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede aceptar un duelo: Combate de Fuerza 4 (1 dado + su Fuerza contra 1 dado + 4). Si gana, 2 oro; si pierde, −1 vida. O declinar.', flavor: 'Se inclina antes de atravesarte.',
      ops: [{ op: 'choice', prompt: 'El duelista desenvaina con elegancia.', options: [
        { label: 'Aceptar el duelo', ops: [{ op: 'fight', enemy: { name: 'Duelista Cortés', kind: 'batalla', value: 4, type: 'humano' }, win: [G('gold', 2)], lose: [L('life', 1)] }] },
        { label: 'Declinar', ops: [] }] }] },

    // ---------- OBJETOS (num 4) : 14 copias ----------
    { id: 'ob_espada_hierro', name: 'Espada de Hierro', cat: 'objeto', num: 4, count: 2, text: 'Objeto. Mientras lo tengas: +1 en combates de Fuerza.', flavor: 'Sencilla, honesta y bien equilibrada.', mods: { battle: 1 }, sellable: 2 },
    { id: 'ob_hacha', name: 'Hacha de Leñador', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Mientras lo tengas: +1 en combates de Fuerza. También sirve de hacha para construir una balsa y cruzar el Río de Niebla.', flavor: 'Hecha para árboles, útil con todo.', mods: { battle: 1, raftMaterial: true }, sellable: 2 },
    { id: 'ob_escudo_roble', name: 'Escudo de Roble Viejo', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Armadura: si pierdes un combate de Fuerza, tira 1 dado; con 5 o más no pierdes vida.', flavor: 'Tiene la marca de mil golpes.', mods: { armor: 5 }, sellable: 2 },
    { id: 'ob_cota', name: 'Cota de Eslabones Gris', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Armadura: si pierdes un combate de Fuerza, tira 1 dado; con 4 o más no pierdes vida.', flavor: 'Pesa, pero te recuerda quién eres.', mods: { armor: 4 }, sellable: 3 },
    { id: 'ob_mula', name: 'Mula Testaruda', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Mientras la tengas, puedes cargar 2 objetos más (el límite normal es 4).', flavor: 'Obedece si le conviene.', mods: { carry: 2 }, sellable: 2 },
    { id: 'ob_anillo', name: 'Anillo de Ceniza Viva', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Mientras lo tengas: +1 Fuerza.', flavor: 'Late como un pequeño corazón.', mods: { str: 1 }, sellable: 4 },
    { id: 'ob_amuleto_lucidez', name: 'Amuleto de Lucidez', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Mientras lo tengas: +1 Astucia.', flavor: 'Ves lo que otros prefieren ignorar.', mods: { craft: 1 }, sellable: 4 },
    { id: 'ob_capa_niebla', name: 'Capa de Niebla', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Solo Neutrales y Malvados. Mientras la tengas, puedes evadir criaturas en las Tierras Bajas y el Altiplano (pasas sin combatir).', flavor: 'Tejida con aliento de río.', mods: { evade: true }, allow: ['neutral', 'malvado'], sellable: 5 },
    { id: 'ob_botas', name: 'Botas del Viento Cantor', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Mientras las tengas, puedes sumar 1 a tu tirada de movimiento si quieres.', flavor: 'Zumban al caminar.', mods: { move: 1 }, sellable: 3 },
    { id: 'ob_baston', name: 'Bastón de Fresno Lunar', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Mientras lo tengas: +1 en combates de Astucia y puedes llevar 1 hechizo más.', flavor: 'Susurra cuando nadie escucha.', mods: { psychic: 1, spellCap: 1 }, sellable: 4 },
    { id: 'ob_pocion_savia', name: 'Poción de Savia', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Úsala en cualquier momento (se descarta): curas 2 vidas.', flavor: 'Sabe a corteza y esperanza.', use: { when: 'cualquiera', once: true, ops: [{ op: 'heal', n: 2 }] }, sellable: 2 },
    { id: 'ob_daga_veneno', name: 'Daga Envenenada', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Solo Malvados. Mientras la tengas: +2 en combates de Fuerza.', flavor: 'Brilla con verde enfermizo.', mods: { battle: 2 }, allow: ['malvado'], sellable: 3 },
    { id: 'ob_caliz', name: 'Cáliz del Primer Alba', cat: 'objeto', num: 4, count: 1, text: 'Objeto. Solo Buenos. Mientras lo tengas, tu máximo de vidas sube 1.', flavor: 'Siempre contiene un sorbo más.', mods: { lifeMax: 1 }, allow: ['bueno'], sellable: 5 },

    // ---------- SEGUIDORES (num 5) : 12 copias ----------
    { id: 'se_escudero', name: 'Escudero Leal', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Solo Buenos y Neutrales. Mientras lo tengas: +1 Fuerza.', flavor: 'Carga tu escudo y tus dudas.', mods: { str: 1 }, allow: ['bueno', 'neutral'], sellable: 2 },
    { id: 'se_aprendiz', name: 'Aprendiz de Sabio', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Mientras lo tengas: +1 Astucia.', flavor: 'Toma apuntes de todo, incluso del miedo.', mods: { craft: 1 }, sellable: 2 },
    { id: 'se_guia', name: 'Guía del Bosque', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Mientras lo tengas, puedes sumar 1 a tu tirada de movimiento si quieres.', flavor: 'Conoce un atajo para todo.', mods: { move: 1 } },
    { id: 'se_porteador', name: 'Porteador Silencioso', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Mientras lo tengas, puedes cargar 2 objetos más, como con una mula.', flavor: 'Nunca se queja. Nunca habla.', mods: { carry: 2 } },
    { id: 'se_sicario', name: 'Sicario Encapuchado', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Solo Malvados. Mientras lo tengas: +2 en combates de Fuerza.', flavor: 'Trabaja de noche y no deja preguntas.', mods: { battle: 2 }, allow: ['malvado'] },
    { id: 'se_juglar', name: 'Juglar Vagabundo', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Úsalo una vez en tu turno (se descarta): ganas 2 oro.', flavor: 'Su laúd tiene una cuerda de menos.', use: { when: 'turno', once: true, ops: [G('gold', 2)] } },
    { id: 'se_cuervo', name: 'Cuervo Vidente', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Úsalo una vez en tu turno (se descarta): te mueves a cualquier espacio de las Tierras Bajas.', flavor: 'Ya sabía a dónde ibas.', use: { when: 'turno', once: true, ops: [{ op: 'teleport', to: 'choose_outer' }] } },
    { id: 'se_mastin', name: 'Mastín Guardián', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Armadura: si pierdes un combate de Fuerza, tira 1 dado; con 5 o más no pierdes vida.', flavor: 'Muerde primero, ladra después.', mods: { armor: 5 } },
    { id: 'se_monje', name: 'Monje del Silencio', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Solo Buenos y Neutrales. Mientras lo tengas: +1 Astucia y puedes llevar 1 hechizo más.', flavor: 'Su voto es no decir nada útil.', mods: { craft: 1, spellCap: 1 }, allow: ['bueno', 'neutral'] },
    { id: 'se_cartografa', name: 'Vieja Cartógrafa del Cráter', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Úsala una vez en tu turno (se descarta): recibes una misión de Sello: vence a 3 enemigos y vuelve a la Torre del Oráculo.', flavor: 'Dibujó el volcán de memoria.', use: { when: 'turno', once: true, ops: [{ op: 'quest', kills: 3 }] } },
    { id: 'se_adepto', name: 'Adepto Caído', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Solo Malvados. Mientras lo tengas: +1 Astucia y +1 en combates de Astucia.', flavor: 'Perdió la fe y ganó apetito.', mods: { craft: 1, psychic: 1 }, allow: ['malvado'] },
    { id: 'se_mercenaria', name: 'Mercenaria de Hierro', cat: 'seguidor', num: 5, count: 1, text: 'Seguidor. Mientras la tengas: +1 Fuerza.', flavor: 'Cobra por adelantado, lucha sin quejarse.', mods: { str: 1 }, sellable: 3 },

    // ---------- LUGARES (num 6) : 8 copias ----------
    { id: 'lu_fuente', name: 'Fuente de Aguas Quietas', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre cura 1 vida (2 vidas si es Bueno).', flavor: 'Ni una sola onda en el agua.',
      ops: [{ op: 'if', cond: { align: 'bueno' }, then: [{ op: 'heal', n: 2 }], else: [{ op: 'heal', n: 1 }] }] },
    { id: 'lu_circulo', name: 'Círculo de Piedras Susurrantes', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre hace una Prueba de Astucia: tira 2 dados. Si saca igual o menos que su Astucia, gana 1 Astucia. Si saca más, pierde 1 vida.', flavor: 'Las piedras repiten tus secretos.',
      ops: [{ op: 'test', stat: 'craft', dice: 2, success: [G('craft', 1)], fail: [L('life', 1)] }] },
    { id: 'lu_torre_vigia', name: 'Torre Derruida de Vigía', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre tira 1 dado: 1–2, solo polvo (nada); 3–5, gana 1 oro; 6, gana 2 oro y 1 Destino.', flavor: 'Aún guarda un rincón sin saquear.',
      ops: [{ op: 'roll', dice: 1, table: [R(1, 2, LOG('Solo polvo y telarañas.')), R(3, 5, G('gold', 1)), R(6, 6, G('gold', 2), G('fate', 1))] }] },
    { id: 'lu_cripta', name: 'Cripta Olvidada', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede bajar y librar un Combate de Astucia 4 contra un espíritu (1 dado + su Astucia contra 1 dado + 4). Si gana, 2 oro (3 si es Malvado); si pierde, −1 vida. O irse.', flavor: 'La puerta se abre sola.',
      ops: [{ op: 'choice', prompt: 'Una escalera desciende a la oscuridad.', options: [
        { label: 'Bajar a la cripta', ops: [{ op: 'fight', enemy: { name: 'Guardián de la Cripta', kind: 'psiquico', value: 4, type: 'espiritu' },
          win: [G('gold', 2), { op: 'if', cond: { align: 'malvado' }, then: [G('gold', 1)] }], lose: [L('life', 1)] }] },
        { label: 'Dejarla en paz', ops: [] }] }] },
    { id: 'lu_altar', name: 'Altar de los Caídos', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre reza: si es Bueno, cura 2 vidas; si es Malvado, pierde 1 vida; si es Neutral, gana 1 Destino.', flavor: 'Mil nombres grabados, ninguno completo.',
      ops: [{ op: 'if', cond: { align: 'bueno' }, then: [{ op: 'heal', n: 2 }], else: [{ op: 'if', cond: { align: 'malvado' }, then: [L('life', 1)], else: [G('fate', 1)] }] }] },
    { id: 'lu_molino', name: 'Molino Abandonado', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede descansar: cura 2 vidas, pero pierde su próximo turno. O seguir su camino.', flavor: 'Las aspas giran sin viento.',
      ops: [{ op: 'choice', prompt: 'El molino ofrece un techo y silencio.', options: [
        { label: 'Descansar', ops: [{ op: 'heal', n: 2 }, { op: 'missTurn', n: 1 }] }, { label: 'Seguir', ops: [] }] }] },
    { id: 'lu_pozo', name: 'Pozo de los Deseos', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre puede lanzar 1 oro y tirar 1 dado: 1–2, pierde 1 vida; 3–4, no pasa nada; 5–6, gana 2 Destino. O marcharse.', flavor: 'Se oye el eco mucho después.',
      ops: [{ op: 'choice', prompt: 'El pozo parece escuchar.', options: [
        { label: 'Lanzar 1 oro', cost: { gold: 1 }, ops: [{ op: 'roll', dice: 1, table: [R(1, 2, L('life', 1)), R(3, 4, LOG('El pozo calla.')), R(5, 6, G('fate', 2))] }] },
        { label: 'Marcharte', ops: [] }] }] },
    { id: 'lu_arbol', name: 'Árbol Hueco', cat: 'lugar', num: 6, count: 1, stays: true, text: 'Se queda en este espacio. Quien lo encuentre con Astucia 4 o más, roba 1 hechizo oculto en el tronco. Con menos Astucia, no pasa nada.', flavor: 'Algo susurra desde adentro.',
      ops: [{ op: 'if', cond: { statGte: { craft: 4 } }, then: [{ op: 'draw', deck: 'spell', n: 1 }], else: [LOG('No entiendes sus murmullos.')] }] }
  ],

  spells: [
    { id: 'sp_dardo_brasa', name: 'Dardo de Brasa', count: 2, when: 'propio', target: 'otro', text: 'Cuándo: en tu turno. Objetivo: otro jugador. Efecto: pierde 1 vida.', ops: [L('life', 1)] },
    { id: 'sp_golpe_fatuo', name: 'Golpe Fatuo', count: 2, when: 'combate', target: 'yo', text: 'Cuándo: en combate. Objetivo: tú. Efecto: +2 Fuerza solo durante este combate.', ops: [G('str', 2)] },
    { id: 'sp_mente_clara', name: 'Mente Clara', count: 2, when: 'combate', target: 'yo', text: 'Cuándo: en combate. Objetivo: tú. Efecto: +2 Astucia solo durante este combate.', ops: [G('craft', 2)] },
    { id: 'sp_ligadura', name: 'Ligadura Sanadora', count: 2, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: curas 2 vidas (hasta tu valor inicial).', ops: [{ op: 'heal', n: 2 }] },
    { id: 'sp_velo_bruma', name: 'Velo de Bruma', count: 2, when: 'combate', target: 'enemigo', text: 'Cuándo: en combate. Objetivo: el enemigo. Efecto: lo evades y te mueves 1 espacio. No funciona en el Corazón Ardiente.', ops: [{ op: 'moveSteps', n: 1 }] },
    { id: 'sp_salto_umbral', name: 'Salto de Umbral', count: 2, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: te mueves a cualquier espacio de las Tierras Bajas.', ops: [{ op: 'teleport', to: 'choose_outer' }] },
    { id: 'sp_paso_altiplano', name: 'Paso del Altiplano', count: 1, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: te mueves a cualquier espacio del Altiplano.', ops: [{ op: 'teleport', to: 'choose_middle' }] },
    { id: 'sp_bolsa_dorada', name: 'Bolsa Dorada', count: 2, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: ganas 2 oro.', ops: [G('gold', 2)] },
    { id: 'sp_hilo_destino', name: 'Hilo de Destino', count: 2, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: repones 2 Destino (hasta tu valor inicial).', ops: [{ op: 'refillFate', n: 2 }] },
    { id: 'sp_anulacion', name: 'Anulación', count: 2, when: 'cualquiera', target: 'otro', text: 'Cuándo: en cualquier momento. Objetivo: otro jugador. Efecto: cancelas un hechizo que acaba de lanzar.', ops: [LOG('Anulación: el hechizo lanzado queda sin efecto.')] },
    { id: 'sp_marca_sombria', name: 'Marca Sombría', count: 1, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: te vuelves Malvado.', ops: [{ op: 'setAlign', to: 'malvado' }] },
    { id: 'sp_rezo_alba', name: 'Rezo del Alba', count: 1, when: 'propio', target: 'yo', text: 'Cuándo: en tu turno. Objetivo: tú. Efecto: te vuelves Bueno.', ops: [{ op: 'setAlign', to: 'bueno' }] },
    { id: 'sp_cadena_ceniza', name: 'Cadena de Ceniza', count: 2, when: 'propio', target: 'otro', text: 'Cuándo: en tu turno. Objetivo: otro jugador. Efecto: pierde su próximo turno.', ops: [{ op: 'missTurn', n: 1 }] },
    { id: 'sp_maleficio_charco', name: 'Maleficio del Charco', count: 1, when: 'propio', target: 'otro', text: 'Cuándo: en tu turno. Objetivo: otro jugador. Efecto: es Tritón 1 turno (Fuerza 1, Astucia 1, mueve 1, sin hechizos ni objetos).', ops: [{ op: 'triton', turns: 1 }] }
  ],

  shop: [
    { id: 'sh_espada_acero', name: 'Espada Larga de Acero', count: 2, price: 4, cat: 'objeto', text: 'Objeto. Mientras lo tengas: +2 en combates de Fuerza.', mods: { battle: 2 } },
    { id: 'sh_hacha_hierro', name: 'Hacha de Guerra Leñadora', count: 1, price: 3, cat: 'objeto', text: 'Objeto. Mientras lo tengas: +1 en combates de Fuerza. También sirve de hacha para construir una balsa.', mods: { battle: 1, raftMaterial: true } },
    { id: 'sh_escudo_ceniza', name: 'Escudo de Ceniza Templado', count: 2, price: 3, cat: 'objeto', text: 'Objeto. Armadura: si pierdes un combate de Fuerza, tira 1 dado; con 5 o más no pierdes vida.', mods: { armor: 5 } },
    { id: 'sh_cota_malla', name: 'Cota de Malla Fina', count: 1, price: 5, cat: 'objeto', text: 'Objeto. Armadura: si pierdes un combate de Fuerza, tira 1 dado; con 3 o más no pierdes vida.', mods: { armor: 3 } },
    { id: 'sh_mula', name: 'Mula de Carga', count: 2, price: 4, cat: 'objeto', text: 'Objeto. Mientras la tengas, puedes cargar 2 objetos más (el límite normal es 4).', mods: { carry: 2 } },
    { id: 'sh_linterna', name: 'Linterna del Vigía Ciego', count: 1, price: 3, cat: 'objeto', text: 'Objeto. Mientras la tengas: +1 Astucia.', mods: { craft: 1 } },
    { id: 'sh_brujula', name: 'Brújula de Marea', count: 1, price: 2, cat: 'objeto', text: 'Objeto. Mientras la tengas, puedes sumar 1 a tu tirada de movimiento si quieres.', mods: { move: 1 } },
    { id: 'sh_pocion_vida', name: 'Poción de Vida', count: 2, price: 2, cat: 'objeto', text: 'Objeto. Úsala en cualquier momento (se descarta): curas 2 vidas.', use: { when: 'cualquiera', once: true, ops: [{ op: 'heal', n: 2 }] } },
    { id: 'sh_pocion_destino', name: 'Poción de Destino', count: 1, price: 3, cat: 'objeto', text: 'Objeto. Úsala en cualquier momento (se descarta): repones 2 Destino (hasta tu valor inicial).', use: { when: 'cualquiera', once: true, ops: [{ op: 'refillFate', n: 2 }] } },
    { id: 'sh_pocion_vigor', name: 'Poción de Vigor', count: 1, price: 3, cat: 'objeto', text: 'Objeto. Úsala en combate (se descarta): +2 Fuerza solo durante ese combate.', use: { when: 'combate', once: true, ops: [G('str', 2)] } },
    { id: 'sh_escudero', name: 'Escudero de Alquiler', count: 1, price: 4, cat: 'seguidor', text: 'Seguidor. Solo Buenos y Neutrales. Mientras lo tengas: +1 Fuerza.', mods: { str: 1 }, allow: ['bueno', 'neutral'] },
    { id: 'sh_guardia', name: 'Guardia Mercenario', count: 1, price: 5, cat: 'seguidor', text: 'Seguidor. Mientras lo tengas: +2 en combates de Fuerza.', mods: { battle: 2 } },
    { id: 'sh_amuleto_brasa', name: 'Amuleto de Brasa Viva', count: 1, price: 5, cat: 'objeto', text: 'Objeto. Mientras lo tengas, tu máximo de vidas sube 1.', mods: { lifeMax: 1 } },
    { id: 'sh_fragmento', name: 'Fragmento Ceniciento', count: 1, price: 15, cat: 'objeto', text: 'Objeto carísimo. Úsalo en tu turno (se descarta): ganas un Sello. Solo se puede tener 1 Sello.', use: { when: 'turno', once: true, ops: [{ op: 'if', cond: { hasCard: 'sello' }, then: [{ op: 'log', text: 'Ya portas un Sello: el fragmento se deshace en ceniza.' }], else: [{ op: 'gainSello' }] }] } }
  ],

  sellos: [
    { id: 'sello_rey_callado', name: 'Sello del Rey Callado', text: 'Fragmento de la corona del último rey. Con un Sello puedes entrar al Cañón de Brasas y llegar al Trono. Solo puedes tener 1.' },
    { id: 'sello_brasa_primera', name: 'Sello de la Brasa Primera', text: 'Guarda el primer fuego del volcán. Con un Sello puedes entrar al Cañón de Brasas y llegar al Trono. Solo puedes tener 1.' },
    { id: 'sello_cuervo_ciego', name: 'Sello del Cuervo Ciego', text: 'Dicen que ve el camino sin ojos. Con un Sello puedes entrar al Cañón de Brasas y llegar al Trono. Solo puedes tener 1.' },
    { id: 'sello_ultima_luz', name: 'Sello de la Última Luz', text: 'Brilla cuando el Wyrm Anciano se agita. Con un Sello puedes entrar al Cañón de Brasas y llegar al Trono. Solo puedes tener 1.' }
  ],

  tables: {}
};

})();
window.DATA = DATA;
