// Corre todas las pruebas a la vez, cada parte con su propio servidor
const { spawn } = require('child_process'), path = require('path');
const jobs = [['bots.js', '1,2,3'], ['bots.js', '4'], ['bots.js', '5'], ['bots.js', '6'], ['bots.js', '7.30,8'], ['bots.js', '7.60'], ['bots.js', '7.90'], ['bots.js', '9'], ['bots.js', '10'], ['bots.js', '11'], ['bots.js', '12']];
let left = jobs.length, bad = 0;
const port0 = 6100 + (process.pid % 300) * 10; // dos corridas a la vez no chocan
jobs.forEach(([file, part], i) => {
  let out = '';
  const c = spawn(process.execPath, [path.join(__dirname, file)], { env: { ...process.env, FF_PART: part, FF_TEST_PORT: String(port0 + i) } });
  c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
  c.on('close', code => {
    if (code) bad++;
    console.log((code ? 'FALLA ' : 'ok    ') + file + ' ' + part + (code ? '\n' + out : ' · ' + out.trim().split('\n').pop()));
    if (!--left) { console.log(bad ? bad + ' partes con fallas' : 'TODO OK'); process.exit(bad ? 1 : 0); }
  });
});
