(function(){
'use strict';
if(window.GeometryShopFloor)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((value,index)=>value-b[index]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const norm=value=>{const length=Math.hypot(...value);return length?value.map(component=>component/length):null;}
const mesh={vertices:[],faces:[],faceColors:[]},faceStation=[];
const MM_TO_SCENE=1.42/220,SAW_STOCK=[100,50,20],SAW_KERF_MM=1,SAW_TARGET_MM=35;
const C={
 floor:[.16,.19,.21],wall:[.10,.13,.15],line:[.055,.07,.08],wood:[.56,.32,.17],
 woodLight:[.69,.44,.25],steel:[.43,.50,.56],dark:[.055,.075,.09],
 blue:[.13,.31,.43],blueLight:[.24,.46,.57],orange:[.92,.30,.08],
 green:[.10,.38,.29],red:[.74,.10,.08],glass:[.12,.31,.36],white:[.78,.84,.90]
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
function addFace(indices,color,shade,station){
 mesh.faces.push(indices);mesh.faceColors.push(faceColor(color,shade));faceStation.push(station||null);
}
function addChamferBox(x,y,z,w,d,h,bevel,color,station){
 const base=mesh.vertices.length,b=Math.max(0,Math.min(bevel,w/2,d/2,h/2)),corners=[[0,0],[1,0],[1,1],[0,1]];
 for(const [height,inset] of [[0,b],[b,0],[h-b,0],[h,b]])for(const [ix,iy] of corners)
  mesh.vertices.push([x+(ix?w-inset:inset),y+(iy?d-inset:inset),z+height]);
 for(let band=0;band<3;band++)for(let i=0;i<4;i++){
  const n=(i+1)%4,a=base+band*4+i,b0=base+band*4+n,c=base+(band+1)*4+n,d0=base+(band+1)*4+i;
  addFace([a,b0,c,d0],color,[.72,.96,.96][band],station);
 }
 addFace([base+3,base+2,base+1,base],color,.68,station);addFace([base+12,base+13,base+14,base+15],color,1,station);
}
function cylinderAlong(a,b,r,sides,color,station){
 const dir=norm(sub(b,a));if(!dir)return;
 const ref=Math.abs(dir[2])<.85?[0,0,1]:[0,1,0],u=norm(cross(ref,dir)),v=cross(dir,u),start=mesh.vertices.length;
 for(const p of [a,b])for(let i=0;i<sides;i++){
  const angle=2*Math.PI*i/sides,co=Math.cos(angle)*r,si=Math.sin(angle)*r;
  mesh.vertices.push([p[0]+u[0]*co+v[0]*si,p[1]+u[1]*co+v[1]*si,p[2]+u[2]*co+v[2]*si]);
 }
 for(let i=0;i<sides;i++){const j=(i+1)%sides;addFace([start+i,start+j,start+sides+j,start+sides+i],color,i%2?.94:1,station);}
 addFace(Array.from({length:sides},(_,i)=>start+sides-1-i),color,.78,station);
 addFace(Array.from({length:sides},(_,i)=>start+sides+i),color,.86,station);
}
function addCylinder(cx,cy,cz,r,len,axis,sides,color,station){
 const start=[cx,cy,cz],end=[cx+(axis==='x'?len:0),cy+(axis==='y'?len:0),cz+(axis==='z'?len:0)];
 cylinderAlong(start,end,r,sides,color,station);
}
function addTubePath(points,radius,sides,color,station){
 for(let i=0;i<points.length-1;i++)cylinderAlong(points[i],points[i+1],radius,sides,color,station);
}
function addRingZ(cx,cy,cz,rInner,rOuter,h,sides,color,station){
 const base=mesh.vertices.length;
 for(const [radius,z] of [[rOuter,cz],[rInner,cz],[rOuter,cz+h],[rInner,cz+h]])
  for(let i=0;i<sides;i++){const a=2*Math.PI*i/sides;mesh.vertices.push([cx+Math.cos(a)*radius,cy+Math.sin(a)*radius,z]);}
 for(let i=0;i<sides;i++){const j=(i+1)%sides;
  addFace([base+i,base+j,base+2*sides+j,base+2*sides+i],color,.96,station);
  addFace([base+sides+j,base+sides+i,base+3*sides+i,base+3*sides+j],color,.78,station);
  addFace([base+2*sides+i,base+2*sides+j,base+3*sides+j,base+3*sides+i],color,1,station);
  addFace([base+j,base+i,base+sides+i,base+sides+j],color,.72,station);
 }
}
function addShadowQuad(x,y,w,d,z,alphaDarkness){
 const darkness=clamp(alphaDarkness,0,1),shade=1-darkness;
 addBox(x,y,z,w,d,.004,[.018+shade*.055,.024+shade*.06,.03+shade*.07],null);
}
addBox(-6,-4.6,-.22,12,10,.22,C.floor,null);
addBox(-6,-4.6,0,12,.18,3.7,C.wall,null);
addBox(-6,-4.6,0,.18,10,3.7,C.wall,null);
addBox(5.82,-4.6,0,.18,10,3.7,C.wall,null);
// Wall caps, rubber kick plates and a high-contrast service stripe.
addChamferBox(-5.82,-4.47,3.42,11.64,.22,.18,.05,C.steel,null);
addChamferBox(-5.82,-4.43,.02,11.64,.12,.14,.025,C.dark,null);
addChamferBox(-5.82,-4.45,.88,11.64,.075,.075,.02,C.blue,null);
addChamferBox(-5.84,-4.38,.02,.12,9.78,.14,.02,C.dark,null);
addChamferBox(5.82,-4.38,.02,.12,9.78,.14,.02,C.dark,null);
addChamferBox(-5.82,-4.38,.88,.075,9.78,.075,.02,C.blue,null);
addChamferBox(5.82,-4.38,.88,.075,9.78,.075,.02,C.blue,null);
// Expansion joints and understated painted work-zone borders.
for(const x of [-3,0,3])addBox(x,-4.36,.003,.018,9.55,.006,C.line,null);
for(const y of [-2.8,0,2.9])addBox(-5.72,y,.003,11.44,.018,.006,C.line,null);
for(const [x,y,w,d] of [[-5.35,-2.8,2.25,1.95],[2.0,-2.75,2.55,2.05],[2.0,1.35,2.75,2.2],[-1.85,1.0,3.85,1.75]]){
 addBox(x,y,.006,w,.025,.008,C.orange,null);addBox(x,y+d-.025,.006,w,.025,.008,C.orange,null);
 addBox(x,y,.006,.025,d,.008,C.orange,null);addBox(x+w-.025,y,.006,.025,d,.008,C.orange,null);
 addShadowQuad(x+.05,y+.05,w-.10,d-.10,.004,.55);
}
// Pegboard, recognizable hand tools, conduit and suspended shop lighting.
addChamferBox(-1.85,-4.28,1.38,3.70,.10,1.26,.035,C.dark,null);
addBox(-1.78,-4.17,1.46,3.56,.035,1.10,C.steel,null);
for(let row=0;row<5;row++)for(let col=0;col<13;col++)
 addCylinder(-1.62+col*.275,-4.125,1.57+row*.20,.018,.012,'y',8,C.dark,null);
addTubePath([[-1.40,-4.10,1.72],[-1.22,-4.10,1.72],[-1.12,-4.10,1.83],[-1.22,-4.10,1.94],[-1.40,-4.10,1.94]],.025,6,C.orange,null);
addTubePath([[-.35,-4.10,1.64],[-.35,-4.10,2.08],[.04,-4.10,2.08]],.026,6,C.dark,null);
addTubePath([[.46,-4.10,1.64],[.46,-4.10,1.98],[.67,-4.10,1.98],[.67,-4.10,1.64]],.028,6,C.blue,null);
addChamferBox(1.28,-4.16,1.50,.18,.12,.30,.025,C.dark,null);
addChamferBox(1.31,-4.09,1.58,.12,.02,.12,.015,C.orange,null);
addTubePath([[2.05,-4.40,.18],[2.05,-4.40,3.24],[3.25,-4.40,3.24]],.035,8,C.steel,null);
for(const x of [-3.9,-.2,3.4]){
 addChamferBox(x,-1.0,3.30,1.42,.18,.10,.04,C.dark,null);
 addChamferBox(x+.08,-.94,3.24,1.26,.06,.045,.02,C.white,null);
}
for(const [x,y] of [[-4.9,-2.6],[2.25,-2.5],[4.48,2.75]])addShadowQuad(x,y,1.0,.65,.004,.68);
// Bandsaw station
addChamferBox(-5.15,-2.6,0,2.1,1.55,.45,.08,C.dark,'bandsaw');
addChamferBox(-4.8,-2.35,.45,1.4,1.1,2.2,.10,C.blue,'bandsaw');
addBox(-4.55,-2.35,.8,.9,1.1,.18,C.steel,'bandsaw');
addBox(-4.55,-2.35,2.42,.9,1.1,.18,C.steel,'bandsaw');
addDiskY(-4.1,-2.35,1.32,.48,.12,C.dark,'bandsaw');
addDiskY(-4.1,-2.2,1.32,.28,.1,C.steel,'bandsaw');
addBox(-5.3,-2.55,1.22,1.95,1.35,.12,C.steel,'bandsaw');
addBox(-4.21,-2.38,1.34,.045,.16,1.08,C.orange,'bandsaw');
addBox(-4.96,-2.53,2.65,.88,.36,.18,C.dark,'bandsaw');
addBox(-3.98,-1.99,1.84,.38,.06,.42,C.dark,'bandsaw');
addDiskY(-3.78,-2.0,2.05,.12,.08,C.red,'bandsaw');
addBox(-3.9,-2.29,1.02,.13,.35,.5,C.dark,'bandsaw');
addBox(-3.77,-2.25,1.08,.025,.27,.38,C.glass,'bandsaw');
// Assembly bench station
addChamferBox(-1.7,1.15,.96,3.5,1.35,.2,.07,C.wood,'bench');
for(const [x,y] of [[-1.5,1.3],[1.45,1.3],[-1.5,2.25],[1.45,2.25]])addBox(x,y,0,.18,.18,.96,C.dark,'bench');
addBox(-1.2,1.35,1.17,.75,.12,.2,C.woodLight,'bench');
addBox(-.1,1.46,1.17,.85,.08,.22,C.woodLight,'bench');
addBox(.95,1.45,1.17,.45,.3,.08,C.steel,'bench');
addBox(-1.48,2.02,1.18,.12,.16,.2,C.blue,'bench');
addBox(-1.36,2.04,1.27,.58,.1,.09,C.white,'bench');
// Voron style printer station
addChamferBox(2.22,-2.55,0,2.05,1.7,.48,.08,C.dark,'printer');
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
addChamferBox(2.12,1.38,0,2.45,1.85,.42,.08,C.dark,'laser');
addChamferBox(2.22,1.48,.43,2.25,1.65,1.25,.07,C.blue,'laser');
addBox(2.35,1.55,1.69,1.98,1.5,.1,C.glass,'laser');
addBox(2.42,1.57,.55,1.85,.12,.85,C.dark,'laser');
addBox(3.4,1.35,.55,.1,.1,.7,C.red,'laser');
addBox(4.3,1.78,.67,.14,.34,.48,C.dark,'laser');
addBox(4.45,1.82,.76,.04,.25,.3,C.green,'laser');
// Detailed machine geometry · lightweight native meshes shared with the room renderer.
// Bandsaw: wheel housings, hubs, blade guide, table tracks and a stock stop.
addDiskY(-4.1,-2.51,2.12,.39,.09,C.dark,'bandsaw');
addDiskY(-4.1,-2.61,2.12,.25,.07,C.steel,'bandsaw');
addDiskY(-4.1,-2.70,2.12,.10,.05,C.orange,'bandsaw');
addDiskY(-4.1,-2.51,.88,.39,.09,C.dark,'bandsaw');
addDiskY(-4.1,-2.61,.88,.25,.07,C.steel,'bandsaw');
addDiskY(-4.1,-2.70,.88,.10,.05,C.orange,'bandsaw');
addBox(-4.34,-2.47,1.22,.26,.12,.16,C.dark,'bandsaw');
addBox(-5.16,-2.52,1.33,1.72,.045,.025,C.dark,'bandsaw');
addBox(-5.16,-1.30,1.33,1.72,.045,.025,C.dark,'bandsaw');
addBox(-4.96,-2.45,1.33,.08,1.08,.17,C.steel,'bandsaw');
addBox(-4.92,-2.41,1.36,.22,.12,.06,C.orange,'bandsaw');
addBox(-4.70,-2.43,1.27,.08,.20,.12,C.blueLight,'bandsaw');
// Printer: aluminum extrusion rails, clear front doors, bed texture, gantry, toolhead, spool.
for(const z of [.56,2.78]){
 addBox(2.32,-2.48,z,1.85,.10,.10,C.dark,'printer');
 addBox(2.32,-.98,z,1.85,.10,.10,C.dark,'printer');
 addBox(2.32,-2.38,z, .08,1.40,.10,C.steel,'printer');
 addBox(4.09,-2.38,z, .08,1.40,.10,C.steel,'printer');
}
addBox(2.47,-2.46,.68,.72,.025,2.02,C.glass,'printer');
addBox(3.23,-2.46,.68,.72,.025,2.02,C.glass,'printer');
addBox(3.19,-2.49,.68,.055,.045,2.02,C.dark,'printer');
addBox(2.55,-2.50,1.72,1.42,.11,.10,C.steel,'printer');
addBox(2.68,-2.38,1.68,1.18,.08,.07,C.blueLight,'printer');
addBox(2.63,-2.22,.88,1.22,.035,.025,C.white,'printer');
for(let i=1;i<8;i++)addBox(2.63+i*.15,-2.22,.88,.012,1.12,.012,C.steel,'printer');
for(let i=1;i<7;i++)addBox(2.64,-2.22+i*.15,.88,1.20,.012,.012,C.steel,'printer');
addBox(2.70,-1.02,1.93,1.18,.07,.07,C.dark,'printer');
addBox(3.55,-1.00,1.82,.18,.16,.31,C.orange,'printer');
addBox(3.59,-1.02,1.59,.10,.10,.22,C.steel,'printer');
addBox(3.61,-1.04,1.52,.055,.055,.08,C.orange,'printer');
addBox(2.29,-1.12,2.35,.20,.20,.24,C.dark,'printer');
addBox(4.06,-1.12,2.35,.20,.20,.24,C.dark,'printer');
addBox(3.05,-.78,2.12,.70,.10,.10,C.dark,'printer');
addDiskY(3.40,-.62,2.38,.39,.11,C.dark,'printer');
addDiskY(3.40,-.49,2.38,.28,.08,C.orange,'printer');
addDiskY(3.40,-.39,2.38,.13,.06,C.dark,'printer');
addBox(3.34,-.82,2.38,.12,.22,.12,C.steel,'printer');
// Laser: enclosure framing, layered honeycomb bed, gantry, head and extraction fan.
addBox(2.20,1.46,.45,.10,1.66,1.23,C.dark,'laser');
addBox(4.42,1.46,.45,.10,1.66,1.23,C.dark,'laser');
addBox(2.20,1.46,1.62,2.32,.10,.12,C.dark,'laser');
addBox(2.34,1.58,.58,1.90,1.42,.035,C.steel,'laser');
for(let i=0;i<12;i++)addBox(2.40+i*.15,1.60,.62,.018,1.36,.018,C.dark,'laser');
for(let i=0;i<9;i++)addBox(2.40,1.66+i*.15,.62,1.77,.018,.018,C.dark,'laser');
addBox(2.35,1.62,1.42,1.92,.08,.08,C.blueLight,'laser');
addBox(3.15,1.65,1.34,.22,.18,.24,C.dark,'laser');
addBox(3.22,1.68,1.28,.08,.08,.08,C.orange,'laser');
addBox(3.05,1.57,1.58,.18,.07,.10,C.steel,'laser');
addBox(4.28,2.68,1.12,.20,.12,.22,C.dark,'laser');
addDiskY(4.39,2.55,1.24,.18,.09,C.steel,'laser');
addDiskY(4.39,2.44,1.24,.10,.06,C.dark,'laser');
// Bench: vise, measuring caliper, PCB work mat and a small tool tray.
addBox(-1.61,1.55,1.18,.58,.16,.12,C.dark,'bench');
addBox(-1.51,1.48,1.30,.07,.30,.12,C.steel,'bench');
addBox(-1.45,1.48,1.40,.10,.30,.035,C.orange,'bench');
addBox(-.65,1.40,1.19,.64,.36,.025,C.green,'bench');
addBox(-.59,1.46,1.22,.52,.24,.025,C.dark,'bench');
addBox(-.53,1.52,1.25,.12,.12,.025,C.blueLight,'bench');
for(const x of [-.75,-.58,-.41])addBox(x,1.67,1.25,.05,.025,.02,C.orange,'bench');
addBox(.82,1.50,1.19,.47,.25,.04,C.dark,'bench');
addBox(.85,1.53,1.23,.41,.19,.02,C.steel,'bench');
addBox(1.04,1.42,1.25,.035,.48,.025,C.orange,'bench');
addBox(1.20,1.48,1.23,.08,.09,.18,C.blue,'bench');
// Round machine details add scale cues without adding external assets.
for(const z of [2.12,.88])for(let i=0;i<4;i++){
 const a=i*Math.PI/2,cx=-4.1,cz=z,rad=.29,y=-2.76;
 addTubePath([[cx,y,cz],[cx+Math.cos(a)*rad,y,cz+Math.sin(a)*rad]],.022,6,C.steel,'bandsaw');
}
for(const x of [2.48,4.16])addCylinder(x,-1.18,.58,.035,2.05,'z',10,C.steel,'printer');
addTubePath([[4.39,-.75,2.32],[4.35,-.80,2.67],[3.86,-1.16,2.72],[3.60,-1.22,2.34]],.024,7,C.white,'printer');
addDiskY(4.38,-.78,2.32,.34,.10,C.dark,'printer');
addDiskY(4.38,-.66,2.32,.25,.07,C.orange,'printer');
addCylinder(4.38,-.59,2.32,.06,.10,'y',10,C.steel,'printer');
addTubePath([[2.55,1.54,.75],[2.78,1.73,1.60]],.025,6,C.steel,'laser');
addTubePath([[4.15,1.54,.75],[3.92,1.73,1.60]],.025,6,C.steel,'laser');
addCylinder(3.06,1.50,1.72,.032,.62,'x',10,C.steel,'laser');
addCylinder(-1.35,1.48,1.39,.035,.34,'x',10,C.steel,'bench');
addTubePath([[-1.18,1.65,1.39],[-1.18,1.31,1.39]],.025,8,C.steel,'bench');
// Recessed waypoint rings keep the floor navigable without four bright square tiles.
for(const [x,y] of [[-4.1,.1],[0,0],[3.3,.2],[3.3,3.75]]){
 addRingZ(x,y,.008,.24,.31,.022,18,C.orange,null);
 addCylinder(x,y,.008,.045,.018,'z',10,C.white,null);
}
const stations={
 bandsaw:{name:'Bandsaw',subtitle:'WOODSHOP · CUTTING STATION',target:[-4.15,-1.75,1.1],distance:7.4},
 bench:{name:'Assembly bench',subtitle:'WOODSHOP · MEASURING & FIT',target:[0,1.8,1.1],distance:6.5},
 printer:{name:'Voron-style printer',subtitle:'KLIPPER · MAINSAIL PRACTICE CONSOLE',target:[3.25,-1.7,1.35],distance:7.2},
 laser:{name:'Enclosed laser cutter',subtitle:'GRBL · ENCLOSED WORKCELL',target:[3.32,2.15,1.1],distance:7.4}
};
const state={
 bandsaw:{fence:SAW_TARGET_MM+SAW_KERF_MM,clamp:false,extraction:false,power:false,estop:false,cutWidth:null,offcutWidth:null},
 printer:{preheat:false,homed:false,queued:false,layerHeight:.2,preview:null},
 laser:{lid:false,extraction:false,focus:0,framed:false,frameProgress:-1},
 bench:{clamped:false,measurement:20,axis:'x',workpiece:null}
};
const shell=document.createElement('section');shell.id='shopFloorExperience';shell.className='shop-floor-experience';shell.hidden=true;
const shopSceneHTML='<header class="shop-floor-top"><div><strong>SHOP FLOOR</strong><span id="shopLocation">Workshop overview</span></div><span class="shop-sim-tag">PRACTICE SCENE · NO MACHINE CONNECTED</span><button type="button" data-open-diagnostics>Diagnostics</button><button type="button" id="shopExit">Return to CAD</button></header><div class="shop-floor-grid"><div class="shop-scene"><canvas id="shopScene" aria-label="Interactive 3D workshop"></canvas><div class="shop-world-panels" id="shopWorldPanels" aria-hidden="true"></div><div class="shop-scene-tip">Tap a machine to approach · tap the floor to move · drag to look around</div></div><aside class="shop-controls"><div id="shopStationPanel"></div></aside></div>';
shell.innerHTML=shopSceneHTML;
document.body.append(shell);
const $=id=>document.getElementById(id),panel=$('shopStationPanel'),screenLayer=$('shopWorldPanels');
const worldScreens={
 bandsaw:{size:[160,220],normal:[1,0,0],corners:[[-3.745,-2.25,1.46],[-3.745,-1.98,1.46],[-3.745,-1.98,1.08],[-3.745,-2.25,1.08]]},
 printer:{size:[160,224],normal:[1,0,0],corners:[[4.285,-2.32,1.44],[4.285,-2.02,1.44],[4.285,-2.02,1.02],[4.285,-2.32,1.02]]},
 laser:{size:[180,216],normal:[1,0,0],corners:[[4.49,1.82,1.06],[4.49,2.07,1.06],[4.49,2.07,.76],[4.49,1.82,.76]]}
};
for(const [id,spec] of Object.entries(worldScreens)){
 const face=document.createElement('div');face.className='shop-world-screen';face.hidden=true;face.dataset.station=id;
 face.style.width=spec.size[0]+'px';face.style.height=spec.size[1]+'px';
 face.innerHTML='<div class="shop-world-screen-head"><span class="shop-world-screen-led"></span><strong></strong><small></small></div><div class="shop-world-screen-lines"></div><div class="shop-world-screen-foot"></div>';
 screenLayer.append(face);spec.element=face;
}
let sceneView=null,active=null,moveFrame=0,moveToken=0,laserFrameRAF=0,laserFrameToken=0;
function stopLaserFrame(){
 laserFrameToken++;
 if(laserFrameRAF)cancelAnimationFrame(laserFrameRAF);
 laserFrameRAF=0;
}
function startLaserFrame(onProgress,onComplete){
 stopLaserFrame();
 const token=laserFrameToken,start=performance.now();let last=-1;
 const step=now=>{
  if(token!==laserFrameToken)return;
  const progress=clamp((now-start)/2200,0,1);
  if(progress===1||progress-last>=.04){last=progress;onProgress(progress);}
  if(progress<1)laserFrameRAF=requestAnimationFrame(step);
  else{laserFrameRAF=0;onComplete();}
 };
 laserFrameRAF=requestAnimationFrame(step);
}
function uiButton(text,fn,cls){
 const b=document.createElement('button');b.type='button';b.className=cls||'';b.textContent=text;b.addEventListener('click',fn);return b;
}
function approach(id){
 if(id!=='laser'&&laserFrameRAF){stopLaserFrame();state.laser.frameProgress=-1;state.laser.framed=false;}
 active=id;const station=stations[id];if(!station)return;
 $('shopLocation').textContent=station.name;
 renderStation();if(!sceneView)return;
 const token=++moveToken;if(moveFrame)cancelAnimationFrame(moveFrame);
 const from=[...sceneView.target],fromDistance=sceneView.distance,to=station.target.slice(),toDistance=station.distance,start=performance.now();
 const step=now=>{
  if(token!==moveToken)return;
  const t=clamp((now-start)/520,0,1),e=t*t*(3-2*t);
  sceneView.target=from.map((v,i)=>v+(to[i]-v)*e);
  sceneView.distance=fromDistance+(toDistance-fromDistance)*e;sceneView.drawSoon();scheduleWorldDisplayPosition();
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
  sceneView.distance=18+(fromDistance-18)*(1-e);sceneView.drawSoon();scheduleWorldDisplayPosition();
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
 return {element:b,set:next=>{value=!!next;paint();}};
}
function card(title,content){const c=document.createElement('section');c.className='shop-machine-card';const h=document.createElement('h3');h.textContent=title;c.append(h,content);return c;}
function setPanelStatus(text,good=false){
 const node=panel.querySelector('.shop-panel-status');if(node){node.textContent=text;node.classList.toggle('ready',good);}
}

function activeCadMesh(){
 const snapshot=window.GeometryWorkspace?.snapshot();
 const candidate=snapshot?.mode==='cad'?snapshot.mesh:null;
 return candidate?.vertices?.length&&candidate?.faces?.length?candidate:null;
}
function meshDimensions(source){
 if(!source?.vertices?.length)return null;
 const bounds=source.vertices.reduce((b,p)=>({
  min:b.min.map((v,i)=>Math.min(v,p[i])),max:b.max.map((v,i)=>Math.max(v,p[i]))
 }),{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
 if(!bounds.min.every(Number.isFinite)||!bounds.max.every(Number.isFinite))return null;
 return {min:bounds.min,max:bounds.max,size:bounds.max.map((v,i)=>v-bounds.min[i])};
}
function axisDimension(dimensions,axis){return dimensions?dimensions.size[['x','y','z'].indexOf(axis)]:46;}
function benchWorkpiece(){
 const stock=state.bench.workpiece;
 if(stock)return {name:stock.kind,dimensions:{size:stock.size}};
 const dimensions=meshDimensions(activeCadMesh());
 return dimensions?{name:'active CAD part',dimensions}:{name:'46 mm practice blank',dimensions:{size:[46,50,20]}};
}
function appendPartMesh(out,source,dimensions,origin,scale){
 const center=[0,1].map(i=>(dimensions.min[i]+dimensions.max[i])/2),offset=out.vertices.length;
 for(const p of source.vertices)out.vertices.push([
  origin[0]+(p[0]-center[0])*scale,
  origin[1]+(p[1]-center[1])*scale,
  origin[2]+(p[2]-dimensions.min[2])*scale
 ]);
 for(let i=0;i<source.faces.length;i++){
  out.faces.push(source.faces[i].map(index=>offset+index));
  const color=source.faceColors?.[i];
  out.faceColors.push(Array.isArray(color)&&color.length>=3?color:C.orange);
 }
}
function sliceMeshLayer(mesh,z){
 const segments=[],epsilon=1e-7;
 for(const face of mesh.faces){
  const hits=[];
  for(let i=0;i<face.length;i++){
   const a=mesh.vertices[face[i]],b=mesh.vertices[face[(i+1)%face.length]];
   if((a[2]<=z)===(b[2]<=z))continue;
   const t=(z-a[2])/(b[2]-a[2]),point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   if(!hits.some(p=>Math.hypot(p[0]-point[0],p[1]-point[1])<epsilon))hits.push(point);
  }
  for(let i=0;i+1<hits.length;i+=2)segments.push([hits[i],hits[i+1]]);
 }
 return segments;
}
function createPrinterLayer(mesh,layerHeight,index){
 const dimensions=meshDimensions(mesh);if(!dimensions||dimensions.size[2]<=0)return null;
 const count=Math.max(1,Math.ceil(dimensions.size[2]/layerHeight)),layer=clamp(index|0,0,count-1);
 const z=dimensions.min[2]+Math.min(dimensions.size[2],(layer+.5)*layerHeight);
 return {layer,count,layerHeight,z,segments:sliceMeshLayer(mesh,z)};
}
function appendPrinterLayer(out,preview,dimensions){
 if(!preview?.segments?.length)return;
 const center=[(dimensions.min[0]+dimensions.max[0])/2,(dimensions.min[1]+dimensions.max[1])/2];
 const z=.86+(preview.z-dimensions.min[2])*MM_TO_SCENE,half=.006,offset=out.vertices.length;
 for(const [a,b] of preview.segments){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);if(length<1e-6)continue;
  const nx=-dy/length*half,ny=dx/length*half,start=out.vertices.length;
  out.vertices.push(
   [3.23+(a[0]-center[0])*MM_TO_SCENE+nx,-1.67+(a[1]-center[1])*MM_TO_SCENE+ny,z],
   [3.23+(a[0]-center[0])*MM_TO_SCENE-nx,-1.67+(a[1]-center[1])*MM_TO_SCENE-ny,z],
   [3.23+(b[0]-center[0])*MM_TO_SCENE-nx,-1.67+(b[1]-center[1])*MM_TO_SCENE-ny,z],
   [3.23+(b[0]-center[0])*MM_TO_SCENE+nx,-1.67+(b[1]-center[1])*MM_TO_SCENE+ny,z]
  );
  out.faces.push([start,start+1,start+2,start+3]);out.faceColors.push(C.orange);
 }
}
function convexHull(points){
 const sorted=[...new Map(points.map(p=>[p[0].toFixed(4)+','+p[1].toFixed(4),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(sorted.length<3)return sorted;
 const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const lower=[],upper=[];
 for(const p of sorted){while(lower.length>1&&turn(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of sorted.slice().reverse()){while(upper.length>1&&turn(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 lower.pop();upper.pop();return lower.concat(upper);
}
function laserFootprint(source,dimensions){
 if(!source||!dimensions)return null;
 const hull=convexHull(source.vertices.map(p=>[p[0],p[1]]));if(hull.length<3)return null;
 const center=[(dimensions.min[0]+dimensions.max[0])/2,(dimensions.min[1]+dimensions.max[1])/2],scale=1.42/220;
 return hull.map(p=>[3.32+(p[0]-center[0])*scale,2.28+(p[1]-center[1])*scale,.655]);
}
function appendLaserFootprint(out,points){
 if(!points||points.length<3)return;
 const offset=out.vertices.length;out.vertices.push(...points);
 for(let i=1;i<points.length-1;i++){out.faces.push([offset,offset+i,offset+i+1]);out.faceColors.push(C.green);}
}
function laserHeadPosition(points,progress){
 if(!points?.length)return [3.32,2.28];
 const lengths=points.map((p,i)=>{
  const q=points[(i+1)%points.length];return Math.hypot(q[0]-p[0],q[1]-p[1]);
 });
 const perimeter=lengths.reduce((sum,n)=>sum+n,0);if(perimeter<=1e-6)return [points[0][0],points[0][1]];
 let distance=(Math.max(0,progress)%1)*perimeter;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],length=lengths[i];
  if(distance<=length||i===points.length-1){
   const t=length?Math.min(1,distance/length):0;
   return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  }
  distance-=length;
 }
 return [points[0][0],points[0][1]];
}

function appendMachineMotion(target,laserPath){
 const out=target;
 const box=(x,y,z,w,d,h,color)=>{
  const n=out.vertices.length,faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],shades=[.68,1,.82,.9,.76,.85];
  out.vertices.push([x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]);
  for(let i=0;i<faces.length;i++){out.faces.push(faces[i].map(k=>n+k));out.faceColors.push(faceColor(color,shades[i]));}
 };
 // Fence position is the same setting shown on the station dial: the workpiece sees it move.
 const fenceX=-4.21-state.bandsaw.fence*MM_TO_SCENE;
 box(fenceX,-2.46,1.34,.12,1.08,.20,C.steel);
 box(fenceX+.025,-2.43,1.55,.07,.13,.07,C.orange);
 const saw=state.bandsaw,stockX=-4.21-SAW_STOCK[0]*MM_TO_SCENE,stockY=-2.30,stockZ=1.36;
 const stockDepth=SAW_STOCK[1]*MM_TO_SCENE,stockHeight=SAW_STOCK[2]*MM_TO_SCENE;
 if(saw.cutWidth===null)box(stockX,stockY,stockZ,SAW_STOCK[0]*MM_TO_SCENE,stockDepth,stockHeight,C.woodLight);
 else{
  const kerf=SAW_KERF_MM*MM_TO_SCENE,pieceWidth=saw.cutWidth*MM_TO_SCENE,offcutWidth=saw.offcutWidth*MM_TO_SCENE;
  if(pieceWidth>kerf)box(-4.21-pieceWidth,stockY,stockZ,pieceWidth-kerf,stockDepth,stockHeight,C.woodLight);
  if(offcutWidth>kerf)box(stockX,stockY,stockZ,offcutWidth-kerf,stockDepth,stockHeight,C.wood);
 }
 const benchStock=state.bench.workpiece;
 if(benchStock||!activeCadMesh()){
  const size=benchStock?.size||[46,50,20];
  box(.10,1.80,1.22,size[0]*MM_TO_SCENE,size[1]*MM_TO_SCENE,size[2]*MM_TO_SCENE,benchStock?C.woodLight:C.wood);
 }
 // The print head travels to a visible home position when the axes are homed.
 const headX=state.printer.homed?2.93:3.55;
 box(headX,-2.30,1.73,.25,.18,.25,C.orange);
 box(headX+.08,-2.33,1.63,.09,.12,.12,C.steel);
 box(headX+.105,-2.34,1.58,.04,.06,.06,C.orange);
 // The frame head follows the same projected contour that is drawn on the bed.
 const progress=state.laser.frameProgress,laserPoint=laserHeadPosition(laserPath,progress);
 const laserX=laserPoint[0],laserY=laserPoint[1];
 box(laserX-.075,laserY-.07,1.30,.15,.14,.12,C.red);
 box(laserX-.025,laserY-.02,1.24,.05,.04,.07,C.orange);
}
function sceneWithCadPreview(){
 const combined={vertices:mesh.vertices.slice(),faces:mesh.faces.slice(),faceColors:mesh.faceColors.slice()};
 const source=activeCadMesh(),dimensions=meshDimensions(source),laserPath=laserFootprint(source,dimensions);
 appendMachineMotion(combined,laserPath);
 if(!source||!dimensions)return combined;
 const mmToScene=MM_TO_SCENE;
 // One CAD artifact follows the user through three stations: print, laser layout and bench inspection.
 if(state.printer.preview)appendPrinterLayer(combined,state.printer.preview,dimensions);
 else appendPartMesh(combined,source,dimensions,[3.23,-1.67,.86],mmToScene);
 appendLaserFootprint(combined,laserPath);
 if(!state.bench.workpiece)appendPartMesh(combined,source,dimensions,[.10,1.80,1.22],mmToScene);
 return combined;
}
function makeWorldDisplay(id,title,lines,footer,ready=false){
 const spec=worldScreens[id];if(!spec)return;
 const element=spec.element;const heading=element.querySelector('.shop-world-screen-head strong');
 const label=element.querySelector('.shop-world-screen-head small'),rows=element.querySelector('.shop-world-screen-lines');
 heading.textContent=title;label.textContent=active===id?'LIVE':'IDLE';
 element.querySelector('.shop-world-screen-led').classList.toggle('ready',ready);
 rows.replaceChildren();
 for(const [key,value] of lines){
  const row=document.createElement('div');row.className='shop-world-screen-row';
  const name=document.createElement('span');name.textContent=key;
  const reading=document.createElement('b');reading.textContent=String(value);
  row.append(name,reading);rows.append(row);
 }
 element.querySelector('.shop-world-screen-foot').textContent=footer;
}
function updateWorldDisplayContent(){
 const b=state.bandsaw,printer=state.printer,laser=state.laser,bench=state.bench,dimensions=meshDimensions(activeCadMesh()),hasCad=!!dimensions,benchPart=benchWorkpiece();
 const sawSafe=b.clamp&&b.extraction&&!b.estop;
 makeWorldDisplay('bandsaw','BANDSAW · SETUP',[
  ['FENCE',b.fence+' mm'],['CLAMP',b.clamp?'SECURED':'OPEN'],['EXTRACTION',b.extraction?'ON':'OFF'],['BLADE',b.power?'ON':'OFF'],['PART',b.cutWidth===null?'RAW STOCK':b.cutWidth+' mm CUT']
 ],b.estop?'EMERGENCY STOP':b.cutWidth!==null?'CUT COMPLETE':sawSafe?'READY TO CUT':'SETUP REQUIRED',sawSafe&&b.power);
 makeWorldDisplay('printer','KLIPPER · MAINSAIL',[
  ['HOTEND',printer.preheat?'205 °C':'22 °C'],['BED',printer.preheat?'60 °C':'22 °C'],['AXES',printer.homed?'HOMED':'NOT HOMED'],['FILE',printer.preview?'CAD LAYER PREVIEW':hasCad?'CAD · UNSLICED':'NO CAD MODEL']
 ],printer.preview?'LAYER PREVIEW · NO G-CODE':'JOB NOT READY',!!printer.preview);
 const laserFits=!!dimensions&&dimensions.size[0]<=285&&dimensions.size[1]<=220;
 makeWorldDisplay('laser','GRBL · WORKCELL',[
  ['LID',laser.lid?'CLOSED':'OPEN'],['EXTRACTION',laser.extraction?'ON':'OFF'],['CAD BED',dimensions?dimensions.size[0].toFixed(0)+'×'+dimensions.size[1].toFixed(0)+' mm':'NO PART'],['BED FIT',laserFits?'FITS':'CHECK SIZE']
 ],laser.framed?'FRAME CHECKED · LASER INACTIVE':laserFits?'READY TO FRAME':'CAD PART NEEDED',laser.framed);
 const benchTarget=axisDimension(benchPart.dimensions,bench.axis||'x'),benchFit=Math.abs(bench.measurement-benchTarget)<=1&&bench.clamped;
 makeWorldDisplay('bench','MEASURE · CALIPER',[
  ['PART',benchPart.name.toUpperCase()],['AXIS',(bench.axis||'x').toUpperCase()],['CALIPER',bench.measurement+' mm'],['SIZE',benchTarget.toFixed(1)+' mm'],['MATCH',benchFit?'YES':'ADJUST']
 ],benchFit?'MEASUREMENT MATCH':'CHECK READING',benchFit);
}
function projectWorldPoint(point,camera,rect){
 const relative=point.map((value,i)=>value-camera.eye[i]),depth=dot3(relative,camera.forward);
 if(depth<=.001)return null;
 const aspect=rect.width/Math.max(1,rect.height);
 return {x:rect.width/2+(dot3(relative,camera.right)*2.1/aspect/depth)*rect.width/2,
  y:rect.height/2-(dot3(relative,camera.up)*2.1/depth)*rect.height/2};
}
function solveScreenTransform(width,height,quad){
 const from=[[0,0],[width,0],[width,height],[0,height]],matrix=[];
 for(let i=0;i<4;i++){
  const [x,y]=from[i],{x:u,y:v}=quad[i];
  matrix.push([x,y,1,0,0,0,-u*x,-u*y,u]);
  matrix.push([0,0,0,x,y,1,-v*x,-v*y,v]);
 }
 for(let col=0;col<8;col++){
  let pivot=col;
  for(let row=col+1;row<8;row++)if(Math.abs(matrix[row][col])>Math.abs(matrix[pivot][col]))pivot=row;
  if(Math.abs(matrix[pivot][col])<1e-9)return null;
  [matrix[col],matrix[pivot]]=[matrix[pivot],matrix[col]];
  const divisor=matrix[col][col];for(let j=col;j<=8;j++)matrix[col][j]/=divisor;
  for(let row=0;row<8;row++)if(row!==col){
   const factor=matrix[row][col];for(let j=col;j<=8;j++)matrix[row][j]-=factor*matrix[col][j];
  }
 }
 const h=matrix.map(row=>row[8]);
 return 'matrix3d('+[h[0],h[3],0,h[6],h[1],h[4],0,h[7],0,0,1,0,h[2],h[5],0,1].join(',')+')';
}
function positionWorldDisplay(){
 for(const [id,spec] of Object.entries(worldScreens))spec.element.hidden=!sceneView||active!==id;
 if(!sceneView||!active||!worldScreens[active])return;
 const spec=worldScreens[active],camera=sceneView.camera(),center=spec.corners.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/4),[0,0,0]);
 const toEye=camera.eye.map((v,i)=>v-center[i]);
 if(dot3(toEye,spec.normal)<=0){spec.element.hidden=true;return;}
 const rect=$('shopScene').getBoundingClientRect(),quad=spec.corners.map(point=>projectWorldPoint(point,camera,rect));
 if(quad.some(point=>!point)){spec.element.hidden=true;return;}
 const transform=solveScreenTransform(spec.size[0],spec.size[1],quad);
 if(!transform){spec.element.hidden=true;return;}
 spec.element.hidden=false;spec.element.style.transform=transform;
}
function syncWorldDisplays(){
 updateWorldDisplayContent();positionWorldDisplay();
 if(sceneView)sceneView.update(sceneWithCadPreview(),null);
}
function scheduleWorldDisplayPosition(){requestAnimationFrame(positionWorldDisplay);}

function renderStation(){
 panel.replaceChildren();
 if(!active){
  const h=document.createElement('h2');h.textContent='Workshop overview';
  const p=document.createElement('p');p.textContent='Tap a machine to walk up to it. Tap open floor to move, and drag to look around.';
  
  panel.append(h,p,card('Current project',makeProjectLink()));
  syncWorldDisplays();return;
 }
 const s=stations[active],title=document.createElement('h2');title.textContent=s.name;
 const subtitle=document.createElement('p');subtitle.className='shop-machine-subtitle';subtitle.textContent=s.subtitle;
 const badge=document.createElement('span');badge.className='shop-live-badge';badge.textContent='LOCAL SIM';
 panel.append(title,subtitle,badge);
 if(active==='bandsaw')renderBandsaw();else if(active==='printer')renderPrinter();else if(active==='laser')renderLaser();else renderBench();
 syncWorldDisplays();
}
function makeProjectLink(){
 const box=document.createElement('div');box.className='shop-project-link';
 const p=document.createElement('p');p.textContent='LED indicator enclosure · 40 × 25 mm PCB · 46 × 31 mm cavity';
 const b=uiButton('Open enclosure model',()=>{window.GeometryWorkspace?.openExample('cad-open-enclosure');close();});
 box.append(p,b);return box;
}
function renderBandsaw(){
 const s=state.bandsaw,wrap=document.createElement('div'),controls=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Cut a real 35 mm practice blank. Set the fence to 36 mm to account for the 1 mm kerf.';
 const fence=makeDial('Fence from blade',0,100,s.fence,' mm',v=>{s.fence=v;refresh();});
 controls.className='shop-control-bank';controls.append(fence,
  makeSwitch('Work clamp',s.clamp,v=>{s.clamp=v;refresh();}).element,
  makeSwitch('Dust extraction',s.extraction,v=>{s.extraction=v;refresh();}).element);
 const power=uiButton('Power on',()=>{if(safe()&&s.cutWidth===null)s.power=!s.power;refresh();},'shop-power');
 const cut=uiButton('Cut stock',makeCut,'shop-control-button');
 const carry=uiButton('Carry piece to bench',carryToBench,'shop-control-button');
 const fresh=uiButton('Load fresh stock',loadFreshStock,'shop-control-button');
 const status=document.createElement('p');status.className='shop-panel-status';
 const material=document.createElement('p');material.className='shop-artifact-status';
 function safe(){return s.clamp&&s.extraction&&!s.estop;}
 function makeCut(){
  if(!safe()||!s.power||s.cutWidth!==null)return;
  s.cutWidth=Math.max(1,s.fence-SAW_KERF_MM);s.offcutWidth=Math.max(0,SAW_STOCK[0]-s.fence);s.power=false;refresh();
 }
 function carryToBench(){
  if(s.cutWidth===null)return;
  state.bench.workpiece={kind:'bandsaw cut blank',size:[s.cutWidth,SAW_STOCK[1],SAW_STOCK[2]],fence:s.fence,kerf:SAW_KERF_MM};
  state.bench.measurement=20;approach('bench');
 }
 function loadFreshStock(){s.cutWidth=null;s.offcutWidth=null;s.power=false;refresh();}
 function refresh(){
  if(!safe())s.power=false;
  const cutDone=s.cutWidth!==null;
  material.textContent=cutDone
   ?'Cut piece '+s.cutWidth+' × '+SAW_STOCK[1]+' × '+SAW_STOCK[2]+' mm · offcut '+s.offcutWidth+' mm · kerf '+SAW_KERF_MM+' mm'
   :'Stock '+SAW_STOCK.join(' × ')+' mm · target piece '+SAW_TARGET_MM+' mm · fence target '+(SAW_TARGET_MM+SAW_KERF_MM)+' mm';
  power.textContent=s.power?'Power off':'Power on';power.disabled=!safe()||cutDone;
  power.setAttribute('aria-pressed',String(s.power));
  cut.disabled=!safe()||!s.power||cutDone;carry.disabled=!cutDone;fresh.disabled=!cutDone;
  status.textContent=s.estop?'Emergency stop engaged':cutDone?'Cut complete · carry the piece to the bench to measure it.':!s.clamp?'Clamp the stock before cutting.':!s.extraction?'Enable dust extraction before cutting.':s.fence===SAW_TARGET_MM+SAW_KERF_MM?'Setup ready · power the blade, then cut.':'Fence is '+s.fence+' mm · finished piece will be '+Math.max(1,s.fence-SAW_KERF_MM)+' mm.';
  status.classList.toggle('ready',safe()&&s.power);syncWorldDisplays();
 }
 wrap.append(intro,card('Machine controls',controls),card('Blade power & cut',row(power,cut)),card('Material flow',row(carry,fresh)),card('Workpiece result',material),status);panel.append(wrap);refresh();
}
const TRIDENT_EMBED_URL='https://psych0h3ad.github.io/3d-print-rig/embed/?machine=voron_trident_300&v=1&viewer=trident.html&theme=light';
function printerModelEmbed(){
 const details=document.createElement('details');details.className='shop-printer-model';
 const summary=document.createElement('summary');summary.textContent='Explore detailed VORON Trident 300';
 const note=document.createElement('p');note.textContent='Interactive printer assembly · drag to orbit, pinch to zoom. Loads only when opened.';
 const stage=document.createElement('div');stage.className='shop-printer-model-stage';
 const credit=document.createElement('a');credit.href='https://github.com/Psych0h3ad/3d-print-rig';credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='3D Print Rig source and credits';
 details.append(summary,note,stage,credit);
 let loaded=false;
 details.addEventListener('toggle',()=>{
  if(!details.open||loaded)return;
  loaded=true;
  const frame=document.createElement('iframe');frame.title='Interactive VORON Trident 300 printer model';
  frame.src=TRIDENT_EMBED_URL;frame.loading='lazy';frame.allow='fullscreen';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='display:block;width:100%;height:min(68vh,540px);min-height:360px;border:0;border-radius:8px;background:#eef1f1';
  stage.append(frame);
 });
 return details;
}
function renderPrinter(){
 const s=state.printer,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const screen=document.createElement('div');screen.className='shop-mainsail-screen';
 screen.innerHTML='<div class="shop-screen-head"><strong>MAINSAIL</strong><span>Voron · Klipper</span></div><div class="shop-temp-row"></div><div class="shop-screen-job"></div>';
 const temps=screen.querySelector('.shop-temp-row');temps.append(tempTile('HOTEND',s.preheat?'205':'22','°C'),tempTile('BED',s.preheat?'60':'22','°C'));
 const job=screen.querySelector('.shop-screen-job');
 const hasModel=!!activeCadMesh();
 job.textContent=s.preview?'CAD layer '+(s.preview.layer+1)+'/'+s.preview.count+' · perimeter preview':hasModel?'CAD model · unsliced':'Files · no CAD model loaded';
 const intro=document.createElement('p');intro.textContent='Slice the active CAD mesh into inspectable perimeter layers. This preview makes no G-code.';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(uiButton(s.preheat?'Cool down':'Preheat PLA',()=>{s.preheat=!s.preheat;renderStation();},'shop-control-button'));
 controls.append(uiButton(s.homed?'Homed':'Home axes',()=>{s.homed=true;renderStation();},'shop-control-button'));
 const height=document.createElement('select');height.setAttribute('aria-label','Layer height');
 for(const value of [.12,.20,.28])height.add(new Option(value.toFixed(2)+' mm layers',String(value)));
 height.value=String(s.layerHeight);controls.append(height);
 const slice=uiButton('Slice model',()=>setLayer(0),'shop-control-button');
 const print=uiButton('Print · unavailable',()=>{},'shop-control-button');print.disabled=true;
 const scrubber=document.createElement('input');scrubber.type='range';scrubber.min='0';scrubber.max='0';scrubber.value='0';scrubber.disabled=true;scrubber.setAttribute('aria-label','Preview layer');scrubber.style.width='100%';
 const layerLabel=document.createElement('p');layerLabel.className='shop-panel-status';
 const status=document.createElement('p');status.className='shop-panel-status';
 function setLayer(index){
  const source=activeCadMesh();if(!source)return;
  s.layerHeight=Number(height.value);s.preview=createPrinterLayer(source,s.layerHeight,index);s.queued=!!s.preview;
  if(s.preview){
   scrubber.max=String(s.preview.count-1);scrubber.value=String(s.preview.layer);scrubber.disabled=false;
   layerLabel.textContent='Layer '+(s.preview.layer+1)+' / '+s.preview.count+' · '+s.preview.segments.length+' perimeter segments · '+s.layerHeight.toFixed(2)+' mm';
  }
  refresh();
 }
 function refresh(){
  const available=!!activeCadMesh();
  slice.disabled=!available;print.disabled=true;
  if(!s.preview)layerLabel.textContent=available?'Choose a layer height, then slice the model.':'Open or generate a CAD model first.';
  status.textContent=s.preview
   ?'Layer preview only · no infill, supports, extrusion simulation or G-code.'
   :'Home and preheat are practice controls; print output is unavailable.';
  syncWorldDisplays();
 }
 height.addEventListener('change',()=>{s.layerHeight=Number(height.value);s.preview=null;s.queued=false;scrubber.disabled=true;refresh();});
 scrubber.addEventListener('input',()=>setLayer(Number(scrubber.value)));
 wrap.append(intro,card('Detailed printer assembly',printerModelEmbed()),card('Klipper console · Mainsail-style',screen),card('Machine setup',controls),card('Layer preview',row(slice,print)),scrubber,layerLabel,status);panel.append(wrap);refresh();
}
function tempTile(label,value,unit){const d=document.createElement('div');d.className='shop-temp-tile';d.innerHTML='<small>'+label+'</small><strong>'+value+'<span>'+unit+'</span></strong>';return d;}
function renderLaser(){
 const s=state.laser,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Enclosed workcell puzzle · frame the projected CAD outline before a simulated job.';
 const artifact=document.createElement('p');artifact.className='shop-artifact-status';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(makeSwitch('Lid closed',s.lid,v=>{s.lid=v;refresh();}).element,makeSwitch('Extraction',s.extraction,v=>{s.extraction=v;refresh();}).element);
 controls.append(makeDial('Focus reference',0,20,s.focus,' mm',v=>{s.focus=v;refresh();}));
 const frame=uiButton('Frame job',beginFrame,'shop-control-button');
 const stop=uiButton('Stop frame',()=>{stopLaserFrame();s.frameProgress=-1;s.framed=false;refresh('Frame preview stopped · laser output remains inactive.');},'shop-estop');
 const status=document.createElement('p');status.className='shop-panel-status';
 function job(){
  const dimensions=meshDimensions(activeCadMesh());
  const fits=!!dimensions&&dimensions.size[0]<=285&&dimensions.size[1]<=220;
  return {dimensions,fits};
 }
 function ready(){const j=job();return s.lid&&s.extraction&&s.focus===10&&j.fits;}
 function beginFrame(){
  if(!ready())return;
  s.framed=false;s.frameProgress=0;refresh('Framing the CAD footprint…');
  startLaserFrame(progress=>{
   s.frameProgress=progress;
   frame.textContent='Framing · '+Math.round(progress*100)+'%';
   status.textContent='Laser head is tracing the projected outline · '+Math.round(progress*100)+'%.';
   syncWorldDisplays();
  },()=>{
   s.frameProgress=1;s.framed=true;
   refresh('Frame check complete · laser output remains inactive.');
  });
 }
 function refresh(message){
  const j=job();
  artifact.textContent=j.dimensions
   ?'CAD footprint '+j.dimensions.size[0].toFixed(1)+' × '+j.dimensions.size[1].toFixed(1)+' mm · bed 285 × 220 mm · '+(j.fits?'fits':'oversize')
   :'No CAD part loaded · open a design to place its outline on the bed.';
  frame.disabled=!ready()||!!laserFrameRAF;
  if(!laserFrameRAF)frame.textContent=s.framed?'Frame checked':'Frame job';
  stop.disabled=!laserFrameRAF;
  status.textContent=message||(s.framed?'Frame preview recorded · no laser output':j.fits?'Close lid, enable extraction and set focus to 10 mm to frame the CAD part.':'Load a CAD part that fits the laser bed.');
  status.classList.toggle('ready',s.framed);syncWorldDisplays();
 }
 wrap.append(intro,card('Live CAD workpiece',artifact),card('Workcell controls',controls),card('Job controls',row(frame,stop)),status);panel.append(wrap);refresh();
}
function renderBench(){
 const s=state.bench,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Measure the part that arrived here. Match one axis within 1 mm, then secure it.';
 const artifact=document.createElement('p');artifact.className='shop-artifact-status';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 const axis=document.createElement('select');axis.setAttribute('aria-label','Dimension to measure');
 for(const [value,label] of [['x','X · width'],['y','Y · depth'],['z','Z · height']])axis.add(new Option(label,value));
 axis.value=s.axis||'x';axis.addEventListener('change',()=>{s.axis=axis.value;refresh();});
 controls.append(axis,makeDial('Caliper reading',0,250,s.measurement,' mm',v=>{s.measurement=v;refresh();}));
 controls.append(makeSwitch('Bench clamp',s.clamped,v=>{s.clamped=v;refresh();}).element);
 const result=document.createElement('p');result.className='shop-panel-status';
 function refresh(){
  const part=benchWorkpiece(),dimensions=part.dimensions,target=axisDimension(dimensions,s.axis||'x'),accurate=Math.abs(s.measurement-target)<=1,ok=accurate&&s.clamped;
  artifact.textContent=part.name+' · '+dimensions.size.map(v=>v.toFixed(1)).join(' × ')+' mm';
  result.textContent=ok
   ?'Caliper matches '+(s.axis||'x').toUpperCase()+' within 1 mm · workpiece secured.'
   :'Set the '+(s.axis||'x').toUpperCase()+' caliper reading to '+target.toFixed(1)+' mm and secure the workpiece.';
  result.classList.toggle('ready',ok);syncWorldDisplays();
 }
 wrap.append(intro,card('Workpiece · from the shop floor',artifact),card('Caliper & clamp',controls),card('Measurement',result));panel.append(wrap);refresh();
}
function row(...items){const d=document.createElement('div');d.className='shop-action-row';d.append(...items);return d;}
function buildScene(){
 const canvas=$('shopScene');
 if(!sceneView){
  sceneView=new window.Viewport(canvas,(face,hit)=>{
   const id=faceStation[face];if(id){approach(id);return;}
   if(hit?.point)walk(hit.point);
  },msg=>{const n=shell.querySelector('.shop-scene-tip');if(n)n.textContent=msg;});
  sceneView.setAppearance('workshop');sceneView.setGridVisible(false);sceneView.showEdges=false;
  sceneView.yaw=.72;sceneView.pitch=.62;sceneView.distance=19;sceneView.target=[0,0,1.1];sceneView.dragMode='orbit';
  for(const type of ['pointermove','pointerup','wheel'])canvas.addEventListener(type,scheduleWorldDisplayPosition,{passive:true});
  window.addEventListener('resize',scheduleWorldDisplayPosition);
 }else sceneView.drawSoon();
 sceneView.update(sceneWithCadPreview(),null);
 syncWorldDisplays();
}
window.addEventListener('geometry-workspace-change',()=>{
 state.printer.preview=null;state.printer.queued=false;
 if(!sceneView)return;
 if(active)renderStation();
 else{sceneView.update(sceneWithCadPreview(),null);updateWorldDisplayContent();}
 sceneView.drawSoon();
});
function close(){stopLaserFrame();state.laser.frameProgress=-1;state.laser.framed=false;shell.hidden=true;if(moveFrame)cancelAnimationFrame(moveFrame);const geometry=$('geometryShell');if(geometry)geometry.hidden=false;window.FrontierWorkspaceTabs?.set('cad');}
function open(){
 window.FrontierLTspice?.close();window.FrontierMechanical?.close();
 const geometry=$('geometryShell');if(geometry)geometry.hidden=true;
 shell.hidden=false;window.FrontierWorkspaceTabs?.set('shop');renderStation();requestAnimationFrame(()=>{buildScene();});
}
$('shopExit').addEventListener('click',close);
window.GeometryShopFloor={open,close,stations,getState:()=>({available:true,open:!shell.hidden,activeStation:active,station:active?stations[active].name:null,sceneReady:!!sceneView,canvas:sceneView?{width:$('shopScene').width,height:$('shopScene').height}:null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{const b=$('openMachine');if(b)b.onclick=open;},{once:true});
else{const b=$('openMachine');if(b)b.onclick=open;}
})();