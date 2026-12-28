import * as T from 'three';
import {RideScene} from './scenery.js';
import {Outside} from './outside.js';
import {LightRide} from './light.js';

import {createJourney,routes as trains,panoramas as railScenes} from './journey.js';
import {createShuttle,loops,campus} from './shuttle.js';
import {ShuttleScene} from './shuttle-scene.js';
const params=new URLSearchParams(location.search);
const shuttleOnly=!!globalThis.embeddedRideFiles&&!globalThis.embeddedRideFiles['train.mp3'];
const bus=shuttleOnly||params.get('ride')!=='ktx';
const journey=bus?createShuttle(undefined,params.get('dir')==='reverse'):createJourney();
const routes=bus?loops:trains,panoramas=bus?campus:railScenes;
const $=id=>document.getElementById(id);
const app=$('app'), screen=$('screen'), camera=$('cameraMenu'), places=$('routeMenu'), seek=$('seek');
const lines=$('lineMenu'),menus=[[lines,$('lineBtn')],[places,$('place')],[camera,$('cameraBtn')]];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing=!reduce, immersive=false, muted=false, waitingForInput=false, seekActive=false, transition=null;
let renderer, basic, scene, exterior;
const asset=name=>globalThis.embeddedRideFiles?.[name]||
 'assets/'+name+(name.startsWith('previews')?'?v=ten':'');
const imgs={},thumbnails={},previews={},recent=new Map();
const audio=new Audio(asset(bus?'shuttle.mp3':'train.mp3'));
const doors=bus?new Audio(asset('doors.mp3')):null;
audio.preload='auto';audio.loop=true;audio.volume=0;
let targetX=0,targetY=0,dirty=true,zoom=1;
const s={...journey.read(),view:0,panX:0,panY:0,w:0,h:0,dim:0};
const icon=(id,node,label)=>{const b=$(id);b.querySelector('use').setAttribute('href','#'+node); b.setAttribute('aria-label',label);b.dataset.hint=label};
const check='<svg class="check"><use href="#check"/></svg>';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let messageTimer,approaching=false;
function say(label){
 const m=$('message');m.textContent=label;m.style.opacity=1;clearTimeout(messageTimer);
 messageTimer=setTimeout(()=>m.style.opacity=0,1800);
}
function close(){
 for(const [menu,button] of menus){
   if(menu.contains(document.activeElement))button.focus({preventScroll:true});
   menu.hidden=true;
   button.setAttribute('aria-expanded','false');
 }
}
function toggle(menu,button){
 const wasClosed=menu.hidden;close();menu.hidden=!wasClosed;button.setAttribute('aria-expanded',String(wasClosed));
 if(wasClosed){
   const selected=menu.querySelector('[aria-pressed=true]');
   selected?.scrollIntoView({block:'nearest'});
   if(button.matches(':focus-visible'))selected?.focus({preventScroll:true});
 }
}
function clean(value){
 close();immersive=value;app.classList.toggle('clear',immersive);
 $('ui').inert=immersive;
}
const endpoints=r=>bus?r.label:r.from+' → '+r.to;
function reflectRoute(){
 const {route,nextRoute}=s;
 $('origin').textContent=bus?(route.direction===1?'교내순환':'역순환'):route.from;
 $('destination').textContent=bus?'':route.to;
 if(bus)$('loopIcon').classList.toggle('reverse',route.direction<0);
 $('lineBtn').setAttribute('aria-label',route.name+' · '+endpoints(route)+' · 노선 선택');
 lines.querySelectorAll('button').forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(routes[i]===route));
   if(bus)return;
   b.querySelector('.upNext').hidden=routes[i]!==nextRoute;
   if(routes[i]===nextRoute)b.setAttribute('aria-description','다음 열차');
   else b.removeAttribute('aria-description');
 });
 places.querySelectorAll('button').forEach((b,i)=>{
   const p=route.profiles[i];
   b.querySelector('img').src=thumbnails[p.src];
   b.querySelector('.placeName').textContent=p.name;
   if(bus)b.querySelector('small').textContent=String(i+1).padStart(2,'0')+'  ·  '+(p.code||'경유');
 });
}
function reflect(){
 const i=s.idx,p=s.profile;
 $('name').textContent=p.name;
 $('compactName').textContent=p.short||p.name;
 $('place').setAttribute('aria-label',p.name+' · 풍경 선택');
 places.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 const nextLabel=!bus&&i===s.route.profiles.length-1?'다음 열차':'다음 풍경';
 $('nextBtn').setAttribute('aria-label',nextLabel);$('nextBtn').dataset.hint=nextLabel;
 camera.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===s.view)));
 icon('play',playing?'pause':'triangle',playing?'일시 정지':'재생');
 const soundOn=!muted&&!waitingForInput;
 icon('sound',soundOn?'volume':'mute',soundOn?'소리 끄기':'소리 켜기');
 $('sound').setAttribute('aria-pressed',String(soundOn));
 screen.setAttribute('aria-label',s.route.name+' · '+p.name+' · '+camera.querySelector('[aria-pressed=true]').textContent+' 시점. 드래그하여 둘러보기, 탭하여 조작부 숨기기');
 dirty=true;
}
function progress(){
 const value=1000*(s.idx+s.pos);
 if(!seekActive)seek.value=Math.floor(value);
 seek.parentElement.style.setProperty('--at',value/(10*s.route.profiles.length)+'%');
 seek.setAttribute('aria-valuetext',s.profile.name+' '+Math.floor(s.pos*100)+'%');
 $('velocity').textContent=Math.round(s.speed);
}
function sampleJourney(){
 const previous=s.profile,previousRoute=s.route,wasStopped=s.stopped,oldTime=s.elapsed;
 Object.assign(s,journey.read());
 const elapsed=s.pos*s.profile.duration,remaining=s.profile.duration-elapsed;
 if(bus){
   const halted=s.stopped;
   if(wasStopped!==halted||previous!==s.profile){
     $('station').hidden=!halted;
     $('station').querySelector('strong').textContent=s.profile.name;
   }
   if(previous!==s.profile||s.elapsed<oldTime||seekActive)doors.pause();
   // A real-time crossing only. Seeking or restoring a tab never replays missed sounds.
   if(halted&&oldTime<11.5&&s.elapsed>=11.5&&s.elapsed-oldTime<.6&&
       !muted&&!waitingForInput&&playing&&!seekActive&&!document.hidden){
     doors.volume=.55;
     doors.currentTime=0;
     doors.play().catch(()=>{});
   }
 }
 const tunnel=s.view!==2&&renderer&&!reduce;
 const enterTunnel=tunnel&&s.idx>0;
 const exitTunnel=tunnel&&s.idx<s.route.profiles.length-1;
 const shade=Math.max(exitTunnel?clamp((1.02-remaining)*4,0,1):0,
                      s.entered&&enterTunnel?clamp((1.12-elapsed)*3,0,1):0);
 s.dim=shade*shade*(3-2*shade);
 // Sample fades at the destination time instead of replaying missed transitions.
 const fadeSeconds=Math.min(exitTunnel?Infinity:remaining,
                            s.entered&&!enterTunnel?elapsed:Infinity);
 const opacity=!bus&&!reduce&&fadeSeconds<.186?String(fadeSeconds/.186):'';
 if(screen.style.opacity!==opacity)screen.style.opacity=opacity;
 if(previousRoute!==s.route){
   reflectRoute();
   if(!immersive)say(s.route.name+' · '+endpoints(s.route));
 }
 const arriving=!bus&&s.idx===s.route.profiles.length-1&&remaining<5;
 if(arriving&&!approaching&&playing&&!seekActive&&!immersive)say('다음 열차 · '+endpoints(s.nextRoute));
 approaching=arriving;
 if(previous!==s.profile||previousRoute!==s.route){
   prepareScenery();
   reflect();
 }
}
function fade(fn){
 close();
 if(reduce){fn();return}
 transition={until:performance.now()+186,apply:fn};
 $('transition').style.opacity='1';
}
function jump(i){
 if(transition||i===s.idx){close();return}
 if(!bus&&i===s.route.profiles.length){board(s.nextRoute);return}
 journey.seek(i,.012);
 fade(()=>{dirty=true});
}
function board(route){
 if(transition){close();return}
 journey.selectRoute(route);
 fade(()=>{dirty=true});
}
function view(i){
 if(transition||i===s.view){close();return}
 if(i===2&&!renderer){say('열차 외부 시점에는 WebGL이 필요합니다');close();return}
 fade(()=>{
   if(i===2&&!exterior)exterior=new Outside(renderer,imgs);
   s.view=i; s.panX=targetX=0;s.panY=targetY=0;zoom=1;
   if(i===2)s.dim=0;
   reflect();
 });
}
const rideVolume=()=>bus?.34+.52*(s.speed/s.profile.speed):s.view===2?.62:.79+.165*s.dim;
let audioRequest=0;
const promptSound='화면을 누르면 주행음이 켜집니다';
function syncAudio(){
 const request=++audioRequest;
 if(waitingForInput&&$('message').textContent===promptSound)$('message').style.opacity='0';
 // A manual mute or pause wins over any outstanding play() promise.
 if(muted||!playing){
   audio.pause();
   doors?.pause();
 }else{
   waitingForInput=false;
   audio.volume=rideVolume();
   audio.play().catch(err=>{
     if(request!==audioRequest)return;
     if(err.name==='NotAllowedError'){
       // Keep sound enabled. Browsers may require a gesture on the first visit.
       waitingForInput=true;
       say(promptSound);
     }else{
       muted=true;
       say('소리를 재생할 수 없습니다');
     }
     reflect();
   });
 }
 reflect();
}
function unlockAudio(event){
 if(!waitingForInput||muted||!playing||event.target.closest?.('#switchRide'))return;
 // Leave the speaker, pause button and their shortcuts to their own handlers.
 if(event.target.closest?.('#sound, #play')||event.metaKey||event.altKey||event.ctrlKey)return;
 if(event.type==='keydown'&&(event.key.toLowerCase()==='m'||event.key===' '))return;
 syncAudio();
}
function togglePlay(){
 playing=!playing;
 journey.setRunning(playing&&!seekActive);
 syncAudio();
}
function sound(){
 muted=!muted&&!waitingForInput;
 if(!muted)playing=true;
 journey.setRunning(playing&&!seekActive);
 syncAudio();
}
async function full(){
 try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else if(app.requestFullscreen||app.webkitRequestFullscreen)await (app.requestFullscreen||app.webkitRequestFullscreen).call(app);
   else clean(true);
 }catch{clean(true)}
}
function resizedFull(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
 icon('full',active?'contract':'expand',active?'전체 화면 종료':'전체 화면');
 resize();
}
function bind(){
 if(bus){
   $('lineMenu').querySelector('h2').textContent='OLEV · 순환 방향';
   $('lineMenu').setAttribute('aria-label','교내 순환 방향 선택');
   $('routeMenu').querySelector('h2').textContent='교내 정류장과 풍경';
   $('cameraMenu').querySelector('[data-view="2"]').remove();
 }
 routes.forEach(r=>{
   const b=document.createElement('button');
   b.setAttribute('aria-label',r.name+' · '+endpoints(r));
   b.innerHTML='<img alt=""><span class="trip"><small>'+r.name+'</small>'+endpoints(r)+'</span><span class="upNext">다음 열차</span>'+check;
   if(bus){
     b.querySelector('.upNext').remove();
     b.querySelector('small').textContent='카이마루 출발';
   }
   b.firstChild.src=thumbnails[r.profiles[bus&&r.direction<0?1:0].src];
   b.onclick=()=>board(r);lines.append(b);
 });
 const count=s.route.profiles.length;
 seek.max=count*1000-1;
 s.route.profiles.forEach((p,i)=>{
   if(i){
     const tick=document.createElement('i');
     tick.style.left=(100*i/count)+'%';
     $('track').insertBefore(tick,$('knob'));
   }
   const b=document.createElement('button');
   b.innerHTML='<img alt=""><div><small aria-hidden="true">'+String(i+1).padStart(2,'0')+'</small><span class="placeName"></span></div>'+check;
   b.onclick=()=>jump(i);places.append(b);
 });
 reflectRoute();
 camera.querySelectorAll('button').forEach((b,i)=>{b.innerHTML+=check;b.onclick=()=>view(i)});
 for(const [menu,button] of menus)button.onclick=()=>toggle(menu,button);
 $('play').onclick=togglePlay;
 $('sound').onclick=sound;
 for(const type of ['pointerup','click','keydown'])document.addEventListener(type,unlockAudio,true);
 $('full').onclick=full;
 $('previous').onclick=()=>jump(s.idx-1);
 $('nextBtn').onclick=()=>jump(s.idx+1);
 document.addEventListener('fullscreenchange',resizedFull);
 document.addEventListener('webkitfullscreenchange',resizedFull);
 document.addEventListener('pointerdown',e=>{
   if(!e.target.closest('.menu, [aria-controls], #screen'))close()
 });
 seek.oninput=()=>{
   const t=Number(seek.value)/1000;
   journey.seek(Math.floor(t),t%1);
   sampleJourney();progress();dirty=true;
 };
 seek.onpointerdown=()=>{seekActive=true;journey.setRunning(false)};
 function finishSeek(){
   if(!seekActive)return;
   seekActive=false;journey.setRunning(playing);dirty=true;
 }
 window.addEventListener('pointerup',finishSeek);
 window.addEventListener('pointercancel',finishSeek);
 seek.onpointermove=e=>{
   const rect=seek.getBoundingClientRect(),x=clamp(e.clientX-rect.left,0,rect.width-1);
   const profiles=s.route.profiles;
   $('seekLabel').textContent=profiles[Math.floor(profiles.length*x/rect.width)].name;
   $('seekLabel').style.left=clamp(x,43,rect.width-43)+'px';
 };
 let drag=null;
 screen.addEventListener('pointerdown',e=>{
   if(menus.some(([menu])=>!menu.hidden)){close();return}
   if(!e.isPrimary||e.button!==0)return;
   screen.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,l:targetX,t:targetY,moved:false};
 });
 screen.addEventListener('pointermove',e=>{
   if(!drag||!e.isPrimary)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<5)return;
   const scale=s.view===2?.85:s.view===1?.38:.155;
   targetX=clamp(drag.l-dx/s.w*scale*2,-scale,scale);
   targetY=clamp(drag.t-dy/s.h*scale,-scale*.39,scale*.39);
   drag.moved=true;dirty=true;
 });
 screen.addEventListener('pointerup',e=>{
   if(!drag||!e.isPrimary)return;
   if(!drag.moved)clean(!immersive);
   drag=null;
 });
 screen.addEventListener('pointercancel',()=>drag=null);
 screen.addEventListener('wheel',e=>{if(s.view!==2)return;zoom=clamp(zoom+e.deltaY*.00065,.75,1.32);dirty=true},{passive:true});
 document.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey)return;
   const menu=e.target.closest('.menu');
   if((menu===lines||menu===places)&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
     e.preventDefault();
     const items=[...menu.querySelectorAll('button')],i=items.indexOf(e.target);
     const step={ArrowDown:2,ArrowUp:-2,ArrowLeft:-1,ArrowRight:1}[e.key];
     const target=menu===lines&&Math.abs(step)===1?i-i%2+(step===1?1:0):(i+step+items.length)%items.length;
     items[target].focus();
     return;
   }
   if(menu&&['ArrowDown','ArrowUp'].includes(e.key)){
     e.preventDefault();
     const items=[...menu.querySelectorAll('button:not([hidden])')];
     const step=e.key==='ArrowDown'?1:-1;
     items[(items.indexOf(e.target)+step+items.length)%items.length].focus();
     return;
   }
   if(e.target===seek&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
   if(e.code==='Space'&&e.target.closest('button')&&e.target.matches(':focus-visible'))return;
   const key=e.key.toLowerCase();
   if(key==='escape'){clean(false);targetX=targetY=0;dirty=true}
   else if(key===' '){e.preventDefault();togglePlay()}
   else if(key==='arrowright')jump(s.idx+1);
   else if(key==='arrowleft')jump(s.idx-1);
   else if(key==='m')sound();
   else if(key==='r'){
     if(immersive)clean(false);
     toggle(lines,$('lineBtn'));
     if(!lines.hidden)lines.querySelector('[aria-pressed=true]').focus();
   }
   else if(key==='f')full();
   else if(key==='h')clean(!immersive);
   else if(key==='c')view((s.view+1)%(renderer?3:2));
 });
 window.addEventListener('resize',resize);
 // The clock keeps running during a hidden tab, even with no frames or timers.
 document.addEventListener('visibilitychange',()=>{
   finishSeek();
   last=0;dirty=true;
   if(!document.hidden){sampleJourney();progress()}
 });
}
let last=0,quality=1,low=0,updates=0;
function resize(){
 s.w=screen.clientWidth;s.h=screen.clientHeight;
 if(renderer){
   const pixels=s.w*s.h;
   renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(2540000/pixels),1.85)*quality);
   renderer.setSize(s.w,s.h,false);
 }else basic?.resize(s);
 dirty=true;
}
function animate(t){
 requestAnimationFrame(animate);
 if(document.hidden)return;
 const delta=last?(t-last)*.001:0;
 const dt=Math.min(.094,delta);last=t;
 if(transition){
   if(performance.now()<transition.until)return;
   transition.apply();transition=null;
   $('transition').style.opacity='0';
 }
 const run=playing&&!seekActive;
 if(run||dirty)sampleJourney();
 if(!muted&&!waitingForInput&&playing){
   const vol=rideVolume();
   if(Math.abs(vol-audio.volume)>.001)audio.volume+= (vol-audio.volume)*Math.min(1,dt*12);
 }
 if(!run&&!dirty&&Math.abs(s.panX-targetX)+Math.abs(s.panY-targetY)<.00001)return;
 if(run){
  if(renderer&&delta>.040&&delta<.14&&quality>.64){
     if(++low>25){quality*=.82;resize();low=0}
  }else low=Math.max(0,low-1);
 }
 const f=1-Math.exp(-dt*12);
 s.panX+=(targetX-s.panX)*f;s.panY+=(targetY-s.panY)*f;
 if(dirty||t-updates>100){progress();updates=t}
 if(renderer){
   scene.draw(renderer,s);
   if(s.view===2)exterior.draw(s,zoom);
 }else basic.draw(s);
 dirty=false;
}
function fallback(){
 renderer=null;screen.replaceChildren();basic=new LightRide(imgs,screen);
 s.view=0;
 camera.querySelector('[data-view="2"]').hidden=true;
 resize();reflect();
}
async function loadImage(key,priority='high'){
 const img=new Image();
 img.fetchPriority=priority;
 img.src=asset(key+'.webp');
 await img.decode();
 return img;
}
async function loadPreviews(key,offset){
 // Keep each strip under 4096 pixels high. Rows follow the order in journey.js.
 const sheet=await loadImage(key);
 const w=sheet.width,h=w/3;
 panoramas.slice(offset,offset+sheet.height/h).forEach(({src},i)=>{
   const tile=document.createElement('canvas');
   tile.width=w;tile.height=h;
   tile.getContext('2d').drawImage(sheet,0,h*i,w,h,0,0,w,h);
   thumbnails[src]=tile.toDataURL('image/jpeg',.8);
   previews[src]=tile;
   imgs[src]??=tile;
 });
}
async function improve(src,priority){
 // Cap full-size images, including on long unattended journeys and rapid seeks.
 const token=recent.get(src);
 if(token){
   recent.delete(src);
   recent.set(src,token);
   return;
 }
 const request={};
 recent.set(src,request);
 if(recent.size>4){
   const oldest=recent.keys().next().value;
   recent.delete(oldest);
   imgs[oldest]=previews[oldest];
 }
 try{
   const image=await loadImage(src,priority);
   if(recent.get(src)!==request)return;
   imgs[src]=image;
   if(s.profile.src===src)dirty=true;
 }catch{
   // Retain a moving preview even if the full-size image is unavailable.
   if(recent.get(src)===request)recent.delete(src);
 }
}
function prepareScenery(){
 improve(s.profile.src,'high');
 const next=s.route.profiles[s.idx+1]??s.nextRoute.profiles[0];
 improve(next.src,'low');
}
async function start(){
 // Full panoramas load on demand. The preview strips are ready for instant jumps.
 improve(s.profile.src,'high');
 const shared=bus?['buswide','busphone','bussquare','zelkova','blossoms']:['cabin','portrait','square','trees'];
 const sheets=bus?['campus']:['previews','previews2','previews3','previews4'];
 await Promise.all([
   ...sheets.map((key,i)=>loadPreviews(key,i*20)),
   ...shared.map(async k=>{imgs[k]=await loadImage(k)})
 ]);
 prepareScenery();
 const canvas=document.createElement('canvas');
 if(bus){
   basic=new ShuttleScene(imgs,screen);
 }else if(canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})){
   try{
     renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
     renderer.autoClear=false;
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
     scene=new RideScene(imgs);
     screen.append(canvas);
   }catch(err){console.warn(err);fallback()}
 }else fallback();
 bind();resize();progress();journey.setRunning(playing);syncAudio();
 animate(performance.now());
 $('start').style.opacity='0';setTimeout(()=>$('start').remove(),500);
}
if(bus){
 document.title='KAIST 교내 순환버스 · OLEV 창가 여행';
 app.classList.add('shuttle');
 screen.setAttribute('aria-label','KAIST 교내 순환버스에서 바라보는 가상 풍경');
 app.querySelector('.logo').style.display='none';
 $('campusLogo').hidden=false;
 $('arrowIcon').style.display='none';
 $('loopIcon').removeAttribute('hidden');
 $('destination').hidden=true;
 const link=$('switchRide');
 link.hidden=shuttleOnly;
 link.href='?ride=ktx';
 link.setAttribute('aria-label','KTX 열차 타기');
 link.querySelector('span').textContent='KTX';
 link.querySelector('use').setAttribute('href','#train');
 $('start').querySelector('span').textContent='KAIST';
}else{
 document.title='KTX 창가 여행 · 8개 노선, 80곳의 풍경';
 $('start').querySelector('span').textContent='KTX';
}
start().catch(err=>{console.error(err);$('start').innerHTML='<p>풍경을 불러오지 못했습니다.</p><button onclick="location.reload()">다시 시도</button>'});
