/* Optional read-only KiCanvas integration. Load only when a user opens KiCad files. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let loading;
function load(){
 if(!loading)loading=new Promise((resolve,reject)=>{
  if(customElements.get('kicanvas-embed'))return resolve();
  let script=document.createElement('script');script.type='module';script.src='vendor/kicanvas/kicanvas.js';
  script.onload=()=>customElements.whenDefined('kicanvas-embed').then(resolve);
  script.onerror=()=>{loading=null;script.remove();reject(Error('Could not load KiCanvas. Serve the project over HTTP or HTTPS.'))};
  document.head.appendChild(script);
 });return loading;
}
$('openKiCad').onclick=()=>$('kicadFiles').click();
$('kicadFiles').onchange=async e=>{
 const files=[...e.target.files];e.target.value='';if(!files.length)return;
 const status=$('kicadStatus');status.textContent='Loading viewer…';
 try{
  if(files.some(f=>f.size>30000000))throw Error('Each file must be under 30 MB.');
  const sources=await Promise.all(files.map(async f=>({name:f.name,type:f.name.endsWith('.kicad_pcb')?'board':'schematic',text:await f.text()})));
  await load();
  const viewer=document.createElement('kicanvas-embed');viewer.setAttribute('controls','full');viewer.style.cssText='display:block;width:100%;height:100%';
  for(let s of sources){let el=document.createElement('kicanvas-source');el.setAttribute('name',s.name);el.setAttribute('type',s.type);el.textContent=s.text;viewer.appendChild(el)}
  viewer.addEventListener('kicanvas:error',()=>status.textContent='KiCanvas reported a loading error. Check file compatibility.');
  viewer.addEventListener('kicanvas:load',()=>status.textContent='KiCad files loaded in read-only viewer.');
  $('kicadMount').replaceChildren(viewer);status.textContent='Viewer opened. If the document does not render, check the file version.';
 }catch(err){status.textContent=err.message}
};
})();
