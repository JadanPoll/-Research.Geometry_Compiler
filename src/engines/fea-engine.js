(function(){
'use strict';
function solvePlaneStress(input){
 const nx=Math.max(2,Math.min(12,Math.round(input.nx||8)));
 const ny=Math.max(1,Math.min(6,Math.round(input.ny||3)));
 const width=Number(input.width),height=Number(input.height),thickness=Number(input.thickness);
 const young=Number(input.young),poisson=Number(input.poisson),load=Number(input.load);
 if([width,height,thickness,young,poisson,load].some(v=>!Number.isFinite(v))||width<=0||height<=0||thickness<=0||young<=0||poisson<=-1||poisson>=0.5||load<=0)throw Error('Dimensions, material, and load are outside the supported range.');
 const nodes=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)nodes.push([width*i/nx,height*j/ny]);
 const triangles=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
  triangles.push([a,b,d],[a,d,c]);
 }
 const dofs=nodes.length*2,K=Array.from({length:dofs},()=>new Float64Array(dofs)),F=new Float64Array(dofs);
 const factor=young/(1-poisson*poisson),D=[factor,factor*poisson,0,factor*poisson,factor,0,0,0,factor*(1-poisson)/2];
 const elementData=[];
 for(const ids of triangles){
  const [p1,p2,p3]=ids.map(i=>nodes[i]),x1=p1[0],y1=p1[1],x2=p2[0],y2=p2[1],x3=p3[0],y3=p3[1];
  const twiceA=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1),area=Math.abs(twiceA)/2;
  if(area<1e-12)throw Error('Mesh contains a zero-area element.');
  const sign=twiceA<0?-1:1;
  const b=[(y2-y3)/twiceA,(y3-y1)/twiceA,(y1-y2)/twiceA];
  const c=[(x3-x2)/twiceA,(x1-x3)/twiceA,(x2-x1)/twiceA];
  const B=[
   b[0],0,b[1],0,b[2],0,
   0,c[0],0,c[1],0,c[2],
   c[0],b[0],c[1],b[1],c[2],b[2]
  ];
  const DB=Array.from({length:3},(_,r)=>Array.from({length:6},(_,q)=>D[r*3]*B[q]+D[r*3+1]*B[6+q]+D[r*3+2]*B[12+q]));
  const local=Array.from({length:6},(_,r)=>Array.from({length:6},(_,q)=>{
   let v=0;for(let k=0;k<3;k++)v+=B[k*6+r]*DB[k][q];return v*area*thickness;
  }));
  const edofs=ids.flatMap(i=>[i*2,i*2+1]);
  for(let r=0;r<6;r++)for(let q=0;q<6;q++)K[edofs[r]][edofs[q]]+=local[r][q];
  elementData.push({ids,B,DB,area});
 }
 for(let j=0;j<=ny;j++){
  const node=j*(nx+1)+nx,share=(j===0||j===ny)?0.5:1;
  F[node*2+1]-=load*share/ny;
 }
 const originalF=F.slice(),originalK=K.map(row=>row.slice());
 for(let j=0;j<=ny;j++)for(let axis=0;axis<2;axis++){
  const dof=(j*(nx+1))*2+axis;
  for(let r=0;r<dofs;r++){K[dof][r]=0;K[r][dof]=0;}
  K[dof][dof]=1;F[dof]=0;
 }
 const A=K.map((row,i)=>{const out=new Float64Array(dofs+1);out.set(row);out[dofs]=F[i];return out;});
 for(let col=0;col<dofs;col++){
  let pivot=col;for(let row=col+1;row<dofs;row++)if(Math.abs(A[row][col])>Math.abs(A[pivot][col]))pivot=row;
  if(Math.abs(A[pivot][col])<1e-14)throw Error('The model is singular. Check the supports and mesh.');
  if(pivot!==col)[A[pivot],A[col]]=[A[col],A[pivot]];
  const p=A[col][col];for(let k=col;k<=dofs;k++)A[col][k]/=p;
  for(let row=0;row<dofs;row++)if(row!==col){const q=A[row][col];if(q!==0)for(let k=col;k<=dofs;k++)A[row][k]-=q*A[col][k];}
 }
 const u=Float64Array.from(A, row=>row[dofs]);
 const stresses=elementData.map(({ids,B,DB,area})=>{
  const ue=ids.flatMap(i=>[u[i*2],u[i*2+1]]);
  const strain=Array.from({length:3},(_,r)=>B.slice(r*6,r*6+6).reduce((sum,v,i)=>sum+v*ue[i],0));
  const stress=DB.map(row=>row.reduce((sum,v,i)=>sum+v*ue[i],0));
  const [sx,sy,tau]=stress,vm=Math.sqrt(Math.max(0,sx*sx-sx*sy+sy*sy+3*tau*tau));
  return {stress,vm,area};
 });
 const reactions=Array.from({length:dofs},(_,r)=>{let v=-originalF[r];for(let c=0;c<dofs;c++)v+=originalK[r][c]*u[c];return v;});
 const supportReactions=Array.from({length:ny+1},(_,j)=>{const i=j*(nx+1)*2;return [reactions[i],reactions[i+1]];});
 return {nodes,triangles,displacements:Array.from(u),stresses,maxStress:Math.max(...stresses.map(s=>s.vm)),maxDisplacement:Math.max(...nodes.map((_,i)=>Math.hypot(u[i*2],u[i*2+1]))),reactions:supportReactions,nx,ny,units:'N, mm, MPa'};
}
let worker=null,sequence=0;
const pending=new Map();
function run(input){
 if(!worker){
  const src='const solve='+solvePlaneStress.toString()+';self.onmessage=e=>{try{self.postMessage({id:e.data.id,result:solve(e.data.input)})}catch(error){self.postMessage({id:e.data.id,error:error.message||String(error)})}};';
  const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));worker=new Worker(url);setTimeout(()=>URL.revokeObjectURL(url),30000);
  worker.onmessage=e=>{const p=pending.get(e.data.id);if(!p)return;pending.delete(e.data.id);e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data.result);};
  worker.onerror=e=>{for(const p of pending.values())p.reject(Error(e.message||'FEA worker failed.'));pending.clear();worker.terminate();worker=null;};
 }
 const id=++sequence;
 return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});worker.postMessage({id,input});});
}
window.FrontierFEAEngine=Object.freeze({run,solver:'linear 2D plane-stress CST · in-browser worker',model:'N, mm, MPa'});
})();