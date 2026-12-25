(function(){
'use strict';
function assembleAndSolve(input,dependencies){
 const {makeMesh,elementMatrix,number,fail,inverse3}=dependencies;
 const mesh=makeMesh(input,dependencies),young=number(input.young??200000,'Young modulus',1,1e9),poisson=number(input.poisson??.3,'Poisson ratio',-.99,.499),load=number(input.load??100,'Tip load',.000001,1e12),n=mesh.nodes.length*3;
 const rows=Array.from({length:n},()=>new Map()),F=new Float64Array(n),elements=mesh.elements.map(ids=>{const em=elementMatrix(ids.map(i=>mesh.nodes[i]),young,poisson,inverse3,fail),dofs=ids.flatMap(i=>[i*3,i*3+1,i*3+2]);for(let r=0;r<12;r++)for(let c=0;c<12;c++){const v=em.K[r][c];if(Math.abs(v)>0)rows[dofs[r]].set(dofs[c],(rows[dofs[r]].get(dofs[c])||0)+v);}return {...em,ids,dofs};});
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
window.FrontierFEALinearStatic=Object.freeze({solve:assembleAndSolve,workerFunctions:[assembleAndSolve]});
})();