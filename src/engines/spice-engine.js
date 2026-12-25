(function(){
'use strict';
const ENGINE_URL='https://esm.sh/eecircuit-engine@1.9.0?bundle';
let worker=null,nextId=0;
const pending=new Map();
function createNetlist(project){
 const r=Number(project.resistanceOhms),c=Number(project.capacitanceFarads),vin=Number(project.inputVolts);
 if(!Number.isFinite(r)||r<=0||!Number.isFinite(c)||c<=0||!Number.isFinite(vin)||vin<=0)throw Error('R, C, and input voltage must be positive finite values.');
 const source=project.analysis==='ac'?'AC '+vin:'PULSE(0 '+vin+' 0 1u 1u 5m 10m)';
 const directive=project.analysis==='ac'?'.ac dec 60 10 100k':'.tran 10u 50m';
 return '* Frontier Workshop RC low-pass\nV1 in 0 '+source+'\nR1 in out '+r.toExponential(6)+'\nC1 out 0 '+c.toExponential(6)+'\n'+directive+'\n.end';
}
function handleMessage({data}){
 const request=pending.get(data.id);if(!request)return;
 pending.delete(data.id);
 if(data.error){request.reject(Error(data.error));return;}
 request.resolve(data.result);
}
function failWorker(error){
 worker?.terminate();worker=null;
 for(const request of pending.values())request.reject(error);
 pending.clear();
}
function getWorker(){
 if(worker)return worker;
 const source=[
  'import { Simulation } from '+JSON.stringify(ENGINE_URL)+';',
  'let simulation=null;',
  'self.onmessage=async function(event){',
  ' const {id,netlist}=event.data;',
  ' try{',
  '  if(!simulation){simulation=new Simulation();await simulation.start();}',
  '  simulation.setNetList(netlist);',
  '  const result=await simulation.runSim();',
  '  const data=(result.data||[]).map(channel=>({name:channel.name,type:channel.type,values:Array.from(channel.values||[])}));',
  '  self.postMessage({id,result:{header:result.header||"",dataType:result.dataType||"real",numPoints:result.numPoints||0,data}});',
  ' }catch(error){self.postMessage({id,error:error&&error.message?error.message:String(error)});}',
  '};'
 ].join('\n');
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{worker=new Worker(url,{type:'module'});}
 catch(error){URL.revokeObjectURL(url);throw Error('SPICE worker could not start: '+error.message);}
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 worker.onmessage=handleMessage;
 worker.onerror=event=>failWorker(Error(event.message||'SPICE worker failed.'));
 return worker;
}
function run(project){
 const netlist=createNetlist(project),engineWorker=getWorker(),id=++nextId;
 return new Promise((resolve,reject)=>{
  pending.set(id,{resolve,reject});
  try{engineWorker.postMessage({id,netlist});}
  catch(error){pending.delete(id);reject(error);}
 });
}
function stop(){
 failWorker(Error('SPICE worker stopped.'));
}
window.FrontierSpiceEngine=Object.freeze({createNetlist,run,stop,engine:'ngspice-wasm · eecircuit-engine 1.9.0'});
})();