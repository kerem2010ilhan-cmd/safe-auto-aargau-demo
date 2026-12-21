/* Loads the logic files (no DOM) into one scope for Node tests. */
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(expose) {
  const files = ['util', 'px', 'fighterart', 'data-fighters', 'data-world', 'data-items', 'state', 'combat'];
  const src = files.map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8').replace("'use strict';", '')).join('\n');
  const mem = {}; const localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const ctx = vm.createContext({ console, Math, Date, JSON, localStorage, setTimeout: () => 1, clearTimeout() {}, btoa, atob, escape, unescape, document: {}, mem });
  return vm.runInContext(src + `;({${expose},get S(){return S},set S(v){S=v}})`, ctx);
};
