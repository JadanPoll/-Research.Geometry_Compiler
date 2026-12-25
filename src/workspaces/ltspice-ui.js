(function(){
'use strict';
if(window.FrontierLTspice)return;
const $=id=>document.getElementById(id);
const style=document.createElement('style');
style.id='frontier-ltspice-style';
style.textContent=[
'#ltspiceWorkspace{position:fixed;inset:0;z-index:100000;background:#d9d9d9;color:#111;font:13px Arial,sans-serif;display:flex;flex-direction:column}',
'#ltspiceWorkspace[hidden]{display:none!important}',
'#ltspiceWorkspace button,#ltspiceWorkspace select,#ltspiceWorkspace input{font:inherit;color:inherit}',
'.lt-title{height:34px;display:flex;align-items:center;gap:9px;padding:0 10px;background:#f5f5f5;border-bottom:1px solid #aaa}',
'.lt-brand{font-weight:bold;color:#253d53}.lt-title-name{font-size:12px;color:#555;flex:1}',
'.lt-close{border:1px solid #aaa;background:#eee;padding:3px 10px;min-height:25px}',
'.lt-menu{height:30px;display:flex;align-items:center;gap:0;padding:0 7px;background:#eee;border-bottom:1px solid #aaa}',
'.lt-menu button,.lt-tool{border:0;background:transparent;padding:5px 10px;min-height:26px}.lt-menu button:hover,.lt-tool:hover{background:#d5e4f2}',
'.lt-toolbar{height:39px;display:flex;align-items:center;gap:6px;padding:3px 8px;background:#f1f1f1;border-bottom:1px solid #aaa}',
'.lt-run{font-weight:bold;border:1px solid #7f9c79!important;background:#e5f1df!important}.lt-analysis{margin-left:auto;display:flex;align-items:center;gap:6px}',
'.lt-analysis select,.lt-panel select,.lt-panel input{min-height:29px;border:1px solid #999;background:#fff;padding:4px 6px}',
'.lt-main{flex:1;min-height:0;display:grid;grid-template-columns:175px minmax(0,1fr) 225px}',
'.lt-panel{background:#efefef;border-right:1px solid #aaa;overflow:auto}.lt-panel.right{border-right:0;border-left:1px solid #aaa}',
'.lt-panel-title{padding:7px 9px;font-weight:bold;background:#e4e4e4;border-bottom:1px solid #bbb}',
'.lt-part{display:block;width:100%;text-align:left;padding:7px 9px;border:0;border-bottom:1px solid #ddd;background:transparent}.lt-part[aria-pressed=true]{background:#d6e4f3}',
'.lt-properties{padding:10px;display:grid;gap:8px}.lt-properties label{display:grid;gap:3px}.lt-properties input{width:100%}',
'.lt-center{min-width:0;display:flex;flex-direction:column;background:#aaa}',
'.lt-schematic-wrap{flex:1;min-height:180px;background:#202326;overflow:auto}',
'.lt-schematic{display:block;width:100%;height:100%;min-height:330px;background-color:#24272a;background-image:radial-gradient(#5b6063 1px,transparent 1px);background-size:16px 16px}',
'.lt-wire{fill:none;stroke:#cbd1d2;stroke-width:3}.lt-symbol{fill:none;stroke:#f5f5f1;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}',
'.lt-label{fill:#d9d9d9;font:17px Arial}.lt-value{fill:#f2e6a5;font:15px Arial}.lt-node{fill:#f4f4f0}.lt-selected .lt-symbol{stroke:#edb95e}.lt-selected .lt-label{fill:#ffd27c}',
'.lt-dock{height:33vh;min-height:170px;max-height:48vh;background:#f3f3f3;border-top:2px solid #777;display:flex;flex-direction:column}',
'.lt-tabs{display:flex;gap:2px;height:31px;padding:3px 5px;background:#e6e6e6;border-bottom:1px solid #aaa}',
'.lt-tab{border:1px solid #aaa;background:#eee;padding:3px 10px}.lt-tab[aria-pressed=true]{background:#fff;border-bottom-color:#fff}',
'.lt-output{flex:1;min-height:0;position:relative}.lt-output canvas{width:100%;height:100%;display:block;background:#fff}',
'.lt-output textarea,.lt-output pre{width:100%;height:100%;margin:0;padding:10px;border:0;resize:none;overflow:auto;background:#fff;font:12px/1.45 ui-monospace,monospace}',
'.lt-status{height:25px;display:flex;align-items:center;gap:14px;padding:0 9px;background:#ececec;border-top:1px solid #aaa;color:#444}',
'.lt-hint{color:#7b7b7b}.lt-run-status{margin-left:auto}',
'.lt-mobile-hide{display:initial}',
'@media(max-width:760px){.lt-main{grid-template-columns:125px minmax(0,1fr)}.lt-panel.right{display:none}.lt-toolbar{height:auto;min-height:39px;flex-wrap:wrap}.lt-analysis{width:100%;margin:0}.lt-schematic{min-width:600px}.lt-dock{height:30vh;min-height:145px}.lt-title-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}'
].join('');
document.head.append(style);
const shell=document.createElement('section');shell.id='ltspiceWorkspace';shell.hidden=true;
shell.innerHTML='<div class="lt-title"><span class="lt-brand">LTspice</span><span class="lt-title-name">Frontier Workshop — RC low-pass.asc</span><button class="lt-close" id="ltClose">Return to Workshop</button></div>'+
'<div class="lt-menu"><button id="ltFile">File</button><button id="ltEdit">Edit</button><button id="ltView">View</button><button id="ltSimulate">Simulate</button><button id="ltTools">Tools</button></div>'+
'<div class="lt-toolbar"><button class="lt-tool" id="ltRun">Run ▶</button><button class="lt-tool" id="ltShowNet">SPICE netlist</button><div class="lt-analysis"><label for="ltAnalysis">Analysis</label><select id="ltAnalysis"><option value="tran">Transient</option><option value="ac">AC sweep</option></select></div></div>'+
'<div class="lt-main"><aside class="lt-panel"><div class="lt-panel-title">Schematic components</div><button class="lt-part" data-part="V1">V1 · Voltage source</button><button class="lt-part" data-part="R1">R1 · Resistor</button><button class="lt-part" data-part="C1">C1 · Capacitor</button><div class="lt-panel-title">Simulation</div><div class="lt-properties"><div id="ltDirective"></div></div></aside>'+
'<div class="lt-center"><div class="lt-schematic-wrap"><svg id="ltSchematic" class="lt-schematic" viewBox="0 0 900 430" role="img" aria-label="RC low-pass schematic">'+
'<path class="lt-wire" d="M160 110H300 M160 310H475 M430 110H475 M475 110V235 M475 285V310 M475 310H740 M740 310V110 M740 110H815 M815 110V195"/>'+
'<g class="lt-part-graphic" data-part="V1"><circle class="lt-symbol" cx="160" cy="210" r="50"/><path class="lt-symbol" d="M160 160v-50 M160 260v50 M143 210h34 M160 193v34"/><text class="lt-label" x="80" y="210">V1</text><text class="lt-value" id="ltSourceValue" x="73" y="232">PULSE</text></g>'+
'<g class="lt-part-graphic" data-part="R1"><path class="lt-symbol" d="M300 110h18l10-18 18 36 18-36 18 36 18-36 18 36 10-18h18"/><text class="lt-label" x="333" y="68">R1</text><text class="lt-value" id="ltRValue" x="342" y="88">1kΩ</text></g>'+
'<g class="lt-part-graphic" data-part="C1"><path class="lt-symbol" d="M475 110v125m-28 0h56m-56 50h56m-28 0v25"/><text class="lt-label" x="515" y="245">C1</text><text class="lt-value" id="ltCValue" x="515" y="267">100nF</text></g>'+
'<circle class="lt-node" cx="475" cy="110" r="4"/><text class="lt-label" x="487" y="105">out</text><circle class="lt-node" cx="160" cy="110" r="4"/><text class="lt-label" x="170" y="105">in</text><path class="lt-symbol" d="M815 195v15m-18 0h36m-29 8h22m-15 8h8"/><text class="lt-label" x="770" y="170">GND</text></svg></div>'+
'<section class="lt-dock"><div class="lt-tabs"><button class="lt-tab" data-tab="wave" aria-pressed="true">Waveform</button><button class="lt-tab" data-tab="netlist">Netlist</button><button class="lt-tab" data-tab="console">SPICE Error Log</button><label class="lt-analysis" for="ltTrace">Trace <select id="ltTrace"><option value="auto">V(out)</option></select></label></div><div class="lt-output"><canvas id="ltPlot"></canvas><textarea id="ltNetlist" hidden readonly></textarea><pre id="ltConsole" hidden></pre></div></section></div>'+
'<aside class="lt-panel right"><div class="lt-panel-title">Component properties</div><div class="lt-properties"><strong id="ltSelected">Select a component</strong><label id="ltRField">Resistance (Ω)<input id="ltR" type="number" min="1" step="100" value="1000"></label><label id="ltCField">Capacitance (nF)<input id="ltC" type="number" min="0.1" step="10" value="100"></label><label>Input voltage (V)<input id="ltVin" type="number" min="0.1" step="0.5" value="1"></label><button id="ltApply">Apply component values</button></div><div class="lt-panel-title">Analysis setup</div><div class="lt-properties"><div id="ltSetupText">Transient: 0–50 ms · 10 µs step</div><span class="lt-hint">Edit R1 and C1, choose an analysis, then Run.</span></div></aside></div>'+
'<footer class="lt-status"><span id="ltEngine">Engine loads on first Run</span><span class="lt-run-status" id="ltStatus">Ready</span></footer>';
document.body.append(shell);
const model={resistanceOhms:1000,capacitanceFarads:100e-9,inputVolts:1,analysis:'tran'};
let selected='R1',activeTab='wave',lastResult=null;
const $in=id=>shell.querySelector('#'+id);
function netlist(){return window.FrontierSpiceEngine.createNetlist(model);}
function selectPart(part){
 selected=part;
 shell.querySelectorAll('.lt-part,.lt-part-graphic').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.part===part)));
 shell.querySelectorAll('.lt-part-graphic').forEach(el=>el.classList.toggle('lt-selected',el.dataset.part===part));
 $in('ltSelected').textContent=part+' · '+(part==='R1'?'Resistor':part==='C1'?'Capacitor':'Voltage source');
 $in('ltRField').hidden=part!=='R1';$in('ltCField').hidden=part!=='C1';
}
function syncModel(){
 model.resistanceOhms=Number($in('ltR').value);
 model.capacitanceFarads=Number($in('ltC').value)*1e-9;
 model.inputVolts=Number($in('ltVin').value);
 model.analysis=$in('ltAnalysis').value;
 $in('ltRValue').textContent=(model.resistanceOhms/1000).toPrecision(3)+'kΩ';
 $in('ltCValue').textContent=(model.capacitanceFarads*1e9).toPrecision(3)+'nF';
 $in('ltSourceValue').textContent=model.analysis==='ac'?'AC '+model.inputVolts+'V':'PULSE';
 $in('ltSetupText').textContent=model.analysis==='ac'?'AC sweep: 10 Hz–100 kHz · 60 points/decade':'Transient: 0–50 ms · 10 µs step';
 $in('ltNetlist').value=netlist();
}
function showTab(tab){
 activeTab=tab;
 shell.querySelectorAll('.lt-tab').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===tab)));
 $in('ltPlot').hidden=tab!=='wave';$in('ltNetlist').hidden=tab!=='netlist';$in('ltConsole').hidden=tab!=='console';
 if(tab==='wave')drawPlot();
}
function sampleValue(channel,index){
 const value=channel.values[index];
 return value&&typeof value==='object'?Math.hypot(value.real||0,value.img||0):Number(value);
}
function drawPlot(){
 const canvas=$in('ltPlot'),rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const ratio=window.devicePixelRatio||1;canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);
 const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,rect.width,rect.height);
 ctx.fillStyle='#fff';ctx.fillRect(0,0,rect.width,rect.height);
 if(!lastResult){ctx.fillStyle='#555';ctx.fillText('Run the circuit to display a waveform.',18,28);return;}
 const data=lastResult.data||[],x=data.find(d=>d.type==='time'||d.type==='frequency'),channels=data.filter(d=>d!==x&&d.type==='voltage');
 if(!x||!channels.length){ctx.fillStyle='#9a3d36';ctx.fillText('No plottable voltage vectors in this result.',18,28);return;}
 const requested=$in('ltTrace').value,channel=channels.find(d=>d.name===requested)||channels.find(d=>/out/i.test(d.name))||channels.at(-1);
 if(!channel)return;
 const xs=x.values.map(Number),ys=channel.values.map((_,i)=>sampleValue(channel,i));
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),pad={l:56,r:18,t:24,b:38},w=rect.width-pad.l-pad.r,h=rect.height-pad.t-pad.b;
 const yPad=(maxY-minY||1)*.08,lo=minY-yPad,hi=maxY+yPad;
 const xScale=value=>{
  if(x.type==='frequency'&&minX>0&&maxX>0)return pad.l+(Math.log10(value)-Math.log10(minX))/(Math.log10(maxX)-Math.log10(minX)||1)*w;
  return pad.l+(value-minX)/(maxX-minX||1)*w;
 };
 ctx.strokeStyle='#ddd';ctx.lineWidth=1;ctx.fillStyle='#555';ctx.font='11px Arial';
 for(let i=0;i<=4;i++){const y=pad.t+h*i/4,v=hi-(hi-lo)*i/4;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(pad.l+w,y);ctx.stroke();ctx.fillText(v.toPrecision(3),5,y+4);}
 ctx.strokeStyle='#2470a5';ctx.lineWidth=2;ctx.beginPath();
 for(let i=0;i<xs.length;i++){const px=xScale(xs[i]),py=pad.t+(hi-ys[i])/(hi-lo)*h;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
 ctx.stroke();ctx.fillStyle='#333';ctx.fillText(channel.name,pad.l,pad.t-7);ctx.fillText(x.type==='frequency'?'Frequency (Hz)':'Time (s)',pad.l+w/2,pad.t+h+28);
}
function showResult(result){
 lastResult=result;const channels=(result.data||[]).filter(d=>d.type==='voltage');
 const trace=$in('ltTrace');trace.replaceChildren(...channels.map(c=>new Option(c.name,c.name)));
 if(!trace.options.length)trace.add(new Option('No voltage vectors',''));
 else trace.value=channels.find(c=>/out/i.test(c.name))?.name||channels[0].name;
 $in('ltNetlist').value=netlist();$in('ltConsole').textContent='ngspice completed · '+result.numPoints+' points\n'+(result.header||'');
 showTab('wave');
}
async function run(){
 syncModel();
 $in('ltRun').disabled=true;$in('ltStatus').textContent='Running…';$in('ltEngine').textContent=window.FrontierSpiceEngine.engine;
 try{const result=await window.FrontierSpiceEngine.run(model);showResult(result);$in('ltStatus').textContent='Simulation complete';}
 catch(error){$in('ltConsole').textContent=error.message||String(error);showTab('console');$in('ltStatus').textContent='Simulation failed';}
 finally{$in('ltRun').disabled=false;}
}
function close(){
 shell.hidden=true;
 const geometry=document.getElementById('geometryShell');if(geometry)geometry.hidden=false;
 const button=document.getElementById('openLtspice');if(button)button.setAttribute('aria-pressed','false');
}
function open(){
 window.GeometryShopFloor?.close();
 const geometry=document.getElementById('geometryShell');if(geometry)geometry.hidden=true;
 shell.hidden=false;
 const button=document.getElementById('openLtspice');if(button)button.setAttribute('aria-pressed','true');
 syncModel();requestAnimationFrame(drawPlot);
}
shell.querySelectorAll('[data-part]').forEach(el=>el.addEventListener('click',()=>selectPart(el.dataset.part)));
shell.querySelectorAll('[data-tab]').forEach(el=>el.addEventListener('click',()=>showTab(el.dataset.tab)));
$in('ltR').addEventListener('input',syncModel);$in('ltC').addEventListener('input',syncModel);$in('ltVin').addEventListener('input',syncModel);
$in('ltAnalysis').addEventListener('change',syncModel);$in('ltTrace').addEventListener('change',drawPlot);
$in('ltApply').addEventListener('click',syncModel);$in('ltRun').addEventListener('click',run);
$in('ltSimulate').addEventListener('click',run);$in('ltClose').addEventListener('click',close);
$in('ltFile').addEventListener('click',close);$in('ltEdit').addEventListener('click',async()=>{await navigator.clipboard?.writeText(netlist());$in('ltStatus').textContent='SPICE netlist copied';});
$in('ltView').addEventListener('click',()=>showTab(activeTab==='netlist'?'wave':'netlist'));
$in('ltShowNet').addEventListener('click',()=>showTab(activeTab==='netlist'?'wave':'netlist'));
$in('ltTools').addEventListener('click',()=>{$in('ltStatus').textContent='Select V1, R1, or C1 to inspect its properties.';});
window.addEventListener('resize',drawPlot);
window.addEventListener('keydown',event=>{if(!shell.hidden&&event.key==='Escape')close();});
const workspace=document.querySelector('#geometryShell .workspace-switch');
if(workspace&&!document.getElementById('openLtspice')){
 const button=document.createElement('button');button.id='openLtspice';button.type='button';button.textContent='LTspice';button.setAttribute('aria-pressed','false');button.addEventListener('click',open);
 const shop=document.getElementById('openMachine');workspace.insertBefore(button,shop||null);
}
selectPart(selected);syncModel();
window.FrontierLTspice=Object.freeze({open,close});
})();