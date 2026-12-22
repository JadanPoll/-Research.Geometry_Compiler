(function(){
'use strict';
const $=id=>document.getElementById(id),G=Geometry,P=PCB;
let state={schema:'geometry-compiler.project.v1',mesh:G.box(24,18,12),board:P.sample()},mode='cad',selection='object',face=null,pcbMode='place',part=null,routeStart=null,undo=[],redo=[],command=null,viewport=null;
const status=s=>$('status').textContent=s;
const clone=G.clone;
function checkpoint(){undo.push(clone(state));let limit=state.mesh.vertices.length>10000?3:20;if(undo.length>limit)undo.shift();redo=[]}
function persist(){try{localStorage.setItem('geometry-compiler.v1',JSON.stringify(state))}catch{status('Local storage full or unavailable. Save project to keep changes.')}}
function changed(){$('dimensionPanel').hidden=true;if(face!==null&&!state.mesh.faces[face])face=null;viewport?.update(state.mesh,selection==='face'?face:null);drawBoard();persist();updateStatus()}
function updateStatus(){if(mode==='cad')status(state.mesh.vertices.length+' vertices · '+state.mesh.faces.length+' faces · '+(selection==='face'?(face===null?'Select a face':'Face '+face):'Object'));
 else{let c=P.check(state.board);status((part?part+' · ':'')+(routeStart?'Route from '+routeStart+' · ':'')+c.unrouted.length+' unrouted nets · '+c.issues.length+' clearance/bounds warnings')}}
function selectMode(v){selection=v;if(v==='object')face=null;$('object').setAttribute('aria-pressed',v==='object');$('face').setAttribute('aria-pressed',v==='face');viewport?.setFace(v==='face'?face:null);updateStatus()}
function switchMode(v){mode=v;if(v!=='pcb')$('partForm').hidden=true;for(let [id,show] of [['cadStage',v==='cad'],['cadTools',v==='cad'],['pcbStage',v==='pcb'],['pcbTools',v==='pcb']])$(id).hidden=!show;
 $('cadTab').setAttribute('aria-pressed',v==='cad');$('pcbTab').setAttribute('aria-pressed',v==='pcb');
 $('hint').textContent=v==='cad'?'Drag to orbit. Pinch or scroll to zoom. Tap to select. Shift-drag to pan. Keyboard: Tab switches selection, G move, R rotate, S scale, E extrude. Type axis and amount, then Enter.':'Place: drag a component. Route: tap two pads on the same net. Straight single-layer traces only. Rotate the selected part with the button.';
 viewport?.drawSoon();drawBoard();updateStatus();}
$('cadTab').onclick=()=>switchMode('cad');$('pcbTab').onclick=()=>switchMode('pcb');
$('object').onclick=()=>selectMode('object');$('face').onclick=()=>selectMode('face');
try{viewport=new Viewport($('view'),f=>{if(selection==='face'){face=f;viewport.setFace(face);updateStatus()}},status)}catch(e){status(e.message)}
function cadOp(op,axis,value){
 if(op==='extrude'){if(selection!=='face'||face===null)throw Error('Select a face first.');G.extrude(state.mesh,face,value)}
 else if(axis==='all'&&op==='scale'){for(let a of ['x','y','z'])G.transform(state.mesh,op,a,value,selection==='face'?face:null)}
 else {if(selection==='face'&&face===null)throw Error('Select a face first.');G.transform(state.mesh,op,axis,value,selection==='face'?face:null)}
}
$('apply').onclick=()=>{try{let old=clone(state);cadOp($('operation').value,$('axis').value,Number($('amount').value));undo.push(old);if(undo.length>20)undo.shift();redo=[];changed()}catch(e){status(e.message)}};
$('box').onclick=()=>{checkpoint();let b=G.box(8,8,8),n=state.mesh.vertices.length;b.vertices=b.vertices.map(p=>[p[0]+n*.4,p[1],p[2]]);state.mesh.vertices.push(...b.vertices);state.mesh.faces.push(...b.faces.map(f=>f.map(i=>i+n)));selectMode('face');face=state.mesh.faces.length-1;changed();viewport?.fit(state.mesh)};
$('dimensions').onclick=()=>{
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let p of state.mesh.vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
 $('dimensionText').textContent=state.mesh.vertices.length?['X','Y','Z'].map((a,i)=>a+' '+(hi[i]-lo[i]).toFixed(3)+' mm').join(' · '):'Empty mesh';
 $('dimensionPanel').hidden=false;
};
$('closeDimensions').onclick=()=>$('dimensionPanel').hidden=true;
$('fit').onclick=()=>viewport?.fit(state.mesh);
function history(back){let from=back?undo:redo,to=back?redo:undo;if(!from.length)return status(back?'Nothing to undo.':'Nothing to redo.');to.push(clone(state));state=from.pop();face=null;part=null;routeStart=null;changed()}
$('undo').onclick=()=>history(true);$('redo').onclick=()=>history(false);
function download(name,data,type){let u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
$('outSTL').onclick=()=>download('model.stl',G.exportSTL(state.mesh),'model/stl');
$('save').onclick=()=>download('geometry-project.json',JSON.stringify(state),'application/json');
$('open').onclick=()=>$('file').click();
function validProject(p){
 if(p?.schema!=='geometry-compiler.project.v1'||!Array.isArray(p.mesh?.vertices)||!Array.isArray(p.mesh?.faces)||p.mesh.faces.length>200000||p.mesh.vertices.length>600000)throw Error('Unsupported project');
 if(!p.mesh.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||!p.mesh.faces.every(f=>Array.isArray(f)&&f.length>=3&&f.length<=100&&f.every(i=>Number.isInteger(i)&&i>=0&&i<p.mesh.vertices.length)))throw Error('Invalid mesh');
 let b=p.board;if(!b||!Number.isFinite(b.width)||!Number.isFinite(b.height)||b.width<=0||b.height<=0||!Number.isFinite(b.clearance)||b.clearance<0||!Array.isArray(b.parts)||!Array.isArray(b.tracks)||b.parts.length>500||b.tracks.length>5000)throw Error('Invalid board');
 let ids=new Set();for(let q of b.parts){if(typeof q.id!=='string'||ids.has(q.id)||![q.x,q.y,q.angle].every(Number.isFinite)||!Array.isArray(q.pads)||!q.pads.every(t=>typeof t.n==='string'&&typeof t.net==='string'&&[t.x,t.y].every(Number.isFinite)))throw Error('Invalid part');ids.add(q.id)}
 let pads=new Set(P.pads(b).map(p=>p.id));if(!b.tracks.every(t=>pads.has(t.from)&&pads.has(t.to)&&Number.isFinite(t.width)&&t.width>0))throw Error('Invalid trace');return p;
}
$('file').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{
 if(f.size>80000000)throw Error('File too large');let buf=await f.arrayBuffer(),next;
 if(f.name.toLowerCase().endsWith('.stl')){next=clone(state);next.mesh=G.parseSTL(buf)}else next=validProject(JSON.parse(new TextDecoder().decode(buf)));
 checkpoint();state=next;face=null;part=null;routeStart=null;changed();viewport?.fit(state.mesh);if(f.name.toLowerCase().endsWith('.stl'))switchMode('cad');
 }catch(err){status(err.message)}};
let canvas=$('board'),ctx=canvas.getContext('2d'),layout=null,drag=null,boardFrame=0;
function drawBoard(){if(mode!=='pcb'||boardFrame)return;boardFrame=requestAnimationFrame(()=>{boardFrame=0;renderBoard()})}
function renderBoard(){
 let b=state.board,dpr=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#e8eff5';ctx.fillRect(0,0,w,h);
 let s=Math.min((w-30)/b.width,(h-30)/b.height);if(s<=0)return;
 let ox=(w-b.width*s)/2,oy=(h-b.height*s)/2;layout={s,ox,oy};ctx.translate(ox,oy);ctx.scale(s,s);
 ctx.fillStyle='#287c60';ctx.fillRect(0,0,b.width,b.height);ctx.strokeStyle='#17523e';ctx.lineWidth=.3;ctx.strokeRect(0,0,b.width,b.height);
 ctx.strokeStyle='#ffffff24';ctx.lineWidth=.06;ctx.beginPath();for(let x=1;x<b.width;x++){ctx.moveTo(x,0);ctx.lineTo(x,b.height)}for(let y=1;y<b.height;y++){ctx.moveTo(0,y);ctx.lineTo(b.width,y)}ctx.stroke();
 let ps=P.pads(b),nets=new Map();for(let p of ps){if(!nets.has(p.net))nets.set(p.net,[]);nets.get(p.net).push(p)}
 ctx.strokeStyle='#d1df85';ctx.lineWidth=.12;ctx.setLineDash([.4,.5]);for(let list of nets.values())for(let i=1;i<list.length;i++){ctx.beginPath();ctx.moveTo(list[i-1].x,list[i-1].y);ctx.lineTo(list[i].x,list[i].y);ctx.stroke()}ctx.setLineDash([]);
 ctx.lineCap='round';ctx.strokeStyle='#e4a84c';for(let t of P.segments(b)){ctx.lineWidth=t.width;ctx.beginPath();ctx.moveTo(t.a.x,t.a.y);ctx.lineTo(t.b.x,t.b.y);ctx.stroke()}
 for(let p of ps){ctx.fillStyle=p.id===routeStart?'#ffef79':'#e7b15b';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,2*Math.PI);ctx.fill();ctx.fillStyle='#123d32';ctx.beginPath();ctx.arc(p.x,p.y,.42,0,2*Math.PI);ctx.fill()}
 ctx.font='1.5px system-ui';ctx.textAlign='left';ctx.fillStyle='#fff';for(let p of b.parts){ctx.fillStyle=p.id===part?'#fff087':'#fff';ctx.fillText(p.id,p.x+.6,p.y-1.5)}
}
function pos(e){let r=canvas.getBoundingClientRect(),l=layout;return {x:(e.clientX-r.left-l.ox)/l.s,y:(e.clientY-r.top-l.oy)/l.s}}
function nearest(p){let best=Infinity,hit=null;for(let q of P.pads(state.board)){let d=Math.hypot(q.x-p.x,q.y-p.y);if(d<best&&d<2.5){best=d;hit=q}}return hit}
canvas.addEventListener('pointerdown',e=>{if(!layout)return;let p=pos(e),q=nearest(p);
 if(pcbMode==='route'){if(!q)return status('Tap a pad to route.');if(!routeStart){routeStart=q.id;drawBoard();updateStatus();return}
  try{let old=clone(state);P.route(state.board,routeStart,q.id,state.board.trackWidth||.5);undo.push(old);redo=[];routeStart=null;changed()}catch(err){status(err.message)}return}
 if(q){part=q.part;let obj=state.board.parts.find(t=>t.id===part);drag={id:part,start:p,x:obj.x,y:obj.y,old:clone(state),moved:false};canvas.setPointerCapture(e.pointerId);drawBoard();updateStatus()}
});
canvas.addEventListener('pointermove',e=>{if(!drag)return;let p=pos(e);let dx=p.x-drag.start.x,dy=p.y-drag.start.y;if(Math.hypot(dx,dy)>.15)drag.moved=true;if(drag.moved){P.move(state.board,drag.id,Math.round((drag.x+dx)*10)/10,Math.round((drag.y+dy)*10)/10);drawBoard()}});
function endDrag(e){if(!drag)return;if(e.type==='pointercancel'){state=drag.old}else if(drag.moved){undo.push(drag.old);redo=[];changed()}drag=null;drawBoard();updateStatus()}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
function pcbTool(v){pcbMode=v;routeStart=null;$('place').setAttribute('aria-pressed',v==='place');$('route').setAttribute('aria-pressed',v==='route');drawBoard();updateStatus()}
$('place').onclick=()=>pcbTool('place');$('route').onclick=()=>pcbTool('route');
$('rotate').onclick=()=>{try{if(!part)throw Error('Select a component in Place mode.');checkpoint();P.rotate(state.board,part);changed()}catch(e){status(e.message)}};
$('check').onclick=()=>{let c=P.check(state.board);status([...c.issues,...c.unrouted.map(n=>'Unrouted: '+n)].join(' · ')||'No checks triggered. This is a limited practice check.')};
$('addPart').onclick=()=>{$('partForm').hidden=false};
$('cancelPart').onclick=()=>{$('partForm').hidden=true};
$('insertPart').onclick=()=>{try{let old=clone(state),id=$('partId').value.trim();P.addPart(state.board,id,$('net1').value.trim(),$('net2').value.trim(),Number($('spacing').value));undo.push(old);redo=[];part=id;pcbTool('place');$('partForm').hidden=true;changed()}catch(e){status(e.message)}};
$('removePart').onclick=()=>{try{let old=clone(state);P.removePart(state.board,part);undo.push(old);redo=[];part=null;routeStart=null;changed()}catch(e){status(e.message)}};
$('sample').onclick=()=>{checkpoint();state.board=P.sample();part=null;routeStart=null;changed()};
new ResizeObserver(drawBoard).observe(canvas);
function review(){
 let packet={schema:'geometry-compiler.review.v1',mode,selection:{kind:selection,face,part},project:state};
 let text=JSON.stringify(packet);if(text.length>100000){let bounds=[0,1,2].map(i=>{let a=state.mesh.vertices.map(v=>v[i]);return [a.reduce((x,y)=>Math.min(x,y),Infinity),a.reduce((x,y)=>Math.max(x,y),-Infinity)]});
  packet={schema:'geometry-compiler.review.v1',mode,selection:{kind:selection,face,part},meshSummary:{vertices:state.mesh.vertices.length,faces:state.mesh.faces.length,bounds,selectedFace:face===null?null:state.mesh.faces[face]?.map(i=>state.mesh.vertices[i])},board:state.board,note:'Mesh omitted due to size. Attach saved project for full review.'};}
 return JSON.stringify(packet,null,2);
}
function commands(input){
 let list=Array.isArray(input)?input:[input];if(!list.length||list.length>100)throw Error('Use 1–100 commands.');
 let old=clone(state),oldFace=face,oldSelection=selection;
 try{for(let c of list){if(!c||typeof c!=='object')throw Error('Invalid command');
  if(['move','rotate','scale','extrude'].includes(c.op)){
   if(c.face!==undefined){if(!Number.isInteger(c.face)||!state.mesh.faces[c.face])throw Error('Invalid face');selection='face';face=c.face}
   else if(c.object===true){selection='object';face=null}
   cadOp(c.op,c.axis,c.value);
  }else if(c.op==='movePart')P.move(state.board,c.id,c.x,c.y);
  else if(c.op==='rotatePart')P.rotate(state.board,c.id,c.degrees??90);
  else if(c.op==='addPart')P.addPart(state.board,c.id,c.net1,c.net2,c.spacing??2.54,c.x,c.y);
  else if(c.op==='removePart')P.removePart(state.board,c.id);
  else if(c.op==='route')P.route(state.board,c.from,c.to,c.width??.5);
  else throw Error('Unknown operation: '+String(c.op));
 }}catch(e){state=old;face=oldFace;selection=oldSelection;throw e}
 undo.push(old);if(undo.length>20)undo.shift();redo=[];selectMode(selection);changed();
}
$('review').onclick=()=>{$('packet').value=review();status('Review prepared. Copy it to your AI conversation.')};
$('copy').onclick=async()=>{let t=$('packet').value||review();$('packet').value=t;try{await navigator.clipboard.writeText(t);status('Copied.')}catch{$('packet').focus();$('packet').select();status('Text selected. Use your device’s Copy command.')}};
$('run').onclick=()=>{try{commands(JSON.parse($('packet').value));status('Commands applied. Undo is available.')}catch(e){status(e.message)}};
$('clear').onclick=()=>{$('packet').value=''};
window.GeometryWorkspace=Object.freeze({version:1,review:()=>JSON.parse(review()),apply:commands});
$('metrics').onclick=()=>{let v=viewport;if(!v)return $('metricText').textContent='WebGL unavailable';$('metricText').textContent='Last mesh rebuild '+(v.rebuildMs??0).toFixed(1)+' ms · last draw submission '+(v.drawMs??0).toFixed(1)+' ms · '+(v.tris?.length??0)+' triangles. GPU time excluded.'};
function modalText(){let m=$('modal');m.hidden=!command;if(command)m.textContent=command.op.toUpperCase()+' '+(command.axis||'')+' '+(command.value||'')+' · Enter / Esc'}
document.addEventListener('keydown',e=>{
 if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||e.target.isContentEditable)return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();history(!e.shiftKey);return}
 if(mode!=='cad'||e.ctrlKey||e.metaKey||e.altKey)return;
 let k=e.key.toLowerCase();
 if(command){if(k==='escape'){command=null;modalText();return}
  if(k==='enter'){e.preventDefault();let c=command;command=null;modalText();try{let v=c.value===''?(c.op==='scale'?1:0):Number(c.value);commands({op:c.op,axis:c.axis||'x',value:v})}catch(err){status(err.message)}return}
  if(['x','y','z'].includes(k)&&cAxisAllowed()){command.axis=k;command.value=''}
  else if(k==='backspace')command.value=command.value.slice(0,-1);
  else if(/^[0-9.\-]$/.test(k))command.value+=k;
  else return;e.preventDefault();modalText();return;
 }
 function cAxisAllowed(){return command.op!=='extrude'}
 if(k==='tab'){e.preventDefault();selectMode(selection==='object'?'face':'object');return}
 let op={g:'move',r:'rotate',s:'scale',e:'extrude'}[k];if(!op)return;
 if(op==='extrude'&&(selection!=='face'||face===null))return status('Select a face first.');
 e.preventDefault();command={op,axis:op==='rotate'?'z':op==='extrude'?'':'x',value:''};modalText();
});
try{let saved=localStorage.getItem('geometry-compiler.v1');if(saved)state=validProject(JSON.parse(saved))}catch{}
viewport?.update(state.mesh,null);viewport?.fit(state.mesh);drawBoard();updateStatus();
})();
