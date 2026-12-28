import * as T from 'three';
import {makeTrain} from './ktx.js';
import {makeTrack} from './track.js';

export class Outside {
 constructor(renderer,imgs){
   const sc=this.world=new T.Scene();
   this.renderer=renderer;
   this.cam=new T.PerspectiveCamera(23,1.8,.18,700);
   this.train=makeTrain(T);
   this.track=makeTrack(T);
   sc.add(this.train,this.track.group);
   this.sun=new T.DirectionalLight(0xffeed9,2.32);
   this.sun.position.set(5,7,3);
   this.sky=new T.HemisphereLight(0xd6e6ff,0x938581,1.01);
   const rim=this.rim=new T.DirectionalLight(0xb1d6ff,1.07);rim.position.set(-5,6,-1);
   sc.add(this.sun,this.sky,rim);
   sc.fog=new T.FogExp2(0xc0dcfa,.0061);
   this.imgs=imgs;
   sc.environmentIntensity=.46;
 }
 draw(s,zoom){
    const {profile,panX,panY,w,h,time,distance}=s,ar=w/h;
    let c=this.cam,scene=this.world;
    if(scene.environment?.image!==this.imgs[profile.src]){
     scene.environment?.dispose();
     const t=scene.environment=new T.Texture(this.imgs[profile.src]);
     t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;
    }
    this.sun.color.set(profile.dusk?0xffb978:0xffefd8);
    this.sun.intensity=profile.dusk?1.83:2.13;
    this.sky.intensity=profile.dusk?.82:1.15;
    scene.fog.color.set(profile.dusk?0xffd5b2:0xc0dcfa);
    // View the opposite side of the train without mirroring bodywork or logos.
    const direction=s.route.direction,orbitPan=panX*direction;
    this.sun.position.z=3*direction;
    this.rim.position.z=-direction;
    this.track.group.scale.z=direction;
    this.track.update(distance);
    let arc=.62+orbitPan*.98;
    arc=Math.max(.24,arc);
    const focus=-6-Math.max(0,orbitPan-.36)*37;
    const range=21.1*zoom;
    c.aspect=ar;
    c.fov=ar<1?Math.min(75,34/ar):Math.max(20,35/ar);
    c.position.set(focus+Math.cos(arc)*range,Math.max(1.3,3.23+panY*16)+.04*Math.sin(time*.85),direction*Math.sin(arc)*range);
    c.lookAt(focus,2.08,0);
    c.updateProjectionMatrix();
    this.train.position.y=.008*Math.sin(time*10.8);
    this.renderer.clearDepth();
    this.renderer.render(scene,c);
 }
}
