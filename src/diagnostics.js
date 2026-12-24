(function(){
'use strict';
if(window.GeometryDiagnostics)return;
const errors=[];
const limit=30;
function record(error){
 errors.push(error);
 if(errors.length>limit)errors.splice(0,errors.length-limit);
}
function reasonText(reason){
 if(reason instanceof Error)return reason.name+': '+reason.message;
 try{return typeof reason==='string'?reason:JSON.stringify(reason);}catch{return String(reason);}
}
window.addEventListener('error',event=>{
 record({type:'error',message:event.message||'Script error',source:event.filename||null,line:event.lineno||null,column:event.colno||null});
});
window.addEventListener('unhandledrejection',event=>{
 record({type:'unhandledrejection',reason:reasonText(event.reason)});
});
const dimensions=canvas=>{
 if(!canvas)return null;
 const rect=canvas.getBoundingClientRect();
 return {cssWidth:Math.round(rect.width),cssHeight:Math.round(rect.height),pixelWidth:canvas.width,pixelHeight:canvas.height};
};
function collect(){
 const appVersion=document.getElementById('appVersion')?.textContent.trim()||'unknown';
 const pcb=document.getElementById('pcb');
 const status=document.getElementById('status');
 const issues=document.getElementById('issues');
 return {
  schema:'geometry_compiler.diagnostic_report.v1',
  capturedAt:new Date().toISOString(),
  app:{name:'Geometry Compiler',version:appVersion,page:location.href.split('#')[0]},
  runtime:{
   userAgent:navigator.userAgent,
   language:navigator.language||null,
   secureContext:window.isSecureContext,
   viewport:{width:window.innerWidth,height:window.innerHeight,devicePixelRatio:window.devicePixelRatio||1},
   readyState:document.readyState
  },
  workspace:{
   layout:window.GeometryLayout?.layout||null,
   mode:pcb?.getAttribute('aria-pressed')==='true'?'pcb':'cad',
   shellClass:document.getElementById('geometryShell')?.className||null,
   status:(status?.textContent||'').trim().slice(0,1200),
   issueText:(issues?.textContent||'').trim().slice(0,4000),
   cadCanvas:dimensions(document.getElementById('view')),
   pcbPreview:!!document.getElementById('svg')?.getAttribute('src')
  },
  modules:{
   workspace:typeof window.GeometryWorkspace,
   viewport:typeof window.Viewport,
   layout:typeof window.GeometryLayout,
   precision:typeof window.GeometryPrecision,
   kicad:typeof window.GeometryKiCad,
   shopFloor:typeof window.GeometryShopFloor
  },
  shopFloor:window.GeometryShopFloor?.getState?.()||{
   available:!!window.GeometryShopFloor,
   open:!!document.getElementById('shopFloorExperience')&&!document.getElementById('shopFloorExperience').hidden
  },
  recentRuntimeErrors:errors.slice(-20)
 };
}
function report(){return JSON.stringify(collect(),null,2);}
const overlay=document.createElement('div');
overlay.className='geometry-diagnostics';
overlay.hidden=true;
overlay.innerHTML='<section class="geometry-diagnostics-card" role="dialog" aria-modal="true" aria-labelledby="geometryDiagnosticsTitle"><header><div><strong id="geometryDiagnosticsTitle">Diagnostic copy report</strong><small>Current app state and recent runtime errors</small></div><button type="button" data-diagnostics-close aria-label="Close diagnostic report">Close</button></header><textarea readonly spellcheck="false" aria-label="Diagnostic report JSON"></textarea><footer><span role="status" data-diagnostics-status></span><button type="button" data-diagnostics-refresh>Refresh</button><button type="button" class="primary" data-diagnostics-copy>Copy report</button></footer></section>';
document.body.append(overlay);
const output=overlay.querySelector('textarea'),status=overlay.querySelector('[data-diagnostics-status]');
function refresh(){output.value=report();}
function close(){overlay.hidden=true;}
function open(){refresh();overlay.hidden=false;overlay.querySelector('[data-diagnostics-copy]').focus();}
async function copy(){
 refresh();
 try{
  if(!navigator.clipboard?.writeText)throw new Error('Clipboard API unavailable');
  await navigator.clipboard.writeText(output.value);
  status.textContent='Report copied. Paste it into your LLM.';
 }catch{
  output.focus();output.select();
  let copied=false;
  try{copied=document.execCommand('copy');}catch{}
  status.textContent=copied?'Report copied. Paste it into your LLM.':'Copy blocked; the report is selected for manual copying.';
 }
}
document.addEventListener('click',event=>{
 const target=event.target instanceof Element?event.target:null;
 if(target?.closest('[data-open-diagnostics]'))open();
 if(target?.closest('[data-diagnostics-close]'))close();
 if(target?.closest('[data-diagnostics-refresh]')){refresh();status.textContent='Report refreshed.';}
 if(target?.closest('[data-diagnostics-copy]'))copy();
 if(target===overlay)close();
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!overlay.hidden)close();});
window.GeometryDiagnostics={open,close,report,get recentErrors(){return errors.slice();}};
})();