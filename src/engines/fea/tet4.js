(function(){
'use strict';
function inverse3(a,fail){
 const [a00,a01,a02,a10,a11,a12,a20,a21,a22]=a,det=a00*(a11*a22-a12*a21)-a01*(a10*a22-a12*a20)+a02*(a10*a21-a11*a20);
 if(Math.abs(det)<1e-12)fail('Tetrahedral mesh contains a zero-volume element.');
 return {det,inv:[(a11*a22-a12*a21)/det,(a02*a21-a01*a22)/det,(a01*a12-a02*a11)/det,(a12*a20-a10*a22)/det,(a00*a22-a02*a20)/det,(a02*a10-a00*a12)/det,(a10*a21-a11*a20)/det,(a01*a20-a00*a21)/det,(a00*a11-a01*a10)/det]};
}
function elementMatrix(points,young,poisson,inverse3,fail){
 const p0=points[0],p1=points[1],p2=points[2],p3=points[3],m=inverse3([p1[0]-p0[0],p2[0]-p0[0],p3[0]-p0[0],p1[1]-p0[1],p2[1]-p0[1],p3[1]-p0[1],p1[2]-p0[2],p2[2]-p0[2],p3[2]-p0[2]],fail),q=m.inv;
 const grads=[[-q[0]-q[3]-q[6],-q[1]-q[4]-q[7],-q[2]-q[5]-q[8]],[q[0],q[1],q[2]],[q[3],q[4],q[5]],[q[6],q[7],q[8]]],B=Array.from({length:6},()=>new Float64Array(12));
 grads.forEach(([x,y,z],i)=>{const c=i*3;B[0][c]=x;B[1][c+1]=y;B[2][c+2]=z;B[3][c]=y;B[3][c+1]=x;B[4][c+1]=z;B[4][c+2]=y;B[5][c]=z;B[5][c+2]=x;});
 const lambda=young*poisson/((1+poisson)*(1-2*poisson)),mu=young/(2*(1+poisson)),D=Array.from({length:6},()=>new Float64Array(6));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)D[i][j]=i===j?lambda+2*mu:lambda;
 for(let i=3;i<6;i++)D[i][i]=mu;
 const volume=Math.abs(m.det)/6,DB=D.map(row=>Float64Array.from({length:12},(_,c)=>row.reduce((sum,v,r)=>sum+v*B[r][c],0))),K=Array.from({length:12},(_,r)=>Float64Array.from({length:12},(_,c)=>{let s=0;for(let k=0;k<6;k++)s+=B[k][r]*DB[k][c];return s*volume;}));
 return {B,D,K,volume};
}
window.FrontierFEATet4=Object.freeze({element:elementMatrix,workerFunctions:[inverse3,elementMatrix]});
})();