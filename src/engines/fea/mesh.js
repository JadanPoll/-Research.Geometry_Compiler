(function(){
'use strict';
function fail(message){throw Error(message);}
function number(value,name,min,max){const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)fail(name+' must be between '+min+' and '+max+'.');return n;}
function blockMesh(input,{number,fail}){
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
function parseGmsh(text,fail){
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
function makeMesh(input,{fail,number,parseGmsh,blockMesh}){
 const m=input.gmsh?parseGmsh(input.gmsh,fail):blockMesh(input,{fail,number});
 if(m.nodes.length>4000)fail('This browser study is capped at 4,000 nodes.');
 const fixed=[],loaded=[],maxX=Math.max(...m.nodes.map(p=>p[0])),minX=Math.min(...m.nodes.map(p=>p[0])),tol=Math.max((maxX-minX)*1e-7,1e-8);
 m.nodes.forEach((p,i)=>{if(Math.abs(p[0]-minX)<=tol)fixed.push(i);if(Math.abs(p[0]-maxX)<=tol)loaded.push(i);});
 if(fixed.length<3||loaded.length<1)fail('Mesh must span the global X axis and have end faces at minimum and maximum X.');
 const faces=new Map(),faceNodes=[[0,1,2],[0,3,1],[0,2,3],[1,3,2]];
 m.elements.forEach((e,ei)=>faceNodes.forEach(f=>{const ids=f.map(i=>e[i]),key=[...ids].sort((a,b)=>a-b).join(',');if(faces.has(key))faces.delete(key);else faces.set(key,{nodes:ids,element:ei});}));
 return {...m,fixedNodes:fixed,loadNodes:loaded,boundaryFaces:[...faces.values()]};
}
window.FrontierFEAMesh=Object.freeze({prepare:input=>makeMesh(input,{fail,number,parseGmsh,blockMesh}),workerFunctions:[fail,number,blockMesh,parseGmsh,makeMesh]});
})();