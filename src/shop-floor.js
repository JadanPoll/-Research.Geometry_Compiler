(function(){
'use strict';
if(window.GeometryShopFloor)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mesh={vertices:[],faces:[],faceColors:[]},faceStation=[];
const C={
 floor:[.29,.34,.36],wall:[.45,.49,.5],line:[.17,.2,.21],wood:[.56,.31,.14],
 woodLight:[.69,.44,.23],steel:[.45,.5,.53],dark:[.1,.13,.15],
 blue:[.13,.35,.52],blueLight:[.21,.49,.66],orange:[.92,.36,.08],
 green:[.12,.49,.34],red:[.74,.12,.1],glass:[.24,.57,.62],white:[.78,.82,.83]
};
function faceColor(color,shade){return color.map(v=>Math.max(0,Math.min(1,v*shade)));}
function addBox(x,y,z,w,d,h,color,station){
 const n=mesh.vertices.length;
 mesh.vertices.push([x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],
  [x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]);
 const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
 const shades=[.68,1,.82,.9,.76,.85];
 for(let i=0;i<faces.length;i++){
  mesh.faces.push(faces[i].map(k=>n+k));mesh.faceColors.push(faceColor(color,shades[i]));faceStation.push(station||null);
 }
}
function addDiskY(cx,cy,cz,r,depth,color,station){
 const n=mesh.vertices.length, sides=16;
 for(let side=0;side<2;side++)for(let i=0;i<sides;i++){
  const a=2*Math.PI*i/sides;mesh.vertices.push([cx+Math.cos(a)*r,cy+side*depth,cz+Math.sin(a)*r]);
 }
 for(let i=0;i<sides;i++){
  const next=(i+1)%sides;
  mesh.faces.push([n+i,n+next,n+sides+next,n+sides+i]);
  mesh.faceColors.push(faceColor(color,i%2?.9:1));faceStation.push(station||null);
 }
 mesh.faces.push(Array.from({length:sides},(_,i)=>n+i));
 mesh.faceColors.push(faceColor(color,.72));faceStation.push(station||null);
 mesh.faces.push(Array.from({length:sides},(_,i)=>n+sides+i).reverse());
 mesh.faceColors.push(faceColor(color,.83));faceStation.push(station||null);
}
addBox(-6,-4.6,-.22,12,10,.22,C.floor,null);
addBox(-6,-4.6,0,12,.18,3.7,C.wall,null);
addBox(-6,-4.6,0,.18,10,3.7,C.wall,null);
addBox(5.82,-4.6,0,.18,10,3.7,C.wall,null);
// Bandsaw station
addBox(-5.15,-2.6,0,2.1,1.55,.45,C.dark,'bandsaw');
addBox(-4.8,-2.35,.45,1.4,1.1,2.2,C.blue,'bandsaw');
addBox(-4.55,-2.35,.8,.9,1.1,.18,C.steel,'bandsaw');
addBox(-4.55,-2.35,2.42,.9,1.1,.18,C.steel,'bandsaw');
addDiskY(-4.1,-2.35,1.32,.48,.12,C.dark,'bandsaw');
addDiskY(-4.1,-2.2,1.32,.28,.1,C.steel,'bandsaw');
addBox(-5.3,-2.55,1.22,1.95,1.35,.12,C.steel,'bandsaw');
addBox(-4.21,-2.38,1.34,.045,.16,1.08,C.orange,'bandsaw');
addBox(-4.96,-2.53,2.65,.88,.36,.18,C.dark,'bandsaw');
addBox(-3.98,-1.99,1.84,.38,.06,.42,C.dark,'bandsaw');
addDiskY(-3.78,-2.0,2.05,.12,.08,C.red,'bandsaw');
// Assembly bench station
addBox(-1.7,1.15,.96,3.5,1.35,.2,C.wood,'bench');
for(const [x,y] of [[-1.5,1.3],[1.45,1.3],[-1.5,2.25],[1.45,2.25]])addBox(x,y,0,.18,.18,.96,C.dark,'bench');
addBox(-1.2,1.35,1.17,.75,.12,.2,C.woodLight,'bench');
addBox(-.1,1.46,1.17,.85,.08,.22,C.woodLight,'bench');
addBox(.95,1.45,1.17,.45,.3,.08,C.steel,'bench');
addBox(-1.48,2.02,1.18,.12,.16,.2,C.blue,'bench');
addBox(-1.36,2.04,1.27,.58,.1,.09,C.white,'bench');
// Voron style printer station
addBox(2.22,-2.55,0,2.05,1.7,.48,C.dark,'printer');
addBox(2.32,-2.48,.5,.12,.12,2.45,C.steel,'printer');
addBox(4.05,-2.48,.5,.12,.12,2.45,C.steel,'printer');
addBox(2.32,-.92,.5,.12,.12,2.45,C.steel,'printer');
addBox(4.05,-.92,.5,.12,.12,2.45,C.steel,'printer');
addBox(2.27,-2.53,2.86,1.95,1.72,.14,C.dark,'printer');
addBox(2.52,-2.28,.74,1.42,1.22,.12,C.blue,'printer');
addBox(3.05,-1.76,.86,.38,.38,.5,C.orange,'printer');
addBox(3.13,-1.68,.53,.22,.22,.12,C.steel,'printer');
addBox(4.18,-2.36,.94,.08,.38,.58,C.dark,'printer');
addBox(4.25,-2.32,1.02,.035,.3,.42,C.glass,'printer');
addBox(4.27,-2.3,1.17,.045,.23,.09,C.green,'printer');
// Enclosed laser station
addBox(2.12,1.38,0,2.45,1.85,.42,C.dark,'laser');
addBox(2.22,1.48,.43,2.25,1.65,1.25,C.blue,'laser');
addBox(2.35,1.55,1.69,1.98,1.5,.1,C.glass,'laser');
addBox(2.42,1.57,.55,1.85,.12,.85,C.dark,'laser');
addBox(3.4,1.35,.55,.1,.1,.7,C.red,'laser');
addBox(4.3,1.78,.67,.14,.34,.48,C.dark,'laser');
addBox(4.45,1.82,.76,.04,.25,.3,C.green,'laser');
// High visibility aisle waypoints
for(const [x,y] of [[-4.1,.1],[0,0],[3.3,.2],[3.3,3.75]])addBox(x-.32,y-.32,.015,.64,.64,.025,C.orange,null);
const stations={
 bandsaw:{name:'Bandsaw',subtitle:'WOODSHOP · CUTTING STATION',target:[-4.15,-1.75,1.1],distance:7.4},
 bench:{name:'Assembly bench',subtitle:'WOODSHOP · MEASURING & FIT',target:[0,1.8,1.1],distance:6.5},
 printer:{name:'Voron-style printer',subtitle:'KLIPPER · MAINSAIL PRACTICE CONSOLE',target:[3.25,-1.7,1.35],distance:7.2},
 laser:{name:'Enclosed laser cutter',subtitle:'GRBL · ENCLOSED WORKCELL',target:[3.32,2.15,1.1],distance:7.4}
};
const state={
 bandsaw:{fence:0,clamp:false,extraction:false,power:false,estop:false},
 printer:{preheat:false,homed:false,queued:false},
 laser:{lid:false,extraction:false,focus:0,framed:false},
 bench:{clamped:false,measurement:20}
};
const shell=document.createElement('section');shell.id='shopFloorExperience';shell.className='shop-floor-experience';shell.hidden=true;
shell.innerHTML='<header class="shop-floor-top"><div><strong>SHOP FLOOR</strong><span id="shopLocation">Workshop overview</span></div><span class="shop-sim-tag">PRACTICE SCENE · NO MACHINE CONNECTED</span><button type="button" id="shopExit">Return to CAD</button></header><div class="shop-floor-grid"><div class="shop-scene"><canvas id="shopScene" aria-label="Interactive 3D workshop"></canvas><div class="shop-scene-tip">Tap a machine to approach · tap the floor to move · drag to look around</div><div class="shop-waypoints" aria-label="Workshop locations"></div></div><aside class="shop-controls"><div id="shopStationPanel"></div></aside></div>';
document.body.append(shell);
const $=id=>document.getElementById(id),waypoints=shell.querySelector('.shop-waypoints'),panel=$('shopStationPanel');
const versionButton=$('appVersion'),versionHome=document.querySelector('#geometryShell .workspace-switch');
let sceneView=null,active=null,moveFrame=0,moveToken=0;
function uiButton(text,fn,cls){
 const b=document.createElement('button');b.type='button';b.className=cls||'';b.textContent=text;b.addEventListener('click',fn);return b;
}
function approach(id){
 active=id;const station=stations[id];if(!station)return;
 $('shopLocation').textContent=station.name;
 renderStation();if(!sceneView)return;
 const token=++moveToken;if(moveFrame)cancelAnimationFrame(moveFrame);
 const from=[...sceneView.target],fromDistance=sceneView.distance,to=station.target.slice(),toDistance=station.distance,start=performance.now();
 const step=now=>{
  if(token!==moveToken)return;
  const t=clamp((now-start)/520,0,1),e=t*t*(3-2*t);
  sceneView.target=from.map((v,i)=>v+(to[i]-v)*e);
  sceneView.distance=fromDistance+(toDistance-fromDistance)*e;sceneView.drawSoon();
  if(t<1)moveFrame=requestAnimationFrame(step);else moveFrame=0;
 };
 moveFrame=requestAnimationFrame(step);
}
function walk(point){
 if(!sceneView||!point)return;
 active=null;$('shopLocation').textContent='Workshop floor';
 renderStation();
 const target=[clamp(point[0],-5.2,5.2),clamp(point[1],-3.8,4.8),1.05];
 const token=++moveToken;if(moveFrame)cancelAnimationFrame(moveFrame);
 const from=[...sceneView.target],fromDistance=sceneView.distance,start=performance.now(),duration=480;
 const step=now=>{
  if(token!==moveToken)return;const t=clamp((now-start)/duration,0,1),e=t*t*(3-2*t);
  sceneView.target=from.map((v,i)=>v+(target[i]-v)*e);
  sceneView.distance=18+(fromDistance-18)*(1-e);sceneView.drawSoon();
  if(t<1)moveFrame=requestAnimationFrame(step);else moveFrame=0;
 };
 moveFrame=requestAnimationFrame(step);
}
function makeDial(label,min,max,initial,unit,onChange){
 const wrap=document.createElement('div');wrap.className='shop-dial-control';
 const title=document.createElement('span');title.textContent=label;
 const dial=document.createElement('div');dial.className='shop-dial';dial.tabIndex=0;dial.setAttribute('role','slider');dial.setAttribute('aria-label',label);
 const face=document.createElement('span');face.className='shop-dial-face';
 const needle=document.createElement('i');needle.className='shop-dial-needle';face.append(needle);
 const readout=document.createElement('output');wrap.append(title,dial,readout);dial.append(face);
 let value=initial,drag=null;
 function set(v,notify=true){value=clamp(Math.round(v),min,max);dial.setAttribute('aria-valuemin',String(min));dial.setAttribute('aria-valuemax',String(max));dial.setAttribute('aria-valuenow',String(value));needle.style.transform='rotate('+(-130+(value-min)/(max-min)*260)+'deg)';readout.textContent=value+unit;if(notify)onChange(value);}
 set(value,false);
 dial.addEventListener('pointerdown',e=>{e.preventDefault();drag={y:e.clientY,value};dial.setPointerCapture(e.pointerId);});
 dial.addEventListener('pointermove',e=>{if(drag)set(drag.value+Math.round((drag.y-e.clientY)/2));});
 const stop=()=>{drag=null;};dial.addEventListener('pointerup',stop);dial.addEventListener('pointercancel',stop);
 dial.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowRight'){e.preventDefault();set(value+1);}if(e.key==='ArrowDown'||e.key==='ArrowLeft'){e.preventDefault();set(value-1);}});
 dial.addEventListener('wheel',e=>{e.preventDefault();set(value+(e.deltaY<0?1:-1));},{passive:false});
 return wrap;
}
function makeSwitch(label,initial,onChange){
 let value=initial;const b=document.createElement('button');b.type='button';b.className='shop-switch';b.setAttribute('aria-pressed',String(value));
 const name=document.createElement('span');name.className='shop-switch-label';name.textContent=label;
 const stateLabel=document.createElement('span');stateLabel.className='shop-switch-state';
 const track=document.createElement('span');track.className='shop-switch-track';const thumb=document.createElement('i');track.append(thumb);
 b.append(name,track,stateLabel);
 function paint(){b.setAttribute('aria-pressed',String(value));stateLabel.textContent=value?'ON':'OFF';track.classList.toggle('on',value);}
 paint();b.addEventListener('click',()=>{value=!value;paint();onChange(value);});
 return {element:b,set:value=>{value=!!value;paint();}};
}
function card(title,content){const c=document.createElement('section');c.className='shop-machine-card';const h=document.createElement('h3');h.textContent=title;c.append(h,content);return c;}
function setPanelStatus(text,good=false){
 const node=panel.querySelector('.shop-panel-status');if(node){node.textContent=text;node.classList.toggle('ready',good);}
}
function renderStation(){
 panel.replaceChildren();
 if(!active){
  const h=document.createElement('h2');h.textContent='Move through the room';
  const p=document.createElement('p');p.textContent='This workcell is a place, not a menu. Tap a machine or choose a floor waypoint; the camera glides to that station.';
  const map=document.createElement('div');map.className='shop-room-map';
  for(const id of Object.keys(stations)){const b=uiButton(stations[id].name,()=>approach(id));map.append(b);}
  panel.append(h,p,card('Current project',makeProjectLink()),map);
  return;
 }
 const s=stations[active],title=document.createElement('h2');title.textContent=s.name;
 const subtitle=document.createElement('p');subtitle.className='shop-machine-subtitle';subtitle.textContent=s.subtitle;
 const badge=document.createElement('span');badge.className='shop-live-badge';badge.textContent='LOCAL SIM';
 panel.append(title,subtitle,badge);
 if(active==='bandsaw')renderBandsaw();else if(active==='printer')renderPrinter();else if(active==='laser')renderLaser();else renderBench();
}
function makeProjectLink(){
 const box=document.createElement('div');box.className='shop-project-link';
 const p=document.createElement('p');p.textContent='LED indicator enclosure · 40 × 25 mm PCB · 46 × 31 mm cavity';
 const b=uiButton('Open enclosure model',()=>{window.GeometryWorkspace?.openExample('cad-open-enclosure');close();});
 box.append(p,b);return box;
}
function renderBandsaw(){
 const s=state.bandsaw,wrap=document.createElement('div'),controls=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Setup puzzle · stage a straight cut, then leave the machine isolated for review.';
 const fence=makeDial('Fence setting',0,100,s.fence,' mm',v=>{s.fence=v;refresh();});
 controls.className='shop-control-bank';controls.append(fence,
  makeSwitch('Work clamp',s.clamp,v=>{s.clamp=v;refresh();}).element,
  makeSwitch('Dust extraction',s.extraction,v=>{s.extraction=v;refresh();}).element);
 const power=uiButton(s.power?'Power isolated':'Power off',()=>{if(ready()&&!s.estop)s.power=!s.power;refresh();},'shop-power');
 const stop=uiButton(s.estop?'Reset emergency stop':'Emergency stop',()=>{s.estop=!s.estop;if(s.estop)s.power=false;refresh();},'shop-estop');
 const task=document.createElement('ol');task.className='shop-checklist';
 function line(ok,text){const li=document.createElement('li');li.className=ok?'done':'';li.textContent=(ok?'✓ ':'○ ')+text;task.append(li);}
 function ready(){return s.fence===35&&s.clamp&&s.extraction&&!s.estop;}
 function refresh(){
  task.replaceChildren();line(s.fence===35,'Set fence to 35 mm');line(s.clamp,'Secure the practice stock');line(s.extraction,'Enable dust extraction');
  power.disabled=!ready()&&!s.power;power.textContent=s.power?'Power on · simulated':'Power off';
  setPanelStatus(s.estop?'Emergency stop engaged':ready()?'Setup ready for review':'Setup incomplete',ready()&&!s.estop);
 }
 wrap.append(intro,card('Machine controls',controls),card('Power & stop',row(power,stop)),card('Setup objective',task));
 const note=document.createElement('p');note.className='shop-panel-status';wrap.append(note);panel.append(wrap);refresh();
}
function renderPrinter(){
 const s=state.printer,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const screen=document.createElement('div');screen.className='shop-mainsail-screen';
 screen.innerHTML='<div class="shop-screen-head"><strong>MAINSAl</strong><span>Voron · Klipper</span></div><div class="shop-temp-row"></div><div class="shop-screen-job"></div>';
 const temps=screen.querySelector('.shop-temp-row');temps.append(tempTile('HOTEND',s.preheat?'205':'22','°C'),tempTile('BED',s.preheat?'60':'22','°C'));
 const job=screen.querySelector('.shop-screen-job');job.textContent=s.queued?'enclosure.stl · selected · needs slicing':'Files · no sliced G-code available';
 const intro=document.createElement('p');intro.textContent='Machine workflow puzzle · prepare the printer and inspect the file state before a job.';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(uiButton(s.preheat?'Cool down':'Preheat PLA',()=>{s.preheat=!s.preheat;renderStation();},'shop-control-button'));
 controls.append(uiButton(s.homed?'Homed':'Home axes',()=>{s.homed=true;renderStation();},'shop-control-button'));
 controls.append(uiButton(s.queued?'File selected':'Select enclosure.stl',()=>{s.queued=true;renderStation();},'shop-control-button'));
 const print=uiButton('Print · unavailable',()=>{},'shop-control-button');print.disabled=true;
 const checks=document.createElement('ol');checks.className='shop-checklist';
 checks.innerHTML='<li class="'+(s.preheat?'done':'')+'">Preheat target '+(s.preheat?'✓':'○')+'</li><li class="'+(s.homed?'done':'')+'">Home axes '+(s.homed?'✓':'○')+'</li><li class="'+(s.queued?'done':'')+'">Select model file '+(s.queued?'✓':'○')+'</li><li>Slice to G-code · not implemented</li>';
 const status=document.createElement('p');status.className='shop-panel-status';status.textContent=s.preheat&&s.homed&&s.queued?'Machine staged; no G-code is available to print.':'Setup in progress';
 wrap.append(intro,card('Klipper console · Mainsail-style',screen),card('Controls',controls),card('Job readiness',checks),status);panel.append(wrap);
}
function tempTile(label,value,unit){const d=document.createElement('div');d.className='shop-temp-tile';d.innerHTML='<small>'+label+'</small><strong>'+value+'<span>'+unit+'</span></strong>';return d;}
function renderLaser(){
 const s=state.laser,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Enclosed workcell puzzle · verify the lid, extraction and focus setup before framing.';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(makeSwitch('Lid closed',s.lid,v=>{s.lid=v;refresh();}).element,makeSwitch('Extraction',s.extraction,v=>{s.extraction=v;refresh();}).element);
 controls.append(makeDial('Focus reference',0,20,s.focus,' mm',v=>{s.focus=v;refresh();}));
 const frame=uiButton(s.framed?'Frame checked':'Frame job',()=>{if(ready()){s.framed=true;refresh();}},'shop-control-button');
 const stop=uiButton('Emergency stop',()=>{s.framed=false;refresh('Stop checked; job remains inactive.');},'shop-estop');
 const status=document.createElement('p');status.className='shop-panel-status';
 function ready(){return s.lid&&s.extraction&&s.focus===10;}
 function refresh(message){
  frame.disabled=!ready();status.textContent=message||(s.framed?'Frame preview recorded · no laser output':'Set lid, extraction and focus to enable framing.');
  status.classList.toggle('ready',s.framed);
 }
 wrap.append(intro,card('Workcell controls',controls),card('Job controls',row(frame,stop)),status);panel.append(wrap);refresh();
}
function renderBench(){
 const s=state.bench,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Fit-check puzzle · measure the blank, secure it, then compare it with the enclosure opening.';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(makeDial('Caliper reading',0,60,s.measurement,' mm',v=>{s.measurement=v;refresh();}),makeSwitch('Bench clamp',s.clamped,v=>{s.clamped=v;refresh();}).element);
 const result=document.createElement('p');result.className='shop-panel-status';
 function refresh(){const ok=s.measurement>=40&&s.measurement<=46&&s.clamped;result.textContent=ok?'Fit check staged · inspect the 3 mm nominal clearance.':'Measure 40–46 mm and secure the practice blank.';result.classList.toggle('ready',ok);}
 wrap.append(intro,card('Bench tools',controls),card('Fit check',result));panel.append(wrap);refresh();
}
function row(...items){const d=document.createElement('div');d.className='shop-action-row';d.append(...items);return d;}
function buildScene(){
 const canvas=$('shopScene');
 if(!sceneView){
  sceneView=new window.Viewport(canvas,(face,hit)=>{
   const id=faceStation[face];if(id){approach(id);return;}
   if(hit?.point)walk(hit.point);
  },msg=>{const n=shell.querySelector('.shop-scene-tip');if(n)n.textContent=msg;});
  sceneView.setAppearance('fusion');sceneView.setGridVisible(false);sceneView.update(mesh,null);
  sceneView.yaw=.72;sceneView.pitch=.62;sceneView.distance=19;sceneView.target=[0,0,1.1];sceneView.dragMode='orbit';
 }else sceneView.drawSoon();
}
for(const id of Object.keys(stations)){
 const b=uiButton(stations[id].name,()=>approach(id));b.className='shop-waypoint';waypoints.append(b);
}
function close(){shell.hidden=true;if(versionHome&&versionButton)versionHome.append(versionButton);if(moveFrame)cancelAnimationFrame(moveFrame);}
function open(){
 shell.hidden=false;if(versionButton)$('shopExit').before(versionButton);renderStation();requestAnimationFrame(()=>{buildScene();});
}
$('shopExit').addEventListener('click',close);
window.GeometryShopFloor={open,close,stations};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{const b=$('openMachine');if(b)b.onclick=open;},{once:true});
else{const b=$('openMachine');if(b)b.onclick=open;}
})();