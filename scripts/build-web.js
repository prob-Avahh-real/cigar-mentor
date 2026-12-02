/* 茄塾 build-web.js — 静态产物拷贝：www/ = index.html + js/ + manifest + sw。
 * Capacitor webDir 指向 www/；无打包器，零运行时依赖。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'js'), { recursive: true });

const files = ['index.html', 'manifest.json', 'sw.js', 'icon-192.png', 'icon-512.png',
  'js/data.js', 'js/mentor.js', 'js/engine.js', 'js/ui.js', 'js/main.js'];

for (const rel of files) {
  const from = path.join(root, rel);
  const to = path.join(out, rel);
  if (!fs.existsSync(from)) {
    console.error('✗ build-web: 源缺失 ' + rel);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

for (const rel of files) {
  const p = path.join(out, rel);
  if (!fs.existsSync(p) || fs.statSync(p).size === 0) {
    console.error('✗ build-web: 缺少或空文件 ' + rel);
    process.exit(1);
  }
}
console.log('✓ build-web: www/ 就绪 (' + files.length + ' files)');
