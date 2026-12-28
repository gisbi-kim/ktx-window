import {schedule} from './journey.js';

// Scenic detour past the pond, without inventing a passenger stop there.
// The opposite direction is a virtual tour starting at the same cafeteria.
export const campus=[
 ['카이마루','N11','kaimaru',19],
 ['스포츠컴플렉스','N3','sports',23,'스포츠센터'],
 ['창의학습관','E11','creative',20],
 ['의과학연구센터','E7','medicine',22,'의과학센터'],
 ['KAIST 클리닉','E21','clinic',17],
 ['나노종합기술원','E19','nano',22,'나노기술원'],
 ['정문','E1','gate',17],
 ['오리연못','','ducks',15],
 ['신소재공학동','W1-1','materials',21,'신소재공학동'],
 ['국가슈퍼컴퓨팅센터','KISTI','kisti',24,'KISTI'],
 ['희망·다솜관','W4','dorms',18],
 ['외국인교수아파트','W11','faculty',19,'교수아파트']
].map(([name,code,src,speed,short])=>({name,code,src,speed,short,duration:24}));
export const loops=[
 {name:'KAIST 교내순환',label:'정방향',direction:1,profiles:campus},
 {name:'KAIST 교내순환',label:'역방향 체험',direction:-1,profiles:[campus[0],...campus.slice(1).reverse()]}
];

function shuttleMotion({profile,route,idx},start,elapsed){
 // Integrate a four-second linear braking ramp, four seconds at rest,
 // then the symmetric departure. No incremental approximation on resume.
 const stop=!!profile.code;
 const approach=Math.min(elapsed,24-elapsed);
 const braking=stop?Math.max(0,approach-6):0;
 const factor=1-Math.min(1,braking/4);
 const near=braking>=4?8:approach-braking*braking/8;
 const span=stop?16:24;
 const rolling=elapsed<12?near:span-near;
 const distance=rolling*profile.speed/3.6;
 const sign=route.direction;
 const travel=sign*distance;
 const sceneryPos=sign===1?rolling/span:1-rolling/span;
 const stopped=stop&&elapsed>=10&&elapsed<14;
 const next=route.profiles[(idx+1)%route.profiles.length];
 return {speed:factor*profile.speed,travel,distance,sceneryPos,stopped,elapsed,next};
}

export function createShuttle(now=()=>performance.now(),reverse=false){
 let route=loops[Number(reverse)];
 const player=()=>schedule(now,[route],route.profiles.map(p=>p.duration),shuttleMotion);
 let current=player(),running=false;
 return {
   selectRoute(selected){
     if(!loops.includes(selected))throw new RangeError('Unknown shuttle');
     route=selected;
     current=player();
     current.setRunning(running);
   },
   read:()=>current.read(),
   setRunning(value){running=value;current.setRunning(value)},
   seek:(index,fraction)=>current.seek(index,fraction)
 };
}
