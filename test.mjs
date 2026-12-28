import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

const text = file => readFileSync(file, 'utf8');
const html = text('docs/index.html');
const css = text('docs/style.css');
const source = text('src/ride.js');
const pkg = JSON.parse(text('package.json'));
const result = await build({
  entryPoints: ['src/ride.js'], bundle: true, platform: 'browser', minify: true,
  target: 'es2021', legalComments: 'none', write: false, outfile: 'docs/ride.js'
});
assert.ok(readFileSync('docs/ride.js').equals(Buffer.from(result.outputFiles[0].contents)),
  'Run npm run build to refresh the browser bundle');
assert.equal(pkg.dependencies.three, JSON.parse(text('node_modules/three/package.json')).version);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(ids.length, new Set(ids).size, 'DOM IDs must be unique');
const segments = [...source.matchAll(/src:'(\w+)',edge:/g)].map(m => m[1]);
assert.equal(new Set(segments).size, 5);
assert.equal(segments[0], 'seoul');
assert.match(html, /id="name">서울 한강</);
assert.match(html, /id="seek"[^>]*value="0"/);
assert.ok(html.includes('rel="preload" href="assets/seoul.webp"'));
const paths = new Set(['assets/train.mp3', 'assets/trees.webp', 'assets/square.webp']);
for (const scene of segments) paths.add('assets/' + scene + '.webp');
for (const [,path] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (path.startsWith('#')) assert.ok(ids.includes(path.slice(1)), path);
  else paths.add(path.split('?')[0]);
}
for (const [,path] of css.matchAll(/url\(([^)]+)\)/g)) paths.add(path);
for (const path of paths) {
  assert.doesNotMatch(path, /^(?:\/|\.\.|\w+:)/);
  assert.ok(statSync('docs/' + path).size > 0, path);
}
console.log('Matched source and bundle, five scenes and', paths.size, 'local dependencies.');
