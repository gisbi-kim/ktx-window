import * as T from 'three';
const plane = new T.PlaneGeometry(2,2);
const screenVert = `varying vec2 v; void main(){ v=vec2(uv.x,1.-uv.y); gl_Position=vec4(position.xy,0.,1.); }`;
const rock = `
uniform sampler2D land;
uniform float travel,stage,time,edge,skySpan,level,sea,zoom,aspect,frame,center,night,outer,turn;
uniform vec2 look;
varying vec2 v;
vec3 sampleLand(vec2 pos){return texture2D(land,vec2(pos.x,clamp(pos.y,.001,.999)), -0.9).rgb;}
void main(){
  vec2 ray = (v-vec2(.5,level))*vec2(aspect,1.)*zoom+look;
  vec2 p=vec2(center+ray.x*skySpan, .49+ray.y*skySpan*3.);
  float d = max(0.,p.y-edge);
  vec2 st=p;
  vec3 col=sampleLand(st);
  // Distant sky/ridge and the village sit at different depths.
  if(stage>0.5 && stage<1.5 && p.y<.495){
    vec2 far=vec2(st.x-(center-.5)*.68-.042,st.y);
    vec3 ridge=sampleLand(far);
    vec3 haze=vec3(.188,.39,.563)+dot(ridge,vec3(.065,.155,.07))*vec3(.78,.87,.84);
    float isWood=1.-smoothstep(.072,.185,ridge.b-ridge.g);
    ridge=mix(ridge,haze,isWood*.84*smoothstep(.33,.385,far.y));
    float mask=mix(1.,smoothstep(.065,.205,col.b-col.g),smoothstep(.326,.365,p.y));
    col=mix(col,ridge,mask*(1.-smoothstep(.415,.485,p.y)));
  }
  if(p.y<.02) col=mix(col,vec3(.16,.44,.80),min(.65,(.02-p.y)*1.7));
  if(d>0.){
    // Ray/ground intersection. Rebase the material coordinates locally to keep the
    // fine grain stable as the eye travels several kilometres across the terrain.
    float invZ=d*(sea>.5?.057:.131);
    float side=skySpan*invZ;
    float k=travel/19.;
    float a=fract(k);
    float shift=side*19.;
    float blur=min(.009,side*.65);
    float u=st.x+a*shift;
    float u2=u-shift;
    float t=clamp(st.y,edge,1.);
    vec3 s1=sampleLand(vec2(u-blur,t))+sampleLand(vec2(u+blur,t))+sampleLand(vec2(u,t))*1.5;
    vec3 s2=sampleLand(vec2(u2-blur,t))+sampleLand(vec2(u2+blur,t))+sampleLand(vec2(u2,t))*1.5;
    vec3 nearField=mix(s1,s2,smoothstep(.06,.94,a))/3.5;
    if(sea>.5){
       // Small local ripples keep the reflected skyline recognizable.
       float spark=sin(st.y*337.+time*2.+st.x*25.)*.00038
                   +cos(st.y*581.-time+st.x*41.)*.00027;
       vec3 water=sampleLand(vec2(st.x+spark*2.,t+spark));
       nearField=mix(nearField,water,stage<.5||night>.1?.93:.66);
    }else{
       // Fine breaks and patches of shade in near rice paddies.
       float z=1./(.0011+invZ);
       float x=ray.x*z+travel;
       float ridge=abs(fract((x+z*.52)/113.+.15)-.5)*113.;
       float bank=(1.-smoothstep(.12,1.74+fwidth(x)*.3,ridge))*smoothstep(.016,.085,d);
       nearField*=1.-.166*bank;
       nearField*=.99+.036*sin(x*.089+z*.141)*sin(z*.271)+.036*sin(x*.041+z*.028);
    }
    col=mix(col,nearField,smoothstep(0.,.04,d));
  }
  col=mix(col,vec3(1.,.91,.71),.025);
  col=col*vec3(1.025,1.,.985);
  if(outer<.5){
     if(sea>.5 && ray.y>.208){
        // Bridge handrail and its shadow, integrated along the shutter path.
        float y=ray.y;
        float bar = 1.-smoothstep(.002,.006,abs(y-.228));
        vec3 steel=mix(vec3(.84,.81,.73),vec3(.27,.285,.28),smoothstep(.223,.229,y));
        float foot=1.-smoothstep(.002,.006,abs(y-.249));
        float post=abs(fract((ray.x*6.2+travel)/5.5)-.5);
        col=mix(col,vec3(.28,.29,.31),.22*(1.-smoothstep(.0,.16,post))*smoothstep(.222,.235,y));
        col=mix(col,steel,.91*bar+.63*foot);
        col=mix(col,vec3(.38,.38,.36),smoothstep(.272,.285,y)*.95);
     }
     float glare=pow(max(0.,.5+ray.x*.74),3.)*.042;
     col+=vec3(1.,.83,.63)*min(.12,glare);
     col*=1.-.07*dot(ray,ray);
  }
  gl_FragColor=vec4(col,1.);
}`;
const cabVert = `
uniform float frame;
uniform vec2 look,shake,cover;
uniform float phone,scaleCab;
varying vec2 v;
void main(){
 v = vec2(uv.x,1.-uv.y);
 vec2 q=uv-.5;
 // Surface depths: seats and tray are closer to the passenger than the recessed wall.
 float seats=smoothstep(.39,.445,abs(q.x))*(1.-smoothstep(.04,.19,q.y));
 float table=smoothstep(.295,.42,-q.y)*(1.-smoothstep(.36,.48,uv.x));
 float nearZ = max(seats,table)*.32;
 vec2 head = (look*vec2(-.48,.54)+shake)*vec2(.62,1.);
 vec2 angle = q*cover*scaleCab+head/(1.-nearZ);
 float z=1.+q.x*look.x*.35-q.y*look.y*.35;
 gl_Position=vec4(angle*2.,0.,z);
}`;
const cabFrag = `
uniform sampler2D cabin;
uniform float time,night,dim,phone,travel,scaleCab;
uniform vec2 look;
varying vec2 v;
void main(){
 vec3 rgb=texture2D(cabin,v,-.35).rgb;
 float m = rgb.g-max(rgb.r,rgb.b);
 if(m>.07){
    // Distant interior lights and a faint secondary reflection on double glazing.
    vec2 p=v-look*.32;
    vec2 q=abs(p-vec2(.48,.213))-vec2(.196,.005);
    float w=length(max(q,0.));
    float rim=.004+.048*exp(-140.*w);
    float ghost=.04*smoothstep(.33,.45,abs(p.x-.5));
    float light=exp(-65.*abs(p.y-.203-.042*p.x));
    float edge=1.-smoothstep(.06,.72,m);
    float sheen=1.-smoothstep(.01,.032,abs(p.x+p.y*.154-.295));
    vec3 glass=mix(vec3(1.,.956,.828),vec3(.022,.021,.018),smoothstep(.0,.16,edge));
    gl_FragColor=vec4(glass,min(1.,edge+rim+ghost+.022*light+.035*sheen));
    return;
 }
 rgb.g=min(rgb.g,max(rgb.r,rgb.b)*1.12);
 float light = (sin(travel*.054+v.x*.6)*.42+sin(travel*.011)*.47)*.022;
 float shadow=sin(travel*.105+v.x*1.2+v.y*.7);
 rgb*=(1.+light-.085*smoothstep(.89,1.,shadow))*(1.-dim*.47);
 rgb=mix(rgb,vec3(.035,.048,.074)+rgb*vec3(.68,.752,.94),dim);
 rgb*=mix(vec3(1.),vec3(1.,.83,.75),night*.69);
 gl_FragColor=vec4(rgb,1.);
}`;
const tunnelFrag=`
 uniform sampler2D cabin;
 uniform float time,dim,aspect,zoom,turn;
 uniform vec2 look;
 varying vec2 v;
 float streak(vec2 p,vec2 width){
   vec2 r=max(abs(p)-width,0.);
   return exp(-length(r*vec2(29.,135.)));
 }
 void main(){
   vec2 r=(v-.5)*vec2(aspect,1.)*zoom+look;
   float sx=fract((r.x+turn*time*6.2)*.52)-.5;
   vec3 concrete=mix(vec3(.084,.077,.07),vec3(.025,.025,.032),smoothstep(-.06,.35,r.y));
   concrete*=.94+.027*sin(234.*r.y)+.03*cos(79.*r.y);
   concrete+=.036*(1.-smoothstep(.06,.34,abs(sx)));
   concrete*=1.-.28*streak(vec2(0.,r.y-.118),vec2(1.,.012));
   concrete+=vec3(1.,.68,.3)*streak(vec2(sx,r.y+.043),vec2(.06,.004))*.71;
   concrete+=vec3(.5,.31,.14)*exp(-length(vec2(sx,r.y+.043))*16.)*.5;
   vec2 ref=vec2(1.-v.x,v.y)+look*.24;
   vec3 seat=texture2D(cabin,clamp((ref-.5)*1.46+.5,0.,1.),1.1).rgb;
   seat.g=min(seat.g,max(seat.r,seat.b));
   concrete+=seat*vec3(.39,.43,.51);
   concrete+=vec3(1.,.92,.77)*streak(ref-vec2(.515,.256),vec2(.234,.006))*.29;
   concrete+=vec3(.022,.03,.049);
   gl_FragColor=vec4(concrete,dim);
 }`;
const sceneryVert = `
uniform float aspect,zoom,level,sea,skySpan,edge;
uniform vec2 look;
uniform vec4 box;
uniform float depth,blurSize;
varying vec2 v;
void main(){
  v=vec2(uv.x,1.-uv.y);
  vec2 local=vec2(box.x+(uv.x-.5)*box.z,box.y+(uv.y-1.)*box.w);
  vec2 pivot=vec2(0.,level+(edge-.49)/(skySpan*3.*zoom));
  vec2 proj=vec2(local.x,-local.y)/depth-look;
  vec2 p=pivot+proj/vec2(zoom*aspect,zoom);
  gl_Position=vec4(p.x*2.,1.-p.y*2.,0.,1.);
}`;
const sceneryFrag=`
 uniform sampler2D atlas;
 uniform vec2 slice;
 uniform float blurSize,tone,night,pole,autumn,winter;
 varying vec2 v;
 vec4 sprite(float u) {
    vec2 coord=vec2(slice.x+clamp(u,0.,1.)*slice.y,v.y);
    vec4 s=texture2D(atlas,coord);
    s.a*=smoothstep(.003,.097,u)*(1.-smoothstep(.906,.997,u));
    s.rgb*=s.a;
    return s;
 }
 void main(){
    vec4 a=vec4(0.);
    if(pole>.5){
      for(int i=-12;i<=12;i++)a+=sprite(v.x+float(i)*.0833333*blurSize);
      a/=25.;
    }else{
      for(int i=-4;i<=4;i++)a+=sprite(v.x+float(i)*.25*blurSize);
      a/=9.;
    }
    a.rgb/=max(.002,a.a);
    if(pole<.5){
       float ground=.945+.015*cos(v.x*15.);
       float shadow=(1.-smoothstep(.005,.064,abs(v.y-ground)))*(1.-smoothstep(.08,.495,abs(v.x-.47)));
       a.a*=(1.-smoothstep(.846,.987,v.y));
       a.rgb=mix(a.rgb,vec3(.14,.195,.046),.38*shadow);
       a.a=max(a.a,shadow*.47);
    }
    if(a.a<.003)discard;
    if(autumn>.5 && pole<.5)a.rgb=mix(a.rgb,vec3(a.g*1.29,a.g*.55,a.b*.7),.79);
    if(winter>.5 && pole<.5){
       float frost=smoothstep(.15,.48,a.g+.11*(1.-v.y));
       a.rgb=mix(vec3(.18,.21,.25),vec3(.91,.94,1.),frost);
    }
    a.rgb*=mix(vec3(1.),vec3(.85,.65,.55),night)*tone;
    gl_FragColor=a;
 }`;
function surface(uniforms,frag,vert=screenVert,transparent=false,geo=plane){
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,depthTest:false,depthWrite:false,transparent});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;return mesh;
}
const texture=src=>{
 const tx=new T.Texture(src);tx.colorSpace=T.NoColorSpace;tx.flipY=false;tx.needsUpdate=true;return tx;
};
function makePole(){
 const c=document.createElement('canvas');c.width=320;c.height=1280;
 const g=c.getContext('2d'), beam=g.createLinearGradient(143,0,181,0);
 ['#525459','#a8b0ae','#64686a','#505760','#9f9588','#eee3c7'].forEach((v,i)=>beam.addColorStop(i/5,v));
 g.fillStyle=beam;g.fillRect(143,0,39,1280);
 g.fillStyle='#222738';
 for(let i=40;i<1280;i+=53){g.fillRect(157,i,6,15)}
 g.fillStyle='#434343';g.fillRect(136,340,52,14);g.fillRect(136,363,52,8);
 g.fillStyle='#3b414a';g.fillRect(131,775,64,153);
 g.fillStyle='#faf6ea';g.fillRect(135,778,56,146);
 g.fillStyle='#254975';g.fillRect(135,778,56,53);
 g.fillStyle='#34383b';g.font='bold 50px sans-serif';g.fillText('8',147,877);
 return texture(c);
}
export class RideScene{
 constructor(assets){
  this.assets=assets;
  this.scene=new T.Scene();
  this.bg=new T.Scene();
  this.eye=new T.Camera();
  this.facades={};
  for(const [k,img] of Object.entries(assets)){
    const tx=this.facades[k]=texture(img);
    if(!['cabin','portrait','square','trees'].includes(k))tx.wrapS=T.MirroredRepeatWrapping;
  }
  this.facades.pole=makePole();
  const u=this.u={};
  for(let key of ['travel','stage','time','edge','skySpan','level','sea','zoom','aspect','frame','center','night','outer','turn','dim','phone','scaleCab'])u[key]={value:0};
  for(let key of ['shake','look','cover'])u[key]={value:new T.Vector2()};
  u.land={value:null};u.cabin={value:null};
  u.autumn={value:0};
  u.winter={value:0};
  this.bg.add(surface(u,rock));
  this.objects=[];
  this.cabin=surface(u,cabFrag,cabVert,true,new T.PlaneGeometry(1,1,90,48));
  this.cabin.renderOrder=1000;
  this.tunnel=surface(u,tunnelFrag,screenVert,true);
  this.tunnel.renderOrder=900;
  this.scene.add(this.tunnel);
  this.scene.add(this.cabin);
  this.populate();
 }
 populate(){
  let n=213948;
  const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
  const cluster=(x,z,base,width,height,part,tone,repeat)=>{
    const slice=[[0,.243],[.225,.269],[.484,.264],[.742,.258],[0,1]][part];
    const t={...this.u,atlas:{value:part===4?this.facades.pole:this.facades.trees},
      depth:{value:z},box:{value:new T.Vector4(0,base+height,width,height)},
      slice:{value:new T.Vector2(...slice)},blurSize:{value:0},tone:{value:tone},pole:{value:+(part===4)}};
    const mesh=surface(t,sceneryFrag,sceneryVert,true);mesh.renderOrder=500-z;this.scene.add(mesh);
    this.objects.push({mesh,x,z,width,t,repeat,pole:part===4});
  };
  for(let j=0;j<3;j++){
    const repeat=[2300,1600,1200][j],z0=[158,72,24][j];
    let x=-repeat*.5;
    while(x<repeat*.48){
      const z=z0*(.85+rand()*.4),count=1+Math.floor(rand()*[6,4,5][j]);
      for(let i=0;i<count;i++){
        const part=j===2?0:Math.floor(rand()*4);
        let height=([10,8,10][j]+rand()*[9,5,7][j]);
        if(part===2) height*=1.13;
        const width=height*(.71+rand()*.21);
        cluster(x,z,-(j===2?7.6:7.25)-rand()*.51,width,height,part,.8+rand()*.23,repeat);
        x+=width*.62;
      }
      x+=16+rand()*[245,145,80][j];
    }
  }
  cluster(119,19,-12.,3.6,24,4,.93,223);
 }
 update(s){
   const u=this.u, {w,h,view,profile:p,sceneryPos,travel,time,panX,panY}=s;
   const portrait=w/h<.765,square=!portrait&&w/h<1.31;
   const wide=w/h, cabin=view===0;
   const ext=view===2;
   const stage=p.src==='fields'?1:p.water&&p.src!=='river'?0:2;
   const setter={travel,turn:s.route.direction,stage,time,edge:p.edge,sea:p.water?1:0,night:p.dusk?1:0,
     autumn:p.autumn?1:0,winter:p.winter?1:0,aspect:wide,outer:+ext,phone:+portrait,dim:s.dim};
   for(let [k,v] of Object.entries(setter))u[k].value=v;
   // Keep only the current panorama resident on the GPU during continuous play.
   if(u.land.value!==this.facades[p.src]){
     u.land.value?.dispose();
     u.land.value=this.facades[p.src];
     u.land.value.needsUpdate=true;
   }
   if(u.land.value.image!==this.assets[p.src]){
     // The full-resolution texture needs a larger WebGL allocation.
     u.land.value.dispose();
     u.land.value.image=this.assets[p.src];
     u.land.value.needsUpdate=true;
   }
   u.cabin.value=this.facades[portrait?'portrait':square?'square':'cabin'];
   const a=portrait?.563:square?1:1.777;
   let cx=1,cy=1;
   if(wide<a){cx=Math.min(a/wide,portrait?1.112:1.17)}
   else cy=Math.min(wide/a,portrait?1.1:1.12);
   const amp=Math.min(1,Math.abs(panX)*8+Math.abs(panY)*9);
   u.scaleCab.value=1.008+amp*.084+Math.abs(panX)*.455+Math.abs(panY)*.385;
   u.cover.value.set(cx,cy);
   const shakeX=Math.sin(1.6*time)*.0018+Math.sin(10.2*time)*.00032;
   const shakeY=Math.sin(2.42*time)*.0014+Math.cos(6*time)*.00045+Math.sin(21*time)*.00022;
   u.shake.value.set(shakeX,shakeY);
   u.look.value.set(ext?panX*.35:panX-shakeX*.8,ext?0:panY+shakeY);
   u.level.value=ext?.505:cabin?portrait?.428:square?.45:.466:.49;
   u.skySpan.value=.381;
   u.zoom.value=ext?.90:cabin?(portrait?.95:1.)/Math.max(cy,wide/1.95):.715/Math.max(1.,wide/2.1);
   const travelRange=p.span??(p.water?.42:.5);
   u.center.value=.5+travelRange*(sceneryPos-.5);
   if(p.src==='sunset')u.center.value=.31+sceneryPos*(.674-.185*Math.min(1.65,wide*u.zoom.value*(cabin?.765:1)));
   this.cabin.visible=cabin;
   this.tunnel.visible=s.dim>.001;
   for(const o of this.objects){
     let x=o.x-travel;
     x-=Math.round(x/o.repeat)*o.repeat;
     const bound=(wide*u.zoom.value*.51+Math.abs(panX)+.01)*o.z+o.width*.55;
     o.mesh.visible=!ext&&Math.abs(x)<bound&&(!p.water||o.pole);
     if(!o.mesh.visible)continue;
     o.t.box.value.x=x;
     o.t.blurSize.value=Math.min(.221,s.speed/3.6*(o.pole?.0065:o.z<40?.011:.0042)/o.width);
   }
 }
 draw(renderer,s){
   this.update(s);
   renderer.clear();
   renderer.render(this.bg,this.eye);
   if(s.view!==2)renderer.render(this.scene,this.eye);
 }
}
