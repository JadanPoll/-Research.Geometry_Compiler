(function(){
'use strict';
let worker=null,sequence=0;
const pending=new Map();
function workerSource(){
 const functions=[...window.FrontierFEAMesh.workerFunctions,...window.FrontierFEATet4.workerFunctions,...window.FrontierFEALinearStatic.workerFunctions];
 const declarations=functions.map(fn=>'const '+fn.name+'='+fn.toString()+';').join('\n');
 const handler=[
  'self.onmessage=event=>{',
  ' try{',
  '  const request=event.data;',
  '  const dependencies={fail,number,blockMesh,parseGmsh,makeMesh,inverse3,elementMatrix};',
  '  const result=request.kind==="mesh"?makeMesh(request.input,dependencies):solveStudy(request.input,dependencies);',
  '  self.postMessage({id:request.id,result});',
  ' }catch(error){self.postMessage({id:event.data.id,error:error.message||String(error)});}',
  '};'
 ].join('\n');
 return declarations+'\n'+handler;
}
function ensureWorker(){
 if(worker)return;
 const url=URL.createObjectURL(new Blob([workerSource()],{type:'text/javascript'}));
 worker=new Worker(url);
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 worker.onmessage=event=>{
  const item=pending.get(event.data.id);
  if(!item)return;
  pending.delete(event.data.id);
  event.data.error?item.reject(Error(event.data.error)):item.resolve(event.data.result);
 };
 worker.onerror=event=>{
  for(const item of pending.values())item.reject(Error(event.message||'FEA worker failed.'));
  pending.clear();
  worker.terminate();
  worker=null;
 };
}
function request(kind,input){
 ensureWorker();
 const id=++sequence;
 return new Promise((resolve,reject)=>{
  pending.set(id,{resolve,reject});
  worker.postMessage({id,kind,input});
 });
}
window.FrontierFEAEngine=Object.freeze({
 mesh:input=>request('mesh',input),
 run:input=>request('solve',input),
 solver:'3D isotropic linear elasticity · TET4 · preconditioned conjugate gradient',
 model:'N, mm, MPa'
});
})();