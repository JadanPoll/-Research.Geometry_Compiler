(function(){
'use strict';
function fail(message){throw Error(message);}
function number(value,name,min,max){const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)fail(name+' must be between '+min+' and '+max+'.');return n;}
function blockMesh(input){
 const nx=Math.round(number(input.nx??6,'Length divisions',2,12)),ny=Math.round(number(input.ny??2,'Width divisions',1,6)),nz=Math.round(number(input.nz??2,'Height divisions',1,6));
 const length=number(input.length??120,'Length',1,5000),width=number(input.width??30,'Width',1,1000),height=number(input.height??20,'Height',1,1000),nodes=[],elements=[];
 const id=(i,j,k)=>k*(ny+1)*(nx+1)+j*(nx+1)+i;
 for(let k=0;k<=nz;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)nodes.push([length*i/nx,width*j/ny,height*k/nz]);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const a=id(i,j,k),b=id(i+1,j,k),c=id(i,j+1,k),d=id(i+1,j+1,k),e=id(i,j,k+1),f=id(i+1,j,k+1),g=id(i,j+1,k+1),h=id(i+1,j+1,k+1);
  elements.push([a,b,d,h],[a,d,c,h],[a,c,g,h],[a,g,e,h],[a,e,f,h],[a,f,b,h]);
 }
 return {nodes,elements,source:'generated 3D block',bounds:{length,width,height},divisions:{nx,ny,nz}};
}
function parseGmsh(text){
 if(typeof text!=='string'||!text.includes('$MeshFormat'))fail('Choose an ASCII Gmsh 2.x .msh file.');
 const lines=text.replace(/\r/g,'').split('\n'),section=name=>{const a=lines.indexOf('$'+name),b=lines.indexOf('$End'+name);if(a<0||b<0)fail('Gmsh section '+name+' is missing.');return lines.slice(a+1,b);};
 const fmt=section('MeshFormat')[0].split(/\s+/);if(fmt[0]!=='2.2'||fmt[1]!=='0')fail('Only ASCII Gmsh 2.2 meshes are supported.');
 const nodeLines=section('Nodes'),nodeCount=Number(nodeLines[0]),rawNodes=new Map();
 if(!Number.isInteger(nodeCount)||nodeCount<4||nodeCount>20000)fail('Gmsh node count must be between 4 and 20,000.');
 for(const line of nodeLines.slice(1,nodeCount+1)){const p=line.trim().split(/\s+/);if(p.length<4)continue;const id=Number(p[0]),xyz=p.slice(1,4).map(Number);if(!Number.isInteger(id)||xyz.some(v=>!Number.isFinite(v)))fail('Gmsh file has an invalid node.');rawNodes.set(id,xyz);}
 const elementLines=section('Elements'),count=Number(elementLines[0]),tets=[];
 if(!Number.isInteger(count)||count<1)fail('Gmsh element section is empty.');
 for(const line of elementLines.slice(1,count+1)){const p=line.trim().split(/\s+/).map(Number),type=p[1],tagCount=p[2];if(type!==4)continue;const ids=p.slice(3+tagCount,7+tagCount);if(ids.length===4)tets.push(ids);}
 if(!tets.length)fail('No linear 4-node tetrahedra found. Generate a 3D tetrahedral volume mesh in Gmsh.');
 const used=[...new Set(tets.flat())],index=new Map(used.map((id,i)=>[id,i]));
 if(used.some(id=>!rawNodes.has(id)))fail('A tetrahedron references a missing Gmsh node.');
 const nodes=used.map(id=>rawNodes.get(id)),elements=tets.map(t=>t.map(id=>index.get(id)));
 const min=[0,1,2].map(a=>Math.min(...nodes.map(p=>p[a]))),max=[0,1,2].map(a=>Math.max(...nodes.map(p=>p[a])));
 if(min.some((v,a)=>max[a]-v<1e-9))fail('Imported tetrahedral mesh has a zero-size axis.');
 return {nodes,elements,source:'Gmsh 2.2 tetrahedral mesh',bounds:{length:max[0]-min[0],width:max[1]-min[1],height:max[2]-min[2]},origin:min};
}
function inverse3(a){
 const [a00,a01,a02,a10,a11,a12,a20,a21,a22]=a,det=a00*(a11*a22-a12*a21)-a01*(a10*a22-a12*a20)+a02*(a10*a21-a11*a20);
 if(Math.abs(det)<1e-12)fail('Tetrahedral mesh contains a zero-volume element.');
 return {det,inv:[(a11*a22-a12*a21)/det,(a02*a21-a01*a22)/det,(a01*a12-a02*a11)/det,(a12*a20-a10*a22)/det,(a00*a22-a02*a20)/det,(a02*a10-a00*a12)/det,(a10*a21-a11*a20)/det,(a01*a20-a00*a21)/det,(a00*a11-a01*a10)/det]};
}
function elementMatrix(points,young,poisson){
 const p0=points[0],p1=points[1],p2=points[2],p3=points[3],m=inverse3([p1[0]-p0[0],p2[0]-p0[0],p3[0]-p0[0],p1[1]-p0[1],p2[1]-p0[1],p3[1]-p0[1],p1[2]-p0[2],p2[2]-p0[2],p3[2]-p0[2]]),q=m.inv;
 const grads=[[-q[0]-q[3]-q[6],-q[1]-q[4]-q[7],-q[2]-q[5]-q[8]],[q[0],q[1],q[2]],[q[3],q[4],q[5]],[q[6],q[7],q[8]]],B=Array.from({length:6},()=>new Float64Array(12));
 grads.forEach(([x,y,z],i)=>{const c=i*3;B[0][c]=x;B[1][c+1]=y;B[2][c+2]=z;B[3][c]=y;B[3][c+1]=x;B[4][c+1]=z;B[4][c+2]=y;B[5][c]=z;B[5][c+2]=x;});
 const lambda=young*poisson/((1+poisson)*(1-2*poisson)),mu=young/(2*(1+poisson)),D=Array.from({length:6},()=>new Float64Array(6));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)D[i][j]=i===j?lambda+2*mu:lambda;
 for(let i=3;i<6;i++)D[i][i]=mu;
 const volume=Math.abs(m.det)/6,DB=D.map(row=>Float64Array.from({length:12},(_,c)=>row.reduce((sum,v,r)=>sum+v*B[r][c],0))),K=Array.from({length:12},(_,r)=>Float64Array.from({length:12},(_,c)=>{let s=0;for(let k=0;k<6;k++)s+=B[k][r]*DB[k][c];return s*volume;}));
 return {B,D,K,volume};
}
function makeMesh(input){
 const m=input.gmsh?parseGmsh(input.gmsh):blockMesh(input);
 if(m.nodes.length>4000)fail('This browser study is capped at 4,000 nodes.');
 const fixed=[],loaded=[],maxX=Math.max(...m.nodes.map(p=>p[0])),minX=Math.min(...m.nodes.map(p=>p[0])),tol=Math.max((maxX-minX)*1e-7,1e-8);
 m.nodes.forEach((p,i)=>{if(Math.abs(p[0]-minX)<=tol)fixed.push(i);if(Math.abs(p[0]-maxX)<=tol)loaded.push(i);});
 if(fixed.length<3||loaded.length<1)fail('Mesh must span the global X axis and have end faces at minimum and maximum X.');
 const faces=new Map(),faceNodes=[[0,1,2],[0,3,1],[0,2,3],[1,3,2]];
 m.elements.forEach((e,ei)=>faceNodes.forEach(f=>{const ids=f.map(i=>e[i]),key=[...ids].sort((a,b)=>a-b).join(',');if(faces.has(key))faces.delete(key);else faces.set(key,{nodes:ids,element:ei});}));
 return {...m,fixedNodes:fixed,loadNodes:loaded,boundaryFaces:[...faces.values()]};
}
function assembleAndSolve(input){
 const mesh=makeMesh(input),young=number(input.young??200000,'Young modulus',1,1e9),poisson=number(input.poisson??.3,'Poisson ratio',-.99,.499),load=number(input.load??100,'Tip load',.000001,1e12),n=mesh.nodes.length*3;
 const rows=Array.from({length:n},()=>new Map()),F=new Float64Array(n),elements=mesh.elements.map(ids=>{const em=elementMatrix(ids.map(i=>mesh.nodes[i]),young,poisson),dofs=ids.flatMap(i=>[i*3,i*3+1,i*3+2]);for(let r=0;r<12;r++)for(let c=0;c<12;c++){const v=em.K[r][c];if(Math.abs(v)>0)rows[dofs[r]].set(dofs[c],(rows[dofs[r]].get(dofs[c])||0)+v);}return {...em,ids,dofs};});
 for(const i of mesh.loadNodes)F[i*3+2]-=load/mesh.loadNodes.length;
 const originalF=F.slice(),originalRows=rows.map(row=>new Map(row)),fixedDofs=new Set(mesh.fixedNodes.flatMap(i=>[i*3,i*3+1,i*3+2]));
 for(const d of fixedDofs){rows[d].clear();rows[d].set(d,1);F[d]=0;}
 for(let r=0;r<n;r++)if(!fixedDofs.has(r))for(const d of fixedDofs)rows[r].delete(d);
 const multiply=x=>Float64Array.from(rows,row=>{let v=0;for(const [c,k] of row)v+=k*x[c];return v;}),diag=Float64Array.from(rows,(row,i)=>row.get(i)||0);
 if(diag.some(v=>!Number.isFinite(v)||v<=0))fail('The stiffness matrix is singular. Check the tetrahedra and support face.');
 let x=new Float64Array(n),r=F.slice(),z=Float64Array.from(r,(v,i)=>v/diag[i]),p=z.slice(),rz=0;for(let i=0;i<n;i++)rz+=r[i]*z[i];
 const initial=Math.sqrt(Array.from(r).reduce((s,v)=>s+v*v,0));if(initial===0)fail('Load vector is empty.');
 let converged=false,iterations=0;
 for(;iterations<Math.min(4000,n*4);iterations++){const ap=multiply(p);let pap=0;for(let i=0;i<n;i++)pap+=p[i]*ap[i];if(!Number.isFinite(pap)||pap<=0)fail('Conjugate-gradient solve lost positive stiffness; inspect mesh quality and supports.');const alpha=rz/pap;let norm=0;for(let i=0;i<n;i++){x[i]+=alpha*p[i];r[i]-=alpha*ap[i];norm+=r[i]*r[i];}if(Math.sqrt(norm)<=initial*1e-9){converged=true;iterations++;break;}z=Float64Array.from(r,(v,i)=>v/diag[i]);let next=0;for(let i=0;i<n;i++)next+=r[i]*z[i];const beta=next/rz;for(let i=0;i<n;i++)p[i]=z[i]+beta*p[i];rz=next;}
 if(!converged)fail('Solver did not converge within '+iterations+' iterations. Refine the mesh or use a better-shaped tetra mesh.');
 const stresses=elements.map(el=>{const strain=el.B.map(row=>row.reduce((s,v,j)=>s+v*x[el.dofs[j]],0)),stress=el.D.map(row=>row.reduce((s,v,j)=>s+v*strain[j],0)),[sx,sy,sz,txy,tyz,tzx]=stress,vm=Math.sqrt(Math.max(0,.5*((sx-sy)**2+(sy-sz)**2+(sz-sx)**2)+3*(txy*txy+tyz*tyz+tzx*tzx)));return {stress,vm};});
 const originalMultiply=x=>Float64Array.from(originalRows,row=>{let v=0;for(const [c,k] of row)v+=k*x[c];return v;}),disp=mesh.nodes.map((_,i)=>[x[i*3],x[i*3+1],x[i*3+2]]),reaction=originalMultiply(x).map((v,i)=>v-originalF[i]),maxDisplacement=Math.max(...disp.map(v=>Math.hypot(...v))),maxStress=Math.max(...stresses.map(s=>s.vm));
 return {...mesh,displacements:disp,stresses,maxStress,maxDisplacement,reactions:mesh.fixedNodes.map(i=>({node:i,fx:reaction[i*3],fy:reaction[i*3+1],fz:reaction[i*3+2]})),iterations,units:'N, mm, MPa',solver:'3D isotropic linear elasticity · TET4 · preconditioned conjugate gradient'};
}
let worker=null,seq=0,pending=new Map();
function request(kind,input){
 if(!worker){const code='const number='+number.toString()+';const fail='+fail.toString()+';const blockMesh='+blockMesh.toString()+';const parseGmsh='+parseGmsh.toString()+';const inverse3='+inverse3.toString()+';const elementMatrix='+elementMatrix.toString()+';const makeMesh='+makeMesh.toString()+';const assembleAndSolve='+assembleAndSolve.toString()+';self.onmessage=e=>{try{const r=e.data.kind==="mesh"?makeMesh(e.data.input):assembleAndSolve(e.data.input);self.postMessage({id:e.data.id,result:r})}catch(x){self.postMessage({id:e.data.id,error:x.message||String(x)})}};';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));worker=new Worker(url);setTimeout(()=>URL.revokeObjectURL(url),30000);
  worker.onmessage=e=>{const p=pending.get(e.data.id);if(!p)return;pending.delete(e.data.id);e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data.result);};
  worker.onerror=e=>{for(const p of pending.values())p.reject(Error(e.message||'FEA worker failed.'));pending.clear();worker.terminate();worker=null;};
 }
 const id=++seq;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});worker.postMessage({id,kind,input});});
}
window.FrontierFEAEngine=Object.freeze({mesh:input=>request('mesh',input),run:input=>request('solve',input),parse:parseGmsh,solver:'3D isotropic linear elasticity · TET4 · preconditioned conjugate gradient',model:'N, mm, MPa'});
})();