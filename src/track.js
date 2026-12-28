/**
 * Side-running KTX viaduct. Metres, Y-up, train moves toward +X.
 * Geometry is baked per repeating module, with its own precise wrap period.
 */
export function makeTrack(T) {
  const group = new T.Group();
  group.name = 'Gyeongbu • Viaduct';
  const sides = [-1, 1], up = new T.Vector3(0,1,0);
  const cube = new T.BoxGeometry(), tube = new T.CylinderGeometry(1,1,1,8);
  const mat = new T.Matrix4(), normalMat = new T.Matrix3(), pt = new T.Vector3();
  const quat = new T.Quaternion(), col = new T.Color();
  let pos = [], norm = [], colors = [], ix = [];

  // Bake the static parts for one instance, using a single draw per assembly.
  function add(shape, tint, x, y, z, w, h, d, direction) {
    if (direction) quat.setFromUnitVectors(up, direction.normalize());
    else quat.identity();
    mat.compose(new T.Vector3(x,y,z), quat, new T.Vector3(w,h,d));
    normalMat.getNormalMatrix(mat); col.set(tint);
    const offset = pos.length / 3;
    for (let i=0;i<shape.attributes.position.count;i++) {
      pt.fromBufferAttribute(shape.attributes.position,i).applyMatrix4(mat);
      pos.push(pt.x,pt.y,pt.z);
      pt.fromBufferAttribute(shape.attributes.normal,i).applyNormalMatrix(normalMat);
      norm.push(pt.x,pt.y,pt.z); colors.push(col.r,col.g,col.b);
    }
    for (const n of shape.index.array) ix.push(n+offset);
  }
  function box(t,x,y,z,w,h,d) {add(cube,t,x,y,z,w,h,d);}
  function rod(t,r,x,y,z,X,Y,Z) {
    const dir = new T.Vector3(X-x,Y-y,Z-z);
    add(tube,t,(x+X)/2,(y+Y)/2,(z+Z)/2,r,dir.length(),r,dir);
  }
  function batch(name, from=0, step=1, count=1, settings={}) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(ix);
    pos=[]; norm=[]; colors=[]; ix=[];
    const m = new T.MeshStandardMaterial({vertexColors:true,roughness:.77,...settings});
    const mesh = count > 1 ? new T.InstancedMesh(g,m,count) : new T.Mesh(g,m);
    if (count > 1) for(let i=0;i<count;i++)mesh.setMatrixAt(i,mat.makeTranslation(from+i*step,0,0));
    mesh.name = name; mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  }
  const L = 600, X = -215, rail = .7535, pitch = .625;
  // Structural concrete box girder, cable trunking and low parapets.
  box(0x858582,X,-.78,0,L,.62,7.68);
  box(0x6a6d6e,X,-1.155,0,L,.13,7.32);
  box(0x595e62,X,-1.29,0,L,.21,6.21);
  box(0x74777a,X,-1.99,0,L,1.35,4.96);
  box(0x616466,X,-2.748,0,L,.23,5.25);
  box(0x514a44,X,-.38,0,L,.20,5);
  for(const s of sides){
    box(0x888783,X,-.338,3.127*s,L,.29,1.32);
    box(0x626664,X,-.201,3.105*s,L,.041,1.29);
    box(0xb8b8ae,X,-.158,2.502*s,L,.235,.18);
    box(0x5a5d5b,X,-.167,3.775*s,L,.61,.19);
    box(0xb2b6b5,X,-.116,3.79*s,L,.50,.228);
    box(0xd2d2c9,X,.151,3.79*s,L,.042,.247);
    box(0x646968,X,-.301,3.91*s,L,.06,.032);
    box(0x969894,X,-.371,3.91*s,L,.068,.09);
  }
  batch('Viaduct • deck and parapets');
  for (const s of sides){
    box(0xa4a49c,0,-.145,2.91*s,2.484,.075,.60);
    box(0x989994,0,-.145,3.466*s,2.484,.075,.47);
    box(0x94978f,0,-.03,3.909*s,.023,.25,.011);
    box(0x676964,0,-.781,3.844*s,.023,.61,.011);
    box(0x6a6f70,0,.048,3.918*s,.055,.05,.012);
  }
  const joints = batch('Cable duct plates',-515,2.5,242);
  box(0x7b807f,0,-3.01,0,2.41,.46,4.76);
  box(0x7b807f,0,-3.48,0,2.3,.58,4.12);
  box(0x747977,0,-10.6,0,2.08,13.7,3.37);
  for(const s of sides)box(0x545655,.03,-2.843,s*1.66,.88,.31,.60);
  const piers=batch('Viaduct piers',-508,27.5,23);

  // UIC60 rail sections. The innermost running edges are 1435 mm apart.
  for(const s of sides) {
    box(0x473934,X,-.163,s*rail,L,.018,.154);
    box(0x5d4840,X,-.148,s*rail,L,.012,.102);
    box(0x654437,X,-.092,s*rail,L,.103,.022);
    box(0x735549,X,-.048,s*rail,L,.016,.056);
    box(0x514944,X,-.023,s*rail,L,.035,.072);
    box(0xbebcb2,X,-.004,s*rail,L,.008,.070);
  }
  batch('Steel rail profile',0,1,1,{roughness:.38,metalness:.57});

  // Each passing sleeper has a waist, tapered shoulders, rubber pads and clips.
  box(0x888781,0,-.273,0,.279,.119,2.6);
  box(0x8e8d86,0,-.217,0,.234,.034,2.56);
  for(const s of sides){
    box(0xaaa79c,0,-.202,s*.863,.235,.038,.748);
    box(0x383635,0,-.177,s*rail,.213,.011,.327);
    for(const c of sides) {
      box(0x5c4a40,0,-.159,s*rail+c*.133,.125,.047,.058);
      box(0x816151,0,-.136,s*rail+c*.099,.089,.018,.077);
    }
  }
  const ties = batch('Prestressed sleepers • W clips',-150,pitch,289);
  box(0x8e8d86,0,-.245,0,.256,.125,2.58);
  const farTies = batch('Distant sleepers',-515,pitch,656);
  for(let i=584;i<656;i++) farTies.setMatrixAt(i,mat.makeTranslation(30.625+(i-584)*pitch,0,0));

  // Cellular aggregate, fine grain, rust wash, and ambient occlusion at the rail.
  // A second mipmapped atlas integrates the sleeper profile over a moving shutter.
  const N=512, cells=100, dark = new Uint8Array(N*N*4), lit=dark.slice();
  let seed=1163;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const points=new Float32Array(cells*cells*3);
  for(let k=0;k<points.length;k++)points[k]=noise();
  function tex(bytes,w,h) {
    const map=new T.DataTexture(bytes,w,h,T.RGBAFormat);
    map.colorSpace=T.SRGBColorSpace;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;
    map.wrapS=T.RepeatWrapping;
    map.anisotropy=4; map.needsUpdate=true;
    return map;
  }
  for(let j=0;j<N;j++){
    const z=Math.abs((j/N-.5)*5), R=Math.abs(z-rail);
    const ao=1-.46*Math.exp(-R*R*20)-.32*Math.exp(-Math.abs(z-2.5)*8);
    for(let i=0;i<N;i++){
      const u=i*cells/N, v=j*cells/N;
      let a=99,b=99,t=0,h=0;
      for(let y=Math.floor(v)-1;y<=Math.floor(v)+1;y++)for(let x=Math.floor(u)-1;x<=Math.floor(u)+1;x++){
        const off=3*((y+cells)%cells*cells+(x+cells)%cells);
        const dx=x+points[off]-u,dy=y+points[off+1]-v;
        const d=dx*dx+dy*dy;
        if(d<a){b=a;a=d;t=points[off+2];h=dy-dx;}
        else if(d<b)b=d;
      }
      const k=(j*N+i)*4;
      const g=(51+81*t+44*h+29*noise())*(.55+.45*Math.min(1,(b-a)*8))*ao;
      const f=Math.abs(((i+32)%64)-32)/64*pitch;
      const sleeper = z<1.3&&f<.135;
      const l=sleeper?(R<.17?53:(f<.106?140:74))*(.78+.3*ao):g;
      for (let c=0;c<3;c++) {
        const chroma=c===0?4+6*(1-ao):c===1?-1:-6;
        dark[k+c]=Math.max(0,Math.min(255,g+chroma));
        lit[k+c]=Math.max(0,Math.min(255,l+chroma));
      }
      dark[k+3]=lit[k+3]=255;
    }
  }
  // Circular low-pass filter along the line of travel to avoid sleeper strobing.
  const moving=lit.slice();
  for(let j=0;j<N;j++)for(let c=0;c<3;c++) {
    const at=i=>lit[(j*N+((i+N)%N))*4+c];
    let sum=0;
    for(let i=-31;i<=31;i++)sum+=at(i);
    for(let i=0;i<N;i++){
      const k=(j*N+i)*4+c;
      moving[k]=.88*sum/63+.12*lit[k];
      sum+=at(i+32)-at(i-31);
    }
  }
  const crisp=tex(dark,N,N),blurred=tex(moving,N,N);
  crisp.repeat.x=blurred.repeat.x=L/5;
  const bed=new T.Mesh(new T.PlaneGeometry(L,5),new T.MeshStandardMaterial({map:crisp,roughness:.99}));
  bed.position.set(X,-.278,0); bed.rotation.x=-Math.PI/2;
  bed.name='Ballast'; bed.receiveShadow=true;group.add(bed);

  // Soft grounding under the rake even when renderer shadows are disabled.
  const shadowData=new Uint8Array(1024*64*4);
  const sat=x=>Math.max(0,Math.min(1,x));
  for(let j=0;j<64;j++)for(let i=0;i<1024;i++) {
    const x=142*i/1023-140, z=Math.abs(2*j/63-1)*2.5;
    const shape=sat((-x+1)/5)*sat((140+x)/4);
    const opacity=shape*Math.pow(sat((2.25-z)/1.52),1.35);
    shadowData[(j*1024+i)*4+3]=199*opacity;
  }
  const shadowMap=tex(shadowData,1024,64);
  shadowMap.wrapS=T.ClampToEdgeWrapping;
  const contactShadow = new T.Mesh(new T.PlaneGeometry(142,5),new T.MeshBasicMaterial({
    map:shadowMap, transparent:true,depthWrite:false
  }));
  contactShadow.position.set(-69,-.119,0);contactShadow.rotation.x=-Math.PI/2;
  contactShadow.name='Underbody occlusion';group.add(contactShadow);
  group.userData.contactShadow=contactShadow;

  // Hot-dip galvanized H beam, galvanized anchor plates, twin ribbed insulators,
  // registration arm and suspended contact wire, one set per 55 metre span.
  const zinc=0x888e90, light=0xb3babe, steel=0x656a6d, darkSteel=0x41464b, ceramic=0x506268;
  const Z=-3.2;
  box(0xa2a399,0,.168,Z,.618,.605,.636);
  box(0x53575a,0,.487,Z,.52,.06,.51);
  box(zinc,0,4.183,Z,.035,7.38,.277);
  for(const s of sides){
    box(light,0,4.183,Z+s*.14,.235,7.38,.025);
    for(const k of sides)rod(steel,.026,.188*s,.48,Z+k*.166,.188*s,.568,Z+k*.166);
  }
  box(steel,0,7.89,Z,.25,.044,.328);
  for(const y of [.86,1.22,1.58]) {
    box(0xc9993e,0,y,Z,.241,.164,.316);
    box(0x454343,0,y-.151,Z,.24,.14,.315);
  }
  for(const y of [5.51,6.92]) {
    box(steel,0,y,Z,.315,.148,.342);
    box(light,0,y+.043,Z,.321,.025,.351);
    rod(steel,.064,0,y,Z+.15,0,y,Z+.433);
  }
  function insulator(y,z,dy,dz) {
    rod(ceramic,.061,0,y,z,0,y+dy,z+dz);
    for(let i=0;i<8;i++){
      const u=i/8;
      rod(ceramic,.122,0,y+dy*u,z+dz*u,0,y+dy*(u+.045),z+dz*(u+.045));
    }
  }
  rod(zinc,.043,0,5.51,-2.82,0,6.79,.372);
  rod(steel,.027,0,6.92,-2.82,0,6.655,.04);
  insulator(5.58,-2.65,.207,.516);
  insulator(6.901,-2.65,-.048,.54);
  rod(light,.029,0,5.815,-2.09,0,5.815,.349);
  rod(steel,.018,0,6.54,-.246,0,5.815,-.306);
  rod(steel,.019,0,5.81,-.927,0,5.25,0);
  rod(steel,.017,0,6.658,0,0,5.25,0);
  for(const p of [[5.815,-2.059],[5.815,-.94],[6.654,0],[5.25,0]])box(steel,0,p[0],p[1],.118,.081,.10);
  rod(steel,.039,0,7.517,Z,0,7.517,-4.011);
  insulator(7.516,-3.92,.423,0);
  const masts = batch('Catenary supports',-505,55,13,{metalness:.23,roughness:.53});
  const top=u=>6.655-4*.71*u*(1-u);
  for(let j=0;j<10;j++) {
    const x=5.5*j;
    rod(darkSteel,.013,x,top(j/10),0,x+5.5,top((j+1)/10),0);
    if(j>0)rod(steel,.007,x,top(j/10),0,x,5.25,0);
    rod(darkSteel,.017,x,top(j/10)+1.3,-3.92,x+5.5,top((j+1)/10)+1.3,-3.92);
  }
  rod(0x544237,.016,0,5.25,0,55,5.25,0);
  const wires=batch('Messenger and contact wires',-505,55,13);

  cube.dispose(); tube.dispose();
  let last,stamp=0,speed=0;
  function update(distance) {
    const now=performance.now(), dt=Math.max(.002,(now-stamp)/1000);
    if (last!==undefined) {
      const v=Math.min(100,Math.abs(distance-last)/dt);
      speed += (v-speed)*Math.min(1,dt*11);
    }
    last=distance;stamp=now;
    const fast=speed> (ties.visible?10:5);
    ties.visible=farTies.visible=!fast;
    ties.position.x=farTies.position.x=-(distance%pitch);
    piers.position.x=-(distance%27.5);
    joints.position.x=-(distance%2.5);
    masts.position.x=wires.position.x=-(distance%55);
    bed.material.map=fast?blurred:crisp;
    bed.material.map.offset.x=(distance%5)/5;
    bed.position.y=fast?-.184:-.278;
  }
  return {group,update};
}
