// KiCad-style schematic and board workspaces for the shared PCB document.
(function(){
'use strict';
function start(){
 const api=window.GeometryWorkspace,ui=window.GeometryLayout;if(!api||!ui)return;
 const $=id=>document.getElementById(id);
 let view='board',selected=null,category='parts';
 const doc=()=>api.snapshot().document;
 const kinds=['resistor','capacitor','inductor','led','diode','chip','pinheader'];
 const valid=s=>/^[A-Za-z][A-Za-z0-9_]*$/.test(s);
 const num=s=>{const n=Number(s);if(s===''||!Number.isFinite(n)||Math.abs(n)>1e5)throw Error('Enter a valid number.');return n;};
 function save(d){api.setDocument(d);api.generate();ui.render();}
 function setView(v){
  view=v;$(v==='board'?'boardView':'schematicView').click();ui.render();
 }
 function pick(kind,id){category=kind;selected=id;ui.render();}
 function addPart(){
  const d=doc();if(!d?.parts)return;
  let i=1;while(d.parts.some(p=>p.id==='U'+i))i++;
  ui.showDialog('Place component',[
   ['Reference','U'+i,'text'],['Type','resistor','select',kinds],['Footprint','0402','text'],
   ['Value','1k','text'],['X',0],['Y',0],['Rotation',0]
  ],v=>{
   const next=doc();if(!valid(v.Reference)||next.parts.some(p=>p.id===v.Reference)||!v.Footprint.trim())throw Error('Use a unique reference and a footprint.');
   next.parts.push({id:v.Reference,type:v.Type,footprint:v.Footprint,value:v.Value,x:num(v.X),y:num(v.Y),rotation:num(v.Rotation)});
   category='parts';selected=v.Reference;save(next);
  });
 }
 function netDialog(name=null){
  const d=doc(),n=d?.nets.find(n=>n.name===name);
  ui.showDialog(n?'Edit net':'Add net',[['Name',n?.name||'','text'],['Pins',n?.pins.join(', ')||'','text']],v=>{
   const next=doc(),pins=v.Pins.split(/[,\s]+/).filter(Boolean);
   if(!valid(v.Name)||next.nets.some(x=>x.name===v.Name&&x.name!==name)||!pins.length||new Set(pins).size!==pins.length)throw Error('Enter a unique net name and distinct pins.');
   const other=new Set(next.nets.filter(x=>x.name!==name).flatMap(x=>x.pins));
   if(pins.some(p=>!/^[A-Za-z][A-Za-z0-9_]*\.[A-Za-z][A-Za-z0-9_]*$/.test(p)||!next.parts.some(c=>c.id===p.split('.')[0])||other.has(p)))throw Error('Use existing references and unconnected pins, such as R1.pin1.');
   if(n){const target=next.nets.find(x=>x.name===name);target.name=v.Name;target.pins=pins;}
   else next.nets.push({name:v.Name,pins});
   category='nets';selected=v.Name;save(next);
  });
 }
 function boardSize(){
  const d=doc();if(!d)return;
  ui.showDialog('Board setup',[['Width',d.width],['Height',d.height]],v=>{
   const n=doc(),w=num(v.Width),h=num(v.Height);if(w<=0||h<=0)throw Error('Dimensions must be positive.');
   n.width=w;n.height=h;save(n);
  });
 }
 function remove(){
  const d=doc();if(!d||!selected)return;
  ui.showDialog('Remove '+selected,[],()=>{
   if(category==='parts'){
    d.parts=d.parts.filter(p=>p.id!==selected);
    d.nets=d.nets.map(n=>({...n,pins:n.pins.filter(p=>p.split('.')[0]!==selected)})).filter(n=>n.pins.length);
   }else d.nets=d.nets.filter(n=>n.name!==selected);
   selected=null;save(d);
  });
 }
 function exportFile(id){if($(id).disabled)ui.hint('Generate the board before exporting.');else $(id).click();}
 function menus(){
  const m=$('menus');m.replaceChildren(
   ui.menu('File',[['Open',()=>ui.act('open')],['Examples',()=>ui.act('examples')],['Save design',()=>exportFile('save')],['Export Gerbers',()=>exportFile('gerber')],['Export Circuit JSON',()=>exportFile('circuit')]]),
   ui.menu('Edit',[['Add component',addPart],['Edit selected',()=>panels()],['Remove selected',remove],['Undo',()=>ui.act('undo')],['Redo',()=>ui.act('redo')]]),
   ui.menu('View',[['Board editor',()=>setView('board')],['Schematic editor',()=>setView('schematic')],['Fit drawing',()=>{$('pcbFit').click();}]]),
   ui.menu('Place',[['Component',addPart],['Net',()=>netDialog()]]),
   ui.menu('Inspect',[['Board setup',boardSize],['Engine checks',()=>{$('timeline').scrollIntoView();ui.hint('Engine checks are shown below.');}]])
  );
 }
 function tools(){
  const t=$('tabs'),r=$('rail');t.replaceChildren();r.replaceChildren();$('viewHeader').replaceChildren();$('viewHeader').hidden=true;r.hidden=false;
  for(const [label,key,ic] of [['Schematic Editor','schematic','file'],['PCB Editor','board','grid']]){
   const b=ui.button(label,()=>setView(key),ic);b.setAttribute('aria-pressed',view===key);t.append(b);
  }
  t.append(ui.button('Place component',addPart,'cube'),ui.button('Add net',()=>netDialog(),'move'),
   ui.button('Board setup',boardSize,'props'),ui.button('Fit',()=>$('pcbFit').click(),'fit'),
   ui.button('Generate',()=>api.generate(),'check'),ui.button('Examples',()=>ui.drawerOpen('examples'),'folder'),
   ui.ib('props','Show panels',()=>$('side').classList.toggle('mobile-open')));
  for(const [ic,label,fn] of [['select','Select',()=>ui.hint('Choose a component or net in the manager.')],['cube','Place component',addPart],['move','Add net',()=>netDialog()],['fit','Fit drawing',()=>$('pcbFit').click()]]){
   const b=ui.ib(ic,label,fn);b.title=label;r.append(b);
  }
 }
 function head(parent,label){const h=document.createElement('div');h.className='panel-head';h.textContent=label;parent.append(h);}
 function row(parent,label,kind,id){
  const b=ui.button(label,()=>pick(kind,id),kind==='parts'?'cube':'move');
  b.className='kicad-row'+(selected===id&&category===kind?' selected':'');parent.append(b);
 }
 function panels(){
  const out=$('outliner'),p=$('properties'),d=doc();out.replaceChildren();p.replaceChildren();
  head(out,'Design manager');if(!d?.parts)return;
  const section=(name,items,kind)=>{
   const details=document.createElement('details');details.open=true;const sum=document.createElement('summary');sum.textContent=name+' ('+items.length+')';details.append(sum);out.append(details);
   for(const item of items)row(details,kind==='parts'?item.id+' · '+item.type:item.name,kind,kind==='parts'?item.id:item.name);
  };
  section('Components',d.parts,'parts');section('Nets',d.nets,'nets');
  head(p,'Properties');const body=document.createElement('div');body.className='prop-content';p.append(body);
  const part=category==='parts'?d.parts.find(p=>p.id===selected):null,net=category==='nets'?d.nets.find(n=>n.name===selected):null;
  if(part){
   const title=document.createElement('strong');title.textContent=part.id+' · '+part.type;body.append(title);
   const fields=[['Value',part.value||'','text'],['Footprint',part.footprint,'text'],['X (mm)',part.x],['Y (mm)',part.y],['Rotation (°)',part.rotation||0]];
   const inputs={};for(const [name,value,type] of fields){
    const l=document.createElement('label'),i=document.createElement('input');i.type=type||'number';if(!type)i.step='any';i.value=value;l.append(name,i);body.append(l);inputs[name]=i;
   }
   body.append(ui.button('Apply placement',()=>{
    try{const next=doc(),p=next.parts.find(p=>p.id===selected);
     if(!inputs.Footprint.value.trim())throw Error('Enter a footprint.');
     Object.assign(p,{value:inputs.Value.value,footprint:inputs.Footprint.value,x:num(inputs['X (mm)'].value),y:num(inputs['Y (mm)'].value),rotation:num(inputs['Rotation (°)'].value)});save(next);
    }catch(e){ui.hint(e.message);}
   }),ui.button('Remove',remove));
  }else if(net){
   const text=document.createElement('p');text.textContent=net.name+': '+net.pins.join(', ');body.append(text,ui.button('Edit net',()=>netDialog(net.name)),ui.button('Remove',remove));
  }else{
   const text=document.createElement('p');text.textContent='Select a component or net to inspect and edit it.';body.append(text,ui.button('Board setup',boardSize));
  }
 }
 function timeline(){
  const t=$('timeline'),issues=api.snapshot().result?.issues;t.replaceChildren();head(t,'Engine checks');
  const text=document.createElement('div');text.className='kicad-checks';
  text.textContent=issues?issues.length?issues.length+' reported issue(s).':'No reported engine issues.':'Generate the board to inspect reported issues.';t.append(text);
  if(issues?.length){const pre=document.createElement('pre');pre.textContent=JSON.stringify(issues,null,2);t.append(pre);}
 }
 window.addEventListener('geometry-workspace-change',()=>{
  const state=api.snapshot();
  if(ui.layout==='kicad'&&view==='schematic'&&state.mode==='pcb'&&state.result?.schematicSvg)$('schematicView').click();
 });
 window.GeometryKiCad={menus,tools,panels,timeline};
 if(ui.layout==='kicad')ui.render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
