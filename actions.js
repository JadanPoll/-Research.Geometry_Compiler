/* Search familiar operation names and reveal the controls available here. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const actions=[
 {name:'Open STL or project',terms:'import load file mesh',hint:'Choose an STL or a saved project.',run:()=>$('open').click()},
 {name:'Frame model',terms:'fit zoom all home view center focus',hint:'Fit the camera to the complete mesh.',run:()=>{cad();$('fit').click()}},
 {name:'Measure dimensions',terms:'size bounding box width height depth units',hint:'Shows the whole mesh bounding box in millimetres.',run:()=>{cad();$('dimensions').click()}},
 {name:'Select face',terms:'edit mode polygon surface face selection',hint:'Tap a face in the viewport. Blender uses Tab and 3 with its default keymap.',run:()=>{cad();$('face').click()}},
 {name:'Select object',terms:'object mode whole mesh tab',hint:'Transform the whole mesh.',run:()=>{cad();$('object').click()}},
 {name:'Move',terms:'translate position grab g',hint:'G, then X/Y/Z and a distance in mm, then Enter. Or choose an axis and amount above.',op:'move'},
 {name:'Rotate',terms:'turn spin angle r',hint:'R, then X/Y/Z and degrees, then Enter. Or use the controls above.',op:'rotate'},
 {name:'Scale',terms:'resize enlarge shrink size s',hint:'S, then X/Y/Z and a factor, then Enter. The factor applies to the chosen axis.',op:'scale'},
 {name:'Extrude face',terms:'push pull extend extrusion e',hint:'Select a face, then enter a positive distance. STL triangles are individual faces.',op:'extrude'},
 {name:'Add box',terms:'primitive cube solid',hint:'Adds a box to the mesh. Undo is available.',run:()=>{cad();$('box').click()}},
 {name:'Export STL',terms:'save print download 3d printer',hint:'Downloads the current mesh as an STL.',run:()=>{cad();$('outSTL').click()}},
 {name:'Undo',terms:'revert back ctrl z',hint:'Undo the last edit.',run:()=>$('undo').click()},
 {name:'Redo',terms:'repeat forward ctrl shift z',hint:'Redo the last undone edit.',run:()=>$('redo').click()},
 {name:'Place PCB parts',terms:'board circuit component move footprint',hint:'Drag a part by a pad to move it.',run:()=>{$('pcbTab').click();$('place').click()}},
 {name:'Route PCB',terms:'wire trace connect net copper',hint:'Tap two pads on the same net to add a straight trace.',run:()=>{$('pcbTab').click();$('route').click()}},
 {name:'Check PCB',terms:'drc clearance connectivity unrouted',hint:'Checks the supported clearances and disconnected nets.',run:()=>{$('pcbTab').click();$('check').click()}},
 {name:'View KiCad',terms:'open schematic board kicad pcb',hint:'Open KiCad viewer below the workspace.',run:()=>{$('kicadPanel').open=true;$('kicadPanel').scrollIntoView({block:'center'})}}
];
function cad(){$('cadTab').click()}
function close(){ $('actionPanel').hidden=true;$('findAction').setAttribute('aria-expanded','false');$('findAction').focus() }
function choose(a){
 $('actionPanel').hidden=true;$('findAction').setAttribute('aria-expanded','false');
 if(a.op){cad();$('operation').value=a.op;if(a.op==='extrude')$('face').click();else $('axis').value=a.op==='rotate'?'z':'x';$('amount').value=a.op==='scale'?'1':'5'}
 else a.run();
 $('actionHint').hidden=false;$('actionHintText').textContent=a.hint;
}
function matches(){let q=$('actionQuery').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return actions.filter(a=>q.every(w=>(a.name+' '+(a.terms||'')).toLowerCase().includes(w)))}
function render(){let out=$('actionResults');out.replaceChildren();let list=matches();
 if(!list.length){out.textContent='No matching action. Try a different term.';return}
 for(let a of list){let b=document.createElement('button');b.type='button';b.textContent=a.name;b.style.textAlign='left';b.onclick=()=>choose(a);out.appendChild(b)}
}
$('dismissHint').onclick=()=>$('actionHint').hidden=true;
$('findAction').onclick=()=>{if(!$('actionPanel').hidden){close();return}$('actionPanel').hidden=false;$('findAction').setAttribute('aria-expanded','true');render();$('actionQuery').focus()};
$('closeActions').onclick=close;$('actionQuery').oninput=render;
$('actionQuery').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();let a=matches()[0];if(a)choose(a)}};
})();
