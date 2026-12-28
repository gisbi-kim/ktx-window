import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import { createJourney, cycleSeconds, routes, panoramas } from './src/journey.js';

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
const segments = panoramas.map(p => p.src);
const lineCount=routes.length/2;
assert.equal(lineCount,8);
assert.equal(new Set(routes.map(r=>r.from+'-'+r.to)).size,routes.length);
assert.equal(new Set(segments).size,40);
for(const route of routes) {
  assert.equal(route.profiles.length,5);
  assert.equal(route.profiles.reduce((duration,p)=>duration+p.duration,0),cycleSeconds);
  assert.ok(route.profiles.every(p => p.name && p.speed > 0 && p.edge > .5 && p.edge < .8));
}
assert.equal(segments[0], 'seoul');
assert.match(html,/rel="preload" href="assets\/previews.webp"/);
assert.match(html,/rel="preload" href="assets\/previews2.webp"/);
// Each preview is shared between outbound and inbound trains.
assert.deepEqual(segments,[
  'seoul','fields','hills','river','sunset',
  'yongsan','gongju','jeongeup','naju','mokpo',
  'gangneung','pyeongchang','hoengseong','yangpyeong','namsan',
  'yeosu','suncheon','seomjin','jeonju','ichon',
  'cheongnyangni','wonju','danyang','yeongju','andong',
  'banpo','cheonan','miryang','changwon','jinju',
  'pangyo','icheon','eumseong','chungju','mungyeong',
  'pohang','gyeongju','daegu','daejeon','seoulwinter'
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
assert.equal(ride.read().route,routes[7]);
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
assert.equal(ride.read().route,routes[9]);
assert.equal(ride.read().profile.name,'안동 월영교');
assert.equal(createJourney(() => now).read().time, 0);
console.log('Journey clock passed hidden intervals, pause, seek, segment boundaries and repeated trains.');

for(let i=0;i<routes.length;i+=2){
  const forward=routes[i],reverse=routes[i+1];
  assert.equal(forward.from,reverse.to);
  assert.equal(forward.to,reverse.from);
  assert.equal(forward.name,reverse.name);
  assert.equal(forward.direction,1);
  assert.equal(reverse.direction,-1);
  assert.deepEqual(forward.profiles,panoramas.slice(i/2*5,i/2*5+5));
  for(let k=0;k<5;k++){
    const {duration:out,...a}=forward.profiles[k];
    const {duration:back,...b}=reverse.profiles[4-k];
    assert.deepEqual(a,b);
  }
  for(const route of [forward,reverse]){
    ride.selectRoute(route);
    assert.equal(ride.read().sceneryPos,route.direction===1?0:1);
    for(let k=0;k<5;k++){
      ride.seek(k,.25);
      const before=ride.read();
      now+=1000;
      const after=ride.read();
      assert.ok(after.pos>before.pos && after.distance>before.distance && after.speed>0);
      assert.equal(Math.sign(after.travel-before.travel),route.direction);
      assert.equal(Math.sign(after.sceneryPos-before.sceneryPos),route.direction);
      assert.equal(after.profile,route.profiles[k]);
    }
  }
}
console.log('Verified both directions and opposite scenery motion for all',segments.length,'places.');

// Exercise every first line with all 256 possible direction choices.
// Move the requested line to index zero, then shuffle the remaining slots.
const playlists=new Set();
const departures=new Set();
for(let start=0;start<lineCount;start++){
 for(let mask=0;mask<2**lineCount;mask++){
  const choices=[];
  for(let i=lineCount-1;i>0;i--){
    const j=i===start?0:i>start?i:1+(mask+i*3)%i;
    choices.push((j+.5)/(i+1));
  }
  for(let k=0;k<lineCount;k++)choices.push((mask & (1<<k)) ? .25 : .75);
  const trip=createJourney(()=>now,()=>choices.shift());
  const first=trip.read().route;
  assert.equal(first.name,routes[2*start].name);
  assert.equal(choices.length,0);
  departures.add(first);
  const playlist=[];
  trip.setRunning(true);
  for(let i=0;i<routes.length;i++){
    const {route,nextRoute,time,profile}=trip.read();
    playlist.push(route);
    assert.equal(time,0);
    assert.equal(profile,route.profiles[0]);
    assert.notEqual(nextRoute.name,route.name);
    now+=cycleSeconds*1000-1;
    assert.equal(trip.read().profile,route.profiles[4]);
    now++;
    assert.equal(trip.read().route,nextRoute);
    assert.equal(trip.read().entered,true);
  }
  assert.equal(trip.read().route,first);
  assert.equal(new Set(playlist).size,routes.length);
  for(let i=0;i<playlist.length;i++){
    const lines=Array.from({length:lineCount},(_,n)=>playlist[(i+n)%routes.length].name);
    assert.equal(new Set(lines).size,lineCount);
    const back=playlist[(i+lineCount)%routes.length];
    assert.equal(playlist[i].name,back.name);
    assert.equal(playlist[i].from,back.to);
    assert.equal(playlist[i].to,back.from);
  }
  playlists.add(playlist.map(r=>r.from+'-'+r.to).join(','));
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
    now+=(routes.length*123+1)*cycleSeconds*1000+6000;
    assert.equal(trip.read().route,paused.nextRoute);
    assert.equal(trip.read().time,6);
    trip.setRunning(false);
  }
 }
}
assert.equal(departures.size,routes.length);
assert.equal(playlists.size,lineCount*2**lineCount);
console.log(playlists.size,'sampled orders passed manual selection, automatic departures and long background intervals.');
