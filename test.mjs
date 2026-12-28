import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import { createJourney, cycleSeconds, profiles } from './src/journey.js';

const text = file => readFileSync(file, 'utf8');
const html = text('docs/index.html');
const css = text('docs/style.css');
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
const segments = profiles.map(p => p.src);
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

// With no frames delivered, one read after a hidden interval must still show
// the same position, speed and foreground distance as uninterrupted rendering.
let now = 0;
const ride = createJourney(() => now);
const foreground = createJourney(() => now);
ride.setRunning(true);
foreground.setRunning(true);
assert.equal(cycleSeconds, 162);
for (now = 0; now < 36000; now += 16) foreground.read();
assert.equal(ride.read().idx, 1);
assert.equal(ride.read().pos, 9 / 38);
assert.deepEqual(ride.read(), foreground.read());
ride.setRunning(false);
const paused = ride.read();
now += 100000;
assert.deepEqual(ride.read(), paused);
ride.setRunning(true);
now += 100000;
assert.equal(ride.read().idx, 4);
assert.equal(ride.read().pos, 5 / 31);
now += 1653000;
assert.equal(ride.read().idx, 0);
assert.equal(ride.read().pos, 7 / 27);
ride.seek(1, .5);
assert.equal(ride.read().entered, false);
now += 19000;
assert.equal(ride.read().idx, 2);
assert.equal(ride.read().pos, 0);
assert.equal(ride.read().entered, true);
ride.setRunning(false);
ride.seek(-1, .5);
now += 10000;
assert.equal(ride.read().pos, .5);
ride.setRunning(true);
now += 15500;
assert.equal(ride.read().time, 0);
assert.equal(createJourney(() => now).read().time, 0);
console.log('Journey clock passed hidden intervals, pause, seek, segment boundaries and repeated laps.');
