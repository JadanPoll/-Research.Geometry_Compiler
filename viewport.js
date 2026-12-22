/* On-demand WebGL viewport. Camera navigation never rebuilds mesh buffers. */
(function(root){
'use strict';
const {add,sub,mul,dot,cross,norm,normal,triangles,rayHit}=root.Geometry;
class Viewport{
 constructor(canvas,onPick,onStatus){
  this.canvas=canvas;this.pick=onPick;this.status=onStatus;this.yaw=.85;this.pitch=.55;this.distance=65;this.target=[0,0,0];this.mesh=null;this.face=null;this.points=new Map();this.frame=0;this.navigation="trackpad";this.keymap="blender";this.orthographic=false;
  const g=this.gl=canvas.getContext('webgl',{antialias:true,alpha:false});
  if(!g)throw Error('WebGL unavailable');
  const shader=(type,src)=>{let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s};
  const p=this.program=g.createProgram();
  g.attachShader(p,shader(g.VERTEX_SHADER,`
   attribute vec3 pos; attribute vec3 nor; attribute vec3 col;
   uniform vec3 eye; uniform vec3 rightV; uniform vec3 upV; uniform vec3 forwardV; uniform float aspect; uniform vec2 clip; uniform vec2 orthoClip; uniform float ortho; uniform float distanceV;
   varying vec3 color;
   void main(){vec3 v=pos-eye;float z=dot(v,forwardV);float f=2.1;
    if(ortho>0.5)gl_Position=vec4(dot(v,rightV)*f/aspect/distanceV,dot(v,upV)*f/distanceV,orthoClip.x*z+orthoClip.y,1.0);
    else gl_Position=vec4(dot(v,rightV)*f/aspect,dot(v,upV)*f,clip.x*z+clip.y,z);
    float l=length(nor)<0.1?1.0:0.38+0.62*abs(dot(normalize(nor),normalize(vec3(0.4,-0.6,1.0))));
    color=col*l;
   }`));
  g.attachShader(p,shader(g.FRAGMENT_SHADER,`precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.0);}`));
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
  this.attrs=['pos','nor','col'].map(n=>g.getAttribLocation(p,n));this.uni=Object.fromEntries(['eye','rightV','upV','forwardV','aspect','clip','orthoClip','ortho','distanceV'].map(n=>[n,g.getUniformLocation(p,n)]));
  this.buffers=[g.createBuffer(),g.createBuffer(),g.createBuffer(),g.createBuffer()];
  let grid=[];const vertex=(p,c)=>grid.push(...p,0,0,0,...c);
  for(let i=-20;i<=20;i++){let v=i*5,c=i===0?[.43,.52,.62]:[.80,.84,.88];vertex([v,-100,-.02],c);vertex([v,100,-.02],c);vertex([-100,v,-.02],c);vertex([100,v,-.02],c)}
  this.upload(2,grid);g.enable(g.DEPTH_TEST);g.clearColor(.95,.97,.99,1);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.status('Graphics context lost. Reload to restore.')});
  const xy=e=>[e.clientX,e.clientY];
  canvas.addEventListener('pointerdown',e=>{
   e.preventDefault();canvas.setPointerCapture(e.pointerId);
   this.points.set(e.pointerId,{xy:xy(e),start:xy(e),button:e.button,type:e.pointerType,moved:false});
   if(this.points.size>1)for(const p of this.points.values())p.moved=true;
  });
  canvas.addEventListener('pointermove',e=>{
   const p=this.points.get(e.pointerId);if(!p)return;
   const old=p.xy,now=xy(e),dx=now[0]-old[0],dy=now[1]-old[1];
   const other=[...this.points.entries()].find(([id])=>id!==e.pointerId)?.[1];
   if(other&&p.type==='touch'){
    // Move the midpoint and adjust the distance independently.
    this.pan(dx/2,dy/2);
    const a=Math.hypot(old[0]-other.xy[0],old[1]-other.xy[1]),b=Math.hypot(now[0]-other.xy[0],now[1]-other.xy[1]);
    if(a>3&&b>3)this.zoom(a/b);
    p.moved=other.moved=true;
   }else if(Math.hypot(now[0]-p.start[0],now[1]-p.start[1])>3||p.moved){
    const middle=p.button===1;
    const pan=p.button===2 || (middle ? (this.keymap==='fusion' ? !e.shiftKey : e.shiftKey) : e.shiftKey);
    if(pan)this.pan(dx,dy);else this.orbit(dx,dy);
    p.moved=true;
   }
   p.xy=now;this.drawSoon();
  });
  const end=e=>{
   const p=this.points.get(e.pointerId);
   if(p&&!p.moved&&p.button===0&&e.type==='pointerup')this.pick(this.hit(e.clientX,e.clientY));
   this.points.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('lostpointercapture',end);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();
   const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
   if(e.ctrlKey||this.navigation==='mouse')this.zoom(Math.exp(Math.max(-2,Math.min(2,e.deltaY*unit*.001))));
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
 camera(){let dir=[Math.cos(this.pitch)*Math.cos(this.yaw),Math.cos(this.pitch)*Math.sin(this.yaw),Math.sin(this.pitch)];
  let eye=add(this.target,mul(dir,this.distance)),forward=mul(dir,-1),right=norm(cross(forward,[0,0,1])),up=cross(right,forward);return {eye,forward,right,up};}
 upload(i,arr){let g=this.gl,b=new Float32Array(arr);g.bindBuffer(g.ARRAY_BUFFER,this.buffers[i]);g.bufferData(g.ARRAY_BUFFER,b,g.STATIC_DRAW);this.buffers[i].count=b.length/9;}
 update(mesh,face){let started=performance.now();this.mesh=mesh;this.face=face;let fill=[],lines=[];this.tris=mesh?triangles(mesh):[];
  if(mesh){for(const [a,b,c,fi] of this.tris){let f=mesh.faces[fi],n=normal(mesh,f),color=[.30,.64,.82];for(let i of [a,b,c])fill.push(...mesh.vertices[i],...n,...color);}
   for(const f of mesh.faces)for(let j=0;j<f.length;j++)for(let i of [f[j],f[(j+1)%f.length]])lines.push(...mesh.vertices[i],0,0,0,.12,.24,.32);
  }this.upload(0,fill);this.upload(1,lines);this.setFace(face);this.rebuildMs=performance.now()-started;
 }
 setFace(face){this.face=face;let data=[],m=this.mesh,f=m?.faces[face];
  if(face!==null&&f){let n=normal(m,f);for(let i=1;i<f.length-1;i++)for(let j of [f[0],f[i],f[i+1]])data.push(...m.vertices[j],...n,1,.58,.16)}
  this.upload(3,data);this.drawSoon();
 }
 fit(m){if(!m?.vertices.length)return;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let p of m.vertices)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
  this.target=lo.map((v,i)=>(v+hi[i])/2);this.distance=Math.max(3,Math.hypot(...sub(hi,lo))*1.5);this.drawSoon();}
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
  let near=Math.max(.001,this.distance/10000),far=this.distance*10+1000;
  g.uniform2f(this.uni.clip,(far+near)/(far-near),-2*far*near/(far-near));
  g.uniform2f(this.uni.orthoClip,2/(far-near),-(far+near)/(far-near));
  g.uniform1f(this.uni.ortho,this.orthographic?1:0);g.uniform1f(this.uni.distanceV,this.distance);
  const draw=(i,mode)=>{let b=this.buffers[i];if(!b.count)return;g.bindBuffer(g.ARRAY_BUFFER,b);this.attrs.forEach((a,j)=>{g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,36,j*12)});g.drawArrays(mode,0,b.count)};
  draw(2,g.LINES);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1,1);draw(0,g.TRIANGLES);g.polygonOffset(-1,-1);draw(3,g.TRIANGLES);g.disable(g.POLYGON_OFFSET_FILL);if(this.showEdges!==false)draw(1,g.LINES);this.drawMs=performance.now()-started;
 }
}
root.Viewport=Viewport;
})(globalThis);
