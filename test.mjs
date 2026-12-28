import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import { createJourney, cycleSeconds, routes } from './src/journey.js';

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
const segments = routes.flatMap(r => r.profiles.map(p => p.src));
assert.equal(routes.length,4);
assert.equal(new Set(segments).size,20);
for(const route of routes) {
  assert.equal(route.profiles.length,5);
  assert.equal(route.profiles.reduce((duration,p)=>duration+p.duration,0),cycleSeconds);
  assert.ok(route.profiles.every(p => p.name && p.speed > 0 && p.edge > .5 && p.edge < .8));
}
assert.equal(segments[0], 'seoul');
assert.match(html,/rel="preload" href="assets\/previews.webp"/);
// Preview strip rows correspond to the stops in the unshuffled route list.
assert.deepEqual(segments,[
  'seoul','fields','hills','river','sunset',
  'yongsan','gongju','jeongeup','naju','mokpo',
  'gangneung','pyeongchang','hoengseong','yangpyeong','namsan',
  'yeosu','suncheon','seomjin','jeonju','ichon'
]);
assert.match(html, /id="lineBtn"[^>]*aria-controls="lineMenu"/);
assert.ok(ids.includes('lineMenu'));
assert.match(html, /id="seek"[^>]*value="0"/);
const paths = new Set(['assets/train.mp3', 'assets/trees.webp', 'assets/square.webp']);
for (const scene of segments) paths.add('assets/' + scene + '.webp');
for (const [,path] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (path.startsWith('#')) assert.ok(ids.includes(path.slice(1)), path);
  else paths.add(path.split('?')[0]);
}
for (const [,path] of css.matchAll(/url\(([^)]+)\)/g)) paths.add(path.split('?')[0]);
for (const path of paths) {
  assert.doesNotMatch(path, /^(?:\/|\.\.|\w+:)/);
  assert.ok(statSync('docs/' + path).size > 0, path);
}
console.log('Matched source and bundle,', segments.length, 'scenes and', paths.size, 'local dependencies.');

// With no frames delivered, one read after a hidden interval must still show
// the same position, speed and foreground distance as uninterrupted rendering.
let now = 0;
const ride = createJourney(() => now, () => .99);
const foreground = createJourney(() => now, () => .99);
assert.equal(ride.read().profile.name,'서울 한강');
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
assert.equal(ride.read().route,routes[3]);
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
assert.equal(ride.read().route,routes[0]);
assert.equal(createJourney(() => now).read().time, 0);
console.log('Journey clock passed hidden intervals, pause, seek, segment boundaries and repeated trains.');

// Every permutation of four trains should be reachable, with each station of
// departure shown at zero and with no repeats until the playlist wraps.
const playlists=new Set();
for(let a=0;a<4;a++)for(let b=0;b<3;b++)for(let c=0;c<2;c++){
  const choices=[a/4,b/3,c/2];
  const trip=createJourney(()=>now,()=>choices.shift());
  const first=trip.read().route;
  const playlist=[];
  trip.setRunning(true);
  for(let i=0;i<routes.length;i++){
    const {route,nextRoute,time,profile}=trip.read();
    playlist.push(route.name);
    assert.equal(time,0);
    assert.equal(profile,route.profiles[0]);
    assert.notEqual(nextRoute,route);
    now+=cycleSeconds*1000-1;
    assert.equal(trip.read().profile,route.profiles[4]);
    now++;
    assert.equal(trip.read().route,nextRoute);
    assert.equal(trip.read().entered,true);
  }
  assert.equal(trip.read().route,first);
  assert.equal(new Set(playlist).size,4);
  playlists.add(playlist.join(','));
  trip.setRunning(false);
  for(const route of routes){
    trip.selectRoute(route);
    now+=1000000;
    const paused=trip.read();
    assert.equal(paused.route,route);
    assert.equal(paused.entered,false);
    assert.equal(paused.time,0);
    assert.equal(paused.distance,0);
    trip.seek(4,.5);
    assert.equal(trip.read().profile,route.profiles[4]);
    trip.setRunning(true);
    now+=15500;
    assert.equal(trip.read().route,paused.nextRoute);
    trip.selectRoute(route);
    now+=(4*123+1)*cycleSeconds*1000+6000;
    assert.equal(trip.read().route,paused.nextRoute);
    assert.equal(trip.read().time,6);
    trip.setRunning(false);
  }
}
assert.equal(playlists.size,24);
console.log('All 24 route orders passed manual selection, automatic departures and long background intervals.');
