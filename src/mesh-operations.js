// Mesh operations used by the interactive editor. Coordinates are millimetres.
(function(root){
'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);if(n<1e-9)throw Error('Degenerate geometry.');return mul(a,1/n);};
const mean=ps=>mul(ps.reduce(add,[0,0,0]),1/ps.length);
const copy=m=>({vertices:m.vertices.map(p=>p.slice()),faces:m.faces.map(f=>f.slice())});
function normal(m,f){
 let n=[0,0,0];
 for(let i=0;i<f.length;i++){const a=m.vertices[f[i]],b=m.vertices[f[(i+1)%f.length]];n=add(n,cross(a,b));}
 return unit(n);
}
function weld(m){
 const vertices=[],lookup=new Map(),indices=m.vertices.map(p=>{
  const k=p.map(x=>Math.round(x*1e6)).join(',');
  if(!lookup.has(k)){lookup.set(k,vertices.length);vertices.push(p.slice());}return lookup.get(k);
 });
 const faces=m.faces.map(f=>[...new Set(f.map(i=>indices[i]))]).filter(f=>f.length>=3);
 return {vertices,faces};
}
function edges(m){
 const map=new Map();
 m.faces.forEach((f,fi)=>f.forEach((a,j)=>{
  const b=f[(j+1)%f.length],k=[Math.min(a,b),Math.max(a,b)].join(':');
  if(!map.has(k))map.set(k,{a:Math.min(a,b),b:Math.max(a,b),faces:[]});
  map.get(k).faces.push(fi);
 }));
 return map;
}
// Recover planar polygon faces from a tessellated CAD surface when its boundary is a single loop.
function dissolve(m){
 const es=edges(m),normals=m.faces.map(f=>{try{return normal(m,f);}catch{return null;}}),seen=new Set(),faces=[];
 const neighbors=m.faces.map(()=>[]);
 for(const e of es.values())if(e.faces.length===2){const [a,b]=e.faces;neighbors[a].push(b);neighbors[b].push(a);}
 for(let i=0;i<m.faces.length;i++){
  if(seen.has(i))continue;
  const n=normals[i],group=[],queue=[i];seen.add(i);
  while(queue.length){const a=queue.pop();group.push(a);if(!n)continue;
   for(const b of neighbors[a])if(!seen.has(b)&&normals[b]&&dot(n,normals[b])>1-1e-8&&
    m.faces[b].every(v=>Math.abs(dot(sub(m.vertices[v],m.vertices[m.faces[i][0]]),n))<1e-5)){seen.add(b);queue.push(b);}
  }
  if(group.length===1){faces.push(m.faces[i]);continue;}
  const boundary=new Map();
  for(const fi of group){const f=m.faces[fi];f.forEach((a,j)=>{const b=f[(j+1)%f.length],k=[Math.min(a,b),Math.max(a,b)].join(':');if(boundary.has(k))boundary.delete(k);else boundary.set(k,[a,b]);});}
  const next=new Map();let valid=true;
  for(const [a,b] of boundary.values()){if(next.has(a))valid=false;next.set(a,b);}
  const loop=[];if(next.size){let v=next.keys().next().value;const start=v;do{loop.push(v);v=next.get(v);}while(v!==start&&v!==undefined&&loop.length<=next.size);}
  if(valid&&loop.length===next.size&&loop.length>=3)faces.push(loop);else for(const fi of group)faces.push(m.faces[fi]);
 }
 return {vertices:m.vertices.map(p=>p.slice()),faces};
}
function transform(m,ids,op,axis,value){
 const out=copy(m),list=[...ids];if(!list.length)throw Error('Select geometry first.');
 const center=mean(list.map(i=>m.vertices[i])),a=axis==='all'?null:{x:0,y:1,z:2}[axis];
 if(op==='scale'&&value<=0)throw Error('Scale must be positive.');
 for(const i of list){
  const p=m.vertices[i].slice(),q=sub(p,center);
  if(op==='move')p[a]+=value;
  if(op==='scale'){if(a===null)for(let j=0;j<3;j++)p[j]=center[j]+q[j]*value;else p[a]=center[a]+q[a]*value;}
  if(op==='rotate'){
   const b=(a+1)%3,c=(a+2)%3,t=value*Math.PI/180;
   p[b]=center[b]+q[b]*Math.cos(t)-q[c]*Math.sin(t);
   p[c]=center[c]+q[b]*Math.sin(t)+q[c]*Math.cos(t);
  }
  out.vertices[i]=p;
 }
 return out;
}
function extrude(m,faceIds,distance){
 if(!faceIds.size||!Number.isFinite(distance)||Math.abs(distance)<1e-8)throw Error('Select faces and enter a nonzero distance.');
 const out=copy(m),ns=new Map(),boundary=new Map(),top=new Map();
 for(const fi of faceIds){
  const f=m.faces[fi],n=normal(m,f);
  f.forEach((a,j)=>{
   ns.set(a,add(ns.get(a)||[0,0,0],n));
   const b=f[(j+1)%f.length],key=[Math.min(a,b),Math.max(a,b)].join(':');
   if(boundary.has(key))boundary.delete(key);else boundary.set(key,[a,b]);
  });
 }
 for(const [i,n] of ns){top.set(i,out.vertices.length);out.vertices.push(add(m.vertices[i],mul(unit(n),distance)));}
 for(const fi of faceIds)out.faces[fi]=m.faces[fi].map(i=>top.get(i));
 for(const [a,b] of boundary.values())out.faces.push([a,b,top.get(b),top.get(a)]);
 return {mesh:out,selected:[...faceIds]};
}
// Planar convex polygon inset, using intersections of offset edge lines.
function inset(m,faceIds,distance){
 if(!(distance>0)||!faceIds.size)throw Error('Select a face and enter a positive inset.');
 const out=copy(m);
 for(const fi of faceIds){
  const f=m.faces[fi],p=f.map(i=>m.vertices[i]),n=normal(m,f),u=unit(sub(p[1],p[0])),v=unit(cross(n,u)),origin=p[0];
  const q=p.map(x=>[dot(sub(x,origin),u),dot(sub(x,origin),v)]);
  if(p.some(x=>Math.abs(dot(sub(x,origin),n))>1e-5))throw Error('Inset requires planar faces.');
  const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0],lines=[];
  for(let i=0;i<q.length;i++){
   const a=q[i],b=q[(i+1)%q.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   if(len<1e-8)throw Error('Degenerate face.');
   lines.push({p:[a[0]-dy/len*distance,a[1]+dx/len*distance],d:[dx,dy]});
  }
  const ring=[];
  for(let i=0;i<q.length;i++){
   const a=lines[(i+q.length-1)%q.length],b=lines[i],den=cross2(a.d,b.d);
   if(Math.abs(den)<1e-9)throw Error('Inset cannot handle collinear edges.');
   const t=cross2([b.p[0]-a.p[0],b.p[1]-a.p[1]],b.d)/den;
   const xy=[a.p[0]+a.d[0]*t,a.p[1]+a.d[1]*t];
   // Every inset point must remain inside every original offset half-plane.
   if(lines.some(l=>cross2(l.d,[xy[0]-l.p[0],xy[1]-l.p[1]]) < -1e-6))throw Error('Inset exceeds the face size or the face is not convex.');
   ring.push(out.vertices.length);out.vertices.push(add(origin,add(mul(u,xy[0]),mul(v,xy[1]))));
  }
  out.faces[fi]=ring;
  f.forEach((a,i)=>{const j=(i+1)%f.length;out.faces.push([a,f[j],ring[j],ring[i]]);});
 }
 return {mesh:out,selected:[...faceIds]};
}
// Bevel one manifold edge by clipping a convex neighborhood with a plane.
function bevel(m,edge,distance){
 if(!(distance>0)||edge.faces.length!==2)throw Error('Choose one manifold edge and a positive width.');
 const [f1,f2]=edge.faces.map(i=>m.faces[i]),a=m.vertices[edge.a],b=m.vertices[edge.b],mid=mul(add(a,b),.5),dir=unit(sub(b,a));
 const inward=f=>{const d=sub(mean(f.map(i=>m.vertices[i])),mid);return unit(sub(d,mul(dir,dot(d,dir))));};
 const q1=add(mid,mul(inward(f1),distance)),q2=add(mid,mul(inward(f2),distance));
 let n=unit(cross(dir,sub(q2,q1)));
 if(dot(n,add(normal(m,f1),normal(m,f2)))<0)n=mul(n,-1);
 const signed=p=>dot(sub(p,q1),n),eps=1e-7;
 // Reject non-convex cuts that would remove unrelated geometry.
 const touching=new Set([...f1,...f2]);
 if(m.vertices.some((p,i)=>!touching.has(i)&&signed(p)>eps))throw Error('This bevel would cut unrelated geometry.');
 const vertices=[],faces=[],cut=[],lookup=new Map();
 function index(p){const k=p.map(v=>Math.round(v*1e6)).join(',');if(!lookup.has(k)){lookup.set(k,vertices.length);vertices.push(p);}return lookup.get(k);}
 for(const f of m.faces){
  const poly=[];
  for(let j=0;j<f.length;j++){
   const p=m.vertices[f[j]],q=m.vertices[f[(j+1)%f.length]],dp=signed(p),dq=signed(q);
   if(dp<=eps)poly.push(index(p));
   if((dp>eps&&dq< -eps)||(dp< -eps&&dq>eps)){
    const x=add(p,mul(sub(q,p),dp/(dp-dq))),i=index(x);poly.push(i);cut.push(i);
   }else if(Math.abs(dp)<=eps)cut.push(index(p));
  }
  const unique=[...new Set(poly)];if(unique.length>=3)faces.push(unique);
 }
 const ring=[...new Set(cut)];if(ring.length<3)throw Error('Bevel could not form a cap.');
 const center=mean(ring.map(i=>vertices[i])),u=unit(sub(vertices[ring[0]],center)),v=unit(cross(n,u));
 ring.sort((i,j)=>Math.atan2(dot(sub(vertices[i],center),v),dot(sub(vertices[i],center),u))-Math.atan2(dot(sub(vertices[j],center),v),dot(sub(vertices[j],center),u)));
 faces.push(ring);return {mesh:{vertices,faces},selected:[faces.length-1]};
}
root.GeometryMeshOps={copy,weld,dissolve,edges,normal,mean,transform,extrude,inset,bevel,add,sub,mul,dot,unit,cross};
})(globalThis);
