import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import {campus,loops,createShuttle} from './src/shuttle.js';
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
assert.equal(new Set(segments).size,80);
for(const route of routes) {
  assert.equal(route.profiles.length,10);
  assert.equal(route.profiles.reduce((duration,p)=>duration+p.duration,0),cycleSeconds);
  assert.ok(route.profiles.every(p => p.name && p.speed > 0 && p.edge > .5 && p.edge < .8));
}
assert.equal(segments[0], 'seoul');
assert.match(html,/id="switchRide" href="\?ride=kaist"/);
assert.match(html,/id="sound"[^>]*aria-pressed="true"/);
// Each preview is shared between outbound and inbound trains.
assert.deepEqual(segments,[
  'seoul','gwanak','pyeongtaek','fields','okcheon','hills','gimcheon','river','haeundae','sunset',
  'yongsan','anyang','oseong','gongju','nonsan','jeongeup','jangseong','naju','muan','mokpo',
  'gangneung','daegwallyeong','pyeongchang','bongpyeong','hoengseong','seowonju','yongmun','yangpyeong','guri','namsan',
  'yeosu','yulchon','suncheon','seomjin','gokseong','namwon','jeonju','iksan','cheonanriver','ichon',
  'cheongnyangni','yangsu','jijeong','wonju','jecheon','danyang','jungnyeong','yeongju','pungsan','andong',
  'banpo','cheonan','osong','yeongdong','gyeongsan','miryang','samnangjin','changwon','haman','jinju',
  'pangyo','gyeonggi','gonjiam','icheon','gamgok','eumseong','dalcheon','chungju','suanbo','mungyeong',
  'pohang','hyeongsan','gyeongju','geoncheon','daegu','chilgok','daejeon','chonanwinter','gwangmyeong','seoulwinter'
]);
assert.match(html, /id="lineBtn"[^>]*aria-controls="lineMenu"/);
assert.ok(ids.includes('lineMenu'));
assert.match(html, /id="seek"[^>]*value="0"/);
const paths=new Set(['assets/train.mp3','assets/shuttle.mp3','assets/doors.mp3']);
const images=[...segments,...campus.map(p=>p.src),'trees','square','cabin','portrait','previews',
  'previews2','previews3','previews4','campus','buswide','bussquare','busphone','zelkova','blossoms'];
assert.equal(new Set(images).size,images.length);
for(const image of images){
  assert.ok(text('docs/ride.js').includes(image),image);
  paths.add('assets/'+image+'.webp');
}
for (const [,path] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (path==='?ride=kaist') continue;
  if (path.startsWith('#')) assert.ok(ids.includes(path.slice(1)), path);
  else paths.add(path.split('?')[0]);
}
for (const [,path] of css.matchAll(/url\(([^)]+)\)/g)) paths.add(path.split('?')[0]);
for (const path of paths) {
  assert.doesNotMatch(path, /^(?:\/|\.\.|\w+:)/);
  assert.ok(statSync('docs/' + path).size > 0, path);
}
console.log('Matched source and bundle,', segments.length+campus.length, 'scenes and', paths.size, 'local dependencies.');

// With no frames delivered, one read after a hidden interval must still show
// the same position, speed and foreground distance as uninterrupted rendering.
let now = 0;
const ride = createJourney(() => now, () => .99);
const foreground = createJourney(() => now, () => .99);
assert.equal(ride.read().profile.name,'서울 한강');
ride.setRunning(true);
foreground.setRunning(true);
assert.equal(cycleSeconds, 324);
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
// Advance into a return service after crossing all eight outbound runs.
now += (11*cycleSeconds+7-136)*1000;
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
  assert.deepEqual(forward.profiles,panoramas.slice(i/2*10,i/2*10+10));
  for(let k=0;k<10;k++){
    const {duration:out,...a}=forward.profiles[k];
    const {duration:back,...b}=reverse.profiles[9-k];
    assert.deepEqual(a,b);
  }
  for(const route of [forward,reverse]){
    ride.selectRoute(route);
    assert.equal(ride.read().sceneryPos,route.direction===1?0:1);
    for(let k=0;k<10;k++){
      ride.seek(k,0);
      assert.equal(ride.read().profile,route.profiles[k]);
      now+=route.profiles[k].duration*1000-1;
      assert.equal(ride.read().profile,route.profiles[k]);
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
    assert.equal(trip.read().profile,route.profiles.at(-1));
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
    trip.seek(9,.5);
    assert.equal(trip.read().profile,route.profiles.at(-1));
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

assert.deepEqual(campus.map(p=>p.code),['N11','N3','E11','E7','E21','E19','E1','','W1-1','KISTI','W4','W11']);
assert.equal(campus.find(p=>!p.code).name,'오리연못');
assert.deepEqual(loops[1].profiles,[campus[0],...campus.slice(1).reverse()]);
assert.equal(campus.reduce((n,p)=>n+p.duration,0),288);
for(const loop of loops){
  let clock=0;
  const bus=createShuttle(()=>clock,loop.direction<0);
  assert.equal(bus.read().route,loop);
  assert.equal(bus.read().profile.name,'카이마루');
  bus.setRunning(true);
  for(let i=0;i<12;i++){
    const p=loop.profiles[i];
    bus.seek(i);
    const start=bus.read();
    assert.equal(start.speed,p.speed);
    assert.equal(start.profile,p);
    assert.equal(start.next,loop.profiles[(i+1)%12]);
    clock+=8000;
    const approach=bus.read();
    assert.equal(approach.speed,p.code?p.speed/2:p.speed);
    clock+=2000;
    const arrival=bus.read();
    assert.equal(arrival.stopped,!!p.code);
    assert.equal(arrival.speed,p.code?0:p.speed);
    clock+=3500;
    const rest=bus.read();
    if(p.code){
      assert.equal(rest.travel,arrival.travel);
      assert.equal(rest.sceneryPos,.5);
    }else assert.notEqual(rest.travel,arrival.travel);
    clock+=2500;
    const departure=bus.read();
    assert.equal(departure.stopped,false);
    assert.equal(departure.speed,approach.speed);
    assert.equal(Math.sign(departure.travel-approach.travel),loop.direction);
    assert.equal(Math.sign(departure.sceneryPos-approach.sceneryPos),loop.direction);
    clock+=8000;
    assert.equal(bus.read().profile,start.next);
  }
  assert.equal(bus.read().time,0);
  bus.seek(-1,.75);
  bus.setRunning(false);
  const paused=bus.read();
  clock+=600000;assert.deepEqual(bus.read(),paused);
  bus.setRunning(true);
  clock+=288000*99+6000;
  assert.equal(bus.read().profile,campus[0]);
  assert.equal(bus.read().time,0);
  bus.selectRoute(loops.find(other=>other!==loop));
  clock+=24000;
  assert.equal(bus.read().idx,1);
  assert.equal(bus.read().route.direction,-loop.direction);
}
console.log('Shuttle passed both loops, eleven stops, pond pass, dwell, braking, restart, direction and background timing.');
