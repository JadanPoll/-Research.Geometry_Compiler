// Interactive CAD sketches, extrusion previews and mesh editing.
(function(){
'use strict';
function start(){
 const api=window.GeometryWorkspace,ui=window.GeometryLayout,ops=window.GeometryMeshOps;
 if(!api||!ui||!ops)return;
 const $=id=>document.getElementById(id),area=$('canvasArea'),canvas=$('view');
 const ns='http://www.w3.org/2000/svg',svg=(tag,a)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);return e;};
 const overlay=svg('svg',{class:'precision-overlay','aria-hidden':'true'});area.append(overlay);
 const clone=x=>JSON.parse(JSON.stringify(x)),{add,sub,mul,dot,mean,unit,cross}=ops;
 let fusionModal=null;
 let active=false,mode='face',selection=new Set(),modal=null,sk=null,drag=null,boxMode=false,lastPointer=null,raf=0;
 const say=s=>ui.hint(s);
 function project(p){
  const v=api.view(),r=canvas.getBoundingClientRect(),ar=area.getBoundingClientRect();
  if(!v||!r.width||!r.height)return null;
  const {eye,right,up,forward}=v.camera(),d=sub(p,eye),z=dot(d,forward);
  if(z<=.001)return null;
  const k=2.1*r.height/2/(v.orthographic?v.distance:z);
  return [r.left-ar.left+r.width/2+dot(d,right)*k,r.top-ar.top+r.height/2-dot(d,up)*k];
 }
 function local(e){const r=area.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
 function mesh(){return api.getMesh();}
 function candidates(m){
  if(mode==='vertex')return m.vertices.map((p,i)=>({id:i,points:[p]}));
  if(mode==='edge')return [...ops.edges(m)].map(([id,e])=>({id,points:[m.vertices[e.a],m.vertices[e.b]]}));
  return m.faces.map((f,i)=>({id:i,points:f.map(j=>m.vertices[j])}));
 }
 function selectedVertices(m){
  const ids=new Set();
  if(mode==='vertex'){for(const i of selection)ids.add(Number(i));}
  if(mode==='edge'){const es=ops.edges(m);for(const k of selection){const e=es.get(k);if(e){ids.add(e.a);ids.add(e.b);}}}
  if(mode==='face')for(const i of selection)for(const v of m.faces[Number(i)]||[])ids.add(v);
  return ids;
 }
 function segmentDistance(p,a,b){
  const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));
  return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);
 }
 function pick(p){
  const m=mesh();if(!m)return null;
  if(mode==='face'){const r=area.getBoundingClientRect();return api.view().hit(p[0]+r.left,p[1]+r.top);}
  let best=mode==='vertex'?12:9,id=null;
  for(const c of candidates(m)){
   const q=c.points.map(project);if(q.some(x=>!x))continue;
   const d=mode==='vertex'?Math.hypot(p[0]-q[0][0],p[1]-q[0][1]):segmentDistance(p,q[0],q[1]);
   if(d<best){best=d;id=c.id;}
  }return id;
 }
 function selectMode(next){mode=next;selection.clear();boxMode=false;renderOverlay();toolbar();say('Select '+next+'s. Shift adds to the selection.');}
 function select(id,additive){
  if(!additive)selection.clear();
  if(id!==null){if(additive&&selection.has(id))selection.delete(id);else selection.add(id);}
  renderOverlay();toolbar();say(selection.size+' '+mode+(selection.size===1?'':'s')+' selected.');
 }
 function renderOverlay(){
  overlay.replaceChildren();if(!active||sk)return;
  const m=modal?.preview||mesh();if(!m)return;
  const list=candidates(m);
  for(const c of list){
   const selected=selection.has(c.id);
   if(!selected&&(mode==='face'||list.length>4000))continue;
   const q=c.points.map(project);if(q.some(x=>!x))continue;
   if(mode==='vertex')overlay.append(svg('circle',{cx:q[0][0],cy:q[0][1],r:selected?4:2,fill:selected?'#ff9b28':'#333',stroke:'#fff','stroke-width':.6}));
   else if(mode==='edge')overlay.append(svg('line',{x1:q[0][0],y1:q[0][1],x2:q[1][0],y2:q[1][1],stroke:selected?'#ff9425':'#30343a','stroke-width':selected?3:1,opacity:selected?1:.55}));
   else overlay.append(svg('polygon',{points:q.map(p=>p.join(',')).join(' '),fill:'#ff9b2844',stroke:'#ff9b28','stroke-width':2}));
  }
  if(drag?.box){
   const a=drag.start,b=drag.end;overlay.append(svg('rect',{x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(a[0]-b[0]),height:Math.abs(a[1]-b[1]),fill:'#568ee52b',stroke:'#72a5ef','stroke-dasharray':'4 3'}));
  }
 }
 const bar=document.createElement('div');bar.className='precision-bar';bar.hidden=true;area.append(bar);
 function btn(text,fn,pressed=false){const b=document.createElement('button');b.textContent=text;b.type='button';b.setAttribute('aria-pressed',pressed);b.onclick=fn;return b;}
 function toolbar(){
  bar.hidden=!active;if(!active)return;bar.replaceChildren();
  [['vertex','1 · Vertex'],['edge','2 · Edge'],['face','3 · Face']].forEach(([k,l])=>bar.append(btn(l,()=>selectMode(k),mode===k)));
  bar.append(btn('Box select',()=>{boxMode=!boxMode;toolbar();},boxMode),btn('All',()=>{selection=new Set(candidates(mesh()).map(c=>c.id));renderOverlay();toolbar();}),
   btn('None',()=>{selection.clear();renderOverlay();toolbar();}));
  for(const op of ['extrude','inset','bevel'])bar.append(btn(op[0].toUpperCase()+op.slice(1),()=>transform(op,true)));
 }
 function enter(){
  active=true;mode='face';selection.clear();boxMode=false;
  api.replaceMesh(ops.dissolve(ops.weld(mesh())),false);toolbar();renderOverlay();say('Mesh edit · 1 vertices · 2 edges · 3 faces · B box select.');
 }
 function exit(){cancel();active=false;selection.clear();bar.hidden=true;overlay.replaceChildren();drag=null;}
 function cancel(){
  if(fusionModal){const f=fusionModal;fusionModal=null;f.cleanup();}
  if(modal){const m=modal;modal=null;m.panel.remove();m.handle?.remove();if(m.base)api.previewMesh(m.base);renderOverlay();}
  if(sk){sk.observer.disconnect();sk.layer.remove();sk=null;renderOverlay();}
 }
 function transform(op,faceOnly=active){
  if(!api.hasMesh())return;
  if(modal||sk)cancel();
  const base=mesh();if(!base)return;
  if(faceOnly&&!selection.size){say('Select geometry first.');return;}
  if(['extrude','inset'].includes(op)&&(!faceOnly||mode!=='face')){say('Select faces in face mode.');return;}
  if(op==='inset'&&selection.size!==1){say('Select one planar face to inset.');return;}
  if(op==='bevel'&&(!faceOnly||mode!=='edge'||selection.size!==1)){say('Select one edge to bevel.');return;}
  const ids=faceOnly?selectedVertices(base):new Set(base.vertices.map((_,i)=>i));
  const panel=document.createElement('div');panel.className='precision-dialog';area.append(panel);
  const title=document.createElement('strong');title.textContent=op[0].toUpperCase()+op.slice(1);panel.append(title);
  const axisBar=document.createElement('div');axisBar.className='precision-row';panel.append(axisBar);
  const input=document.createElement('input');input.type='number';input.step='any';input.setAttribute('aria-label','Operation value');input.value=op==='scale'?'1':'0';
  const status=document.createElement('small');status.textContent='Move pointer to preview, or enter a value.';panel.append(input,status);
  const m=modal={op,base,ids,faceOnly,axis:op==='scale'?'all':op==='move'?'free':'z',value:Number(input.value),panel,input,axisBar,preview:null,start:null,typed:false};
  function axes(){
   axisBar.replaceChildren();
   if(['move','rotate','scale'].includes(op))for(const a of ['x','y','z',...(op==='scale'?['all']:[])])
    axisBar.append(btn(a.toUpperCase(),()=>{m.axis=a;axes();preview();},m.axis===a));
  }
  function calculate(){
   const value=Number(input.value);if(!input.value.trim()||!Number.isFinite(value)||Math.abs(value)>1e6)throw Error('Enter a finite value.');
   if(op==='extrude')return ops.extrude(base,new Set([...selection].map(Number)),value);
   if(op==='inset')return ops.inset(base,new Set([...selection].map(Number)),value);
   if(op==='bevel')return ops.bevel(base,ops.edges(base).get([...selection][0]),value);
   if(op==='move'&&m.axis==='free'&&!m.typed&&m.vector){
    const out=ops.copy(base);for(const i of ids)out.vertices[i]=add(out.vertices[i],m.vector);return {mesh:out};
   }
   return {mesh:ops.transform(base,ids,op,m.axis==='free'?'x':m.axis,value)};
  }
  function preview(){
   try{const out=calculate();m.preview=out.mesh;m.result=out;api.previewMesh(out.mesh);status.textContent='Live preview · Enter to confirm.';renderOverlay();}
   catch(e){status.textContent=e.message;m.result=null;}
  }
  m.previewFn=preview;
  const row=document.createElement('div');row.className='precision-row';
  const apply=()=>{preview();if(!m.result)return;const result=m.result;modal=null;panel.remove();m.handle?.remove();
   api.replaceMesh(result.mesh);if(result.selected){mode=op==='bevel'?'face':mode;selection=new Set(result.selected);}
   renderOverlay();toolbar();say(op+' applied.');};
  row.append(btn('Apply',apply),btn('Cancel',cancel));panel.append(row);
  input.addEventListener('input',()=>{m.typed=true;m.vector=null;preview();});
  m.apply=apply;axes();
  if(['extrude','inset','bevel'].includes(op)){input.value='1';m.value=1;preview();}
  if(matchMedia('(pointer:coarse)').matches)input.focus();
  say(title.textContent+' · X/Y/Z lock · Enter confirm · Esc cancel.');
 }
 function moveModal(e){
  if(!modal||modal.typed||modal.panel.contains(e.target))return;
  const m=modal,p=[e.clientX,e.clientY];if(!m.start){m.start=p;return;}
  const dx=p[0]-m.start[0],dy=p[1]-m.start[1],v=api.view(),k=v.distance/Math.max(1,canvas.clientHeight)*.95;
  let value=m.op==='rotate'?(dx-dy)*.5:m.op==='scale'?Math.max(.01,1+(dx-dy)*.01):(dx-dy)*k*.5;
  if(m.op==='move'&&m.axis==='free'){
   const {right,up}=v.camera();m.vector=add(mul(right,dx*k),mul(up,-dy*k));value=Math.hypot(...m.vector);
  }
  m.input.value=Number(value.toFixed(4));if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(modal===m)m.previewFn();});
 }
 function pointerDown(e){
  lastPointer=[e.clientX,e.clientY];
  if(modal&&e.target===canvas&&e.button===0){e.preventDefault();e.stopImmediatePropagation();modal.apply();return;}
  if(!active||sk||modal||e.button!==0||e.altKey||e.pointerType==='touch')return;
  e.preventDefault();e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);
  const p=local(e);drag={start:p,end:p,box:boxMode,shift:e.shiftKey,id:e.pointerId};
 }
 function pointerMove(e){
  lastPointer=[e.clientX,e.clientY];
  if(drag){drag.end=local(e);drag.box=drag.box||Math.hypot(drag.end[0]-drag.start[0],drag.end[1]-drag.start[1])>4;
   e.preventDefault();e.stopImmediatePropagation();renderOverlay();}
  else if(active&&!modal&&!sk)scheduleOverlay();
  if(modal)moveModal(e);
 }
 function pointerUp(e){
  if(!drag||e.pointerId!==drag.id)return;
  e.preventDefault();e.stopImmediatePropagation();const d=drag;drag=null;boxMode=false;
  if(d.box){
   const p=local(e),lo=[Math.min(p[0],d.start[0]),Math.min(p[1],d.start[1])],hi=[Math.max(p[0],d.start[0]),Math.max(p[1],d.start[1])];
   if(!d.shift)selection.clear();
   for(const c of candidates(mesh())){
    const center=mean(c.points),q=project(center);
    if(q&&q[0]>=lo[0]&&q[0]<=hi[0]&&q[1]>=lo[1]&&q[1]<=hi[1])selection.add(c.id);
   }
   renderOverlay();toolbar();say(selection.size+' '+mode+' elements selected.');
  }else select(pick(local(e)),d.shift);
 }
 let overlayFrame=0;
 function scheduleOverlay(){if(!overlayFrame)overlayFrame=requestAnimationFrame(()=>{overlayFrame=0;renderOverlay();});}
 canvas.addEventListener('pointerdown',pointerDown,true);
 canvas.addEventListener('pointermove',pointerMove,true);
 canvas.addEventListener('pointerup',pointerUp,true);
 canvas.addEventListener('pointercancel',()=>{drag=null;renderOverlay();},true);
 // Touch retains the viewport's orbit/pinch gestures. A tap selects in edit mode.
 let touchStart=null;
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchStart=[e.clientX,e.clientY];},true);
 canvas.addEventListener('pointerup',e=>{
  if(active&&e.pointerType==='touch'&&touchStart&&!modal){
   if(Math.hypot(e.clientX-touchStart[0],e.clientY-touchStart[1])<5)select(pick(local(e)),false);touchStart=null;
  }
 },true);
 for(const event of ['wheel','gesturechange','pointerup'])canvas.addEventListener(event,scheduleOverlay,{passive:true});
 area.addEventListener('pointermove',e=>{if(modal&&e.target!==canvas)moveModal(e);});
 new ResizeObserver(scheduleOverlay).observe(area);
 window.addEventListener('keydown',e=>{
  const typing=e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]');
  if(fusionModal){
   if(e.key==='Escape'||(e.key==='Enter'&&!typing)){e.preventDefault();e.stopImmediatePropagation();e.key==='Escape'?cancel():fusionModal.apply();}return;
  }
  if(sk&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();return;}
  if(modal){
   if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();e.key==='Escape'?cancel():modal.apply();return;}
   if(typing)return;
   const key=e.key.toLowerCase();
   if(['x','y','z'].includes(key)&&['move','rotate','scale'].includes(modal.op)){
    e.preventDefault();e.stopImmediatePropagation();modal.axis=key;modal.vector=null;modal.previewFn();return;
   }
   if(/^[0-9.\-]$/.test(e.key)||e.key==='Backspace'){
    e.preventDefault();e.stopImmediatePropagation();const m=modal;
    if(!m.typed){m.input.value='';m.typed=true;}m.vector=null;
    m.input.value=e.key==='Backspace'?m.input.value.slice(0,-1):m.input.value+e.key;m.previewFn();return;
   }
   return;
  }
  if(typing||sk||!['blender','fusion'].includes(ui.layout)||!$('dialog').hidden||!$('drawer').hidden)return;
  const k=e.key.toLowerCase();
  if(active&&!e.ctrlKey&&!e.metaKey){
   const map={'1':'vertex','2':'edge','3':'face'};
   if(map[k]){e.preventDefault();e.stopImmediatePropagation();selectMode(map[k]);return;}
   if(k==='b'){e.preventDefault();e.stopImmediatePropagation();boxMode=true;toolbar();say('Drag a box to select.');return;}
   if(k==='a'){e.preventDefault();e.stopImmediatePropagation();selection=new Set(candidates(mesh()).map(c=>c.id));renderOverlay();toolbar();return;}
   if(k==='escape'){selection.clear();renderOverlay();toolbar();}
   const opsMap={g:'move',r:'rotate',s:'scale',e:'extrude',i:'inset'};
   if(opsMap[k]){e.preventDefault();e.stopImmediatePropagation();transform(opsMap[k],true);return;}
  }
  if(active&&(e.ctrlKey||e.metaKey)&&k==='b'){e.preventDefault();e.stopImmediatePropagation();transform('bevel',true);return;}
  if(ui.layout==='fusion'&&!e.ctrlKey&&!e.metaKey&&['e','s'].includes(k)){
   e.preventDefault();e.stopImmediatePropagation();k==='e'?ui.act('extrude'):api.execute('command.search');
  }
 },true);
 window.addEventListener('geometry-document-reset',()=>{cancel();active=false;selection.clear();bar.hidden=true;overlay.replaceChildren();});
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}
 function unique(d,p){let i=1;while(d.features.some(f=>f.id===p+i))i++;return p+i;}
 function sketch(kind='rectangle',config={}){
  if(sk||fusionModal||modal)cancel();
  if(api.snapshot().mode!=='cad'){say('Switch to Fusion first.');return;}
  const layer=document.createElement('div');layer.className='precision-sketch';area.append(layer);
  const c=document.createElement('canvas'),tools=document.createElement('div'),dims=document.createElement('div');
  tools.className='precision-sketch-tools';dims.className='precision-row';layer.append(c,tools,dims);
  const initial=config.shape||null;
  const s=sk={layer,canvas:c,kind:kind==='polygon'?'line':kind,shape:initial,points:[],hover:null,scale:7,pan:[0,0],snap:true,featureId:config.featureId,pointers:new Map(),observer:null};
  const xy=p=>{const r=c.getBoundingClientRect();return [(p[0]-r.left-r.width/2-s.pan[0])/s.scale,-(p[1]-r.top-r.height/2-s.pan[1])/s.scale];};
  const screen=p=>{const r=c.getBoundingClientRect();return [r.width/2+s.pan[0]+p[0]*s.scale,r.height/2+s.pan[1]-p[1]*s.scale];};
  function snapped(p){
   if(!s.snap)return p;
   const q=p.map(x=>Math.round(x));
   if(s.points.length){for(const v of s.points)if(Math.hypot(v[0]-p[0],v[1]-p[1])*s.scale<12)return v.slice();}
   return q;
  }
  function shape(a,b){
   return s.kind==='circle'?{kind:'circle',x:a[0],y:a[1],radius:Math.max(.01,Math.hypot(b[0]-a[0],b[1]-a[1]))}:
    {kind:'rectangle',x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,width:Math.max(.01,Math.abs(b[0]-a[0])),height:Math.max(.01,Math.abs(b[1]-a[1]))};
  }
  function polygon(points){return {kind:'polygon',points:points.map(p=>p.slice())};}
  function draw(){
   if(sk!==s)return;
   const r=c.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);if(!r.width||!r.height)return;
   c.width=Math.round(r.width*dpr);c.height=Math.round(r.height*dpr);
   const g=c.getContext('2d');g.scale(dpr,dpr);const w=r.width,h=r.height;
   g.fillStyle='#f1f4f7';g.fillRect(0,0,w,h);
   const o=screen([0,0]),step=s.scale*(s.scale<3?10:1);
   g.strokeStyle='#d9dfe5';g.lineWidth=.7;g.beginPath();
   for(let x=((o[0]%step)+step)%step;x<w;x+=step){g.moveTo(x,0);g.lineTo(x,h);}
   for(let y=((o[1]%step)+step)%step;y<h;y+=step){g.moveTo(0,y);g.lineTo(w,y);}g.stroke();
   for(const [a,b,color] of [[[0,o[1]],[w,o[1]],'#bb6e6e'],[[o[0],0],[o[0],h],'#64a17b']]){
    g.strokeStyle=color;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
   }
   let sh=s.shape;if(s.points.length===1&&s.hover&&s.kind!=='line')sh=shape(s.points[0],s.hover);
   const path=pts=>{if(!pts.length)return;g.beginPath();g.moveTo(...screen(pts[0]));for(const p of pts.slice(1))g.lineTo(...screen(p));};
   g.strokeStyle='#2472c5';g.fillStyle='#4d9de536';g.lineWidth=2;
   if(sh){
    if(sh.kind==='rectangle'){
     const a=screen([sh.x-sh.width/2,sh.y+sh.height/2]);g.beginPath();g.rect(...a,sh.width*s.scale,sh.height*s.scale);g.fill();g.stroke();
    }else if(sh.kind==='circle'){g.beginPath();g.arc(...screen([sh.x,sh.y]),sh.radius*s.scale,0,Math.PI*2);g.fill();g.stroke();}
    else {path(sh.points);g.closePath();g.fill();g.stroke();}
   }
   if(s.points.length){
    const pts=s.hover?[...s.points,s.hover]:s.points;path(pts);g.stroke();
    for(const p of s.points){g.beginPath();g.arc(...screen(p),4,0,Math.PI*2);g.fillStyle='#2472c5';g.fill();}
   }
   if(s.hover){const p=screen(s.hover);g.strokeStyle='#b46b22';g.beginPath();g.arc(...p,5,0,Math.PI*2);g.stroke();}
  }
  function dimensions(){
   dims.replaceChildren();
   if(s.shape?.kind==='polygon'){
    const inputs=[];
    s.shape.points.forEach((p,i)=>{const l=document.createElement('label');l.append('P'+(i+1));const pair=[];
     for(const value of p){const input=document.createElement('input');input.type='number';input.step='any';input.value=value;l.append(input);pair.push(input);}
     inputs.push(pair);dims.append(l);
    });
    dims.append(button('Apply vertices',()=>{const points=inputs.map(pair=>pair.map(i=>Number(i.value)));
     if(points.flat().some(n=>!Number.isFinite(n)||Math.abs(n)>1e6)){say('Enter valid coordinates.');return;}
     s.shape={kind:'polygon',points};draw();}));dims.hidden=true;return;
   }const sh=s.shape||{},fields=s.kind==='circle'?[['Radius',sh.radius||10],['X',sh.x||0],['Y',sh.y||0]]:
    s.kind==='line'?[['Length',10],['Angle',0]]:[['Width',sh.width||20],['Height',sh.height||15],['X',sh.x||0],['Y',sh.y||0]];
   const inputs={};for(const [label,value] of fields){const l=document.createElement('label'),i=document.createElement('input');i.type='number';i.step='any';i.value=value;l.append(label,i);dims.append(l);inputs[label]=i;}
   dims.append(button('Set dimensions',()=>{
    const v=Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,Number(i.value)]));
    if(Object.values(v).some(n=>!Number.isFinite(n)||Math.abs(n)>1e6)||('Width'in v&&(v.Width<=0||v.Height<=0))||('Radius'in v&&v.Radius<=0)||('Length'in v&&v.Length<=0)){say('Enter valid dimensions.');return;}
    if(s.kind==='line'){if(!s.points.length)s.points.push([0,0]);const a=s.points.at(-1),r=v.Angle*Math.PI/180;s.points.push([a[0]+v.Length*Math.cos(r),a[1]+v.Length*Math.sin(r)]);s.shape=null;}
    else{s.points=[];s.shape=s.kind==='circle'?{kind:'circle',radius:v.Radius,x:v.X,y:v.Y}:{kind:'rectangle',width:v.Width,height:v.Height,x:v.X,y:v.Y};}
    draw();
   }));
   dims.hidden=true;
  }
  function choose(k){s.kind=k;s.shape=null;s.points=[];s.hover=null;dimensions();draw();refresh();}
  function finish(){
   let sh=s.shape;if(!sh&&s.kind==='line'&&s.points.length>=3)sh=polygon(s.points);
   if(!sh){say('Draw a closed profile or set dimensions first.');return;}
   const id=s.featureId;s.observer.disconnect();layer.remove();sk=null;
   if(id){
    const d=api.snapshot().document,f=d?.features.find(x=>x.id===id);if(!f){say('Feature not found.');return;}
    for(const key of ['width','height','radius','points'])delete f[key];
    if(sh.kind==='rectangle'&&!sh.x&&!sh.y)Object.assign(f,{profile:'rectangle',width:sh.width,height:sh.height});
    else if(sh.kind==='circle'&&!sh.x&&!sh.y)Object.assign(f,{profile:'circle',radius:sh.radius});
    else if(sh.kind==='circle'){say('Keep a circle at the origin when editing this feature.');return sketch('circle',{featureId:id,shape:initial});}
    else Object.assign(f,{profile:'polygon',points:profilePoints(sh)});
    api.setDocument(d);api.generate();ui.render();say('Sketch updated.');return;
   }
   ui.completeSketch(sh);
  }
  function refresh(){
   tools.replaceChildren();for(const k of ['rectangle','circle','line']){const b=button(k[0].toUpperCase()+k.slice(1),()=>choose(k));b.setAttribute('aria-pressed',s.kind===k);tools.append(b);}
   tools.append(button(s.snap?'Snap on':'Snap off',e=>{s.snap=!s.snap;e.currentTarget.textContent=s.snap?'Snap on':'Snap off';}),
    button('Dimensions',()=>{dims.hidden=!dims.hidden;}),button('Finish Sketch',finish),button('Cancel',cancel));
   if(s.kind==='line')tools.append(button('Close profile',()=>{if(s.points.length<3){say('Draw at least three points.');return;}s.shape=polygon(s.points);s.points=[];dimensions();draw();}));
  }
  c.addEventListener('pointerdown',e=>{
   e.preventDefault();c.setPointerCapture(e.pointerId);
   s.pointers.set(e.pointerId,[e.clientX,e.clientY]);
   if(s.pointers.size>1||e.button===1||e.button===2){s.panGesture=true;return;}
   const p=snapped(xy([e.clientX,e.clientY]));s.hover=p;dims.hidden=true;
   if(s.kind==='line'){
    if(s.points.length>=3&&Math.hypot(...sub(p,s.points[0]))*s.scale<12){s.shape=polygon(s.points);s.points=[];dimensions();}
    else {if(!s.points.length)s.shape=null;s.points.push(p);}
   }else if(!s.points.length){s.shape=null;s.points=[p];}
   else{s.shape=shape(s.points[0],p);s.points=[];}
   draw();
  });
  c.addEventListener('pointermove',e=>{
   const old=s.pointers.get(e.pointerId),p=[e.clientX,e.clientY];
   if(old&&s.panGesture){
    const others=[...s.pointers].filter(([id])=>id!==e.pointerId).map(([,v])=>v);
    if(others.length===1){const q=others[0],before=Math.hypot(old[0]-q[0],old[1]-q[1]),after=Math.hypot(p[0]-q[0],p[1]-q[1]);
     if(before>8)s.scale=Math.max(.5,Math.min(80,s.scale*after/before));}
    s.pan[0]+=(p[0]-old[0])/(others.length?2:1);s.pan[1]+=(p[1]-old[1])/(others.length?2:1);
   }else s.hover=snapped(xy(p));
   if(old)s.pointers.set(e.pointerId,p);draw();
  });
  for(const ev of ['pointerup','pointercancel'])c.addEventListener(ev,e=>{s.pointers.delete(e.pointerId);if(!s.pointers.size)s.panGesture=false;});
  c.addEventListener('contextmenu',e=>e.preventDefault());
  c.addEventListener('wheel',e=>{e.preventDefault();const p=[e.clientX,e.clientY],before=xy(p);s.scale=Math.max(.5,Math.min(80,s.scale*Math.exp(-e.deltaY*.001)));const after=screen(before),r=c.getBoundingClientRect();s.pan[0]+=p[0]-r.left-after[0];s.pan[1]+=p[1]-r.top-after[1];draw();},{passive:false});
  s.observer=new ResizeObserver(draw);s.observer.observe(c);dimensions();refresh();draw();say('Sketch on XY · Draw, set dimensions, then finish.');
 }
 function profilePoints(sh){
  if(sh.kind==='polygon')return sh.points;
  if(sh.kind==='rectangle'){const {x=0,y=0,width:w,height:h}=sh;return [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];}
  return Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;return [(sh.x||0)+sh.radius*Math.cos(a),(sh.y||0)+sh.radius*Math.sin(a)];});
 }
 function editSketch(id){
  const d=api.snapshot().document,f=d?.features.find(x=>x.id===id);
  if(!f||f.op!=='extrude'||(f.plane||'XY')!=='XY'||f.offset){say('This sketch cannot be edited in the XY workspace.');return;}
  const value=x=>typeof x==='string'&&x.startsWith('$')?Number(d.parameters?.[x.slice(1)]||0):Number(x);
  const shape=f.profile==='polygon'?{kind:'polygon',points:clone(f.points)}:f.profile==='circle'?{kind:'circle',radius:value(f.radius),x:0,y:0}:{kind:'rectangle',width:value(f.width),height:value(f.height),x:0,y:0};
  sketch(shape.kind,{featureId:id,shape});
 }
 function extrude(sh){
  if(!sh)return;if(fusionModal||modal||sk)cancel();
  const panel=document.createElement('div');panel.className='precision-dialog';area.append(panel);
  const title=document.createElement('strong');title.textContent='Extrude';panel.append(title);
  const label=document.createElement('label');label.textContent='Distance (mm)';
  const input=document.createElement('input');input.type='number';input.step='any';input.value='10';label.append(input);panel.append(label);
  const op=document.createElement('select');for(const name of ['New body','Join','Cut']){const o=document.createElement('option');o.textContent=name;op.append(o);}panel.append(op);
  const msg=document.createElement('small');msg.textContent='Drag the handle or enter a distance.';panel.append(msg);
  const preview=svg('svg',{class:'precision-overlay extrude-preview'});area.append(preview);
  const handle=button('↕',()=>{});handle.className='precision-handle';handle.title='Drag extrusion distance';area.append(handle);
  const row=document.createElement('div');row.className='precision-row';panel.append(row);
  const f=fusionModal={cleanup:()=>{canvas.removeEventListener('geometryviewportrender',draw);panel.remove();preview.remove();handle.remove();},apply:null};
  const pts=profilePoints(sh),center=mean(pts.map(p=>[...p,0]));
  function draw(){
   const z=Number(input.value);preview.replaceChildren();
   if(!Number.isFinite(z)||!input.value.trim()||!z){handle.hidden=true;return;}handle.hidden=false;
   const a=pts.map(p=>project([...p,0])),b=pts.map(p=>project([...p,z]));
   if([...a,...b].some(p=>!p)){handle.hidden=true;return;}
   const polygon=(q,fill)=>svg('polygon',{points:q.map(p=>p.join(',')).join(' '),fill,stroke:'#286bb2','stroke-width':1.3});
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;preview.append(polygon([a[i],a[j],b[j],b[i]],'#76a8d747'));}
   preview.append(polygon(b,op.value==='Cut'?'#d2676755':'#4b97df55'));
   const p=project([center[0],center[1],z]);if(p){handle.style.left=p[0]+'px';handle.style.top=p[1]+'px';}
  }
  input.oninput=draw;op.onchange=draw;canvas.addEventListener('geometryviewportrender',draw);draw();
  let dragStart=null;
  handle.addEventListener('pointerdown',e=>{e.preventDefault();handle.setPointerCapture(e.pointerId);dragStart=[e.clientX,e.clientY,Number(input.value)];});
  handle.addEventListener('pointermove',e=>{
   if(!dragStart)return;const base=project(center),tip=project([center[0],center[1],center[2]+1]);if(!base||!tip)return;
   const dx=tip[0]-base[0],dy=tip[1]-base[1],v=dragStart[2]+((e.clientX-dragStart[0])*dx+(e.clientY-dragStart[1])*dy)/(dx*dx+dy*dy||1);
   input.value=Number(v.toFixed(3));draw();
  });
  for(const ev of ['pointerup','pointercancel'])handle.addEventListener(ev,()=>dragStart=null);
  f.apply=()=>{
   const distance=Number(input.value);if(!input.value.trim()||!Number.isFinite(distance)||!distance||Math.abs(distance)>1e6){msg.textContent='Enter a nonzero distance.';return;}
   const d=api.snapshot().document;if(!d?.features){msg.textContent='Open a CAD document first.';return;}
   const prev=d.output||d.features.at(-1)?.id,id=unique(d,'extrude');
   const feature={id,op:'extrude',plane:'XY',distance};
   if(sh.kind==='circle')Object.assign(feature,{profile:'circle',radius:sh.radius});
   else if(sh.kind==='rectangle'&&!sh.x&&!sh.y)Object.assign(feature,{profile:'rectangle',width:sh.width,height:sh.height});
   else Object.assign(feature,{profile:'polygon',points:pts});
   d.features.push(feature);let output=id;
   if(sh.kind==='circle'&&(sh.x||sh.y)){
    const t=unique(d,'position');d.features.push({id:t,op:'translate',source:id,vector:[sh.x||0,sh.y||0,0]});output=t;
   }
   if(prev&&op.value!=='New body'){const c=unique(d,'combine');d.features.push({id:c,op:op.value==='Join'?'union':'subtract',a:prev,b:output});output=c;}
   d.output=output;fusionModal=null;f.cleanup();ui.clearSketch();api.setDocument(d);api.generate();ui.render();
  };
  row.append(button('Apply',f.apply),button('Cancel',cancel));draw();say('Extrude · Enter to confirm · Esc to cancel.');
 }
 window.GeometryPrecision={enter,exit,cancel,transform,sketch,extrude,editSketch};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
