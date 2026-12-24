// Blender and Fusion workspaces share one document and one command interface.
(function(){
'use strict';
function start(){
 const api=window.GeometryWorkspace;if(!api||document.getElementById('geometryShell'))return;
 const $=id=>document.getElementById(id);
 const APP_VERSION='0.2.1';
 const paths={
  select:'<path d="M5 3l13 10-7 1-3 7z"/>',
  move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
  rotate:'<path d="M19 7a9 9 0 1 0 2 9M19 2v6h-6"/>',
  scale:'<path d="M4 20h7M4 20v-7M4 20l8-8M13 4h7v7M20 4l-7 7"/>',
  extrude:'<path d="M4 13l8-4 8 4-8 5zM4 13v5l8 4 8-4v-5M12 2v6m-3-3 3-3 3 3"/>',
  box:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10"/>',
  cylinder:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5"/>',
  sketch:'<path d="M3 19l3-6L17 2l5 5-11 11-8 3zM6 13l5 5M15 4l5 5"/>',
  fillet:'<path d="M3 20h7a10 10 0 0 0 10-10V3M3 15h6a6 6 0 0 0 6-6V3"/>',
  chamfer:'<path d="M3 20h9l8-8V3M3 15h7l5-5V3"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  folder:'<path d="M2 6h8l2 3h10v11H2z"/>',
  cube:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10"/>',
  props:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  pan:'<path d="M7 12V6a2 2 0 0 1 4 0v5-8a2 2 0 0 1 4 0v8-6a2 2 0 0 1 4 0v8c0 5-3 9-8 9-3 0-5-2-7-6l-2-4c-1-3 2-4 5 0z"/>',
  zoom:'<circle cx="10" cy="10" r="7"/><path d="M15 15l7 7M6 10h8M10 6v8"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-35 12 12)"/><circle cx="12" cy="12" r="3"/>',
  fit:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/><circle cx="12" cy="12" r="2"/>',
  measure:'<path d="M2 16L16 2l6 6L8 22zM8 12l3 3M12 8l3 3M16 4l3 3"/>',
  play:'<path d="M7 4l14 8-14 8z"/>',pause:'<path d="M7 4v16M17 4v16"/>',
  key:'<path d="M12 3l9 9-9 9-9-9z"/>',undo:'<path d="M9 5L3 11l6 6M3 11h12a6 6 0 0 1 6 6"/>',
  redo:'<path d="M15 5l6 6-6 6M21 11H9a6 6 0 0 0-6 6"/>',
  file:'<path d="M5 2h10l5 5v15H5zM15 2v6h5M8 13h9M8 17h9"/>',
  timeline:'<path d="M3 12h18M6 8v8M12 5v14M18 8v8"/>',
  grid:'<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  check:'<path d="M3 12l6 6L21 5"/>'
 };
 const icon=n=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(paths[n]||paths.file)+'</svg>';
 const shell=document.createElement('div');shell.id='geometryShell';shell.className='blender';
 shell.innerHTML=`
 <div class="appbar bar line"><span id="appMark"></span><div class="menubar bar" id="menus"></div><span class="grow"></span>
 <div class="workspace-switch"><button data-layout="blender">Blender</button><button data-layout="fusion">Fusion</button><button data-layout="kicad">KiCad</button><button id="openMachine">Shop floor</button></div></div>
 <div class="workspace-tabs bar line" id="tabs"></div>
 <div class="workspace-body">
 <div class="viewport-area">
 <div class="viewport-header bar line" id="viewHeader"></div>
 <div class="canvas-area" id="canvasArea">
 <div id="rail" class="toolrail"></div><div id="viewLabel" class="view-label"></div>
 <div id="gizmo" class="gizmo"></div><div id="nav" class="nav-bottom"></div>
 <div id="dialog" class="dialog" hidden></div>
 </div></div>
 <aside class="side" id="side"><div class="outliner" id="outliner"></div><div class="properties" id="properties"></div></aside>
 <div class="timeline" id="timeline"></div>
 </div>
 <div class="statusbar line"><span id="statusHint"></span><button type="button" id="appVersion" class="app-version" data-state="checking" title="Checking for updates">v</button></div>
 <div id="drawer" class="drawer" hidden><div class="bar"><strong class="grow" id="drawerTitle">Workspace</strong><button id="closeDrawer">Close</button></div><div id="drawerContent"></div></div>
 `;
 document.body.append(shell);document.body.classList.add('geometry-app');
 $('canvasArea').prepend($('pcbStage'));$('canvasArea').prepend($('cadStage'));
 shell.querySelector('.statusbar').append($('status'));
 const drawer=$('drawer'),content=$('drawerContent'),editor=$('document').closest('section');
 const machinePanel=document.createElement('section');machinePanel.id='machinePanel';machinePanel.className='machine-panel';
 machinePanel.innerHTML=`
  <div class="machine-heading"><div><strong>Fabrication station</strong><small>Practice the machine workflow in-browser</small></div><span class="machine-badge">SIMULATOR</span></div>
  <div class="machine-tabs" role="tablist" aria-label="Fabrication station">
   <button type="button" data-machine="printer" aria-selected="true">Klipper printer</button>
   <button type="button" data-machine="laser" aria-selected="false">Laser cutter</button>
   <button type="button" data-machine="woodshop" aria-selected="false">Woodshop</button>
  </div><div id="machineSurface"></div>
  <p class="machine-note">Practice interface only. No slicer, toolpath, machine connection, or safety validation is provided.</p>`;
 const panels={examples:$('exampleGallery'),files:$('repoPanel'),document:editor,settings:$('controlSettings'),machine:machinePanel};
 Object.values(panels).filter(Boolean).forEach(p=>{content.append(p);if(p.tagName==='DETAILS')p.open=true;p.hidden=true;});
 $('openMachine').onclick=()=>drawerOpen('machine');
 const machineSurface=machinePanel.querySelector('#machineSurface');
 let machineMode='printer',printerState={connected:false,heated:false,job:'',printing:false,paused:false};
 function machineButton(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}
 function renderMachine(){
  machinePanel.querySelectorAll('[data-machine]').forEach(b=>{const on=b.dataset.machine===machineMode;b.setAttribute('aria-selected',String(on));});
  if(machineMode==='printer'){
   machineSurface.innerHTML='';
   const status=document.createElement('div');status.className='machine-status';
   status.innerHTML='<span class="machine-dot"></span><strong>Voron · Klipper</strong><span>Offline practice session</span>';
   const grid=document.createElement('div');grid.className='machine-grid';
   const temp=document.createElement('section');temp.className='machine-card';temp.innerHTML='<strong>Temperature</strong><div class="machine-readings"><span>Hotend <b>'+(printerState.heated?'205':'22')+'°C</b></span><span>Bed <b>'+(printerState.heated?'60':'22')+'°C</b></span></div>';
   const controls=document.createElement('section');controls.className='machine-card';controls.innerHTML='<strong>Print controls</strong>';
   const actions=document.createElement('div');actions.className='machine-actions';
   actions.append(machineButton(printerState.heated?'Cool down':'Preheat PLA',()=>{printerState.heated=!printerState.heated;renderMachine();}));
   const printControl=machineButton(printerState.printing?(printerState.paused?'Resume':'Pause'):'Start practice job',()=>{
    if(!printerState.job){printerState.job='enclosure.stl';}
    if(!printerState.printing){printerState.printing=true;printerState.paused=false;}else printerState.paused=!printerState.paused;renderMachine();
   });
   printControl.disabled=!printerState.heated&&!printerState.printing;
   actions.append(printControl);
   actions.append(machineButton('Stop',()=>{printerState.printing=false;printerState.paused=false;renderMachine();}));
   controls.append(actions);
   const files=document.createElement('section');files.className='machine-card';files.innerHTML='<strong>Files</strong><p>Practice queue: enclosure.stl <span class="machine-file-state">'+(printerState.job?'· selected':'· example file')+'</span></p><small>Mock queue entry; no sliced G-code exists. Controls change practice state only.</small>';
   const job=document.createElement('section');job.className='machine-card';job.innerHTML='<strong>Job monitor</strong><p>'+(printerState.printing?(printerState.paused?'Paused · 0%':'Printing · simulated 18%'):'Idle · no printer connected')+'</p><div class="machine-progress"><span style="width:'+(printerState.printing&&!printerState.paused?'18':'0')+'%"></span></div>';
   grid.append(temp,controls,files,job);machineSurface.append(status,grid);
  }else if(machineMode==='laser'){
   machineSurface.innerHTML='<div class="machine-status"><span class="machine-dot"></span><strong>Grbl laser</strong><span>Offline practice session</span></div><section class="machine-card"><strong>Laser job setup</strong><p>Material: <select aria-label="Material"><option>3 mm plywood</option><option>Cardboard</option><option>Acrylic</option></select></p><p>Operation: <select aria-label="Laser operation"><option>Engrave then cut</option><option>Engrave only</option><option>Cut only</option></select></p><div class="machine-actions"></div><small>Practice the material, focus, origin, framing, and job-review sequence. No CAM or laser output is generated.</small></section>';
   const actions=machineSurface.querySelector('.machine-actions');let framed=false;actions.append(machineButton('Set origin',()=>machineHint('Origin set in the practice state.')),machineButton('Frame job',()=>{framed=true;machineHint(framed?'Frame preview recorded.':'');}),machineButton('Review checklist',()=>machineHint('Check enclosure, extraction, focus, material, origin, and emergency stop before a real job.')));
  }else{
   machineSurface.innerHTML='<div class="machine-status"><span class="machine-dot"></span><strong>Woodshop bench</strong><span>Manual workflow practice</span></div><section class="machine-card"><strong>Cut-list practice</strong><p>Project: LED enclosure · stock: choose a safe blank appropriate to your tool and design.</p><div class="machine-actions"></div><small>Plan the operation order and inspection points; dimensions and tool choices are not validated.</small></section>';
   const actions=machineSurface.querySelector('.machine-actions');actions.append(machineButton('Plan sequence',()=>machineHint('Mark out → rough cut → square/reference faces → drill or route → dry fit → deburr and inspect.')),machineButton('Shop setup checklist',()=>machineHint('Identify the machine, stock, guards, extraction, clamping, stop control, and required supervision before cutting.')));
  }
 }
 function machineHint(message){let n=machineSurface.querySelector('.machine-hint');if(!n){n=document.createElement('p');n.className='machine-hint';machineSurface.append(n);}n.textContent=message;}
 machinePanel.querySelectorAll('[data-machine]').forEach(b=>b.onclick=()=>{machineMode=b.dataset.machine;renderMachine();});
 renderMachine();
 const project=document.createElement('details');project.className='project-pack';project.open=true;
 project.innerHTML='<summary>Project pack · LED indicator enclosure</summary><p>One small design, two engineering artifacts, and a path from board layout to a physical enclosure.</p><div class="project-pack-facts"><span>PCB: 40 × 25 mm</span><span>Enclosure cavity: 46 × 31 mm</span><span>Nominal side clearance: 3 mm</span></div><p class="machine-note">Geometry relationship is an example estimate; component height, mounting, lid, tolerances, and print fit are not validated.</p><div class="project-pack-actions"></div>';
 const projectActions=project.querySelector('.project-pack-actions');
 projectActions.append(machineButton('Open PCB in KiCad',()=>{api.openExample('pcb-led-indicator');drawer.hidden=true;}),machineButton('Open enclosure in Fusion',()=>{api.openExample('cad-open-enclosure');switchLayout('fusion');drawer.hidden=true;}),machineButton('Open enclosure in Blender',()=>{api.openExample('cad-open-enclosure');switchLayout('blender');drawer.hidden=true;}));
 $('exampleGallery')?.append(project);
 const floating=document.createElement('div');floating.className='floating-tools';$('canvasArea').append(floating);
 floating.append($('transformPanel'),$('commandSearchPanel'));
 let layout='blender',sub='layout',editing=false,selected=true,selectedFeature=null,tool='select',propertyTab='transform',
  pendingSketch=null,sketch=null,dialogAction=null,frame=1,keys=new Map(),playing=false,raf=0,animBase=null,menuOpen=null;
 const state=()=>api.snapshot();
 const button=(label,fn,ic)=>{const b=document.createElement('button');b.type='button';b.innerHTML=(ic?icon(ic)+' ':'')+'<span></span>';b.querySelector('span').textContent=label;b.onclick=fn;return b;};
 const ib=(ic,label,fn)=>{const b=document.createElement('button');b.type='button';b.innerHTML=icon(ic);b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b;};
 const hint=s=>$('statusHint').textContent=s;
 function drawerOpen(name){
  Object.entries(panels).forEach(([k,p])=>{if(p){p.hidden=k!==name;if(k===name&&p.tagName==='DETAILS')p.open=true;}});
  $('drawerTitle').textContent={examples:'Examples',files:'GitHub repository',document:'Design document',settings:'Preferences',machine:'Shop floor'}[name]||'Workspace';
  drawer.hidden=false;closeMenu();
 }
 const versionButton=$('appVersion');versionButton.textContent='v'+APP_VERSION;
 const versionParts=s=>String(s||'0').split('.').map(x=>Number.parseInt(x,10)||0);
 const compareVersions=(a,b)=>{const x=versionParts(a),y=versionParts(b);for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0)?1:-1;}return 0;};
 versionButton.onclick=()=>{if(versionButton.dataset.state==='stale')window.open('https://htmlpreview.github.io/?https://github.com/JadanPoll/-Research.Geometry_Compiler/blob/main/portable.html','_blank','noopener,noreferrer');};
 async function checkAppVersion(){
  try{
   const response=await fetch('https://raw.githubusercontent.com/JadanPoll/-Research.Geometry_Compiler/main/package.json?fresh='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw Error('version manifest unavailable');
   const latest=(await response.json()).version;
   if(typeof latest!=='string'||!/^[0-9]+(?:\.[0-9]+)*$/.test(latest))throw Error('invalid version manifest');
   const stale=compareVersions(latest,APP_VERSION)>0;
   versionButton.dataset.state=stale?'stale':'current';
   versionButton.textContent=stale?'Update · v'+latest:'v'+APP_VERSION;
   versionButton.title=stale?'This page is v'+APP_VERSION+'. Open the latest GitHub-hosted portable page in a new tab.':'Geometry Compiler v'+APP_VERSION+' · current';
   versionButton.setAttribute('aria-label',versionButton.title);
  }catch{
   versionButton.dataset.state='unknown';versionButton.title='Could not check for a newer version. Current page: v'+APP_VERSION;
   versionButton.setAttribute('aria-label',versionButton.title);
  }
 }
 checkAppVersion();
 const precisionDetails=document.createElement('details');precisionDetails.className='precision-touch-settings';
 const precisionSummary=document.createElement('summary');precisionSummary.textContent='Precision touch pointer';
 const precisionHelp=document.createElement('p');precisionHelp.textContent='Move the cursor with one finger, then tap to pick. Drag lock turns the next touch into a slow drag. Two-finger pan and pinch stay unchanged.';
 const precisionRow=document.createElement('div');precisionRow.className='precision-touch-row';
 const precisionToggle=document.createElement('button');precisionToggle.type='button';precisionToggle.textContent='Off';precisionToggle.setAttribute('aria-pressed','false');
 const precisionSpeed=document.createElement('select');precisionSpeed.setAttribute('aria-label','Precision cursor speed');
 for(const [value,label] of [[.25,'0.25×'],[.5,'0.5×'],[.75,'0.75×'],[1,'1×']]){const option=document.createElement('option');option.value=value;option.textContent=label;precisionSpeed.append(option);}
 precisionSpeed.value='.5';
 const precisionDrag=document.createElement('button');precisionDrag.type='button';precisionDrag.textContent='Drag lock off';precisionDrag.disabled=true;precisionDrag.setAttribute('aria-pressed','false');
 precisionRow.append(precisionToggle,precisionSpeed,precisionDrag);precisionDetails.append(precisionSummary,precisionHelp,precisionRow);
 $('controlSettings')?.append(precisionDetails);
 precisionToggle.onclick=()=>{
  const view=api.view(),on=!(view?.precisionTouch);if(!view)return;
  view.setPrecisionTouch(on);precisionToggle.textContent=on?'On':'Off';precisionToggle.setAttribute('aria-pressed',String(on));
  precisionDrag.disabled=!on;if(!on){precisionDrag.textContent='Drag lock off';precisionDrag.setAttribute('aria-pressed','false');}
  hint(on?'Precision touch enabled · tap to pick, drag lock for a slow drag':'Precision touch disabled · standard canvas gestures restored');
 };
 precisionSpeed.onchange=()=>api.view()?.setPrecisionSpeed(Number(precisionSpeed.value));
 precisionDrag.onclick=()=>{
  const view=api.view(),on=!(view?.precisionDragLock);if(!view)return;
  view.setPrecisionDragLock(on);precisionDrag.textContent=on?'Drag lock on':'Drag lock off';precisionDrag.setAttribute('aria-pressed',String(on));
 };
 $('closeDrawer').onclick=()=>drawer.hidden=true;
 function closeMenu(){if(menuOpen){menuOpen.remove();menuOpen=null;}}
 document.addEventListener('pointerdown',e=>{if(menuOpen&&!menuOpen.parentElement?.contains(e.target))closeMenu();});
 function menu(label,items){
  const wrap=document.createElement('div');wrap.style.position='relative';
  const b=button(label,()=>{if(menuOpen?.parentElement===wrap){closeMenu();return;}closeMenu();
   const box=document.createElement('div');box.className='menu';
   items.forEach(([name,fn])=>box.append(button(name,()=>{closeMenu();fn();})));
   wrap.append(box);menuOpen=box;
  });wrap.append(b);return wrap;
 }
 function exportFile(id){if($(id)?.disabled){hint('Generate the design before exporting.');return;}$(id)?.click();}
 function command(id){if(api.hasMesh()&&['transform.move','transform.rotate','transform.scale'].includes(id)){
   meshDialog(id.split('.')[1]);return;
  }
  api.execute(id);
 }
 function showDialog(title,fields,apply){
  const d=$('dialog');d.replaceChildren();const h=document.createElement('strong');h.textContent=title;d.append(h);
  const inputs={};
  for(const [name,val,type,options] of fields){
   const row=document.createElement('label');row.append(document.createTextNode(name));
   let inp;
   if(type==='select'){inp=document.createElement('select');options.forEach(o=>{const opt=document.createElement('option');opt.value=o;opt.textContent=o;inp.append(opt);});}
   else {inp=document.createElement('input');inp.type=type||'number';if(inp.type==='number')inp.step='any';}
   inp.value=val;inputs[name]=inp;row.append(inp);d.append(row);
  }
  const row=document.createElement('div');row.className='bar';
  row.append(button('Apply',()=>{try{apply(Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value])));d.hidden=true;dialogAction=null;}catch(e){hint(e.message);}}),button('Cancel',()=>{d.hidden=true;dialogAction=null;}));
  d.append(row);d.hidden=false;dialogAction=()=>{d.hidden=true;dialogAction=null;};
 }
 function number(s,positive=false){const n=Number(s);if(s===''||!Number.isFinite(n)||Math.abs(n)>1e6||(positive&&n<=0))throw Error('Enter a valid dimension.');return n;}
 function meshDialog(op){
  if(window.GeometryPrecision)return window.GeometryPrecision.transform(op,editing);
  const faceOnly=editing;
  if(faceOnly&&state().selectedFace===null){hint('Select a face first.');return;}
  const fields=op==='extrude'?[['Distance',5]]:op==='scale'?[['Factor',1.2]]:[['Axis','x','select',['x','y','z']],['Value',op==='rotate'?45:5]];
  showDialog(op[0].toUpperCase()+op.slice(1),fields,v=>{
   api.edit(op,op==='scale'?'all':v.Axis||'z',number(v.Value??v.Distance??v.Factor,op==='scale'),faceOnly||op==='extrude');
  });
 }
 function unique(doc,prefix){let i=1;while(doc.features.some(f=>f.id===prefix+i))i++;return prefix+i;}
 function addFeature(type,profile=null){
  if(state().mode!=='cad'){hint('Switch to solid CAD first.');return;}
  const doc=state().document;if(!doc?.features)throw Error('Open a CAD document first.');
  const defs={box:[['Width',20],['Depth',20],['Height',20]],cylinder:[['Radius',8],['Height',20]],
   fillet:[['Radius',1]],chamfer:[['Distance',1]],extrude:[['Distance',10]]};
  const fields=[...defs[type]];
  if(['box','cylinder','extrude'].includes(type))fields.push(['Operation','New body','select',['New body','Join','Cut']]);
  showDialog(type[0].toUpperCase()+type.slice(1),fields,v=>{
   const d=state().document;if(!d?.features)throw Error('No CAD document.');
   const previous=d.output||d.features.at(-1)?.id,id=unique(d,type);
   let f={id,op:type};
   if(type==='box')Object.assign(f,{width:number(v.Width,true),depth:number(v.Depth,true),height:number(v.Height,true)});
   if(type==='cylinder')Object.assign(f,{radius:number(v.Radius,true),height:number(v.Height,true)});
   if(type==='fillet')Object.assign(f,{source:previous,radius:number(v.Radius,true)});
   if(type==='chamfer')Object.assign(f,{source:previous,distance:number(v.Distance,true)});
   if(type==='extrude'){
    if(!profile)throw Error('Create and finish a sketch first.');
    Object.assign(f,{profile:profile.kind,plane:'XY',distance:number(v.Distance)});
    if(profile.kind==='rectangle')Object.assign(f,{width:profile.width,height:profile.height});
    else Object.assign(f,{radius:profile.radius});
   }
   d.features.push(f);let output=id;
   if(type==='extrude'&&profile&&(profile.x||profile.y)){
    const tid=unique(d,'position');d.features.push({id:tid,op:'translate',source:id,vector:[profile.x,profile.y,0]});output=tid;
   }
   if(previous&&['Join','Cut'].includes(v.Operation)){
    const bid=unique(d,'combine');d.features.push({id:bid,op:v.Operation==='Join'?'union':'subtract',a:previous,b:output});output=bid;
   }
   d.output=output;api.setDocument(d);api.generate();selectedFeature=output;pendingSketch=null;
  });
 }
 function convertMesh(){
  showDialog('Edit a mesh copy',[],()=>{api.beginMeshEdit();editing=true;sub=layout==='blender'?'modeling':'mesh';api.faceSelection=!window.GeometryPrecision;selected=true;window.GeometryPrecision?.enter();render();});
  hint('Mesh editing changes an STL copy. The solid feature document remains available.');
 }
 function act(action){
  closeMenu();
  if(action.startsWith('view.')){api.selectView(action.slice(5));return;}
  if(action.startsWith('transform.')){command(action);return;}
  if(action==='select'){tool='select';api.view().dragMode='select';api.view().setSelected(selected=true);render();return;}
  if(action==='edit'){if(editing){window.GeometryPrecision?.exit();editing=false;api.endMeshEdit();sub='layout';render();}else convertMesh();return;}
  if(action==='extrude'){if(editing)meshDialog('extrude');else if(pendingSketch){if(window.GeometryPrecision)window.GeometryPrecision.extrude(pendingSketch);else addFeature('extrude',pendingSketch);}else hint('Create and finish a sketch first.');return;}
  if(action==='sketch'){startSketch('rectangle');return;}
  if(['box','cylinder','fillet','chamfer'].includes(action)){try{addFeature(action);}catch(e){hint(e.message);}return;}
  if(action==='document'||action==='examples'||action==='files'||action==='settings'){drawerOpen(action);return;}
  if(action==='generate'){api.generate();return;}
  if(action==='new'){showDialog('New cube',[],()=>{editing=false;selected=true;api.faceSelection=false;api.newCube();api.view()?.setSelected(true);render();});return;}
  if(action==='open'){ if($('portableOpen'))$('portableOpen').click();else $('file').click();return;}
  if(action==='undo'||action==='redo'){if(!api.meshHistory(action))api.execute('history.'+action);return;}
  if(action==='measure'){propertyTab='dimensions';render();return;}
  if(action==='grid'){const v=api.view();v.setGridVisible(!v.gridVisible);render();return;}
  if(['pan','zoom','orbit'].includes(action)){tool=tool===action?'select':action;api.view().dragMode=tool==='select'?'select':tool;render();return;}
  if(action==='cad'||action==='pcb'){$(action).click();editing=false;api.faceSelection=false;render();return;}
 }
 function mkMenu(){
  if(layout==='kicad')return window.GeometryKiCad?.menus();
  const menus=$('menus');menus.replaceChildren();
  if(layout==='blender'){
   menus.append(menu('File',[['New cube',()=>act('new')],['Open',()=>act('open')],['Examples',()=>act('examples')],['Save document',()=>exportFile('save')],['Generate',()=>act('generate')],['Export STL',()=>exportFile('stl')],['Export STEP',()=>exportFile('step')],['Generate',()=>act('generate')]]),
    menu('Edit',[['Undo',()=>act('undo')],['Redo',()=>act('redo')],['Edit mesh copy',convertMesh]]),
    menu('View',[['Frame all',()=>act('view.frame')],['Front',()=>act('view.front')],['Top',()=>act('view.top')],['Preferences',()=>act('settings')]]),
    menu('Add',[['Box',()=>act('box')],['Cylinder',()=>act('cylinder')]]));
  }else{
   menus.append(menu('File',[['New cube',()=>act('new')],['Open',()=>act('open')],['Save document',()=>exportFile('save')],['Generate',()=>act('generate')],['Export STL',()=>exportFile('stl')],['Export STEP',()=>exportFile('step')]]),
    menu('Design',[['Solid CAD',()=>act('cad')],['PCB design',()=>act('pcb')],['Examples',()=>act('examples')],['GitHub files',()=>act('files')]]),
    menu('Utilities',[['Document',()=>act('document')],['Preferences',()=>act('settings')]]));
  }
 }
 function tools(){
  if(layout==='kicad')return window.GeometryKiCad?.tools();
  const tabs=$('tabs'),head=$('viewHeader'),rail=$('rail');head.hidden=false;tabs.replaceChildren();head.replaceChildren();rail.replaceChildren();
  const tab=(label,key,fn)=>{const b=button(label,fn);b.setAttribute('aria-pressed',sub===key);tabs.append(b);};
  if(layout==='blender'){
   tabs.append();tab('Layout','layout',()=>{sub='layout';editing=false;window.GeometryPrecision?.exit();api.endMeshEdit();api.faceSelection=false;render();});
   tab('Modeling','modeling',()=>{if(!editing)convertMesh();});
   tab('Scripting','scripting',()=>drawerOpen('document'));
   tabs.append(document.createTextNode('  '),button('Examples',()=>drawerOpen('examples')));
   head.append(menu(editing?'Edit Mode ▾':'Object Mode ▾',[['Object Mode',()=>{editing=false;window.GeometryPrecision?.exit();api.endMeshEdit();api.faceSelection=false;render();}],['Edit Mesh Copy',convertMesh]]),
    menu('View ▾',[['Frame All',()=>act('view.frame')],['Front',()=>act('view.front')],['Top',()=>act('view.top')],['Right',()=>act('view.right')],['Perspective / Ortho',()=>act('view.projection')]]),
    menu('Select ▾',[['Select object',()=>{selected=true;api.view().setSelected(true);render();}],['Deselect',()=>{selected=false;api.view().setSelected(false);render();}]]),
    menu('Add ▾',[['Box',()=>act('box')],['Cylinder',()=>act('cylinder')]]),
    menu('Object ▾',[['Move',()=>command('transform.move')],['Rotate',()=>command('transform.rotate')],['Scale',()=>command('transform.scale')]]));
   const list=[['select','Select','select'],['move','Move','transform.move'],['rotate','Rotate','transform.rotate'],['scale','Scale','transform.scale']];
   if(editing)list.push(['extrude','Extrude','extrude']);
   list.forEach(([ic,label,a])=>{const b=ib(ic,label,()=>a==='select'?act(a):act(a));if((tool==='select'&&ic==='select')||(dialogAction&&ic==='select'))b.classList.add('active');rail.append(b);});
  }else{
   const strip=document.createElement('div');strip.className='bar ribbon-tabs';
   strip.append(button(state().mode==='pcb'?'Electronics ▾':'Design ▾',()=>{hint('Choose CAD or PCB in the canvas controls.');}));
   [['SOLID','solid'],['SKETCH','sketch'],['MESH','mesh']].forEach(([label,key])=>{
    const b=button(label,()=>{if(key==='sketch')startSketch('rectangle');else if(key==='mesh')convertMesh();else{if(sketch)finishSketch(false);sub='solid';render();}});
    b.setAttribute('aria-pressed',sub===key||key==='sketch'&&!!sketch||key==='mesh'&&editing);strip.append(b);
   });tabs.append(strip);
   const ribbon=document.createElement('div');ribbon.className='bar ribbon-tools';tabs.append(ribbon);
   const group=(label,items)=>{const g=document.createElement('div');g.className='ribbon-group';
    const r=document.createElement('div');r.className='bar';items.forEach(([ic,name,a])=>{
      const b=button(name,()=>act(a),ic);r.append(b);
    });const caption=document.createElement('small');caption.textContent=label;g.append(r,caption);ribbon.append(g);};
   group('Create',[['sketch','Sketch','sketch'],['box','Box','box'],['cylinder','Cylinder','cylinder'],['extrude','Extrude','extrude']]);
   group('Modify',[['move','Move','transform.move'],['rotate','Rotate','transform.rotate'],['fillet','Fillet','fillet'],['chamfer','Chamfer','chamfer']]);
   group('Inspect',[['measure','Measure','measure'],['fit','Fit','view.frame']]);
   group('Tools',[['select','Select','select'],['file','Document','document']]);
   head.append(button('CAD',()=>act('cad')),button('PCB',()=>act('pcb')));
   head.append(ib('props','Browser',()=> $('side').classList.toggle('mobile-open')));
   rail.hidden=true;
  }
  if(layout==='blender')rail.hidden=false;
  if(layout==='blender'){
   head.append(document.createElement('span'));head.lastChild.className='grow';
   head.append(button('CAD',()=>act('cad')),button('PCB',()=>act('pcb')),ib('props','Panels',()=> $('side').classList.toggle('mobile-open')));
  }
 }
 function treeRow(parent,label,ic,fn,sel=false,child=false,extra){
  const row=document.createElement('div');row.className='tree-row'+(sel?' selected':'')+(child?' tree-child':'');
  row.innerHTML=icon(ic);const text=document.createElement('span');text.textContent=label;text.className='grow';row.append(text);
  if(extra)row.append(ib('eye','Toggle visibility',e=>{e.stopPropagation();extra();}));
  row.onclick=fn;parent.append(row);return row;
 }
 function panelHead(parent,label,ic){const h=document.createElement('div');h.className='panel-head';h.innerHTML=icon(ic);h.append(document.createTextNode(label));parent.append(h);}
 function panelsRender(){
  if(layout==='kicad')return window.GeometryKiCad?.panels();
  const out=$('outliner'),prop=$('properties'),s=state(),doc=s.document,features=doc?.features||[];
  out.replaceChildren();prop.replaceChildren();panelHead(out,layout==='blender'?'Outliner':'Browser','folder');
  const name=s.mode==='pcb'?'Board':doc?.output||'Solid';
  if(layout==='blender'){
   treeRow(out,'Scene Collection','folder',()=>{selected=true;renderPanels();});
   treeRow(out,'Collection','folder',()=>{selected=true;renderPanels();},false,true);
   treeRow(out,name,'cube',()=>{selected=true;api.view()?.setSelected(true);selectedFeature=null;renderPanels();},selected,true,
    ()=>{const v=api.view();if(v){v.setVisible(!v.visible);hint(v.visible?'Object visible':'Object hidden');}});
  }else{
   treeRow(out,'Document','cube',()=>{selectedFeature=null;renderPanels();});
   const folder=(label,children)=>{
    const d=document.createElement('details');d.className='browser-folder';d.open=true;
    const summary=document.createElement('summary');summary.innerHTML=icon('folder')+' ';summary.append(document.createTextNode(label));d.append(summary);
    children(d);out.append(d);
   };
   folder('Origin',d=>treeRow(d,'XY plane','grid',()=>act('grid')));
   folder('Bodies',d=>treeRow(d,name,'cube',()=>{selectedFeature=null;selected=true;renderPanels();},selected,false,
    ()=>{const v=api.view();if(v){v.setVisible(!v.visible);hint(v.visible?'Body visible':'Body hidden');}}));
   folder('Sketches',d=>{
    if(pendingSketch)treeRow(d,pendingSketch.kind,'sketch',()=>act('extrude'));
    else {const empty=document.createElement('small');empty.textContent='No pending sketch';d.append(empty);}
   });
  }
  panelHead(prop,layout==='blender'?'Properties':'Parameters','props');
  const body=document.createElement('div');body.className='prop-content';prop.append(body);
  if(layout==='blender'){
   const tabs=document.createElement('div');tabs.className='bar';body.append(tabs);
   [['props','transform'],['measure','dimensions'],['file','features']].forEach(([ic,k])=>{const b=ib(ic,k,()=>{propertyTab=k;renderPanels();});b.classList.toggle('active',propertyTab===k);tabs.append(b);});
  }
  if(propertyTab==='dimensions'&&api.view()?.mesh?.vertices.length){
   const pts=api.view().mesh.vertices,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   pts.forEach(p=>p.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);}));
   ['X','Y','Z'].forEach((a,i)=>{const row=document.createElement('div');row.textContent=a+'  '+(hi[i]-lo[i]).toFixed(2)+' mm';body.append(row);});return;
  }
  if(layout==='blender'&&propertyTab==='transform'&&!selectedFeature&&!s.editing&&doc?.features){
   const heading=document.createElement('strong');heading.textContent='Transform';body.append(heading);
   const pos=[0,0,0],rot=[0,0,0];let scale=1,cur=doc.features.find(f=>f.id===doc.output)||doc.features.at(-1);
   const numeric=v=>typeof v==='number'?v:typeof v==='string'&&v.startsWith('$')?Number(doc.parameters?.[v.slice(1)]||0):0;
   const seen=new Set();
   while(cur&&!seen.has(cur.id)&&['translate','rotate','scale'].includes(cur.op)){
    seen.add(cur.id);
    if(cur.op==='translate'&&cur.vector)cur.vector.forEach((n,i)=>pos[i]+=numeric(n));
    if(cur.op==='rotate')(cur.axis||[0,0,1]).forEach((n,i)=>rot[i]+=numeric(n)*numeric(cur.angle));
    if(cur.op==='scale')scale*=numeric(cur.factor)||1;
    cur=doc.features.find(f=>f.id===cur.source);
   }
   const fields=[];
   for(const [label,values] of [['Location',pos],['Rotation',rot],['Scale',[scale]]]){
    const h=document.createElement('small');h.textContent=label;body.append(h);
    values.forEach((v,i)=>{const row=document.createElement('label');row.textContent=values.length===1?'XYZ':['X','Y','Z'][i];
     const input=document.createElement('input');input.type='number';input.step='any';input.value=Number(v.toFixed(3));row.append(input);body.append(row);fields.push([label,i,input,v]);});
   }
   body.append(button('Apply transforms',()=>{
    try{
     const d=state().document;let source=d.output||d.features.at(-1).id;
     const values=fields.map(([l,i,input,old])=>[l,i,number(input.value),old]);
     const delta=[0,0,0];values.filter(v=>v[0]==='Location').forEach(([,i,n,old])=>delta[i]=n-old);
     const append=f=>{const id=unique(d,'transform');d.features.push({id,...f,source});source=id;};
     if(delta.some(Boolean))append({op:'translate',vector:delta});
     values.filter(v=>v[0]==='Rotation').forEach(([,i,n,old])=>{if(n!==old)append({op:'rotate',angle:n-old,axis:[0,1,2].map(j=>+(j===i))});});
     const sc=values.find(v=>v[0]==='Scale');if(sc[2]<=0)throw Error('Scale must be positive.');
     if(sc[2]!==sc[3])append({op:'scale',factor:sc[2]/sc[3]});
     d.output=source;api.setDocument(d);api.generate();
    }catch(e){hint(e.message);}
   }));
   return;
  }
  const f=features.find(x=>x.id===selectedFeature)||features.find(x=>x.id===doc?.output)||features.at(-1);
  if(!f){body.textContent=s.mode==='pcb'?'PCB design document':'No solid feature selected';return;}
  const title=document.createElement('strong');title.textContent=selectedFeature?f.id+' · '+f.op:layout==='blender'?'Transform / '+name:'Feature · '+f.id;body.append(title);
  if(layout==='blender'&&!selectedFeature){
   const row=document.createElement('div');row.className='bar';[['move','Move','transform.move'],['rotate','Rotate','transform.rotate'],['scale','Scale','transform.scale']].forEach(([ic,l,a])=>row.append(ib(ic,l,()=>act(a))));body.append(row);
  }
  const editable=Object.entries(f).filter(([k,v])=>!['id','op','source','a','b','profile','plane','base64'].includes(k)&&(typeof v==='number'||typeof v==='string'&&v.startsWith('$')));
  const inputs={};
  editable.forEach(([k,v])=>{const row=document.createElement('label');row.append(document.createTextNode(k));const input=document.createElement('input');
   input.type='number';input.step='any';input.value=typeof v==='string'?doc.parameters?.[v.slice(1)]??'':v;inputs[k]=[input,v];row.append(input);body.append(row);});
  if(editable.length)body.append(button('Update feature',()=>{
   try{const d=state().document,feature=d.features.find(x=>x.id===f.id);
    for(const [k,[input,old]] of Object.entries(inputs)){const n=number(input.value);if(typeof old==='string'&&old.startsWith('$'))d.parameters[old.slice(1)]=n;else feature[k]=n;}
    api.setDocument(d);api.generate();
   }catch(e){hint(e.message);}
  }));
  if(!editable.length)body.append(button('Edit document',()=>drawerOpen('document')));
 }
 function startSketch(kind){
  if(window.GeometryPrecision)return window.GeometryPrecision.sketch(kind);
  if(state().mode!=='cad'){hint('Switch to CAD first.');return;}
  if(sketch)return;
  if(layout!=='fusion')switchLayout('fusion');
  sub='sketch';
  const layer=document.createElement('div');layer.className='sketch-layer';
  const canvas=document.createElement('canvas');layer.append(canvas);
  const tools=document.createElement('div');tools.className='sketch-tools';layer.append(tools);
  $('canvasArea').append(layer);
  sketch={kind,layer,canvas,points:[],hover:null,shape:null,scale:8};
  const choose=k=>{sketch.kind=k;sketch.points=[];sketch.shape=null;drawSketch();};
  tools.append(button('Rectangle',()=>choose('rectangle'),'box'),button('Circle',()=>choose('circle'),'cylinder'),
   button('Dimensions',()=>sketchDimensions()),button('Finish Sketch',()=>finishSketch(true)),button('Cancel',()=>finishSketch(false)));
  const coords=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left-r.width/2)/sketch.scale,-(e.clientY-r.top-r.height/2)/sketch.scale];};
  canvas.addEventListener('pointerdown',e=>{
   e.preventDefault();const p=coords(e);if(sketch.points.length===2)sketch.points=[];
   sketch.points.push(p);sketch.hover=p;if(sketch.points.length===2)sketch.shape=sketchShape(sketch.points[0],p);
   drawSketch();
  });
  canvas.addEventListener('pointermove',e=>{if(!sketch)return;sketch.hover=coords(e);drawSketch();});
  sketch.observer=new ResizeObserver(drawSketch);sketch.observer.observe(canvas);
  drawSketch();render();hint('Sketch on XY plane · Pick two points or enter dimensions.');
 }
 function sketchShape(a,b){
  if(sketch.kind==='circle')return {kind:'circle',x:a[0],y:a[1],radius:Math.max(.01,Math.hypot(b[0]-a[0],b[1]-a[1]))};
  return {kind:'rectangle',x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,width:Math.max(.01,Math.abs(b[0]-a[0])),height:Math.max(.01,Math.abs(b[1]-a[1]))};
 }
 function sketchDimensions(){
  if(!sketch)return;
  const sh=sketch.shape||{},circle=sketch.kind==='circle';
  showDialog('Sketch dimensions',circle?[['Radius',sh.radius||10],['X',sh.x||0],['Y',sh.y||0]]:
   [['Width',sh.width||20],['Height',sh.height||15],['X',sh.x||0],['Y',sh.y||0]],v=>{
    sketch.shape=circle?{kind:'circle',radius:number(v.Radius,true),x:number(v.X),y:number(v.Y)}:
     {kind:'rectangle',width:number(v.Width,true),height:number(v.Height,true),x:number(v.X),y:number(v.Y)};
    sketch.points=[];drawSketch();
   });
 }
 function drawSketch(){
  if(!sketch)return;const {canvas,scale}=sketch,r=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  if(!r.width||!r.height)return;
  canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
  const g=canvas.getContext('2d');g.scale(dpr,dpr);const w=r.width,h=r.height,cx=w/2,cy=h/2;
  g.fillStyle='#f1f4f7';g.fillRect(0,0,w,h);g.lineWidth=1;
  for(let x=cx%scale;x<w;x+=scale){g.strokeStyle='#d6dee5';g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
  for(let y=cy%scale;y<h;y+=scale){g.strokeStyle='#d6dee5';g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  g.strokeStyle='#bc5353';g.beginPath();g.moveTo(0,cy);g.lineTo(w,cy);g.stroke();
  g.strokeStyle='#5b9b63';g.beginPath();g.moveTo(cx,0);g.lineTo(cx,h);g.stroke();
  const sh=sketch.shape||(sketch.points.length&&sketch.hover?sketchShape(sketch.points[0],sketch.hover):null);
  if(!sh)return;const x=cx+sh.x*scale,y=cy-sh.y*scale;
  g.fillStyle='rgba(72,151,212,.14)';g.strokeStyle='#247bb6';g.lineWidth=2;g.beginPath();
  if(sh.kind==='circle')g.arc(x,y,sh.radius*scale,0,Math.PI*2);
  else g.rect(x-sh.width*scale/2,y-sh.height*scale/2,sh.width*scale,sh.height*scale);
  g.fill();g.stroke();g.fillStyle='#34495a';g.font='12px system-ui';
  g.fillText(sh.kind==='circle'?'R '+sh.radius.toFixed(2)+' mm':sh.width.toFixed(2)+' × '+sh.height.toFixed(2)+' mm',x+8,y-8);
 }
 function finishSketch(keep){
  if(!sketch)return;
  if(keep&&!sketch.shape){hint('Draw a profile or enter dimensions first.');return;}
  pendingSketch=keep?sketch.shape:null;sketch.observer.disconnect();sketch.layer.remove();sketch=null;sub='solid';render();
  hint(keep?'Sketch profile ready. Choose Extrude.':'Sketch cancelled.');
 }
 function dot(a,b){return a.reduce((n,v,i)=>n+v*b[i],0);}
 const ns='http://www.w3.org/2000/svg';
 function svgEl(tag,attrs){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e;}
 function drawGizmo(){
  const host=$('gizmo'),v=api.view();if(layout==='kicad'||!v||state().mode!=='cad'){host.hidden=true;return;}host.hidden=false;
  const {right,up,forward}=v.camera(),toward=forward.map(x=>-x);
  const svg=svgEl('svg',{viewBox:'0 0 100 90','aria-label':'View orientation'});
  if(layout==='blender'){
   const axes=[['x','right','#d85858'],['y','back','#72b85e'],['z','top','#5796e6']];
   const points=[];
   axes.forEach(([a,pos,color],i)=>{for(const sign of [1,-1]){
    const vec=[0,0,0];vec[i]=sign;
    points.push({x:50+dot(vec,right)*30,y:44-dot(vec,up)*30,z:dot(vec,toward),color,
      label:sign>0?a.toUpperCase():'',view:sign>0?pos:({x:'left',y:'front',z:'bottom'}[a])});
   }});
   points.sort((a,b)=>a.z-b.z).forEach(p=>{
    svg.append(svgEl('line',{x1:50,y1:44,x2:p.x,y2:p.y,stroke:p.color,'stroke-width':2}));
    const c=svgEl('circle',{cx:p.x,cy:p.y,r:p.label?9:6,fill:p.color,'data-view':p.view});svg.append(c);
    if(p.label){const t=svgEl('text',{x:p.x,y:p.y+3,'text-anchor':'middle','font-size':10,fill:'#16202a','font-weight':700,'pointer-events':'none'});t.textContent=p.label;svg.append(t);}
   });
  }else{
   const faces=[
    ['top',[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
    ['bottom',[0,0,-1],[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]]],
    ['front',[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],
    ['back',[0,1,0],[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],
    ['right',[1,0,0],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],
    ['left',[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]]
   ];
   faces.filter(([,n])=>dot(n,toward)>.03).forEach(([name,n,verts])=>{
    const ps=verts.map(p=>[50+dot(p,right)*19,43-dot(p,up)*19]);
    svg.append(svgEl('polygon',{points:ps.map(p=>p.join(',')).join(' '),fill:'#dce2e7',stroke:'#7d8a96','stroke-width':1.3,'data-view':name}));
    const t=svgEl('text',{x:ps.reduce((s,p)=>s+p[0],0)/4,y:ps.reduce((s,p)=>s+p[1],0)/4+3,'text-anchor':'middle','font-size':8,fill:'#526171','font-weight':600,'pointer-events':'none'});
    t.textContent=name.toUpperCase();svg.append(t);
   });
  }
  host.replaceChildren(svg);
 }
 let gizmoDrag=null;
 $('gizmo').addEventListener('pointerdown',e=>{gizmoDrag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,view:e.target.dataset.view};$('gizmo').setPointerCapture(e.pointerId);e.preventDefault();});
 $('gizmo').addEventListener('pointermove',e=>{if(!gizmoDrag)return;const dx=e.clientX-gizmoDrag.x,dy=e.clientY-gizmoDrag.y;
  if(Math.hypot(e.clientX-gizmoDrag.startX,e.clientY-gizmoDrag.startY)>3){api.view()?.orbit(dx,dy);gizmoDrag.view=null;drawGizmo();}
  gizmoDrag.x=e.clientX;gizmoDrag.y=e.clientY;
 });
 for(const name of ['pointerup','pointercancel'])$('gizmo').addEventListener(name,()=>{if(gizmoDrag?.view)api.selectView(gizmoDrag.view);gizmoDrag=null;drawGizmo();});
 let marking=null;
 function closeMarking(){marking?.remove();marking=null;}
 $('canvasArea').addEventListener('geometry-context',e=>{
  closeMarking();if(state().mode!=='cad')return;
  const r=$('canvasArea').getBoundingClientRect();marking=document.createElement('div');marking.className='marking-menu';
  marking.style.left=Math.max(75,Math.min(r.width-75,e.detail.x-r.left))+'px';
  marking.style.top=Math.max(75,Math.min(r.height-75,e.detail.y-r.top))+'px';
  const items=[['Move','transform.move'],['Rotate','transform.rotate'],['Scale','transform.scale'],['Fit','view.frame'],
   ['Top','view.top'],['Front','view.front'],['Sketch','sketch'],['Extrude','extrude']];
  items.forEach(([label,a],i)=>{const b=button(label,()=>{closeMarking();act(a);});const angle=i*Math.PI/4-Math.PI/2;
   b.style.left=(Math.cos(angle)*61)+'px';b.style.top=(Math.sin(angle)*61)+'px';marking.append(b);});
  $('canvasArea').append(marking);
 });
 document.addEventListener('pointerdown',e=>{if(marking&&!marking.contains(e.target))closeMarking();});
 const navCanvas=$('canvasArea');
 for(const event of ['pointermove','pointerup','wheel','gesturechange'])navCanvas.addEventListener(event,()=>{if(!gizmoDrag)drawGizmo();},{passive:true});
 function timeline(){
  if(layout==='kicad')return window.GeometryKiCad?.timeline();
  const t=$('timeline');t.replaceChildren();const h=document.createElement('div');h.className='panel-head';
  h.innerHTML=icon('timeline');h.append(document.createTextNode(layout==='blender'?'Timeline':'Design History'));t.append(h);
  if(layout==='fusion'){
   const items=document.createElement('div');items.className='timeline-items';
   for(const f of state().document?.features||[]){
    const b=button(f.id,()=>{selectedFeature=f.id;renderPanels();timeline();},f.op==='extrude'?'extrude':f.op==='box'?'box':f.op==='cylinder'?'cylinder':'file');
    b.title=f.op+' · Double-click to edit';b.setAttribute('aria-pressed',selectedFeature===f.id);
    b.ondblclick=()=>{selectedFeature=f.id;propertyTab='features';renderPanels();if(f.op==='extrude'&&window.GeometryPrecision)window.GeometryPrecision.editSketch(f.id);else hint('Edit feature values in Parameters.');};items.append(b);
   }
   t.append(items);return;
  }
  const row=document.createElement('div');row.className='frame-ruler';
  row.append(ib('key','Insert keyframe',()=>insertKey()),ib(playing?'pause':'play',playing?'Pause':'Play',()=>{playing=!playing;lastTick=0;if(playing)tick();else cancelAnimationFrame(raf);timeline();}));
  const label=document.createElement('span');label.textContent='Frame '+frame;row.append(label);
  const ruler=document.createElement('div');ruler.className='ruler';
  const range=document.createElement('input');range.type='range';range.min=1;range.max=250;range.value=frame;range.setAttribute('aria-label','Timeline frame');
  range.oninput=()=>{playing=false;cancelAnimationFrame(raf);frame=Number(range.value);showFrame();label.textContent='Frame '+frame;};
  ruler.append(range);for(const k of keys.keys()){const marker=document.createElement('i');marker.style.left=(100*(k-1)/249)+'%';ruler.append(marker);}
  row.append(ruler);t.append(row);
 }
 let lastTick=0;
 function insertKey(){
  const m=api.view()?.mesh;if(!m){hint('Generate a model before inserting a keyframe.');return;}
  keys.set(frame,JSON.parse(JSON.stringify(m)));animBase??=JSON.parse(JSON.stringify(m));timeline();hint('Geometry keyframe at '+frame+'. Animation is session-only.');
 }
 function showFrame(){
  if(!keys.size)return;
  const frames=[...keys.keys()].sort((a,b)=>a-b),a=frames.filter(k=>k<=frame).at(-1)??frames[0],b=frames.find(k=>k>=frame)??frames.at(-1);
  const m=JSON.parse(JSON.stringify(keys.get(a))),other=keys.get(b),u=a===b?0:(frame-a)/(b-a);
  if(other&&m.vertices.length===other.vertices.length)m.vertices=m.vertices.map((p,i)=>p.map((x,j)=>x+(other.vertices[i][j]-x)*u));
  api.view()?.update(m,null);
 }
 function tick(time){
  if(!playing)return;
  if(!lastTick)lastTick=time;
  if(time-lastTick>=1000/24){frame=frame%250+1;lastTick=time;showFrame();const r=$('timeline').querySelector('input');if(r)r.value=frame;
   const label=$('timeline').querySelector('.frame-ruler span');if(label)label.textContent='Frame '+frame;}
  raf=requestAnimationFrame(tick);
 }
 function renderPanels(){panelsRender();}
 window.GeometryLayout={
  get layout(){return layout;},get editing(){return editing;},render,hint,act,switchLayout,menu,button,ib,icon,showDialog,drawerOpen,
  clearSketch:()=>{pendingSketch=null;},
  completeSketch:shape=>{pendingSketch=shape;sub='solid';render();hint('Sketch ready. Choose Extrude.');}
 };
 function render(){
  mkMenu();shell.className=layout;document.querySelectorAll('#geometryShell [data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
  $('appMark').innerHTML=layout==='blender'?
   '<svg viewBox="0 0 36 28" width="27" height="23"><path fill="#ef832b" d="M15 3l7 5 6-2 4 3-5 2c8 4 7 11 0 15-7 4-18 1-20-5l-6 1 5-5H1l5-5h9L8 5l3-3 9 6z"/><ellipse cx="20" cy="18" rx="8" ry="5.5" fill="#eee"/><ellipse cx="20" cy="18" rx="5.5" ry="3.8" fill="#477eb4"/></svg>':
   '<svg viewBox="0 0 28 28" width="23" height="23"><path fill="#e88724" d="M4 3h20v6H11v5h10v6H11v6H4z"/></svg>';
  $('appMark').className='app-mark';
  $('nav').hidden=layout==='blender'||state().mode!=='cad';$('nav').replaceChildren();
  if(layout==='fusion')for(const [ic,label,a] of [['pan','Pan','pan'],['zoom','Zoom','zoom'],['orbit','Orbit','orbit'],['fit','Fit','view.frame']]){
   const b=ib(ic,label,()=>act(a));b.classList.toggle('active',tool===a);$('nav').append(b);
  }
  tools();renderPanels();drawGizmo();timeline();
  $('viewLabel').textContent=layout==='blender'&&state().mode==='cad'?'User Perspective\n'+(state().document?.output||'Solid'):'';
  hint(layout==='blender'?'Blender workspace · Select a model or use the toolbar':layout==='kicad'?'KiCad workspace · Select a component or net':'Fusion workspace · Design');
 }
 function switchLayout(next){
  if(next===layout)return;
  window.GeometryPrecision?.cancel();
  if(next==='kicad'&&state().mode!=='pcb')api.switchMode('pcb');
  if(next!=='kicad'&&state().mode==='pcb')api.switchMode('cad');
  playing=false;cancelAnimationFrame(raf);layout=next;sub=next==='blender'?'layout':'solid';propertyTab=next==='blender'?'transform':'features';editing=false;api.faceSelection=false;
  tool='select';api.view()?.setAppearance(next);if(api.view())api.view().dragMode='select';
  if(sketch)finishSketch(false);
  const preset=$('keymapPreset');preset.value=next==='kicad'?'fusion':next;preset.dispatchEvent(new Event('change'));
  try{localStorage.setItem('geometry-layout',next);}catch{}
  render();
 }
 shell.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>switchLayout(b.dataset.layout));
 window.addEventListener('geometry-document-reset',()=>{editing=false;api.faceSelection=false;selectedFeature=null;playing=false;cancelAnimationFrame(raf);keys.clear();animBase=null;frame=1;});
 window.addEventListener('geometry-pick',e=>{
  if(!editing){selected=e.detail!==null;api.view()?.setSelected(selected);renderPanels();}
 });
 window.addEventListener('geometry-workspace-change',()=>{renderPanels();drawGizmo();timeline();});
 $('document').addEventListener('input',()=>{renderPanels();timeline();});
 document.addEventListener('keydown',e=>{
  if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(e.key==='Escape'){closeMarking();if(dialogAction){dialogAction();e.stopImmediatePropagation();return;}closeMenu();drawer.hidden=true;return;}
  if(drawer.hidden===false||!$('dialog').hidden)return;
  if(layout==='blender'&&e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();act('edit');return;}
  if(layout==='blender'&&api.hasMesh()&&['g','r','s','e'].includes(e.key.toLowerCase())&&!e.ctrlKey&&!e.metaKey){
   e.preventDefault();e.stopImmediatePropagation();meshDialog({g:'move',r:'rotate',s:'scale',e:'extrude'}[e.key.toLowerCase()]);return;
  }
  if(layout==='blender'&&e.key.toLowerCase()==='i'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();insertKey();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&api.hasMesh()){
   e.preventDefault();e.stopImmediatePropagation();act(e.shiftKey?'redo':'undo');
  }
 },true);
 const practice=document.createElement('details');practice.open=true;
 const practiceTitle=document.createElement('summary');practiceTitle.textContent='Practice · Angle bracket';practice.append(practiceTitle);
 const steps=document.createElement('ol');
 for(const text of ['Open Angle bracket for a reference, then switch to Fusion and start a sketch.',
  'Choose Line. Draw a closed L profile, or enter each segment length and angle in Dimensions.',
  'Finish Sketch, then Extrude. Enter a distance and apply.',
  'Double-click the extrusion in Design History to revise its profile.',
  'Switch to Blender, enter Edit Mesh Copy, and select vertices, edges or faces. Try an inset or extrusion.']){
  const li=document.createElement('li');li.textContent=text;steps.append(li);
 }
 const openPractice=button('Open angle bracket',()=>{api.openExample('cad-angle-bracket');drawer.hidden=true;},'box');
 practice.append(steps,openPractice);$('exampleGallery')?.append(practice);
 let saved='blender';try{saved=localStorage.getItem('geometry-layout')||'blender';}catch{}
 layout=['fusion','kicad'].includes(saved)?saved:'blender';api.view()?.setAppearance(layout);if(api.view())api.view().dragMode='select';
 if(layout==='kicad'&&state().mode!=='pcb')api.switchMode('pcb');
 else if(!state().mesh&&!location.hash.startsWith('#example='))api.newCube();
 const preset=$('keymapPreset');preset.value=layout==='kicad'?'fusion':layout;preset.dispatchEvent(new Event('change'));
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
