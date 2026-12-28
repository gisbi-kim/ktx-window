// All services share ten equal-width stops on the scrubber. Each stop's
// duration in seconds is independent of the local speed of the scenery.
const durations=[27,38,34,32,31,30,36,33,32,31];
export const cycleSeconds=durations.reduce((total,d)=>total+d,0);

function line(name,from,to,stops){
 // Timing belongs to each slot in the trip. Scenery and speed belong to the place.
 const timed=places=>places.map((p,i)=>({...p,duration:durations[i]}));
 return [
   {name,from,to,direction:1,profiles:timed(stops)},
   {name,from:to,to:from,direction:-1,profiles:timed(stops.slice().reverse())}
 ];
}
const pairs=[
 line('경부선','서울','부산',[
   {name:'서울 한강',src:'seoul',edge:.598,water:true,speed:112,span:.385},
   {name:'관악산',src:'gwanak',edge:.714,speed:142,water:true},
   {name:'평택 모내기',src:'pyeongtaek',edge:.653,speed:273},
   {name:'아산 들녘',src:'fields',edge:.627,speed:286,span:.588},
   {name:'옥천 금강',src:'okcheon',edge:.688,speed:279,water:true},
   {name:'소백산 자락',src:'hills',edge:.647,speed:263},
   {name:'김천 포도밭',src:'gimcheon',edge:.665,speed:291},
   {name:'낙동강',src:'river',edge:.575,water:true,speed:295,span:.49},
   {name:'해운대',src:'haeundae',edge:.614,speed:142,water:true,dusk:true},
   {name:'부산 앞바다',src:'sunset',edge:.608,water:true,speed:128,dusk:true}
 ]),
 line('호남선','용산','목포',[
   {name:'여의도 한강',src:'yongsan',edge:.598,water:true,speed:108,span:.40},
   {name:'안양천 벚꽃길',src:'anyang',edge:.721,speed:128,water:true},
   {name:'오송 유채꽃',src:'oseong',edge:.671,speed:292},
   {name:'공주 금강',src:'gongju',edge:.72,water:true,speed:278},
   {name:'논산 들녘',src:'nonsan',edge:.663,speed:269},
   {name:'정읍 내장산',src:'jeongeup',edge:.655,speed:296,autumn:true},
   {name:'장성호',src:'jangseong',edge:.614,speed:185,water:true,autumn:true},
   {name:'나주 평야',src:'naju',edge:.663,speed:232},
   {name:'무안 갯벌',src:'muan',edge:.659,speed:168,water:true,dusk:true},
   {name:'목포대교',src:'mokpo',edge:.612,water:true,speed:118,dusk:true}
 ]),
 line('강릉선','강릉','서울',[
   {name:'강릉 바다',src:'gangneung',edge:.57,water:true,speed:122,span:.41},
   {name:'대관령 풍차',src:'daegwallyeong',edge:.711,speed:188},
   {name:'평창 고원',src:'pyeongchang',edge:.69,speed:237},
   {name:'봉평 메밀밭',src:'bongpyeong',edge:.68,speed:228},
   {name:'횡성 산자락',src:'hoengseong',edge:.676,speed:243},
   {name:'서원주 섬강',src:'seowonju',edge:.697,speed:219,water:true},
   {name:'용문산',src:'yongmun',edge:.704,speed:204,autumn:true},
   {name:'양평 두물머리',src:'yangpyeong',edge:.635,water:true,speed:183},
   {name:'구리 코스모스',src:'guri',edge:.71,speed:155,dusk:true,autumn:true},
   {name:'서울 야경',src:'namsan',edge:.61,water:true,speed:104,dusk:true}
 ]),
 line('전라선','여수','용산',[
   {name:'여수항',src:'yeosu',edge:.62,water:true,speed:99,span:.4},
   {name:'율촌 포구',src:'yulchon',edge:.615,speed:132,water:true},
   {name:'순천만',src:'suncheon',edge:.68,speed:152},
   {name:'구례 섬진강',src:'seomjin',edge:.644,water:true,speed:174},
   {name:'곡성 철길',src:'gokseong',edge:.685,speed:148},
   {name:'남원 광한루',src:'namwon',edge:.676,speed:161,water:true},
   {name:'전주 한옥마을',src:'jeonju',edge:.68,water:true,speed:131},
   {name:'익산 미륵사지',src:'iksan',edge:.703,speed:198},
   {name:'천안 천호지',src:'cheonanriver',edge:.678,speed:276,water:true,dusk:true},
   {name:'이촌 한강',src:'ichon',edge:.655,water:true,speed:106,dusk:true}
 ]),
 line('중앙선','청량리','안동',[
   {name:'중랑천',src:'cheongnyangni',edge:.65,water:true,speed:97},
   {name:'양수리 철교',src:'yangsu',edge:.66,speed:169,water:true},
   {name:'원주 소금산',src:'jijeong',edge:.726,speed:212,water:true},
   {name:'원주 치악산',src:'wonju',edge:.65,speed:238},
   {name:'제천 의림지',src:'jecheon',edge:.63,speed:231,water:true},
   {name:'단양 도담삼봉',src:'danyang',edge:.662,water:true,speed:177},
   {name:'죽령 고갯길',src:'jungnyeong',edge:.695,speed:165},
   {name:'영주 들녘',src:'yeongju',edge:.68,speed:215},
   {name:'풍산 평야',src:'pungsan',edge:.74,speed:168,dusk:true},
   {name:'안동 월영교',src:'andong',edge:.657,water:true,speed:106,dusk:true}
 ]),
 line('경전선','서울','진주',[
   {name:'반포 한강',src:'banpo',edge:.695,water:true,speed:108},
   {name:'천안 배꽃길',src:'cheonan',edge:.662,speed:289},
   {name:'오송 호수',src:'osong',edge:.597,speed:294,water:true},
   {name:'영동 산골',src:'yeongdong',edge:.682,speed:271},
   {name:'경산 복사꽃',src:'gyeongsan',edge:.689,speed:202},
   {name:'밀양 영남루',src:'miryang',edge:.68,water:true,speed:183},
   {name:'삼랑진 철교',src:'samnangjin',edge:.675,speed:166,water:true},
   {name:'마산만',src:'changwon',edge:.644,water:true,speed:152},
   {name:'함안 연밭',src:'haman',edge:.675,speed:149,water:true,dusk:true},
   {name:'진주 남강',src:'jinju',edge:.677,water:true,speed:98,dusk:true}
 ]),
 line('중부내륙선','판교','문경',[
   {name:'판교 탄천',src:'pangyo',edge:.682,water:true,speed:101},
   {name:'남한산성',src:'gyeonggi',edge:.685,speed:137,autumn:true},
   {name:'곤지암 화담숲',src:'gonjiam',edge:.655,speed:159,water:true,autumn:true},
   {name:'이천 황금들녘',src:'icheon',edge:.657,speed:190,autumn:true},
   {name:'감곡 성당',src:'gamgok',edge:.722,speed:202,autumn:true},
   {name:'음성 과수원',src:'eumseong',edge:.744,speed:206,autumn:true},
   {name:'충주 달천',src:'dalcheon',edge:.627,speed:191,water:true,autumn:true},
   {name:'충주호',src:'chungju',edge:.64,water:true,speed:183},
   {name:'수안보 온천',src:'suanbo',edge:.676,speed:142,water:true,autumn:true},
   {name:'문경새재',src:'mungyeong',edge:.754,speed:109,autumn:true}
 ]),
 line('동해선','포항','서울',[
   {name:'포항 일출',src:'pohang',edge:.584,water:true,speed:111,dusk:true},
   {name:'형산강',src:'hyeongsan',edge:.63,speed:144,water:true,dusk:true},
   {name:'경주 설원',src:'gyeongju',edge:.634,speed:193,winter:true},
   {name:'건천 설송',src:'geoncheon',edge:.669,speed:213,winter:true},
   {name:'대구 금호강',src:'daegu',edge:.656,water:true,speed:166},
   {name:'칠곡 철교',src:'chilgok',edge:.628,speed:258,water:true},
   {name:'대전 갑천',src:'daejeon',edge:.64,water:true,speed:277},
   {name:'천안 설경',src:'chonanwinter',edge:.672,speed:281,winter:true,dusk:true},
   {name:'광명역',src:'gwangmyeong',edge:.659,speed:142,winter:true,dusk:true},
   {name:'잠실 야경',src:'seoulwinter',edge:.623,water:true,speed:113,dusk:true}
 ])
];

export const routes=pairs.flat();
// Both directions share one preview and panorama per location.
export const panoramas=pairs.flatMap(([forward])=>forward.profiles);

// Shuffle once per visit and flip each direction for the second pass.
// The interval between services on the same line stays constant on wrap.
export function createJourney(now=()=>performance.now(),random=Math.random){
 const shuffled=pairs.slice();
 for(let i=shuffled.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
 }
 const first=[],second=[];
 for(const pair of shuffled){
   const i=random()<.5?1:0;
   first.push(pair[i]);second.push(pair[1-i]);
 }
 const order=first.concat(second);
 return schedule(now,order,durations,trainMotion);
}

// Both vehicles use elapsed wall time, even when there are no animation frames.
export function schedule(now,order,lengths,motion){
 const boundaries=[0];
 for(const duration of lengths)boundaries.push(boundaries.at(-1)+duration);
 const routeMs=boundaries.at(-1)*1000;
 let offsetMs=0,startedAt=null,lastSeek=0;
 function position(at){
   return offsetMs+(startedAt===null?0:Math.max(0,at-startedAt));
 }
 function setRunning(run){
   if(run===(startedAt!==null))return;
   const at=now();
   offsetMs=position(at);
   startedAt=run?at:null;
 }
 function reset(ms,at){
   lastSeek=offsetMs=ms;
   if(startedAt!==null)startedAt=at;
 }
 function selectRoute(route){
   const index=order.indexOf(route);
   if(index<0)throw new RangeError('Unknown route');
   reset(index*routeMs,now());
 }
 function seek(index,fraction=0){
   const at=now(),train=Math.floor(position(at)/routeMs);
   const i=(index+lengths.length)%lengths.length;
   reset(train*routeMs+(boundaries[i]+lengths[i]*fraction)*1000,at);
 }
 function read(){
   const ms=position(now()),train=Math.floor(ms/routeMs);
   const route=order[train%order.length],nextRoute=order[(train+1)%order.length];
   const time=(ms%routeMs)/1000;
   const idx=lengths.findIndex((_,i)=>time<boundaries[i+1]);
   const profile=route.profiles[idx],start=boundaries[idx],elapsed=time-start;
   const entered=train*routeMs+start*1000>lastSeek;
   const pos=elapsed/profile.duration;
   const state={route,nextRoute,idx,profile,pos,time,entered};
   return {...state,...motion(state,start,elapsed)};
 }
 return {read,seek,setRunning,selectRoute};
}

function trainMotion({route,profile,time,pos},start,elapsed){
   const speed=profile.speed+2.6*Math.sin(.33*time)+1.05*Math.sin(.74*time);
   // Integrate both speed variations so skipped frames give exactly the same scenery.
   const distance=(elapsed*profile.speed+
     2.6/.33*(Math.cos(.33*start)-Math.cos(.33*time))+
     1.05/.74*(Math.cos(.74*start)-Math.cos(.74*time)))/3.6;
   // The scrubber and odometer always advance. Only the world reverses.
   const sceneryPos=route.direction===1?pos:1-pos;
   const travel=route.direction*distance;
   return {sceneryPos,travel,speed,distance};
}
