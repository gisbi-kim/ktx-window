// The campus is much closer to the window than a railway panorama. Distances
// are in metres along the road. Each roadside object has its own projection.
function layer(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function clearWindow(image){
 const c=layer(image.width,image.height);
 const ctx=c.getContext('2d');
 ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height);
 const d=pixels.data;
 for(let i=0;i<d.length;i+=4){
   const base=Math.max(d[i],d[i+2]);
   const excess=d[i+1]-base;
   if(excess>27){
     d[i+3]=Math.max(0,255-(excess-27)*1.48);
     d[i+1]=base;
   }
 }
 ctx.putImageData(pixels,0,0);
 return c;
}
function stopBoard(p){
 const c=layer(460,900),g=c.getContext('2d');
 const pole=g.createLinearGradient(215,0,245,0);
 ['#383e44','#9ba0a1','#ecece7','#909399','#494f54'].forEach((s,i)=>pole.addColorStop(i/4,s));
 g.fillStyle=pole;g.fillRect(215,235,30,665);
 g.fillStyle='#494f54';g.fillRect(211,845,38,54);
 g.shadowColor='#0007';g.shadowBlur=7;g.shadowOffsetX=6;g.shadowOffsetY=6;
 g.fillStyle='#293848';g.beginPath();g.roundRect(8,8,438,254,23);g.fill();g.shadowColor='transparent';
 g.beginPath();g.roundRect(11,10,431,246,20);g.clip();
 g.fillStyle='#fcfbef';g.fillRect(0,0,460,260);
 g.fillStyle='#094e9d';g.fillRect(0,0,460,97);
 g.fillStyle='#62cef7';g.fillRect(0,93,460,5);
 g.fillStyle='#fff';g.textAlign='left';g.font='800 49px Manrope,sans-serif';
 g.fillText('OLEV',36,70);
 g.textAlign='right';g.fillText(p.code,415,70);
 g.fillStyle='#172a3f';g.textAlign='center';g.font='700 58px Noto,sans-serif';
 g.fillText(p.name,227,182,393);
 g.font='800 27px Manrope,sans-serif';g.fillStyle='#36516c';g.fillText('KAIST   CAMPUS   SHUTTLE',227,230);
 return c;
}
function shadow(g,x,y,r){
 g.save();g.translate(x,y);g.scale(r,r*.07);
 const fog=g.createRadialGradient(0,0,0,0,0,1);
 fog.addColorStop(0,'#151b2490');fog.addColorStop(1,'#151b2400');
 g.fillStyle=fog;g.fillRect(-1,-1,2,2);g.restore();
}
export class ShuttleScene{
 constructor(assets,out){
   this.assets=assets;
   this.signs=new Map();
   const canvas=document.createElement('canvas');out.append(canvas);
   this.ctx=canvas.getContext('2d',{alpha:false});
   this.frames=['busphone','bussquare','buswide'].map(k=>clearWindow(assets[k]));
 }
 resize(s){
   const d=Math.min(2,devicePixelRatio,Math.sqrt(2700000/(s.w*s.h)));
   const c=this.ctx.canvas;
   c.width=Math.round(s.w*d);c.height=Math.round(s.h*d);
   this.ctx.setTransform(c.width/s.w,0,0,c.height/s.h,0,0);
 }
 draw(s){
   const {w,h,view,sceneryPos,profile:p,panX,panY,time,speed}=s;
   const g=this.ctx,aspect=w/h,frame=aspect<.755?0:aspect<1.34?1:2;
   const shake=(Math.sin(time*3.9)+.52*Math.cos(time*11.7)+.25*Math.sin(time*28.3))*speed/22;
   const cabin=this.frames[frame];
   const focusX=w*(frame===0&&!view?.46:.5)-panX*h*.39;
   const focusY=h*((view?.5:[.461,.466,.434][frame])+shake*.0017-panY*.55);
   // Frame the centre of the panorama in the bus glass at every aspect ratio.
   const height=Math.max(h*(view?1.04:[.522,.603,.735][frame]),w/(view?2.5:2.48));
   const width=height*3;
   const top=focusY-height*(view?.49:.45);
   const span=Math.min(.56,1-w/width+(view?0:.091));
   const screenX=f=>focusX-width*(.5+(f-.5)*span);
   const paint=(place,position)=>{
     const img=this.assets[place.src];
     const x=screenX(position);
     g.drawImage(img,x,top,width,height);
     // Extend the edge on unusually wide screens and while looking sideways.
     if(x>0||x+width<w){
       g.save();g.scale(-1,1);
       if(x>0)g.drawImage(img,-x,top,width,height);
       if(x+width<w)g.drawImage(img,-x-2*width,top,width,height);
       g.restore();
     }
     const bottom=top+height;
     if(bottom<h)g.drawImage(img,0,img.height-2,img.width,2,0,bottom-1,w,h-bottom+1);
   };
   g.fillStyle='#9bc9e6';g.fillRect(0,0,w,h);
   paint(p,sceneryPos);
   // Cross the short gaps between panoramas in the shade of the roadside trees.
   const blend=Math.max(0,(s.elapsed-23.18)/.82);
   if(blend){
     g.globalAlpha=blend*blend*(3-2*blend);
     paint(s.next,s.route.direction===1?0:1);
     g.globalAlpha=1;
   }
   const length=p.speed/3.6*(p.code?16:24),at=(sceneryPos-.5)*length;
   const projection=Math.min(h,w*1.15);
   // Keep the same roadside trees across the join between two stretches.
   // Their angular speed follows the integrated distance, including braking.
   const direction=s.route.direction;
   const previous=s.route.profiles[(s.idx+s.route.profiles.length-1)%s.route.profiles.length];
   const tree=(offset,depth,blossom,metres,mirror)=>{
     const size=projection*metres/depth;
     const img=blossom?this.assets.blossoms:this.assets.zelkova;
     const width=size*img.width/img.height;
     const x=focusX+(offset-at)*projection/depth-panX*projection*.22;
     if(x<-width*.55||x>w+width*.55)return;
     const y=top+height*(.776+(15-depth)*.009);
     shadow(g,x,y,size*.28);
     g.save();g.translate(x,y);
     if(mirror)g.scale(-1,1);
     g.drawImage(img,-width*.5,-size*.989,width,size);
     g.restore();
   };
   for(const frac of [-.31,-.17,.17,.31]){
     const n=(s.idx+2*direction+(frac>0?1:0)+12)%3;
     const large=Math.abs(frac)>.2;
     tree(length*frac,large?14:12,large&&n!==0,large?8.6:9+n,frac<0);
   }
   const roadside=(t,edge)=>{
     const n=t.src.charCodeAt(1);
     // One tree offset from each scene boundary to keep a clear opening view.
     tree(direction*(edge-6),8.4,n%2===0,10.4,n%3===1);
   };
   roadside(p,length/2);
   roadside(previous,-length/2);
   if(p.code){
     const scale=Math.min(h*.415,w*.61);
     const side=p.src==='kaimaru'||p.src==='creative'?-1:1;
     const x=focusX+side*Math.min(w*.245,scale*1.1)-at*scale*.36-panX*scale*.64;
     const y=top+height*.847;
     if(x>-scale*.3&&x<w+scale*.3){
       if(!this.signs.has(p))this.signs.set(p,stopBoard(p));
       shadow(g,x,y,scale*.13);
       g.drawImage(this.signs.get(p),x-scale*.256,y-scale,scale*.512,scale);
     }
   }
   if(view)return;
   const reflections=g.createLinearGradient(0,h*.5,w,h*.28);
   reflections.addColorStop(0,'#c2eaff21');reflections.addColorStop(.16,'#fffbef06');
   reflections.addColorStop(.71,'#ffffff00');reflections.addColorStop(.91,'#fff5e31b');
   reflections.addColorStop(1,'#2e485924');g.fillStyle=reflections;g.fillRect(0,0,w,h);
   const zoom=1.006+Math.abs(panX)*.76+Math.abs(panY)*.83;
   const cw=w*zoom,ch=h*zoom;
   g.drawImage(cabin,(w-cw)/2-w*panX*.365,(h-ch)/2-h*panY*.39+h*shake*.001,cw,ch);
   const shade=Math.max(0,Math.cos(.54*at+1.8))*.052+blend*(1-blend)*.36;
   g.fillStyle='rgba(18,30,55,'+shade+')';g.fillRect(0,0,w,h);
 }
}
