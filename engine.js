/* Browser and Node compatible geometry operations. Coordinates are millimetres. */
(function(root){
'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const n=Math.hypot(...a);return n>1e-12?mul(a,1/n):[0,0,0]};
const box=(x=20,y=20,z=20)=>({vertices:[[-x/2,-y/2,-z/2],[x/2,-y/2,-z/2],[x/2,y/2,-z/2],[-x/2,y/2,-z/2],[-x/2,-y/2,z/2],[x/2,-y/2,z/2],[x/2,y/2,z/2],[-x/2,y/2,z/2]],faces:[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]});
const normal=(m,f)=>norm(cross(sub(m.vertices[f[1]],m.vertices[f[0]]),sub(m.vertices[f[2]],m.vertices[f[0]])));
const clone=o=>JSON.parse(JSON.stringify(o));
function extrude(m,fi,d){
 const f=m.faces[fi]; if(!f||!Number.isFinite(d)||d<=0)throw Error('Select a face and enter a positive distance.');
 // Only isolated planar faces on a manifold mesh are supported.
 const n=normal(m,f);if(!Math.hypot(...n))throw Error('Degenerate face');
 const next=f.map(i=>{m.vertices.push(add(m.vertices[i],mul(n,d)));return m.vertices.length-1});
 m.faces[fi]=next;
 for(let j=0;j<f.length;j++){let k=(j+1)%f.length;m.faces.push([f[j],f[k],next[k],next[j]])}
}
function transform(m,kind,axis,value,face=null){
 if(!['move','rotate','scale'].includes(kind)||!Number.isFinite(value)||Math.abs(value)>1e6)throw Error('Invalid transform');
 const ids=face===null?m.vertices.map((_,i)=>i):[...new Set(m.faces[face]||[])];
 if(!ids.length)throw Error('Empty selection');
 const a={x:0,y:1,z:2}[axis];if(a===undefined)throw Error('Invalid axis');
 const center=[0,1,2].map(k=>ids.reduce((s,i)=>s+m.vertices[i][k],0)/ids.length);
 if(kind==='scale'&&value<=0)throw Error('Scale must be positive');
 for(const i of ids){let p=m.vertices[i].slice();if(kind==='move')p[a]+=value;
 else if(kind==='scale')p[a]=center[a]+(p[a]-center[a])*value;
 else{let b=(a+1)%3,c=(a+2)%3,t=value*Math.PI/180,u=p[b]-center[b],v=p[c]-center[c];p[b]=center[b]+u*Math.cos(t)-v*Math.sin(t);p[c]=center[c]+u*Math.sin(t)+v*Math.cos(t)}
 m.vertices[i]=p}
}
function triangles(m){let t=[];m.faces.forEach((f,fi)=>{for(let i=1;i<f.length-1;i++)t.push([f[0],f[i],f[i+1],fi])});return t}
function parseSTL(buffer){
 const dv=new DataView(buffer), vertices=[],faces=[], map=new Map();
 const tri=pts=>{const f=pts.map(p=>{if(p.some(x=>!Number.isFinite(x)))throw Error('Invalid STL coordinate');let key=p.join(',');if(!map.has(key)){map.set(key,vertices.length);vertices.push(p)}return map.get(key)});if(new Set(f).size===3)faces.push(f)};
 if(buffer.byteLength>=84 && 84+50*dv.getUint32(80,true)===buffer.byteLength){
  const n=dv.getUint32(80,true);if(n>200000)throw Error('STL exceeds 200,000 triangles');
  for(let i=0;i<n;i++){let off=84+i*50+12;tri([0,1,2].map(j=>[0,1,2].map(k=>dv.getFloat32(off+j*12+k*4,true))))}
 }else{
  const s=new TextDecoder().decode(buffer);let pts=[];for(const m of s.matchAll(/\bvertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g)){pts.push(m.slice(1).map(Number));if(pts.length===3){tri(pts);pts=[];if(faces.length>200000)throw Error('STL exceeds 200,000 triangles')}}
 }
 if(!faces.length)throw Error('No STL triangles found');return {vertices,faces};
}
function exportSTL(m){
 const ts=triangles(m), buf=new ArrayBuffer(84+ts.length*50),dv=new DataView(buf);dv.setUint32(80,ts.length,true);
 ts.forEach(([a,b,c],i)=>{const p=[m.vertices[a],m.vertices[b],m.vertices[c]],n=norm(cross(sub(p[1],p[0]),sub(p[2],p[0])));let o=84+i*50;for(const v of [n,...p])for(const x of v){dv.setFloat32(o,x,true);o+=4}});return buf;
}
function rayHit(o,d,a,b,c){
 const e1=sub(b,a),e2=sub(c,a),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-9)return Infinity;
 const s=sub(o,a),u=dot(s,h)/det;if(u<0||u>1)return Infinity;
 const q=cross(s,e1),v=dot(d,q)/det;if(v<0||u+v>1)return Infinity;
 const t=dot(e2,q)/det;return t>1e-7?t:Infinity;
}
root.Geometry={add,sub,mul,dot,cross,norm,box,normal,clone,extrude,transform,triangles,parseSTL,exportSTL,rayHit};
if(typeof module!=="undefined" && module.exports) module.exports=root.Geometry;
})(globalThis);
