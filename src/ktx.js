// KTX-I power unit and six articulated coaches. Dimensions are in metres.
// All trim follows the hull surfaces. Static parts are batched by finish.
export function makeTrain(T) {
  const train=new T.Group();
  train.name="KTX 025";
  const {PI,cos,sin,abs,pow,sqrt}=Math, V=T.Vector3, vec=(...p)=>new V(...p);
  const mat=(color,roughness=.35,metalness=.14,opt={})=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...opt});
  const white=mat(0xe9edf1,.33), blue=mat(0x072c84,.28,.28), grey=mat(0xa2adba,.36,.31), teal=mat(0x079ebd,.31),
    rubber=mat(0x111721,.57,.07), steel=mat(0xa2aeb8,.25,.77), iron=mat(0x46515c,.45,.56), dark=mat(0x222932,.66,.43),
    black=mat(0x090f19,.24,.26), seam=mat(0x48515f,.68), glass=mat(0x071322,.14,.23,{envMapIntensity:.38}),
    red=mat(0xa50c18,.17,.3), light=mat(0xffedd0,.12,.18,{emissive:0xffe2ac,emissiveIntensity:2.8});
  const bins=new Map();
  function batch(m){
    if(!bins.has(m)) bins.set(m,{p:[],n:[],uv:[],i:[]});
    return bins.get(m);
  }
  function add(g,m,x=0,y=0,z=0){
    const b=batch(m), off=b.p.length/3;
    const a=g.attributes;
    for(let i=0;i<a.position.count;i++){
      b.p.push(a.position.getX(i)+x,a.position.getY(i)+y,a.position.getZ(i)+z);
      b.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
      if(m.map) b.uv.push(a.uv.getX(i),a.uv.getY(i));
    }
    for(let i of g.index.array) b.i.push(off+i);
    g.dispose();
  }
  const box=(m,d,y,z,w,h,t)=>add(new T.BoxGeometry(w,h,t),m,-d,y,z);
  function pipe(m,r,p,q,n=6) {
    const v=q.clone().sub(p), l=v.length();
    if(l<.00001)return;
    const g=new T.CylinderGeometry(r,r,l,n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),v.normalize()));
    const center=p.clone().lerp(q,.5);
    add(g,m,...center.toArray());
  }
  function bar(m,r,...pts){for(let i=1;i<pts.length;i++)pipe(m,r,pts[i-1],pts[i]);}
  function line(m,r,fn,n=24){
    let p=fn(0);
    for(let i=1;i<=n;i++){const q=fn(i/n);pipe(m,r,p,q);p=q}
  }
  function grid(m,nu,nv,f,flip=false){
    const p=[],uv=[],idx=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,a=p.length/3;
      p.push(...f(u,v).toArray());uv.push(u,v);
      if(i*j) {
        const b=a-1,c=a-nu-1,d=c-1;
        if(flip)idx.push(d,b,c,b,a,c);else idx.push(d,c,b,b,c,a);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    add(g,m);
  }
  function decal(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.scale(w/1000,h/400);paint(g);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    return mat(0xffffff,.42,.04,{map:tex,alphaTest:.24});
  }
  function words(msg,color='#183258',font="bold 300px Arial",x=500,y=315){
    return decal(512,160,g=>{g.font=font;g.fillStyle=color;g.textAlign='center';g.fillText(msg,x,y,955)});
  }
  const logo=decal(1024,420,g=>{
    function shape(color,pts){g.fillStyle=color;g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill()}
    const c='#0a3685';
    shape(c,[[15,352],[106,40],[207,40],[169,174],[351,40],[465,40],[232,205],[369,352],[244,352],[154,238],[119,352]]);
    shape(c,[[343,118],[451,40],[742,40],[719,118],[592,118],[525,352],[420,352],[487,118]]);
    shape(c,[[607,352],[757,186],[695,40],[804,40],[835,118],[909,40],[998,40],[823,221],[710,352]]);
    shape('#e1432d',[[810,252],[884,172],[951,352],[848,352]]);
    g.fillStyle='#17428d';g.font='bold italic 39px Arial';g.textAlign='center';g.fillText('KOREA TRAIN EXPRESS',495,397);
  });
  const fleet=words('025','#17233a','bold 310px Arial'), kr=words('KORAIL','#165096','italic 900 330px Arial');
  // Profile stations store the roof, skirt, half-width, curve exponent and paint lines.
  const stations=[
    [0,.84,.83,.005,.94,.86,.85],[.012,.98,.69,.33,.87,1,.99],
    [.065,1.16,.49,.59,.77,1.18,1.17],[.18,1.33,.32,.80,.68,1.36,1.34],
    [.33,1.49,.234,.982,.58,1.51,1.51],[.55,1.68,.195,1.135,.54,1.71,1.40],
    [.95,1.995,.188,1.245,.515,2.02,1.29],[1.43,2.31,.19,1.297,.495,2.32,1.16],
    [1.79,2.46,.21,1.322,.48,2.26,1.11],[2.08,2.545,.25,1.343,.478,2.27,1.085],
    [2.72,2.93,.35,1.375,.473,2.32,1.06],[3.56,3.47,.59,1.397,.47,2.46,1.05],
    [4.28,3.85,.87,1.407,.48,2.65,1.04],[4.85,3.994,.93,1.407,.47,2.76,1.04],
    [5.56,4.04,.95,1.407,.44,2.82,1.04],[6.9,4.06,.95,1.407,.425,2.88,1.04],
    [8.1,4.06,.95,1.407,.425,2.89,1.04],[22.35,4.06,.95,1.407,.425,2.89,1.04],
    [22.48,4.015,.97,1.38,.45,2.89,1.04]
  ];
  const cache=new Map();
  function at(d){
    if(cache.has(d))return cache.get(d);
    let i=0;
    while(i<stations.length-2 && stations[i+1][0]<d)i++;
    const a=stations[i],b=stations[i+1],l=stations[Math.max(0,i-1)],r=stations[Math.min(stations.length-1,i+2)];
    const delta=b[0]-a[0],u=(d-a[0])/delta,v=1-u;
    const result=a.map((p,j)=>p*v*v*(1+2*u)+b[j]*u*u*(1+2*v)+u*v*delta*(v*(b[j]-l[j])/(b[0]-l[0])-u*(r[j]-p)/(r[0]-a[0])));
    cache.set(d,result);return result;
  }
  const signed=(q,e)=>Math.sign(q)*pow(abs(q),e);
  const angle=(s,y)=>Math.acos(Math.min(1,Math.max(-1,signed((2*y-s[1]-s[2])/(s[1]-s[2]),1/s[4]))));
  function body(d,a,side,offset=0){
    const [,hi,lo,w,e]=at(d);
    return vec(-d,(hi+lo)/2+((hi-lo)/2+offset)*signed(cos(a),e),side*(w+offset)*signed(sin(a),e));
  }
  function flank(d,y,side,o=.01){return body(d,angle(at(d),y),side,o)}
  function top(d,z,o=.01){
    const s=at(d);
    return body(d,Math.asin(signed(Math.min(.9999,abs(z)/s[3]),1/s[4])),Math.sign(z),o);
  }
  function wrap(m,d,y,w,h,side,o=.016){
    grid(m,18,10,(u,v)=>flank(d+(0.5-u)*w*side,y+h*(v-.5),side,o),side<0);
  }
  function shape(m,fn,x0,y0,w,h,r,steps=24){
    grid(m,steps,6,(u,v)=>{
      const x=w*(u-.5),a=Math.max(0,abs(x)-w*.5+r);
      const hh=h*.5-r+sqrt(Math.max(0,r*r-a*a));
      return fn(x+x0,y0+hh*(2*v-1));
    });
  }
  function loop(m,r,fn,x,y,w,h,rad) {
    const pts=[];
    for(let i=0;i<4;i++){
      const a=(i===0||i===3?1:-1)*(w/2-rad),b=(i<2?1:-1)*(h/2-rad);
      for(let j=0;j<=5;j++){
        const q=(i+j/5)*PI/2;
        pts.push(fn(x+a+rad*cos(q),y+b+rad*sin(q)));
      }
    }
    pts.push(pts[0]);
    for(let i=1;i<pts.length;i++) {
      const p=pts[i-1],q=pts[i];
      const count=Math.max(1,Math.ceil(p.distanceTo(q)/.13));
      if(count===1)pipe(m,r,p,q);
      else {
        const from=[-p.x,p.y],to=[-q.x,q.y];
        line(m,r,t=>fn(from[0]*(1-t)+to[0]*t,from[1]*(1-t)+to[1]*t),count);
      }
    }
  }
  const glow=document.createElement('canvas');glow.width=glow.height=96;
  const gc=glow.getContext('2d'),fl=gc.createRadialGradient(48,48,0,48,48,48);
  fl.addColorStop(0,'rgba(255,252,219,.73)');fl.addColorStop(.29,'rgba(255,234,188,.32)');
  fl.addColorStop(.63,'rgba(255,220,162,.06)');fl.addColorStop(1,'rgba(255,218,162,0)');
  gc.fillStyle=fl;gc.fillRect(0,0,96,96);
  const flare=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,opacity:.63,depthWrite:false,transparent:true});
  const ds=[];
  for(let j=0;j<stations.length-1;j++){
    const a=stations[j][0],b=stations[j+1][0],n=j===stations.length-3?4:9;
    for(let i=0;i<n;i++)ds.push(a+(b-a)*i/n);
  }
  ds.push(22.48);
  const sides=[-1,1];
  for(const side of sides){
    for(const [j,m,n] of [[0,blue,23],[1,white,18],[2,grey,16]]){
      grid(m,ds.length-1,n,(u,v)=>{
        const d=ds[Math.round(u*(ds.length-1))],s=at(d);
        const angles=[0,angle(s,s[5]),angle(s,s[6]),PI];
        return body(d,angles[j]*(1-v)+angles[j+1]*v,side);
      },side<0);
    }
    // Chin panel, aperture and nose service doors.
    line(seam,.009,t=>body(.34,t*PI,side,.007),52);
    line(seam,.007,t=>body(1.55+t*.43,t*1.04,side,.008),26);
    const panel=(d,y)=>flank(d,y,side,.007);
    loop(seam,.007,panel,2.48,1.719,1.04,1.082,.13);
    loop(seam,.005,panel,3.71,1.60,.31,.275,.035);
    loop(seam,.005,panel,4.59,1.65,.41,.37,.03);
    loop(seam,.005,panel,6.75,2.18,.83,2.24,.072);
    for(const d of [2.045,2.92])for(const y of [1.33,2.171]) {
      const a=panel(d,y);pipe(iron,.023,a,a.clone().add(vec(0,0,.016*side)),10);
    }
    wrap(fleet,2.48,1.82,.57,.30,side);
    wrap(logo,5.17,2.14,1.49,.625,side);
    wrap(kr,9.00,2.2,1.84,.48,side);
    // Wraparound cab glazing.
    for(const [m,w,h,o] of [[rubber,2.70,.80,.010],[glass,2.55,.67,.019]]){
      shape(m,(d,y)=>{
        const t=(d-4.39)/2.7+.5;
        const p=(y-3.09)/.80+.5;
        return flank(d+.43*(p-.5)*(1-t),y+.33*(t-.5)-.28*(p-.5)*(1-t),side,o);
      },4.39,3.065,w,h,.14,48);
    }
    line(black,.018,t=>flank(5.13,2.83+.63*t,side,.047),8);
    for(const [m,w,h,o] of [[rubber,.56,.68,.015],[glass,.47,.59,.023]]){
      shape(m,(d,y)=>flank(d,y,side,o),6.75,2.815,w,h,.075);
    }
    for(const d of [6.16,7.34]){
      bar(steel,.019,flank(d,1.36,side,.014),flank(d,1.39,side,.082),flank(d,2.21,side,.082),flank(d,2.24,side,.014));
    }
    box(dark,6.98,1.97,side*1.422,.145,.23,.028);
    box(steel,6.98,1.99,side*1.44,.03,.16,.032);
    for(let j=0;j<3;j++)box(iron,6.75,.51+.193*j,side*1.31,.62,.052,.22);
    // Headlight housings and three optical elements per side.
    const lens=(d,z,o)=>top(d,side*(z+.255*(d-.9)),o);
    for(const [m,w,h,o] of [[grey,1.04,.367,.015],[rubber,1.00,.334,.024],[black,.94,.29,.032]]){
      shape(m,(d,z)=>lens(d,z,o),.895,.82,w,h,.092,32);
    }
    for(const [d,r,m] of [[.59,.115,light],[.861,.083,light],[1.125,.11,red]]){
      const center=lens(d,.82,.048);
      const tangent=lens(d+.01,.82,.048).sub(center), lateral=lens(d,.83,.048).sub(center);
      const norm=tangent.cross(lateral).normalize().multiplyScalar(side);
      if(m===light){
        const lamp=new T.Sprite(flare);lamp.scale.setScalar(r*5.6);
        lamp.position.copy(center).addScaledVector(norm,.116);
        train.add(lamp);
      }
      for(const [size,depth,finish] of [[r+.018,.024,steel],[r+.007,.033,rubber],[r,.042,m],[r*.76,.046,m]]){
        pipe(finish,size,center,center.clone().addScaledVector(norm,depth),28);
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const d=.57+j*.118,z=(.289+i*.064+(d-.6)*.19)*side;
      const q=top(d,z,.009);pipe(dark,.018,q,q.clone().add(vec(.008,.01,0)),8);
    }
    // Intake louvers and roof grilles.
    for(let k=0;k<6;k++){
      const d=9.00+2.19*k;
      shape(iron,(d,y)=>flank(d,y,side,.015),d,3.41,2.115,.827,.065,14);
      shape(dark,(d,y)=>flank(d,y,side,.022),d,3.41,2.03,.751,.052,14);
      for(let j=0;j<12;j++){
        const y=3.09+j*.057;
        const z=flank(d,y,side,.043).z;
        box(j%2?iron:grey,d,y,z,2.02,.022,.042);
      }
      for(let j=-1;j<=1;j++)line(iron,.019,t=>flank(d+.493*j,3.041+.72*t,side,.061),8);
      if(k>0)line(seam,.006,t=>flank(d-1.094,1.09+1.75*t,side,.009),18);
    }
    for(let j=0;j<12;j++){
      const d=8.02+1.11*j;
      for(const y of [1.15,2.79]){
        const a=flank(d,y,side,.007);pipe(iron,.016,a,a.clone().add(vec(0,0,.012*side)),8);
      }
    }
    line(teal,.022,t=>flank(7.65+14.68*t,2.829,side,.016),18);
  }
  // Sloped laminated windshield is a doubly curved inset, with twin wipers.
  const screen=(z,d,o)=>top(d+.249*z*z,z*(1.017-.09*(d-3.1)),o);
  for(const [m,w,h,o] of [[blue,2.146,1.96,.023],[rubber,2.05,1.872,.038],[glass,1.93,1.71,.055]]){
    shape(m,(z,d)=>screen(z,d,o),0,3.12,w,h,.161,56);
  }
  line(black,.025,t=>screen(0,2.205+1.815*t,.072),14);
  for(const s of sides){
    line(black,.019,t=>screen(s*(.17+.533*t),2.29+.681*t,.088),12);
    line(rubber,.028,t=>screen(s*(.059+.78*t),2.499+.572*t,.105),14);
    const p=screen(.17*s,2.29,.095);pipe(iron,.057,p,p.clone().add(vec(.026,.024,0)),16);
  }
  line(seam,.005,t=>top(.003+.337*t,0,.009),26);
  bar(seam,.005,top(.003,0,.009),vec(-.0001,.835,0),body(.003,PI,1,.009));
  line(seam,.005,t=>body(.003+.337*t,PI,1,.009),26);
  // Wheelsets, brake rotors, axle boxes, suspension and side frames.
  function bogie(d,detail){
    const n=detail?32:14;
    box(rubber,d,.78,0,3.8,.43,2.22);
    for(const s of sides){
      box(dark,d,.59,1.087*s,3.65,.23,.225);
      box(iron,d,.78,1.13*s,2.57,.12,.185);
      box(rubber,d,.46,1.15*s,1.33,.145,.145);
      for(const direction of sides){
        const a=d+direction*1.35;
        const axle=(m,r,z1,z2)=>pipe(m,r,vec(-a,.443,z1*s),vec(-a,.443,z2*s),n);
        axle(iron,.109,0,.78);
        axle(iron,.44,.66,.81);
        axle(dark,.397,.78,.829);
        axle(steel,.32,.82,.85);
        axle(rubber,.276,.847,.865);
        axle(dark,.156,.865,1.195);
        box(iron,a,.48,s*1.181,.38,.313,.148);
        axle(dark,.13,1.255,1.27);
        if(detail){
          axle(steel,.089,1.27,1.29);
          axle(iron,.074,1.29,1.296);
          for(let l=0;l<6;l++){
            const dx=.1*cos(l*PI/3),dy=.1*sin(l*PI/3);
            pipe(steel,.012,vec(-a+dx,.443+dy,s*1.265),vec(-a+dx,.443+dy,s*1.29));
          }
        }
        const b=d+direction*.746;
        pipe(rubber,.157,vec(-b,.56,s*1.1),vec(-b,.93,s*1.1),10);
        if(detail)for(let j=0;j<5;j++){
          pipe(iron,.17,vec(-b,.62+j*.064,s*1.1),vec(-b,.66+j*.064,s*1.1),10);
        }
        pipe(iron,.055,vec(-a,.49,s*1.23),vec(-b,.87,s*1.24),8);
      }
    }
  }
  bogie(5.96,true);bogie(19.62,true);
  box(rubber,13.194,.965,0,18.1,.284,2.215);
  box(dark,12.79,.664,0,9.58,.75,2.5);
  for(const s of sides) {
    box(iron,12.82,.697,s*1.275,9.73,.619,.126);
    box(grey,12.82,.868,s*1.316,9.698,.297,.077);
    box(steel,12.82,.416,s*1.337,9.68,.037,.02);
    for(let i=0;i<9;i++){
      const d=8.14+1.15*i;
      box(dark,d,.709,s*1.36,.024,.604,.035);
      box(steel,d+.1,.793,s*1.357,.083,.032,.016);
    }
    for(let i=0;i<7;i++)box(iron,10,.49+.027*i,s*1.34,1.13,.012,.026);
    for(const d of [6.45,7.05])box(dark,d,.717,s*1.31,.047,.562,.077);
  }
  // Roof equipment and single-arm current collector.
  box(iron,19.27,4.048,0,4.9,.078,1.68);
  for(let j=0;j<6;j++){
    const d=7.4+1.52*j;
    box(iron,d,4.05,0,1.421,.08,1.582);
    for(let i=0;i<11;i++)box(dark,d+.128*(i-5),4.103,0,.073,.044,1.473);
  }
  for(const s of sides){
    const z=.48*s;
    for(const d of [17.36,19.04,20.75]){
      pipe(rubber,.065,vec(-d,4.062,z),vec(-d,4.281,z),8);
      for(let j=0;j<4;j++)pipe(iron,.103,vec(-d,4.11+j*.04,z),vec(-d,4.135+j*.04,z),12);
    }
    box(dark,19,4.273,z,3.938,.076,.074);
    bar(iron,.035,vec(-20.76,4.31,z),vec(-18.64,4.762,z*.68),vec(-20.57,5.19,z*.55));
    pipe(steel,.024,vec(-18.64,4.764,z*.68),vec(-20.53,5.052,z*.55));
    pipe(iron,.033,vec(-18.635,4.755,0),vec(-18.635,4.755,z*.68));
    pipe(steel,.047,vec(-20.536,5.076,z*.55),vec(-20.536,5.19,z*.55));
    const x=-20.54+.137*s;
    bar(iron,.025,vec(x,5.05,-1.02),vec(x,5.223,-.778),vec(x,5.223,.778),vec(x,5.05,1.02));
  }
  box(dark,22.42,2.47,0,.10,2.67,2.504);
  // Shared end bogies, flexible gangways and the passenger stock.
  function car(d,index){
    const len=18.39,center=d+len/2;
    const id=words(String(index),'#ffffff');
    box(dark,d-.153,2,0,.41,2.48,2.46);
    for(let j=0;j<5;j++)box(rubber,d-.301+.07*j,2.13,0,.041,2.627,2.591);
    box(dark,center,.864,0,len,.4,2.42);
    box(iron,center,.605,0,len-4.10,.473,2.497);
    box(grey,center,.746,0,len-4.14,.334,2.628);
    box(white,center,2.094,0,len*.999,2.12,2.428);
    for(const side of sides){
      const arc=(a)=>[2.115+1.407*signed(cos(a),.468),side*1.45*signed(sin(a),.468)];
      const edges=[0,.57,1.305,1.583,1.609,1.628,2.124,PI];
      for(const [j,m] of [grey,blue,blue,blue,white,white,grey].entries()){
        grid(m,1,8,(u,v)=>vec(-d-u*len,...arc(edges[j]*(1-v)+edges[j+1]*v)),side<0);
      }
      box(blue,center,2.589,1.371*side,len,.991,.18);
      box(teal,center,2.074,1.379*side,len,.064,.166);
      box(white,center,1.554,1.379*side,len,.984,.154);
      for(let j=0;j<9;j++){
        const x=d+2.438+j*1.72;
        const pane=(m,w,h,z)=>shape(m,(x,y)=>vec(-x,y,side*(z-.026*(y-2.594)**2)),x,2.592,w,h,.076,16);
        pane(rubber,1.513,.806,1.472);
        pane(glass,1.452,.748,1.48);
        box(iron,x,2.91,side*1.482,1.328,.016,.01);
        box(iron,x,.613,side*1.311,.021,.43,.025);
        box(dark,x+.25,.732,side*1.317,.148,.022,.024);
      }
      const door=d+.649;
      box(iron,door,2.06,side*1.47,.87,2.083,.047);
      box(white,door,2.06,side*1.495,.817,2.044,.023);
      shape(rubber,(x,y)=>vec(-x,y,side*1.512),door,2.508,.517,.826,.101,12);
      shape(glass,(x,y)=>vec(-x,y,side*1.518),door,2.508,.477,.781,.092,12);
      box(steel,door,1.024,side*1.449,.814,.058,.209);
      box(dark,d+1.38,2.589,side*1.47,.31,.32,.049);
      box(iron,d+1.34,1.793,side*1.455,.191,.105,.045);
      grid(logo,1,1,(u,v)=>vec(-d-len+1.395+(u-.5)*1.226*side,1.302+.485*v,1.469*side),side<0);
      {
        grid(id,1,1,(u,v)=>vec(-d-1.38+(u-.5)*.544*side,2.489+.20*v,1.511*side),side<0);
      }
    }
    bogie(d+len+.149,false);
  }
  bogie(24.803,false);
  for(let i=0;i<6;i++)car(22.79+18.70*i,i+1);
  for(const [m,b] of bins){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    // Gradual darkening towards the rails and under the skirts.
    if(!m.map && m!==light){
      const c=new Uint8Array(b.p.length);
      for(let i=0;i<b.p.length;i+=3) {
        const y=b.p[i+1], z=abs(b.p[i+2]);
        const a=1-Math.min(1,Math.max(0,(y-.28)/1.34));
        const shade=(1-a*a*(.39+.28*(1-Math.min(1,z/1.40))))*(1-.29*Math.max(0,-b.n[i+1]));
        c[i]=c[i+1]=c[i+2]=Math.round(shade*255);
      }
      g.setAttribute('color',new T.Uint8BufferAttribute(c,3,true));m.vertexColors=true;
    }
    if(m.map)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    g.setIndex(b.i);
    const mesh=new T.Mesh(g,m);
    mesh.castShadow=!m.map;mesh.receiveShadow=true;train.add(mesh);
  }
  return train;
}
