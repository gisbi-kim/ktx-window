import * as T from 'three';
import {RideScene} from './scenery.js';
import {Outside} from './outside.js';
import {LightRide} from './light.js';

const profiles=[
 {name:'서울 한강',src:'seoul',edge:.598,water:true,speed:112,duration:27},
 {name:'아산 들녘',src:'fields',edge:.627,water:false,speed:286,duration:38},
 {name:'소백산 자락',src:'hills',edge:.647,water:false,speed:263,duration:34},
 {name:'낙동강',src:'river',edge:.575,water:true,speed:295,duration:32},
 {name:'부산 앞바다',src:'sunset',edge:.608,water:true,speed:128,duration:31}
];
const $=id=>document.getElementById(id);
const app=$('app'), screen=$('screen'), camera=$('cameraMenu'), route=$('routeMenu'), seek=$('seek');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing=!reduce, immersive=false, muted=true, seekActive=false, autoSwitch=false, lock=false;
let renderer, basic, scene, exterior;
const asset=(name)=>globalThis.embeddedRideFiles?.[name]||'assets/'+name;
const imgs={}, audio=new Audio(asset('train.mp3'));
audio.preload='auto';audio.loop=true;audio.volume=0;
let targetX=0,targetY=0,dirty=true,zoom=1;
const s={view:0,idx:0,profile:profiles[0],pos:0,speed:profiles[0].speed,distance:0,panX:0,panY:0,time:0,w:0,h:0,dim:0};
const icon=(id,node,label)=>{const b=$(id);b.querySelector('use').setAttribute('href','#'+node); b.setAttribute('aria-label',label);b.dataset.hint=label};
const check='<svg class="check"><use href="#check"/></svg>';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let messageTimer;
function say(label){
 const m=$('message');m.textContent=label;m.style.opacity=1;clearTimeout(messageTimer);
 messageTimer=setTimeout(()=>m.style.opacity=0,1800);
}
function close(){route.hidden=camera.hidden=true;$('cameraBtn').setAttribute('aria-expanded','false');$('place').setAttribute('aria-expanded','false')}
function toggle(menu,button){
 const wasClosed=menu.hidden;close();menu.hidden=!wasClosed;button.setAttribute('aria-expanded',String(wasClosed));
 if(wasClosed)menu.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
function clean(value){
 close();immersive=value;app.classList.toggle('clear',immersive);
 $('ui').inert=immersive;
}
function reflect(){
 const i=s.idx,p=s.profile;
 $('name').textContent=p.name;
 $('place').setAttribute('aria-label',p.name+' · 풍경 선택');
 route.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 camera.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===s.view)));
 icon('play',playing?'pause':'triangle',playing?'일시 정지':'재생');
 icon('sound',muted?'mute':'volume',muted?'소리 켜기':'소리 끄기');
 $('sound').setAttribute('aria-pressed',String(!muted));
 screen.setAttribute('aria-label',p.name+' · '+camera.querySelector('[aria-pressed=true]').textContent+' 시점. 드래그하여 둘러보기, 탭하여 조작부 숨기기');
 dirty=true;
}
function progress(){
 const value=1000*(s.idx+s.pos);
 if(!seekActive)seek.value=Math.floor(value);
 seek.parentElement.style.setProperty('--at',value/50+'%');
 seek.setAttribute('aria-valuetext',s.profile.name+' '+Math.floor(s.pos*100)+'%');
 $('velocity').textContent=Math.round(s.speed);
}
function locate(i,pos=0){
 s.idx=(i+5)%5; s.pos=pos;s.profile=profiles[s.idx];
 s.distance=s.profile.speed/3.6*s.profile.duration*s.pos;
 s.speed=s.profile.speed;
 s.dim=0;autoSwitch=false;reflect();progress();
}
function fade(fn){
 if(lock)return;
 close();
 if(reduce){fn();return}
 lock=true;$('transition').style.opacity='1';
 setTimeout(()=>{fn();dirty=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{$('transition').style.opacity='0';lock=false}))},186);
}
function jump(i){
 if(i===s.idx){close();return}
 fade(()=>locate(i,.012));
}
function view(i){
 if(i===s.view){close();return}
 if(i===2&&!renderer){say('열차 외부 시점에는 WebGL이 필요합니다');close();return}
 fade(()=>{
   if(i===2&&!exterior)exterior=new Outside(renderer,imgs);
   s.view=i; s.panX=targetX=0;s.panY=targetY=0;zoom=1;
   if(i===2)s.dim=0;
   reflect();
 });
}
const rideVolume=()=>s.view===2?.62:.79+.165*s.dim;
let audioRequest=0;
function syncAudio(){
 const request=++audioRequest;
 // User controls take effect even if the next animation frame never runs.
 if(muted||!playing){
   audio.pause();
 }else{
   audio.volume=rideVolume();
   audio.play().catch(()=>{
     if(request!==audioRequest)return;
     muted=true;
     say('소리를 재생할 수 없습니다');
     reflect();
   });
 }
 reflect();
}
function togglePlay(){
 playing=!playing;
 syncAudio();
}
function sound(){
 muted=!muted;
 if(!muted)playing=true;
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
 profiles.forEach((p,i)=>{
   let b=document.createElement('button');
   b.innerHTML='<img alt="">'+p.name+check;
   b.firstChild.src=asset(p.src+'.webp');
   b.onclick=()=>jump(i);route.append(b);
 });
 camera.querySelectorAll('button').forEach((b,i)=>{b.innerHTML+=check;b.onclick=()=>view(i)});
 $('cameraBtn').onclick=()=>toggle(camera,$('cameraBtn'));
 $('place').onclick=()=>toggle(route,$('place'));
 $('play').onclick=togglePlay;
 $('sound').onclick=sound;
 $('full').onclick=full;
 $('previous').onclick=()=>jump(s.idx-1);
 $('nextBtn').onclick=()=>jump(s.idx+1);
 document.addEventListener('fullscreenchange',resizedFull);
 document.addEventListener('webkitfullscreenchange',resizedFull);
 document.addEventListener('pointerdown',e=>{
   if(!e.target.closest('.menu, #place, #cameraBtn,#screen'))close()
 });
 seek.oninput=()=>{let t=Number(seek.value)/1000;locate(Math.floor(t),t%1)};
 seek.onpointerdown=()=>seekActive=true;
 window.addEventListener('pointerup',()=>seekActive=false);
 window.addEventListener('pointercancel',()=>seekActive=false);
 seek.onpointermove=e=>{
   const rect=seek.getBoundingClientRect(),x=clamp(e.clientX-rect.left,0,rect.width-1);
   $('seekLabel').textContent=profiles[Math.floor(5*x/rect.width)].name;
   $('seekLabel').style.left=clamp(x,43,rect.width-43)+'px';
 };
 let drag=null;
 screen.addEventListener('pointerdown',e=>{
   if(!route.hidden||!camera.hidden){close();return}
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
   if(e.target===seek&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
   if(e.code==='Space'&&e.target.closest('button')&&e.target.matches(':focus-visible'))return;
   const key=e.key.toLowerCase();
   if(key==='escape'){clean(false);targetX=targetY=0;dirty=true}
   else if(key===' '){e.preventDefault();togglePlay()}
   else if(key==='arrowright')jump(s.idx+1);
   else if(key==='arrowleft')jump(s.idx-1);
   else if(key==='m')sound();
   else if(key==='f')full();
   else if(key==='h')clean(!immersive);
   else if(key==='c')view((s.view+1)%3);
 });
 window.addEventListener('resize',resize);
 // Reset the visual clock only. The media element keeps looping in hidden tabs.
 document.addEventListener('visibilitychange',()=>{last=0});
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
 const run=playing&&!seekActive&&!lock;
 if(!muted&&playing){
   const vol=rideVolume();
   if(Math.abs(vol-audio.volume)>.001)audio.volume+= (vol-audio.volume)*Math.min(1,dt*12);
 }
 if(!run&&!dirty&&Math.abs(s.panX-targetX)+Math.abs(s.panY-targetY)<.00001)return;
 if(run){
  if(renderer&&delta>.040&&delta<.14&&quality>.64){
     if(++low>25){quality*=.82;resize();low=0}
  }else low=Math.max(0,low-1);
  s.time+=dt;
  s.speed=s.profile.speed+Math.sin(s.time*.33)*2.6+Math.sin(s.time*.74)*1.05;
  s.distance+=dt*s.speed/3.6;
  s.pos+=dt/s.profile.duration;
  const canTunnel=s.view!==2&&renderer&&!reduce;
  if(s.pos>=1&&!lock){
    if(canTunnel&&s.idx!==4){locate(s.idx+1);autoSwitch=true}
    else {s.pos=.9999;fade(()=>locate(s.idx+1))}
  }
  const remaining=(1-s.pos)*s.profile.duration, elapsed=s.pos*s.profile.duration;
  if(elapsed>1.13)autoSwitch=false;
  const shade=Math.max((s.idx!==4?1:0)*clamp((1.02-remaining)*4,0,1),autoSwitch?clamp((1.12-elapsed)*3,0,1):0);
  s.dim=canTunnel?shade*shade*(3-2*shade):0;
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
async function start(){
 const files=['cabin','portrait','square','trees',...profiles.map(p=>p.src)];
 await Promise.all(files.map(async k=>{
    let img=imgs[k]=new Image();img.src=asset(k+'.webp');await img.decode()
 }));
 const canvas=document.createElement('canvas');
 if(canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})){
   try{
     renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
     renderer.autoClear=false;
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
     scene=new RideScene(imgs);
     screen.append(canvas);
   }catch(err){console.warn(err);fallback()}
 }else fallback();
 bind();resize();reflect();progress();
 animate(performance.now());
 $('start').style.opacity='0';setTimeout(()=>$('start').remove(),500);
}
start().catch(err=>{console.error(err);$('start').innerHTML='<p>풍경을 불러오지 못했습니다.</p><button onclick="location.reload()">다시 시도</button>'});
