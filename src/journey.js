export const profiles=[
 {name:'서울 한강',src:'seoul',edge:.598,water:true,speed:112,duration:27},
 {name:'아산 들녘',src:'fields',edge:.627,water:false,speed:286,duration:38},
 {name:'소백산 자락',src:'hills',edge:.647,water:false,speed:263,duration:34},
 {name:'낙동강',src:'river',edge:.575,water:true,speed:295,duration:32},
 {name:'부산 앞바다',src:'sunset',edge:.608,water:true,speed:128,duration:31}
];

const starts=[0];
for(const profile of profiles)starts.push(starts[starts.length-1]+profile.duration);
export const cycleSeconds=starts[profiles.length];

// Keep a playback anchor, independent of both animation frames and the audio loop.
export function createJourney(now=()=>performance.now()){
 let offsetMs=0, startedAt=null, lastSeek=0;
 function position(at){
   return offsetMs+(startedAt===null?0:Math.max(0,at-startedAt));
 }
 function setRunning(run){
   if(run===(startedAt!==null))return;
   const at=now();
   offsetMs=position(at);
   startedAt=run?at:null;
 }
 function seek(index,fraction=0){
   const i=(index+profiles.length)%profiles.length;
   lastSeek=starts[i]+profiles[i].duration*fraction;
   offsetMs=lastSeek*1000;
   if(startedAt!==null)startedAt=now();
 }
 function read(){
   const ms=position(now());
   const time=(ms%(cycleSeconds*1000))/1000;
   const idx=profiles.findIndex((_,i)=>time<starts[i+1]);
   const profile=profiles[idx],start=starts[idx],elapsed=time-start;
   const speed=profile.speed+2.6*Math.sin(.33*time)+1.05*Math.sin(.74*time);
   // Integrate both speed variations so skipped frames give exactly the same scenery.
   const distance=(elapsed*profile.speed+
     2.6/.33*(Math.cos(.33*start)-Math.cos(.33*time))+
     1.05/.74*(Math.cos(.74*start)-Math.cos(.74*time)))/3.6;
   const entered=ms>=cycleSeconds*1000||start>lastSeek;
   return {idx,profile,pos:elapsed/profile.duration,time,speed,distance,entered};
 }
 return {read,seek,setRunning};
}
