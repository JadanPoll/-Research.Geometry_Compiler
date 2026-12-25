(function(){
'use strict';
function preparePlaneMesh(input){
 const nx=Math.max(2,Math.min(12,Math.round(input.nx||8))),ny=Math.max(1,Math.min(6,Math.round(input.ny||3)));
 let outline,plane=input.plane||'xy',geometry;
 if(input.geometrySource==='cad'){
  const mesh=input.cadMesh;if(!mesh?.vertices?.length)throw Error('No generated CAD mesh is available. Generate a CAD model, then return to Mechanical.');
  const axes=plane==='xz'?[0,2]:plane==='yz'?[1,2]:[0,1],points=mesh.vertices.map(p=>[Number(p[axes[0]]),Number(p[axes[1]])]);
  if(points.some(p=>p.some(v=>!Number.isFinite(v))))throw Error('CAD mesh contains invalid coordinates.');
  const sorted=[...new Map(points.map(p=>[p.map(v=>v.toFixed(7)).join(','),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lower=[],upper=[];
  for(const p of sorted){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=1e-9)lower.pop();lower.push(p);}
  for(const p of [...sorted].reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=1e-9)upper.pop();upper.push(p);}
  outline=lower.slice(0,-1).concat(upper.slice(0,-1));
  if(outline.length<3)throw Error('The selected projection is flat. Choose a plane that shows the CAD part face-on.');
  geometry={source:'active CAD · convex projected envelope',plane,vertexCount:mesh.vertices.length};
 }else{
  const width=Number(input.width),height=Number(input.height);
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Plate dimensions must be positive finite values.');
  outline=[[0,0],[width,0],[width,height],[0,height]];geometry={source:'training plate',plane:'xy',vertexCount:4};
 }
 const minX=Math.min(...outline.map(p=>p[0])),maxX=Math.max(...outline.map(p=>p[0])),minY=Math.min(...outline.map(p=>p[1])),maxY=Math.max(...outline.map(p=>p[1]));
 const width=maxX-minX,height=maxY-minY;if(width<=1e-7||height<=1e-7)throw Error('Projected CAD envelope has zero area.');
 const inside=(x,y)=>{let hit=false;for(let i=0,j=outline.length-1;i<outline.length;j=i++){const a=outline[i],b=outline[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
 const fullNodes=Array.from({length:(nx+1)*(ny+1)},(_,i)=>[minX+(i%(nx+1))*width/nx,minY+Math.floor(i/(nx+1))*height/ny]),fullTriangles=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=minX+(i+.5)*width/nx,y=minY+(j+.5)*height/ny;if(!inside(x,y))continue;const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;fullTriangles.push([a,b,d],[a,d,c]);}
 if(!fullTriangles.length)throw Error('Mesh is too coarse for the projected CAD outline. Increase mesh divisions.');
 const used=[...new Set(fullTriangles.flat())],map=new Map(used.map((old,i)=>[old,i])),nodes=used.map(i=>fullNodes[i]),triangles=fullTriangles.map(t=>t.map(i=>map.get(i))),xStep=width/nx,tol=Math.max(xStep*.51,1e-8);
 let supportNodes=nodes.map((p,i)=>({i,x:p[0]})).filter(p=>p.x<=minX+tol).map(p=>p.i);
 if(supportNodes.length<2)supportNodes=nodes.map((p,i)=>({i,x:p[0]})).sort((a,b)=>a.x-b.x).slice(0,2).map(p=>p.i);
 const maxNodeX=Math.max(...nodes.map(p=>p[0])),loadNodes=nodes.map((p,i)=>({i,x:p[0]})).filter(p=>p.x>=maxNodeX-tol).map(p=>p.i);
 return {nodes,triangles,bounds:{minX,maxX,minY,maxY,width,height},supportNodes,loadNodes,geometry,nx,ny};
}
function solvePlaneStress(input){
 const mesh=preparePlaneMesh(input),{nodes,triangles}=mesh,thickness=Number(input.thickness),young=Number(input.young),poisson=Number(input.poisson),load=Number(input.load);
 if([thickness,young,poisson,load].some(v=>!Number.isFinite(v))||thickness<=0||young<=0||poisson<=-1||poisson>=.5||load<=0)throw Error('Thickness, material, and load are outside the supported range.');
 const dofs=nodes.length*2,K=Array.from({length:dofs},()=>new Float64Array(dofs)),F=new Float64Array(dofs),factor=young/(1-poisson*poisson),D=[factor,factor*poisson,0,factor*poisson,factor,0,0,0,factor*(1-poisson)/2],elements=[];
 for(const ids of triangles){
  const [p1,p2,p3]=ids.map(i=>nodes[i]),[x1,y1]=p1,[x2,y2]=p2,[x3,y3]=p3,twiceA=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1),area=Math.abs(twiceA)/2;
  if(area<1e-12)throw Error('Mesh contains a zero-area element.');
  const b=[(y2-y3)/twiceA,(y3-y1)/twiceA,(y1-y2)/twiceA],c=[(x3-x2)/twiceA,(x1-x3)/twiceA,(x2-x1)/twiceA],B=[b[0],0,b[1],0,b[2],0,0,c[0],0,c[1],0,c[2],c[0],b[0],c[1],b[1],c[2],b[2]];
  const DB=Array.from({length:3},(_,r)=>Array.from({length:6},(_,q)=>D[r*3]*B[q]+D[r*3+1]*B[6+q]+D[r*3+2]*B[12+q]));
  const local=Array.from({length:6},(_,r)=>Array.from({length:6},(_,q)=>{let v=0;for(let k=0;k<3;k++)v+=B[k*6+r]*DB[k][q];return v*area*thickness;})),edofs=ids.flatMap(i=>[i*2,i*2+1]);
  for(let r=0;r<6;r++)for(let q=0;q<6;q++)K[edofs[r]][edofs[q]]+=local[r][q];
  elements.push({ids,B,DB,area});
 }
 for(const i of mesh.loadNodes)F[i*2+1]-=load/mesh.loadNodes.length;
 const originalF=F.slice(),originalK=K.map(row=>row.slice());
 for(const i of mesh.supportNodes)for(let axis=0;axis<2;axis++){const dof=i*2+axis;for(let r=0;r<dofs;r++){K[dof][r]=0;K[r][dof]=0;}K[dof][dof]=1;F[dof]=0;}
 const A=K.map((row,i)=>{const out=new Float64Array(dofs+1);out.set(row);out[dofs]=F[i];return out;});
 for(let col=0;col<dofs;col++){
  let pivot=col;for(let row=col+1;row<dofs;row++)if(Math.abs(A[row][col])>Math.abs(A[pivot][col]))pivot=row;
  if(Math.abs(A[pivot][col])<1e-14)throw Error('The model is singular. Check the projected shape and support selection.');
  if(pivot!==col)[A[pivot],A[col]]=[A[col],A[pivot]];
  const p=A[col][col];for(let k=col;k<=dofs;k++)A[col][k]/=p;
  for(let row=0;row<dofs;row++)if(row!==col){const q=A[row][col];if(q!==0)for(let k=col;k<=dofs;k++)A[row][k]-=q*A[col][k];}
 }
 const u=Float64Array.from(A,row=>row[dofs]),stresses=elements.map(({ids,DB,area})=>{
  const ue=ids.flatMap(i=>[u[i*2],u[i*2+1]]),strain=[0,0,0];
  const [p1,p2,p3]=ids.map(i=>nodes[i]),twiceA=(p2[0]-p1[0])*(p3[1]-p1[1])-(p3[0]-p1[0])*(p2[1]-p1[1]),b=[(p2[1]-p3[1])/twiceA,(p3[1]-p1[1])/twiceA,(p1[1]-p2[1])/twiceA],c=[(p3[0]-p2[0])/twiceA,(p1[0]-p3[0])/twiceA,(p2[0]-p1[0])/twiceA],B=[b[0],0,b[1],0,b[2],0,0,c[0],0,c[1],0,c[2],c[0],b[0],c[1],b[1],c[2],b[2]];
  for(let r=0;r<3;r++)for(let k=0;k<6;k++)strain[r]+=B[r*6+k]*ue[k];
  const stress=DB.map(row=>row.reduce((sum,v,i)=>sum+v*ue[i],0)),[sx,sy,tau]=stress;
  return {stress,vm:Math.sqrt(Math.max(0,sx*sx-sx*sy+sy*sy+3*tau*tau)),area};
 });
 const reactions=Array.from({length:dofs},(_,r)=>{let v=-originalF[r];for(let c=0;c<dofs;c++)v+=originalK[r][c]*u[c];return v;});
 return {...mesh,displacements:Array.from(u),stresses,maxStress:Math.max(...stresses.map(s=>s.vm)),maxDisplacement:Math.max(...nodes.map((_,i)=>Math.hypot(u[i*2],u[i*2+1]))),reactions:mesh.supportNodes.map(i=>({node:i,fx:reactions[i*2],fy:reactions[i*2+1]})),units:'N, mm, MPa'};
}
let worker=null,sequence=0;
const pending=new Map();
function request(kind,input){
 if(!worker){
  const source='const preparePlaneMesh='+preparePlaneMesh.toString()+';const solvePlaneStress='+solvePlaneStress.toString()+';self.onmessage=e=>{try{const result=e.data.kind==="mesh"?preparePlaneMesh(e.data.input):solvePlaneStress(e.data.input);self.postMessage({id:e.data.id,result})}catch(error){self.postMessage({id:e.data.id,error:error.message||String(error)})}};';
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(url);setTimeout(()=>URL.revokeObjectURL(url),30000);
  worker.onmessage=e=>{const p=pending.get(e.data.id);if(!p)return;pending.delete(e.data.id);e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data.result);};
  worker.onerror=e=>{for(const p of pending.values())p.reject(Error(e.message||'FEA worker failed.'));pending.clear();worker.terminate();worker=null;};
 }
 const id=++sequence;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});worker.postMessage({id,kind,input});});
}
window.FrontierFEAEngine=Object.freeze({mesh:input=>request('mesh',input),run:input=>request('solve',input),solver:'linear 2D plane-stress CST · in-browser worker',model:'N, mm, MPa'});
})();