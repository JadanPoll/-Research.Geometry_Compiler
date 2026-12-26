/* On-demand WebGL viewport. Camera navigation never rebuilds mesh buffers. */
(function(root){
'use strict';
const {add,sub,mul,dot,cross,norm,normal,triangles,rayHit}=root.Geometry;
class Viewport{
 constructor(canvas,onPick,onStatus){
  this.canvas=canvas;this.pick=onPick;this.status=onStatus;this.yaw=.85;this.pitch=.55;this.distance=65;this.target=[0,0,0];this.mesh=null;this.face=null;this.points=new Map();this.frame=0;this.navigation="trackpad";this.keymap="blender";this.orthographic=false;this.appearance="fusion";this.selected=true;this.visible=true;this.gridVisible=true;this.dragMode="orbit";this.precisionTouch=false;this.precisionSpeed=.5;this.precisionDragLock=false;this.precisionCursor=null;this.precisionCursorEl=null;
  const g=this.gl=canvas.getContext('webgl',{antialias:true,alpha:false});
  if(!g)throw Error('WebGL unavailable');
  const shader=(type,src)=>{let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s};
  const p=this.program=g.createProgram();
  g.attachShader(p,shader(g.VERTEX_SHADER,`
   attribute vec3 pos; attribute vec3 nor; attribute vec3 col;
   uniform vec3 eye; uniform vec3 rightV; uniform vec3 upV; uniform vec3 forwardV; uniform float aspect; uniform vec2 clip; uniform vec2 orthoClip; uniform float ortho; uniform float distanceV; uniform vec2 outlineOffset;
   varying mediump vec3 vWorldPos; varying mediump vec3 vNormal; varying mediump vec3 vColor; varying mediump float vHasNormal; varying mediump vec3 vEyeDirection;
   void main(){vec3 v=pos-eye;float z=dot(v,forwardV);float f=2.1;
    if(ortho>0.5)gl_Position=vec4(dot(v,rightV)*f/aspect/distanceV,dot(v,upV)*f/distanceV,orthoClip.x*z+orthoClip.y,1.0);
    else gl_Position=vec4(dot(v,rightV)*f/aspect,dot(v,upV)*f,clip.x*z+clip.y,z);
    vWorldPos=pos;vEyeDirection=normalize(eye-pos);vHasNormal=length(nor)<0.1?0.0:1.0;vNormal=vHasNormal>0.5?normalize(nor):vec3(0.0,0.0,1.0);vColor=col;
    gl_Position.xy+=outlineOffset*gl_Position.w;
   }`));
  g.attachShader(p,shader(g.FRAGMENT_SHADER,`precision mediump float;
   uniform float outline;uniform float workshop;
   varying mediump vec3 vWorldPos;varying mediump vec3 vNormal;varying mediump vec3 vColor;varying mediump float vHasNormal;varying mediump vec3 vEyeDirection;
   vec3 toneMap(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}
   void main(){
    if(outline>0.5){gl_FragColor=vec4(1.0,0.46,0.08,1.0);return;}
    vec3 base=max(vColor,vec3(0.0));
    if(workshop<0.5||vHasNormal<0.5){float l=vHasNormal<0.5?1.0:0.38+0.62*abs(dot(normalize(vNormal),normalize(vec3(0.4,-0.6,1.0))));gl_FragColor=vec4(base*l,1.0);return;}
    vec3 nor=normalize(vNormal),eyeDir=normalize(vEyeDirection);
    vec3 key=normalize(vec3(0.45,-0.55,0.85)),back=normalize(vec3(-0.6,0.6,0.4));
    float hemi=clamp(nor.z*0.5+0.5,0.0,1.0);
    vec3 ambient=mix(vec3(0.24,0.22,0.20),vec3(0.78,0.84,0.90),hemi);
    float diffuse=clamp((dot(nor,key)+0.22)/1.22,0.0,1.0);
    float spec=pow(max(dot(nor,normalize(key+eyeDir)),0.0),48.0);
    float rim=pow(1.0-max(dot(nor,eyeDir),0.0),2.2)*max(dot(nor,back),0.0);
    float variation=(sin(vWorldPos.x*1.37+sin(vWorldPos.y*1.73))*sin(vWorldPos.y*1.09))*0.022;
    float contact=1.0-0.22*(1.0-smoothstep(0.015,0.20,vWorldPos.z));
    vec3 lit=base*(ambient*0.72+vec3(1.10,1.00,0.88)*diffuse*0.82);
    lit+=vec3(0.72,0.82,0.94)*spec*0.22+vec3(0.20,0.34,0.48)*rim*0.16;
    lit*=contact*(1.0+variation);
    gl_FragColor=vec4(pow(toneMap(lit),vec3(1.0/2.2)),1.0);
   }`));
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
  this.attrs=['pos','nor','col'].map(n=>g.getAttribLocation(p,n));this.uni=Object.fromEntries(['eye','rightV','upV','forwardV','aspect','clip','orthoClip','ortho','distanceV','outlineOffset','outline','workshop'].map(n=>[n,g.getUniformLocation(p,n)]));
  this.buffers=[g.createBuffer(),g.createBuffer(),g.createBuffer(),g.createBuffer(),g.createBuffer()];
  this.setAppearance('fusion');g.enable(g.DEPTH_TEST);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.status('Graphics context lost. Reload to restore.')});
  const xy=e=>[e.clientX,e.clientY];
  canvas.addEventListener('pointerdown',e=>{
   e.preventDefault();canvas.setPointerCapture(e.pointerId);
   const start=this.precisionTouch&&e.pointerType==='touch'?this.ensurePrecisionCursor():xy(e);
   this.points.set(e.pointerId,{xy:xy(e),start,button:e.button,type:e.pointerType,moved:false,precision:this.precisionTouch&&e.pointerType==='touch'});
   if(this.points.size>1)for(const p of this.points.values())p.moved=true;
  });
  canvas.addEventListener('pointermove',e=>{
   const p=this.points.get(e.pointerId);if(!p)return;
   const old=p.xy,now=xy(e),dx=now[0]-old[0],dy=now[1]-old[1];
   const other=[...this.points.entries()].find(([id])=>id!==e.pointerId)?.[1];
   if(p.precision&&!other){
    const before=this.precisionCursor?{...this.precisionCursor}:this.ensurePrecisionCursor();
    const rect=this.canvas.getBoundingClientRect(),speed=this.precisionSpeed;
    this.precisionCursor={x:Math.max(rect.left+6,Math.min(rect.right-6,before.x+dx*speed)),
      y:Math.max(rect.top+6,Math.min(rect.bottom-6,before.y+dy*speed))};
    this.paintPrecisionCursor();
    const moved=Math.hypot(this.precisionCursor.x-p.start[0],this.precisionCursor.y-p.start[1])>3;
    if(this.precisionDragLock&&moved){
     p.moved=true;
     if(this.dragMode==='select'){
      if(!this.selectionBox){this.selectionBox=document.createElement('div');Object.assign(this.selectionBox.style,{position:'fixed',pointerEvents:'none',zIndex:100,border:'1px solid #619cf2',background:'#619cf22b'});document.body.append(this.selectionBox);}
      Object.assign(this.selectionBox.style,{left:Math.min(p.start[0],this.precisionCursor.x)+'px',top:Math.min(p.start[1],this.precisionCursor.y)+'px',width:Math.abs(this.precisionCursor.x-p.start[0])+'px',height:Math.abs(this.precisionCursor.y-p.start[1])+'px'});
     }else{
      const sx=dx*speed,sy=dy*speed;
      const pan=this.dragMode==='pan';
      if(this.dragMode==='zoom')this.zoom(Math.exp(sy*.012));else if(pan)this.pan(sx,sy);else this.orbit(sx,sy);
     }
    }else if(moved)p.moved=true;
    p.xy=now;this.drawSoon();return;
   }
   if(other&&p.type==='touch'){
    // Move the midpoint and adjust the distance independently.
    this.pan(dx/2,dy/2);
    const a=Math.hypot(old[0]-other.xy[0],old[1]-other.xy[1]),b=Math.hypot(now[0]-other.xy[0],now[1]-other.xy[1]);
    if(a>3&&b>3)this.zoom(a/b);
    p.moved=other.moved=true;
   }else if(Math.hypot(now[0]-p.start[0],now[1]-p.start[1])>3||p.moved){
    if(p.type==='mouse'&&p.button===0&&this.dragMode==='select'&&!e.shiftKey){
     if(!this.selectionBox){this.selectionBox=document.createElement('div');Object.assign(this.selectionBox.style,{position:'fixed',pointerEvents:'none',zIndex:100,border:'1px solid #619cf2',background:'#619cf22b'});document.body.append(this.selectionBox);}
     Object.assign(this.selectionBox.style,{left:Math.min(p.start[0],now[0])+'px',top:Math.min(p.start[1],now[1])+'px',width:Math.abs(now[0]-p.start[0])+'px',height:Math.abs(now[1]-p.start[1])+'px'});
     p.moved=true;p.xy=now;return;
    }
    const middle=p.button===1;
    const pan=p.button===2 || (middle ? (this.keymap==='fusion' ? !e.shiftKey : e.shiftKey) : e.shiftKey || this.dragMode==='pan');
    if(!middle&&p.button===0&&this.dragMode==='zoom')this.zoom(Math.exp(dy*.012));
    else if(pan)this.pan(dx,dy);else this.orbit(dx,dy);
    p.moved=true;
   }
   p.xy=now;this.drawSoon();
  });
  const end=e=>{
   const p=this.points.get(e.pointerId);
   const endPoint=p?.precision&&this.precisionCursor?[this.precisionCursor.x,this.precisionCursor.y]:[e.clientX,e.clientY];
   if(this.selectionBox){
    if(p&&e.type==='pointerup'){let hit=null;for(let i=0;i<=4&&hit===null;i++)for(let j=0;j<=4&&hit===null;j++)hit=this.hit(p.start[0]+(endPoint[0]-p.start[0])*i/4,p.start[1]+(endPoint[1]-p.start[1])*j/4);this.pick(hit,{x:endPoint[0],y:endPoint[1],point:this.rayOnPlane(endPoint[0],endPoint[1],0)});}
    this.selectionBox.remove();this.selectionBox=null;
   }else if(p&&!p.moved&&p.button===0&&e.type==='pointerup')this.pick(this.hit(endPoint[0],endPoint[1]),{x:endPoint[0],y:endPoint[1],point:this.rayOnPlane(endPoint[0],endPoint[1],0)});
   this.points.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('lostpointercapture',end);
  canvas.addEventListener('contextmenu',e=>{e.preventDefault();canvas.dispatchEvent(new CustomEvent('geometry-context',{bubbles:true,detail:{x:e.clientX,y:e.clientY}}));});
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();
   const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
   if(this.keymap==='fusion'&&e.shiftKey&&!e.ctrlKey)this.orbit(-e.deltaX*unit,-e.deltaY*unit);
   else if(e.ctrlKey||this.navigation==='mouse')this.zoom(Math.exp(Math.max(-2,Math.min(2,e.deltaY*unit*.001))));
   else this.pan(-e.deltaX*unit,-e.deltaY*unit);
  },{passive:false});
  // Safari reports trackpad pinch through gesture events on some devices.
  let gestureScale=1;
  canvas.addEventListener('gesturestart',e=>{e.preventDefault();gestureScale=e.scale||1;},{passive:false});
  canvas.addEventListener('gesturechange',e=>{
   e.preventDefault();const scale=e.scale||1;this.zoom(gestureScale/scale);gestureScale=scale;
  },{passive:false});
  canvas.addEventListener('gestureend',e=>{e.preventDefault();gestureScale=1;},{passive:false});
  new ResizeObserver(()=>this.drawSoon()).observe(canvas);this.drawSoon();
 }
 setAppearance(name){
  this.appearance=['blender','workshop'].includes(name)?name:'fusion';
  const dark=this.appearance==='blender',workshop=this.appearance==='workshop',g=this.gl;
  g.clearColor(...(workshop?[.082,.114,.133,1]:dark?[.19,.19,.19,1]:[.94,.96,.98,1]));
  const grid=[],vertex=(p,c)=>grid.push(...p,0,0,0,...c);
  for(let i=-40;i<=40;i++){
   const v=i*5,base=dark?(i%4===0?[.32,.32,.32]:[.26,.26,.26]):(i%4===0?[.72,.77,.81]:[.83,.87,.90]);
   const x=i===0?[.67,.28,.25]:base,y=i===0?[.27,.52,.30]:base;
   vertex([v,-200,-.02],y);vertex([v,200,-.02],y);
   vertex([-200,v,-.02],x);vertex([200,v,-.02],x);
  }
  this.upload(2,grid);
  if(this.mesh)this.update(this.mesh,this.face);
  this.drawSoon();
 }
 setVisible(value){this.visible=!!value;this.drawSoon();}
 setGridVisible(value){this.gridVisible=!!value;this.drawSoon();}
 setSelected(value){this.selected=!!value;this.drawSoon();}
 pan(dx,dy){
  const {right,up}=this.camera(),k=this.distance/(Math.max(1,this.canvas.clientHeight)*1.05);
  this.target=add(this.target,add(mul(right,-dx*k),mul(up,dy*k)));this.drawSoon();
 }
 zoom(factor){this.distance=Math.max(1,Math.min(1e7,this.distance*factor));this.drawSoon();}
 orbit(dx,dy){this.yaw-=dx*.008;this.pitch=Math.max(-1.5707,Math.min(1.5707,this.pitch+dy*.008));this.drawSoon();}
 setView(name){
  const angles={front:[-Math.PI/2,0],back:[Math.PI/2,0],right:[0,0],left:[Math.PI,0],top:[-Math.PI/2,1.5707],bottom:[-Math.PI/2,-1.5707],isometric:[.85,.55]};
  if(angles[name]){[this.yaw,this.pitch]=angles[name];this.drawSoon();}
 }
 toggleProjection(){this.orthographic=!this.orthographic;this.drawSoon();}
 setNavigation({navigation=this.navigation,keymap=this.keymap}={}){
  this.navigation=navigation;this.keymap=keymap;
 }
 ensurePrecisionCursor(){
  if(!this.precisionCursor){const r=this.canvas.getBoundingClientRect();this.precisionCursor={x:r.left+r.width/2,y:r.top+r.height/2};}
  return [this.precisionCursor.x,this.precisionCursor.y];
 }
 paintPrecisionCursor(){
  if(!this.precisionTouch||!this.precisionCursor)return;
  if(!this.precisionCursorEl){
   const e=this.precisionCursorEl=document.createElement('div');
   e.setAttribute('aria-hidden','true');
   e.style.cssText='position:fixed;width:20px;height:20px;border:1.5px solid #00a36c;border-radius:50%;transform:translate(-50%,-50%);z-index:10000;pointer-events:none;box-shadow:0 0 0 2px #fff9,0 1px 5px #0008';
   const center=document.createElement('i');center.style.cssText='position:absolute;width:4px;height:4px;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;background:#00a36c';
   e.append(center);document.body.append(e);
  }
  Object.assign(this.precisionCursorEl.style,{left:this.precisionCursor.x+'px',top:this.precisionCursor.y+'px'});
 }
 setPrecisionTouch(on){
  this.precisionTouch=!!on;this.precisionDragLock=false;this.points.clear();
  if(this.precisionTouch){this.ensurePrecisionCursor();this.paintPrecisionCursor();}
  else{this.precisionCursor=null;this.precisionCursorEl?.remove();this.precisionCursorEl=null;this.selectionBox?.remove();this.selectionBox=null;}
  this.drawSoon();return this.precisionTouch;
 }
 setPrecisionSpeed(speed){
  const allowed=[.25,.5,.75,1];
  if(!allowed.includes(Number(speed)))return this.precisionSpeed;
  this.precisionSpeed=Number(speed);return this.precisionSpeed;
 }
 setPrecisionDragLock(on){this.precisionDragLock=!!on&&this.precisionTouch;return this.precisionDragLock;}
 camera(){let dir=[Math.cos(this.pitch)*Math.cos(this.yaw),Math.cos(this.pitch)*Math.sin(this.yaw),Math.sin(this.pitch)];
  let eye=add(this.target,mul(dir,this.distance)),forward=mul(dir,-1),right=norm(cross(forward,[0,0,1])),up=cross(right,forward);return {eye,forward,right,up};}
 upload(i,arr,usage){let g=this.gl,b=new Float32Array(arr);g.bindBuffer(g.ARRAY_BUFFER,this.buffers[i]);g.bufferData(g.ARRAY_BUFFER,b,usage||g.STATIC_DRAW);this.buffers[i].count=b.length/9;}
 updateDynamic(mesh){let fill=[],g=this.gl;
  if(mesh?.vertices?.length&&mesh?.faces?.length){
   const dynTris=triangles(mesh);
   for(const [a,b,c,fi] of dynTris){let f=mesh.faces[fi],n=normal(mesh,f),color=mesh.faceColors?.[fi]||[.92,.30,.08];for(let i of [a,b,c])fill.push(...mesh.vertices[i],...n,...color);}
  }
  this.upload(4,fill,g.DYNAMIC_DRAW);this.drawSoon();
 }
 update(mesh,face){let started=performance.now();this.mesh=mesh;this.face=face;let fill=[],lines=[];this.tris=mesh?triangles(mesh):[];
  if(mesh){for(const [a,b,c,fi] of this.tris){let f=mesh.faces[fi],n=normal(mesh,f),color=mesh.faceColors?.[fi]||(this.appearance==='blender'?[.58,.58,.58]:this.appearance==='workshop'?[.53,.59,.64]:[.64,.72,.78]);for(let i of [a,b,c])fill.push(...mesh.vertices[i],...n,...color);}
   for(const f of mesh.faces)for(let j=0;j<f.length;j++)for(let i of [f[j],f[(j+1)%f.length]])lines.push(...mesh.vertices[i],0,0,0,.12,.24,.32);
  }this.upload(0,fill);this.upload(1,lines);this.setFace(face);this.rebuildMs=performance.now()-started;
 }
 setFace(face){this.face=face;let data=[],m=this.mesh,f=m?.faces[face];
  if(face!==null&&f){let n=normal(m,f);for(let i=1;i<f.length-1;i++)for(let j of [f[0],f[i],f[i+1]])data.push(...m.vertices[j],...n,1,.58,.16)}
  this.upload(3,data);this.drawSoon();
 }
 fit(m){if(!m?.vertices.length)return;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let p of m.vertices)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
  this.target=lo.map((v,i)=>(v+hi[i])/2);this.distance=Math.max(3,Math.hypot(...sub(hi,lo))*1.5);this.drawSoon();}
 rayOnPlane(x,y,z=0){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
  const {eye,forward,right,up}=this.camera(),nx=2*(x-r.left)/r.width-1,ny=1-2*(y-r.top)/r.height;
  const offset=add(mul(right,nx*r.width/r.height/2.1),mul(up,ny/2.1));
  const origin=this.orthographic?add(eye,mul(offset,this.distance)):eye;
  const direction=this.orthographic?forward:norm(add(forward,offset));
  if(Math.abs(direction[2])<1e-6)return null;
  const t=(z-origin[2])/direction[2];if(t<0)return null;
  return [origin[0]+direction[0]*t,origin[1]+direction[1]*t,z];
 }
 hit(x,y){if(!this.mesh)return null;let r=this.canvas.getBoundingClientRect(),{eye,forward,right,up}=this.camera();
  let nx=2*(x-r.left)/r.width-1,ny=1-2*(y-r.top)/r.height;
  let offset=add(mul(right,nx*r.width/r.height/2.1),mul(up,ny/2.1));
  let origin=this.orthographic?add(eye,mul(offset,this.distance)):eye;
  let d=this.orthographic?forward:norm(add(forward,offset));
  let best=Infinity,face=null;for(let [a,b,c,fi] of this.tris){let t=rayHit(origin,d,this.mesh.vertices[a],this.mesh.vertices[b],this.mesh.vertices[c]);if(t<best){best=t;face=fi}}return face;
 }
 drawSoon(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw()})}
 draw(){let started=performance.now(),g=this.gl,c=this.canvas,dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(c.clientWidth*dpr)),h=Math.max(1,Math.round(c.clientHeight*dpr));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(this.program);
  let {eye,right,up,forward}=this.camera();for(let [n,v] of Object.entries({eye,rightV:right,upV:up,forwardV:forward}))g.uniform3fv(this.uni[n],v);g.uniform1f(this.uni.aspect,w/h);
  let near=this.appearance==='workshop'?Math.max(.25,this.distance*.03):Math.max(.001,this.distance/10000);
  let far=this.appearance==='workshop'?Math.max(60,this.distance*5+30):this.distance*10+1000;
  g.uniform2f(this.uni.clip,(far+near)/(far-near),-2*far*near/(far-near));
  g.uniform2f(this.uni.orthoClip,2/(far-near),-(far+near)/(far-near));
  g.uniform1f(this.uni.ortho,this.orthographic?1:0);g.uniform1f(this.uni.distanceV,this.distance);g.uniform1f(this.uni.workshop,this.appearance==='workshop'?1:0);
  const draw=(i,mode)=>{let b=this.buffers[i];if(!b.count)return;g.bindBuffer(g.ARRAY_BUFFER,b);this.attrs.forEach((a,j)=>{g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,36,j*12)});g.drawArrays(mode,0,b.count)};
  g.uniform2f(this.uni.outlineOffset,0,0);g.uniform1f(this.uni.outline,0);
  if(this.gridVisible)draw(2,g.LINES);
  if(this.visible&&this.appearance==='blender'&&this.selected&&this.mesh){
   g.disable(g.DEPTH_TEST);g.depthMask(false);g.uniform1f(this.uni.outline,1);
   for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){
    g.uniform2f(this.uni.outlineOffset,dx*dpr*2/w,dy*dpr*2/h);draw(0,g.TRIANGLES);
   }
   g.uniform2f(this.uni.outlineOffset,0,0);g.uniform1f(this.uni.outline,0);g.depthMask(true);g.enable(g.DEPTH_TEST);
  }
  if(this.visible){g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1,1);draw(0,g.TRIANGLES);draw(4,g.TRIANGLES);g.polygonOffset(-1,-1);draw(3,g.TRIANGLES);g.disable(g.POLYGON_OFFSET_FILL);if(this.showEdges!==false)draw(1,g.LINES);}this.drawMs=performance.now()-started;c.dispatchEvent(new Event('geometryviewportrender'));
 }
}
root.Viewport=Viewport;
})(globalThis);
