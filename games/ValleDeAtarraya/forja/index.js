/* Motor Forja — cargador Node.
   const Forja = require('motor')           // núcleo + sistemas (lógica pura)
   Los mismos archivos se concatenan en el navegador (build/build.js). Cada archivo es un IIFE que se registra en globalThis.Forja. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ORDER = ['core/state.js', 'core/host.js', 'core/flow.js', 'core/log.js', 'core/dsl.js', 'core/test.js',
  'systems/stats.js', 'systems/dice.js', 'systems/combat.js', 'systems/cards.js', 'systems/board.js',
  'systems/territory.js', 'systems/economy.js', 'systems/auction.js', 'systems/factions.js', 'systems/tiles.js'];
function files(root) { root = root || __dirname; return ORDER.map(f => path.join(root, f)).filter(f => fs.existsSync(f)); }
function load(root) {
  if (globalThis.Forja && globalThis.Forja.__loaded) return globalThis.Forja;
  globalThis.Forja = globalThis.Forja || {}; globalThis.window = globalThis.window || globalThis;
  files(root).forEach(f => vm.runInThisContext(fs.readFileSync(f, 'utf8'), { filename: f }));
  globalThis.Forja.__loaded = true; return globalThis.Forja;
}
module.exports = load(); module.exports.ORDER = ORDER; module.exports.files = files; module.exports.load = load;
