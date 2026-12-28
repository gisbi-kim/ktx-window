// CPU fallback for devices with WebGL disabled.
export class LightRide{
 constructor(assets,out){
   this.a=assets; const c=document.createElement('canvas');out.append(c);
   this.ctx=c.getContext('2d',{alpha:false});
   for(const id of ['cabin','portrait','square']){
      const ref=assets[id],m=document.createElement('canvas');m.width=ref.width;m.height=ref.height;
      let g=m.getContext('2d');g.drawImage(ref,0,0);
      const pixels=g.getImageData(0,0,m.width,m.height),d=pixels.data;
      for(let i=0;i<d.length;i+=4){
        let q=Math.max(d[i],d[i+2]);
        if(d[i+1]>q+96)d[i+3]=0;
        else d[i+1]=Math.min(d[i+1],q+4);
      }
      g.putImageData(pixels,0,0);
      this[id]=m;
   }
 }
 resize(s){
   const d=Math.min(1.5,devicePixelRatio);
   this.ctx.canvas.width=s.w*d;this.ctx.canvas.height=s.h*d;
   this.ctx.setTransform(d,0,0,d,0,0);
 }
 draw(s){
   const {w,h,time,view,profile:p,travel,sceneryPos,panX,panY}=s,ratio=w/h,portrait=ratio<.765,square=!portrait&&ratio<1.31;
   const ctx=this.ctx,img=this.a[p.src];
   const dh=Math.max(h,w/2.5)*(view?1.05:.88);
   const dw=dh*3,y=h*.45-dh*(.48+panY*.42);
   const x=w*.5-dw*(.5+.34*(sceneryPos-.5)+panX*.27);
   function tiles(left,top,sy,sh,hh){
     const first=Math.floor(-left/dw),last=Math.floor((w-left)/dw);
     for(let j=first;j<=last;j++){
       const mirrored=j%2!==0;
       ctx.save();ctx.translate(left+j*dw+(mirrored?dw:0),top);
       if(mirrored)ctx.scale(-1,1);
       ctx.drawImage(img,0,sy,img.width,sh,0,0,dw+1,hh+1);ctx.restore();
     }
   }
   ctx.fillStyle='#559ee4';ctx.fillRect(0,0,w,h);
   tiles(x,y,0,img.height,dh);
   const top=y+p.edge*dh;
   for(let i=0;i<36;i++){
      const f=i/36,dx=travel*h*(p.water?.0037:.0092)*f;
      tiles(x-dx,top+f*dh*(1-p.edge),img.height*(p.edge+f*(1-p.edge)),img.height*(1-p.edge)/36,dh*(1-p.edge)/36);
   }
   if(!p.water){
    ctx.save();
    if(p.winter)ctx.filter='grayscale(1) brightness(1.8)';
    else if(p.autumn)ctx.filter='sepia(.7) saturate(1.7) hue-rotate(-18deg)';
    for(let j=0;j<6;j++){
     let z=j%2?95:45;
     let tx=(((j*173-travel)%535+535)%535-268)*h/z+w*.5;
     let size=15*h/z;
     if(tx<w&&tx>-size)ctx.drawImage(this.a.trees,j%2?510:1060,0,528,724,tx,top+6*h/z-size,size*.8,size);
    }
    ctx.restore();
   }
   const pole=w*.5+h*(((travel+76)%220+220)%220-110)/21;
   ctx.fillStyle='#4138316b';ctx.fillRect(w-pole,0,h*.042,h);
   if(view)return;
   const photo=portrait?this.portrait:square?this.square:this.cabin;
   const scale=portrait?.563:square?1:1.777;
   const k=1.009+Math.abs(panX)*.53+Math.abs(panY)*1.08;
   const a=Math.max(w,Math.min(h*scale,w*1.23))*k;
   const b=Math.max(h,Math.min(w/scale,h*1.2))*k;
   ctx.drawImage(photo,(w-a)*.5-w*panX*.17,(h-b)*.5-h*panY*.23+Math.sin(time*2)*.001*h,a,b);
 }
}
