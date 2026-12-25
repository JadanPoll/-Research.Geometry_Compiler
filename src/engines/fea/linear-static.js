(function(){
'use strict';
function assembleStiffness(mesh,young,poisson,dependencies){
 const {elementMatrix,inverse3,fail}=dependencies;
 const rows=Array.from({length:mesh.nodes.length*3},()=>new Map());
 const elements=mesh.elements.map(ids=>{
  const element=elementMatrix(ids.map(i=>mesh.nodes[i]),young,poisson,inverse3,fail);
  const dofs=ids.flatMap(i=>[i*3,i*3+1,i*3+2]);
  for(let row=0;row<12;row++){
   for(let column=0;column<12;column++){
    const value=element.K[row][column];
    if(value!==0)rows[dofs[row]].set(dofs[column],(rows[dofs[row]].get(dofs[column])||0)+value);
   }
  }
  return {...element,ids,dofs};
 });
 return {rows,elements};
}
function distributeLoad(mesh,total){
 const force=new Float64Array(mesh.nodes.length*3);
 for(const node of mesh.loadNodes)force[node*3+2]-=total/mesh.loadNodes.length;
 return force;
}
function applyFixedSupports(rows,force,fixedNodes){
 const originalRows=rows.map(row=>new Map(row)),originalForce=force.slice();
 const constrainedRows=rows.map(row=>new Map(row)),constrainedForce=force.slice();
 const fixedDofs=new Set(fixedNodes.flatMap(node=>[node*3,node*3+1,node*3+2]));
 for(const dof of fixedDofs){constrainedRows[dof].clear();constrainedRows[dof].set(dof,1);constrainedForce[dof]=0;}
 for(let row=0;row<constrainedRows.length;row++){
  if(!fixedDofs.has(row))for(const dof of fixedDofs)constrainedRows[row].delete(dof);
 }
 return {rows:constrainedRows,force:constrainedForce,originalRows,originalForce};
}
function multiply(rows,vector){
 return Float64Array.from(rows,row=>{let value=0;for(const [column,coefficient] of row)value+=coefficient*vector[column];return value;});
}
function solveConjugateGradient(rows,force,fail){
 const size=force.length,diagonal=Float64Array.from(rows,(row,i)=>row.get(i)||0);
 if(diagonal.some(value=>!Number.isFinite(value)||value<=0))fail('The stiffness matrix is singular. Check the tetrahedra and support face.');
 const displacement=new Float64Array(size);
 let residual=force.slice(),preconditioned=Float64Array.from(residual,(value,i)=>value/diagonal[i]),direction=preconditioned.slice(),rz=0;
 for(let i=0;i<size;i++)rz+=residual[i]*preconditioned[i];
 const initialNorm=Math.sqrt(residual.reduce((sum,value)=>sum+value*value,0));
 if(initialNorm===0)fail('Load vector is empty.');
 const maxIterations=Math.min(4000,size*4);
 for(let iteration=0;iteration<maxIterations;iteration++){
  const product=multiply(rows,direction);
  let denominator=0;
  for(let i=0;i<size;i++)denominator+=direction[i]*product[i];
  if(!Number.isFinite(denominator)||denominator<=0)fail('Conjugate-gradient solve lost positive stiffness; inspect mesh quality and supports.');
  const alpha=rz/denominator;
  let residualNormSquared=0;
  for(let i=0;i<size;i++){
   displacement[i]+=alpha*direction[i];
   residual[i]-=alpha*product[i];
   residualNormSquared+=residual[i]*residual[i];
  }
  if(Math.sqrt(residualNormSquared)<=initialNorm*1e-9)return {displacement,iterations:iteration+1};
  preconditioned=Float64Array.from(residual,(value,i)=>value/diagonal[i]);
  let nextRz=0;
  for(let i=0;i<size;i++)nextRz+=residual[i]*preconditioned[i];
  const beta=nextRz/rz;
  for(let i=0;i<size;i++)direction[i]=preconditioned[i]+beta*direction[i];
  rz=nextRz;
 }
 fail('Solver did not converge within '+maxIterations+' iterations. Refine the mesh or use a better-shaped tetra mesh.');
}
function calculateStress(elements,displacement){
 return elements.map(element=>{
  const strain=element.B.map(row=>row.reduce((sum,value,index)=>sum+value*displacement[element.dofs[index]],0));
  const stress=element.D.map(row=>row.reduce((sum,value,index)=>sum+value*strain[index],0));
  const [sx,sy,sz,txy,tyz,tzx]=stress;
  const vm=Math.sqrt(Math.max(0,.5*((sx-sy)**2+(sy-sz)**2+(sz-sx)**2)+3*(txy*txy+tyz*tyz+tzx*tzx)));
  return {stress,vm};
 });
}
function supportReactions(rows,displacement,force,fixedNodes){
 const internal=multiply(rows,displacement);
 return fixedNodes.map(node=>({node,fx:internal[node*3]-force[node*3],fy:internal[node*3+1]-force[node*3+1],fz:internal[node*3+2]-force[node*3+2]}));
}
function solveStudy(input,dependencies){
 const {makeMesh,number,fail}=dependencies;
 const mesh=makeMesh(input,dependencies);
 const young=number(input.young??200000,'Young modulus',1,1e9);
 const poisson=number(input.poisson??.3,'Poisson ratio',-.99,.499);
 const load=number(input.load??100,'Tip load',.000001,1e12);
 const {rows,elements}=assembleStiffness(mesh,young,poisson,dependencies);
 const force=distributeLoad(mesh,load);
 const system=applyFixedSupports(rows,force,mesh.fixedNodes);
 const solution=solveConjugateGradient(system.rows,system.force,fail);
 const stresses=calculateStress(elements,solution.displacement);
 const displacements=mesh.nodes.map((_,node)=>Array.from(solution.displacement.slice(node*3,node*3+3)));
 const maxDisplacement=Math.max(...displacements.map(vector=>Math.hypot(...vector)));
 const maxStress=Math.max(...stresses.map(element=>element.vm));
 const reactions=supportReactions(system.originalRows,solution.displacement,system.originalForce,mesh.fixedNodes);
 return {...mesh,displacements,stresses,maxStress,maxDisplacement,reactions,iterations:solution.iterations,units:'N, mm, MPa',solver:'3D isotropic linear elasticity · TET4 · preconditioned conjugate gradient'};
}
window.FrontierFEALinearStatic=Object.freeze({
 solve:solveStudy,
 workerFunctions:[assembleStiffness,distributeLoad,applyFixedSupports,multiply,solveConjugateGradient,calculateStress,supportReactions,solveStudy]
});
})();