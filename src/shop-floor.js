(function(){
'use strict';
if(window.GeometryShopFloor)return;

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const norm=v=>{const l=Math.hypot(...v);return l?v.map(c=>c/l):null;};
const lerp=(a,b,t)=>a+(b-a)*t;
function angleDiff(target,current){let d=target-current;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d;}

const MM_TO_SCENE=1.42/220,SAW_STOCK=[100,50,20],SAW_KERF_MM=1,SAW_TARGET_MM=35;
const ROOM={minX:-6.35,maxX:6.35,minY:-4.75,maxY:4.95};
const CHAR_RADIUS=0.34;

const C={
 floor:[.15,.18,.20],floorAlt:[.12,.145,.165],wall:[.10,.13,.155],wallTop:[.14,.18,.21],
 line:[.055,.07,.08],walkway:[.19,.22,.24],mat:[.075,.09,.10],
 wood:[.56,.32,.17],woodLight:[.72,.47,.27],steel:[.46,.53,.59],steelLight:[.66,.72,.77],
 dark:[.055,.075,.09],blue:[.13,.31,.44],blueLight:[.24,.48,.60],
 orange:[.95,.34,.08],amber:[.96,.62,.14],green:[.11,.46,.33],greenBright:[.22,.82,.48],
 red:[.78,.12,.10],redBright:[.98,.26,.18],glass:[.13,.34,.40],glassGlow:[.28,.64,.72],
 white:[.82,.87,.92],skin:[.86,.68,.54],navy:[.10,.16,.24],yellow:[.95,.76,.14],
 cyan:[.16,.68,.78],purple:[.42,.26,.54],shadow:[.03,.04,.05]
};

function faceColor(color,shade){return color.map(v=>Math.max(0,Math.min(1,v*shade)));}

/* Static geometry builder (uploaded once to GPU buffer 0) */
const mesh={vertices:[],faces:[],faceColors:[]},faceStation=[];
function makeBuilder(target,stationsArr){
 return {
  addFace(indices,color,shade,station){
   target.faces.push(indices);target.faceColors.push(faceColor(color,shade??1));
   if(stationsArr)stationsArr.push(station||null);
  },
  addBox(x,y,z,w,d,h,color,station){
   const n=target.vertices.length;
   target.vertices.push([x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]);
   const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],shades=[.68,1,.82,.9,.76,.85];
   for(let i=0;i<6;i++){
    target.faces.push(faces[i].map(k=>n+k));target.faceColors.push(faceColor(color,shades[i]));
    if(stationsArr)stationsArr.push(station||null);
   }
  },
  addRotBox(cx,cy,cz,rx,ry,rz,w,d,h,yaw,pitch,color,station){
   const n=target.vertices.length,co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
   const corners=[
    [rx,ry,rz],[rx+w,ry,rz],[rx+w,ry+d,rz],[rx,ry+d,rz],
    [rx,ry,rz+h],[rx+w,ry,rz+h],[rx+w,ry+d,rz+h],[rx,ry+d,rz+h]
   ];
   for(const [lx,ly,lz] of corners){
    // pitch around X axis (swing forward/back)
    const py=ly*cp-lz*sp,pz=ly*sp+lz*cp;
    // yaw around Z axis
    const wx=lx*co-py*si,wy=lx*si+py*co;
    target.vertices.push([cx+wx,cy+wy,cz+pz]);
   }
   const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],shades=[.68,1,.82,.9,.76,.85];
   for(let i=0;i<6;i++){
    target.faces.push(faces[i].map(k=>n+k));target.faceColors.push(faceColor(color,shades[i]));
    if(stationsArr)stationsArr.push(station||null);
   }
  },
  addDiskY(cx,cy,cz,r,depth,color,station){
   const n=target.vertices.length,sides=14;
   for(let s=0;s<2;s++)for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides;target.vertices.push([cx+Math.cos(a)*r,cy+s*depth,cz+Math.sin(a)*r]);
   }
   for(let i=0;i<sides;i++){
    const next=(i+1)%sides;
    this.addFace([n+i,n+next,n+sides+next,n+sides+i],color,i%2?.9:1,station);
   }
   this.addFace(Array.from({length:sides},(_,i)=>n+i),color,.72,station);
   this.addFace(Array.from({length:sides},(_,i)=>n+sides+i).reverse(),color,.83,station);
  },
  addDiskZ(cx,cy,cz,r,h,sides,color,station){
   const n=target.vertices.length;
   for(let s=0;s<2;s++)for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides;target.vertices.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,cz+s*h]);
   }
   for(let i=0;i<sides;i++){
    const next=(i+1)%sides;
    this.addFace([n+i,n+next,n+sides+next,n+sides+i],color,i%2?.92:1,station);
   }
   this.addFace(Array.from({length:sides},(_,i)=>n+sides-1-i),color,.72,station);
   this.addFace(Array.from({length:sides},(_,i)=>n+sides+i),color,.95,station);
  },
  addChamferBox(x,y,z,w,d,h,bevel,color,station){
   const base=target.vertices.length,b=Math.max(0,Math.min(bevel,w/2,d/2,h/2)),corners=[[0,0],[1,0],[1,1],[0,1]];
   for(const [height,inset] of [[0,b],[b,0],[h-b,0],[h,b]])for(const [ix,iy] of corners)
    target.vertices.push([x+(ix?w-inset:inset),y+(iy?d-inset:inset),z+height]);
   for(let band=0;band<3;band++)for(let i=0;i<4;i++){
    const n=(i+1)%4,a=base+band*4+i,b0=base+band*4+n,c=base+(band+1)*4+n,d0=base+(band+1)*4+i;
    this.addFace([a,b0,c,d0],color,[.72,.96,.96][band],station);
   }
   this.addFace([base+3,base+2,base+1,base],color,.68,station);
   this.addFace([base+12,base+13,base+14,base+15],color,1,station);
  },
  cylinderAlong(a,b,r,sides,color,station){
   const dir=norm(sub(b,a));if(!dir)return;
   const ref=Math.abs(dir[2])<.85?[0,0,1]:[0,1,0],u=norm(cross(ref,dir)),v=cross(dir,u),start=target.vertices.length;
   for(const p of [a,b])for(let i=0;i<sides;i++){
    const angle=2*Math.PI*i/sides,co=Math.cos(angle)*r,si=Math.sin(angle)*r;
    target.vertices.push([p[0]+u[0]*co+v[0]*si,p[1]+u[1]*co+v[1]*si,p[2]+u[2]*co+v[2]*si]);
   }
   for(let i=0;i<sides;i++){const j=(i+1)%sides;this.addFace([start+i,start+j,start+sides+j,start+sides+i],color,i%2?.94:1,station);}
   this.addFace(Array.from({length:sides},(_,i)=>start+sides-1-i),color,.78,station);
   this.addFace(Array.from({length:sides},(_,i)=>start+sides+i),color,.86,station);
  },
  addCylinder(cx,cy,cz,r,len,axis,sides,color,station){
   this.cylinderAlong([cx,cy,cz],[cx+(axis==='x'?len:0),cy+(axis==='y'?len:0),cz+(axis==='z'?len:0)],r,sides,color,station);
  },
  addTubePath(points,radius,sides,color,station){
   for(let i=0;i<points.length-1;i++)this.cylinderAlong(points[i],points[i+1],radius,sides,color,station);
  },
  addRingZ(cx,cy,cz,rInner,rOuter,h,sides,color,station){
   const base=target.vertices.length;
   for(const [radius,z] of [[rOuter,cz],[rInner,cz],[rOuter,cz+h],[rInner,cz+h]])
    for(let i=0;i<sides;i++){const a=2*Math.PI*i/sides;target.vertices.push([cx+Math.cos(a)*radius,cy+Math.sin(a)*radius,z]);}
   for(let i=0;i<sides;i++){const j=(i+1)%sides;
    this.addFace([base+i,base+j,base+2*sides+j,base+2*sides+i],color,.96,station);
    this.addFace([base+sides+j,base+sides+i,base+3*sides+i,base+3*sides+j],color,.78,station);
    this.addFace([base+2*sides+i,base+2*sides+j,base+3*sides+j,base+3*sides+i],color,1,station);
    this.addFace([base+j,base+i,base+sides+i,base+sides+j],color,.72,station);
   }
  },
  addDiamond(cx,cy,cz,r,h,color,station){
   const n=target.vertices.length;
   target.vertices.push([cx,cy,cz+h],[cx+r,cy,cz],[cx,cy+r,cz],[cx-r,cy,cz],[cx,cy-r,cz],[cx,cy,cz-h]);
   for(let i=0;i<4;i++){
    const a=n+1+i,b=n+1+(i+1)%4;
    this.addFace([n,a,b],color,1,station);
    this.addFace([n+5,b,a],color,.75,station);
   }
  },
  addShadowQuad(x,y,w,d,z,alphaDarkness){
   const darkness=clamp(alphaDarkness,0,1),shade=1-darkness;
   this.addBox(x,y,z,w,d,.004,[.018+shade*.055,.024+shade*.06,.03+shade*.07],null);
  }
 };
}

const sb=makeBuilder(mesh,faceStation);

/* ========== STATIC WORKSHOP FLOOR & ARCHITECTURE ========== */
sb.addBox(-6.9,-5.2,-.24,13.8,10.8,.24,C.floor,null);
// Subtle concrete tile joints
for(const x of [-4.5,-2.25,0,2.25,4.5])sb.addBox(x,-4.9,.004,.022,10.2,.006,C.line,null);
for(const y of [-3.2,-1.0,1.2,3.4])sb.addBox(-6.6,y,.004,13.2,.022,.006,C.line,null);
// Central safety walkway lane running horizontally and vertically between stations
sb.addBox(-6.1,-.35,.012,12.2,.95,.010,C.walkway,null);
sb.addBox(-.55,-4.4,.012,1.15,9.0,.010,C.walkway,null);
for(const y of [-.35,.58])sb.addBox(-6.1,y,.024,12.2,.030,.008,C.amber,null);
for(let x=-5.6;x<=5.6;x+=.9)sb.addBox(x,.10,.024,.42,.042,.008,C.white,null);
// Painted work-zone borders
for(const [x,y,w,d] of [[-5.45,-2.85,2.45,2.0],[1.95,-2.75,2.75,2.05],[1.95,1.30,2.85,2.15],[-1.85,1.05,3.85,1.65],[-1.95,-4.65,3.95,1.45]]){
 sb.addBox(x,y,.014,w,.028,.010,C.orange,null);sb.addBox(x,y+d-.028,.014,w,.028,.010,C.orange,null);
 sb.addBox(x,y,.014,.028,d,.010,C.orange,null);sb.addBox(x+w-.028,y,.014,.028,d,.010,C.orange,null);
 sb.addShadowQuad(x+.06,y+.06,w-.12,d-.12,.005,.45);
}
// Anti-fatigue rubber mats in front of each station
for(const [x,y,w,d] of [[-4.85,-.95,1.6,.75],[-.95,-3.25,1.9,.65],[2.45,-.80,1.6,.68],[2.45,3.30,1.9,.68],[-1.25,2.60,2.6,.70]]){
 sb.addChamferBox(x,y,.026,w,d,.020,.02,C.mat,null);
}

// Back & side walls
sb.addBox(-6.9,-5.2,0,13.8,.22,4.1,C.wall,null);
sb.addBox(-6.9,-5.2,0,.22,10.8,4.1,C.wall,null);
sb.addBox(6.68,-5.2,0,.22,10.8,4.1,C.wall,null);
// Upper wall panel trim, kick plates, service stripe
sb.addChamferBox(-6.68,-4.98,3.80,13.36,.26,.22,.05,C.steel,null);
sb.addChamferBox(-6.68,-4.96,.02,13.36,.12,.15,.02,C.dark,null);
sb.addChamferBox(-6.68,-4.97,.96,13.36,.075,.08,.015,C.blue,null);
sb.addChamferBox(-6.70,-4.92,.02,.12,10.42,.15,.02,C.dark,null);
sb.addChamferBox(6.58,-4.92,.02,.12,10.42,.15,.02,C.dark,null);
sb.addChamferBox(-6.68,-4.92,.96,.075,10.42,.08,.015,C.blue,null);
sb.addChamferBox(6.60,-4.92,.96,.075,10.42,.08,.015,C.blue,null);
// Clerestory frosted shop windows along upper back wall
for(const x of [-5.2,-2.4,.6,3.4]){
 sb.addBox(x,-4.99,2.85,1.95,.07,.72,C.dark,null);
 sb.addBox(x+.08,-4.94,2.93,1.79,.03,.56,C.glassGlow,null);
 sb.addBox(x+.95,-4.92,2.93,.05,.04,.56,C.dark,null);
}
// Overhead suspended LED light bars (truss bars omitted to keep camera sightlines crisp)
for(const [x,y] of [[-4.1,-1.5],[-.1,-1.8],[3.3,-1.5],[-.1,1.7],[3.3,2.0]]){
 sb.addChamferBox(x-.72,y-.1,3.58,1.44,.20,.09,.03,C.dark,null);
 sb.addChamferBox(x-.64,y-.04,3.53,1.28,.08,.045,.015,C.white,null);
 sb.addCylinder(x-.55,y,3.66,.016,.14,'z',6,C.steel,null);
 sb.addCylinder(x+.55,y,3.66,.016,.14,'z',6,C.steel,null);
}
// Conduit & overhead exhaust ducting
sb.addTubePath([[2.05,-4.90,.20],[2.05,-4.90,3.60],[4.40,-4.90,3.60]],.038,8,C.steel,null);
sb.addTubePath([[4.39,2.55,1.42],[4.39,2.55,3.55],[4.39,-4.90,3.55]],.11,10,C.steelLight,null);
// Cyclone dust collector in back-left corner
sb.addCylinder(-5.95,-4.20,0,.38,.95,'z',12,C.blue,null);
sb.addCylinder(-5.95,-4.20,.95,.40,.14,'z',12,C.dark,null);
sb.addCylinder(-5.95,-4.20,1.09,.28,.55,'z',12,C.steel,null);
sb.addCylinder(-5.95,-4.20,1.64,.22,.34,'z',10,C.orange,null);
sb.addTubePath([[-5.95,-4.20,1.80],[-5.95,-4.20,3.15],[-4.45,-4.20,3.15],[-4.45,-2.35,3.15],[-4.45,-2.35,2.62]],.075,8,C.steel,null);

/* Material stock rack (left wall) */
sb.addBox(-6.50,1.2,.0,.68,2.55,.08,C.dark,null);
for(const [x,y] of [[-6.46,1.25],[-5.88,1.25],[-6.46,3.65],[-5.88,3.65]])sb.addBox(x,y,0,.07,.07,2.45,C.steel,null);
for(const z of [.62,1.28,1.94])sb.addBox(-6.48,1.22,z,.66,2.52,.05,C.dark,null);
sb.addBox(-6.40,1.35,.68,.46,2.15,.14,C.woodLight,null);
sb.addBox(-6.34,1.42,.83,.32,1.92,.11,C.wood,null);
sb.addBox(-6.36,1.38,1.34,.42,1.80,.10,C.steelLight,null);
sb.addBox(-6.22,1.52,1.45,.20,1.50,.08,C.blueLight,null);
// Filament spools on top shelf
for(const [y,col] of [[1.55,C.orange],[1.95,C.blueLight],[2.35,C.greenBright],[2.75,C.white],[3.15,C.amber]]){
 sb.addDiskY(-6.15,y,2.22,.22,.08,C.dark,null);
 sb.addDiskY(-6.15,y+.08,2.22,.16,.07,col,null);
}

/* Rolling red tool chest (near back wall right-center) */
sb.addChamferBox(5.15,-4.45,.08,1.22,.72,1.18,.04,C.red,null);
for(let i=0;i<5;i++){
 sb.addBox(5.23,-3.72,.18+i*.20,1.06,.04,.14,C.dark,null);
 sb.addBox(5.40,-3.67,.23+i*.20,.72,.025,.03,C.steelLight,null);
}
sb.addChamferBox(5.13,-4.47,1.26,1.26,.76,.06,.02,C.wood,null);
for(const [x,y] of [[5.28,-4.32],[6.22,-4.32],[5.28,-3.86],[6.22,-3.86]])sb.addCylinder(x,y,0,.06,.09,'z',8,C.dark,null);

/* Pegboard & Hand tools above Design Desk */
sb.addChamferBox(-1.90,-4.92,1.55,3.80,.10,1.18,.03,C.dark,null);
sb.addBox(-1.82,-4.80,1.62,3.64,.035,1.04,C.steel,null);
for(let r=0;r<4;r++)for(let c=0;c<12;c++)sb.addCylinder(-1.62+c*.29,-4.755,1.76+r*.23,.018,.012,'y',6,C.dark,null);
sb.addTubePath([[-1.40,-4.72,1.88],[-1.12,-4.72,1.88],[-1.12,-4.72,2.14],[-1.40,-4.72,2.14]],.026,6,C.orange,null);
sb.addTubePath([[-.35,-4.72,1.78],[-.35,-4.72,2.24],[.06,-4.72,2.24]],.026,6,C.dark,null);
sb.addTubePath([[.52,-4.72,1.78],[.52,-4.72,2.12],[.76,-4.72,2.12],[.76,-4.72,1.78]],.028,6,C.blueLight,null);
sb.addChamferBox(1.30,-4.78,1.70,.22,.12,.34,.02,C.red,null);

/* ========== STATION 1: BANDSAW ========== */
sb.addChamferBox(-5.15,-2.6,0,2.1,1.55,.45,.08,C.dark,'bandsaw');
sb.addChamferBox(-4.8,-2.35,.45,1.4,1.1,2.2,.10,C.blue,'bandsaw');
sb.addBox(-4.55,-2.35,.8,.9,1.1,.18,C.steel,'bandsaw');
sb.addBox(-4.55,-2.35,2.42,.9,1.1,.18,C.steel,'bandsaw');
sb.addDiskY(-4.1,-2.35,1.32,.48,.12,C.dark,'bandsaw');
sb.addDiskY(-4.1,-2.2,1.32,.28,.1,C.steel,'bandsaw');
sb.addBox(-5.3,-2.55,1.22,1.95,1.35,.12,C.steel,'bandsaw');
sb.addBox(-4.21,-2.38,1.34,.045,.16,1.08,C.orange,'bandsaw');
sb.addBox(-4.96,-2.53,2.65,.88,.36,.18,C.dark,'bandsaw');
sb.addBox(-3.98,-1.99,1.84,.38,.06,.42,C.dark,'bandsaw');
sb.addDiskY(-3.78,-2.0,2.05,.12,.08,C.red,'bandsaw');
sb.addBox(-3.9,-2.29,1.02,.13,.35,.5,C.dark,'bandsaw');
sb.addBox(-3.77,-2.25,1.08,.025,.27,.38,C.glass,'bandsaw');
// Bandsaw wheel housings, hubs, tracks
sb.addDiskY(-4.1,-2.51,2.12,.39,.09,C.dark,'bandsaw');
sb.addDiskY(-4.1,-2.61,2.12,.25,.07,C.steel,'bandsaw');
sb.addDiskY(-4.1,-2.70,2.12,.10,.05,C.orange,'bandsaw');
sb.addDiskY(-4.1,-2.51,.88,.39,.09,C.dark,'bandsaw');
sb.addDiskY(-4.1,-2.61,.88,.25,.07,C.steel,'bandsaw');
sb.addDiskY(-4.1,-2.70,.88,.10,.05,C.orange,'bandsaw');
sb.addBox(-4.34,-2.47,1.22,.26,.12,.16,C.dark,'bandsaw');
sb.addBox(-5.16,-2.52,1.33,1.72,.045,.025,C.dark,'bandsaw');
sb.addBox(-5.16,-1.30,1.33,1.72,.045,.025,C.dark,'bandsaw');
sb.addBox(-4.96,-2.45,1.33,.08,1.08,.17,C.steel,'bandsaw');
sb.addBox(-4.92,-2.41,1.36,.22,.12,.06,C.orange,'bandsaw');
sb.addBox(-4.70,-2.43,1.27,.08,.20,.12,C.blueLight,'bandsaw');
for(const z of [2.12,.88])for(let i=0;i<4;i++){
 const a=i*Math.PI/2;
 sb.addTubePath([[-4.1,-2.76,z],[-4.1+Math.cos(a)*.29,-2.76,z+Math.sin(a)*.29]],.022,6,C.steel,'bandsaw');
}

/* ========== STATION 2: CAD & PCB DESIGN DESK (NEW!) ========== */
sb.addChamferBox(-1.65,-4.45,.82,3.30,1.05,.12,.04,C.woodLight,'desk');
for(const [x,y] of [[-1.55,-4.35],[1.47,-4.35],[-1.55,-3.55],[1.47,-3.55]])sb.addBox(x,y,0,.11,.11,.82,C.dark,'desk');
sb.addBox(-1.45,-4.25,.28,2.90,.75,.04,C.dark,'desk');
// Dual monitor arm & screens
sb.addCylinder(-.02,-4.32,.94,.045,.42,'z',8,C.dark,'desk');
sb.addBox(-.88,-4.30,1.04,.82,.06,.48,C.dark,'desk');
sb.addBox(-.84,-4.23,1.08,.74,.02,.40,C.glass,'desk');
sb.addBox(.08,-4.30,1.04,.82,.06,.48,C.dark,'desk');
sb.addBox(.12,-4.23,1.08,.74,.02,.40,C.blueLight,'desk');
// Keyboard, mouse, ESD mat, power supply / scope
sb.addBox(-.62,-3.84,.94,.76,.26,.025,C.green,'desk');
sb.addBox(-.42,-3.78,.96,.48,.16,.025,C.dark,'desk');
sb.addBox(.15,-3.75,.96,.08,.11,.03,C.orange,'desk');
sb.addChamferBox(1.02,-4.20,.94,.46,.32,.26,.02,C.steelLight,'desk');
sb.addBox(1.06,-3.87,1.02,.24,.02,.12,C.greenBright,'desk');
sb.addDiskY(1.36,-3.85,1.05,.04,.03,C.orange,'desk');
// Desk chair pushed slightly under
sb.addCylinder(-.05,-3.18,0,.04,.46,'z',8,C.steel,'desk');
sb.addBox(-.30,-3.42,.44,.52,.46,.08,C.navy,'desk');
sb.addBox(-.30,-3.02,.52,.52,.07,.44,C.navy,'desk');
for(let i=0;i<5;i++){
 const a=i*Math.PI*2/5;
 sb.addTubePath([[-.05,-3.18,.08],[-.05+Math.cos(a)*.32,-3.18+Math.sin(a)*.32,.04]],.025,6,C.dark,'desk');
}

/* ========== STATION 3: VORON-STYLE PRINTER ========== */
sb.addChamferBox(2.22,-2.55,0,2.05,1.7,.48,.08,C.dark,'printer');
sb.addBox(2.32,-2.48,.5,.12,.12,2.45,C.steel,'printer');
sb.addBox(4.05,-2.48,.5,.12,.12,2.45,C.steel,'printer');
sb.addBox(2.32,-.92,.5,.12,.12,2.45,C.steel,'printer');
sb.addBox(4.05,-.92,.5,.12,.12,2.45,C.steel,'printer');
sb.addBox(2.27,-2.53,2.86,1.95,1.72,.14,C.dark,'printer');
sb.addBox(2.52,-2.28,.74,1.42,1.22,.12,C.blue,'printer');
sb.addBox(3.13,-1.68,.53,.22,.22,.12,C.steel,'printer');
sb.addBox(4.18,-2.36,.94,.08,.38,.58,C.dark,'printer');
sb.addBox(4.25,-2.32,1.02,.035,.3,.42,C.glass,'printer');
sb.addBox(4.27,-2.3,1.17,.045,.23,.09,C.green,'printer');
for(const z of [.56,2.78]){
 sb.addBox(2.32,-2.48,z,1.85,.10,.10,C.dark,'printer');
 sb.addBox(2.32,-.98,z,1.85,.10,.10,C.dark,'printer');
 sb.addBox(2.32,-2.38,z,.08,1.40,.10,C.steel,'printer');
 sb.addBox(4.09,-2.38,z,.08,1.40,.10,C.steel,'printer');
}
sb.addBox(2.47,-2.46,.68,.72,.025,2.02,C.glass,'printer');
sb.addBox(3.23,-2.46,.68,.72,.025,2.02,C.glass,'printer');
sb.addBox(3.19,-2.49,.68,.055,.045,2.02,C.dark,'printer');
sb.addBox(2.55,-2.50,1.72,1.42,.11,.10,C.steel,'printer');
sb.addBox(2.68,-2.38,1.68,1.18,.08,.07,C.blueLight,'printer');
sb.addBox(2.63,-2.22,.88,1.22,.035,.025,C.white,'printer');
for(let i=1;i<8;i++)sb.addBox(2.63+i*.15,-2.22,.88,.012,1.12,.012,C.steel,'printer');
for(let i=1;i<7;i++)sb.addBox(2.64,-2.22+i*.15,.88,1.20,.012,.012,C.steel,'printer');
sb.addBox(2.29,-1.12,2.35,.20,.20,.24,C.dark,'printer');
sb.addBox(4.06,-1.12,2.35,.20,.20,.24,C.dark,'printer');
sb.addBox(3.05,-.78,2.12,.70,.10,.10,C.dark,'printer');
sb.addDiskY(3.40,-.62,2.38,.39,.11,C.dark,'printer');
sb.addDiskY(3.40,-.49,2.38,.28,.08,C.orange,'printer');
sb.addDiskY(3.40,-.39,2.38,.13,.06,C.dark,'printer');
sb.addBox(3.34,-.82,2.38,.12,.22,.12,C.steel,'printer');
for(const x of [2.48,4.16])sb.addCylinder(x,-1.18,.58,.035,2.05,'z',8,C.steel,'printer');
sb.addTubePath([[4.39,-.75,2.32],[4.35,-.80,2.67],[3.86,-1.16,2.72],[3.60,-1.22,2.34]],.024,6,C.white,'printer');
sb.addDiskY(4.38,-.78,2.32,.34,.10,C.dark,'printer');
sb.addDiskY(4.38,-.66,2.32,.25,.07,C.orange,'printer');

/* ========== STATION 4: ENCLOSED LASER CUTTER ========== */
sb.addChamferBox(2.12,1.38,0,2.45,1.85,.42,.08,C.dark,'laser');
sb.addChamferBox(2.22,1.48,.43,2.25,1.65,1.25,.07,C.blue,'laser');
sb.addBox(2.35,1.55,1.69,1.98,1.5,.1,C.glass,'laser');
sb.addBox(2.42,1.57,.55,1.85,.12,.85,C.dark,'laser');
sb.addBox(3.4,1.35,.55,.1,.1,.7,C.red,'laser');
sb.addBox(4.3,1.78,.67,.14,.34,.48,C.dark,'laser');
sb.addBox(4.45,1.82,.76,.04,.25,.3,C.green,'laser');
sb.addBox(2.20,1.46,.45,.10,1.66,1.23,C.dark,'laser');
sb.addBox(4.42,1.46,.45,.10,1.66,1.23,C.dark,'laser');
sb.addBox(2.20,1.46,1.62,2.32,.10,.12,C.dark,'laser');
sb.addBox(2.34,1.58,.58,1.90,1.42,.035,C.steel,'laser');
for(let i=0;i<11;i++)sb.addBox(2.40+i*.165,1.60,.62,.018,1.36,.018,C.dark,'laser');
for(let i=0;i<8;i++)sb.addBox(2.40,1.66+i*.17,.62,1.77,.018,.018,C.dark,'laser');
sb.addBox(2.35,1.62,1.42,1.92,.08,.08,C.blueLight,'laser');
sb.addBox(4.28,2.68,1.12,.20,.12,.22,C.dark,'laser');
sb.addDiskY(4.39,2.55,1.24,.18,.09,C.steel,'laser');
sb.addTubePath([[2.55,1.54,.75],[2.78,1.73,1.60]],.025,6,C.steel,'laser');
sb.addTubePath([[4.15,1.54,.75],[3.92,1.73,1.60]],.025,6,C.steel,'laser');
sb.addCylinder(3.06,1.50,1.72,.032,.62,'x',8,C.steel,'laser');

/* ========== STATION 5: ASSEMBLY BENCH ========== */
sb.addChamferBox(-1.7,1.15,.96,3.5,1.35,.2,.07,C.wood,'bench');
for(const [x,y] of [[-1.5,1.3],[1.45,1.3],[-1.5,2.25],[1.45,2.25]])sb.addBox(x,y,0,.18,.18,.96,C.dark,'bench');
sb.addBox(-1.45,1.32,.25,2.95,1.02,.05,C.steel,'bench');
// Lower storage bins
sb.addBox(-1.20,1.52,.30,.68,.52,.32,C.orange,'bench');
sb.addBox(-.32,1.52,.30,.68,.52,.32,C.blue,'bench');
sb.addBox(.56,1.52,.30,.68,.52,.32,C.dark,'bench');
sb.addBox(-1.2,1.35,1.17,.75,.12,.2,C.woodLight,'bench');
sb.addBox(-.1,1.46,1.17,.85,.08,.22,C.woodLight,'bench');
sb.addBox(.95,1.45,1.17,.45,.3,.08,C.steel,'bench');
sb.addBox(-1.48,2.02,1.18,.12,.16,.2,C.blue,'bench');
sb.addBox(-1.36,2.04,1.27,.58,.1,.09,C.white,'bench');
// Vise, ESD mat, caliper tray, swing lamp
sb.addBox(-1.61,1.55,1.18,.58,.16,.12,C.dark,'bench');
sb.addBox(-1.51,1.48,1.30,.07,.30,.12,C.steel,'bench');
sb.addBox(-1.45,1.48,1.40,.10,.30,.035,C.orange,'bench');
sb.addBox(-.65,1.40,1.19,.64,.36,.025,C.green,'bench');
sb.addBox(-.59,1.46,1.22,.52,.24,.025,C.dark,'bench');
sb.addBox(-.53,1.52,1.25,.12,.12,.025,C.blueLight,'bench');
for(const x of [-.75,-.58,-.41])sb.addBox(x,1.67,1.25,.05,.025,.02,C.orange,'bench');
sb.addBox(.82,1.50,1.19,.47,.25,.04,C.dark,'bench');
sb.addBox(.85,1.53,1.23,.41,.19,.02,C.steel,'bench');
sb.addBox(1.04,1.42,1.25,.035,.48,.025,C.orange,'bench');
sb.addBox(1.20,1.48,1.23,.08,.09,.18,C.blue,'bench');
sb.addCylinder(-1.35,1.48,1.39,.035,.34,'x',8,C.steel,'bench');
sb.addTubePath([[-1.18,1.65,1.39],[-1.18,1.31,1.39]],.025,6,C.steel,'bench');
sb.addTubePath([[1.55,2.25,1.16],[1.55,2.25,1.95],[1.15,1.95,2.15]],.026,6,C.dark,'bench');
sb.addChamferBox(.96,1.82,2.08,.36,.24,.08,.02,C.amber,'bench');

/* Interaction waypoint pads (on floor at each station) */
const stations={
 bandsaw:{key:'1',name:'Bandsaw',short:'Saw',subtitle:'WOODSHOP · CUTTING STATION',pad:[-4.05,-.55],interactRadius:1.45,target:[-4.15,-1.75,1.1],distance:6.8,hint:'Set fence & cut stock'},
 desk:{key:'2',name:'Design desk',short:'Desk',subtitle:'CAD & PCB · PROJECT CONSOLE',pad:[.15,-2.75],interactRadius:1.45,target:[0,-3.95,1.15],distance:5.8,hint:'Inspect CAD / swap examples'},
 printer:{key:'3',name:'Voron printer',short:'Voron',subtitle:'KLIPPER · MAINSAIL CONSOLE',pad:[3.25,-.45],interactRadius:1.50,target:[3.25,-1.7,1.35],distance:6.8,hint:'Slice layers & preheat'},
 laser:{key:'4',name:'Laser cutter',short:'Laser',subtitle:'GRBL · ENCLOSED WORKCELL',pad:[3.35,3.62],interactRadius:1.55,target:[3.32,2.15,1.1],distance:6.9,hint:'Frame CAD footprint'},
 bench:{key:'5',name:'Assembly bench',short:'Bench',subtitle:'WOODSHOP · MEASURING & FIT',pad:[0,2.95],interactRadius:1.65,target:[0,1.8,1.1],distance:6.2,hint:'Measure & clamp part'}
};
for(const st of Object.values(stations)){
 sb.addRingZ(st.pad[0],st.pad[1],.012,.26,.34,.02,16,C.orange,null);
 sb.addCylinder(st.pad[0],st.pad[1],.012,.055,.018,'z',8,C.white,null);
}

/* Solid AABB collision boxes so character never walks through machines */
const obstacles=[
 {minX:-5.40,maxX:-2.95,minY:-2.85,maxY:-0.98}, // bandsaw
 {minX:-1.85,maxX:1.85,minY:-4.65,maxY:-3.25},  // design desk
 {minX:2.10,maxX:4.50,minY:-2.65,maxY:-0.82},   // printer
 {minX:2.02,maxX:4.65,minY:1.30,maxY:3.32},     // laser
 {minX:-1.80,maxX:1.90,minY:1.05,maxY:2.62},    // assembly bench
 {minX:-6.60,maxX:-5.65,minY:1.10,maxY:3.85},   // stock rack
 {minX:5.00,maxX:6.50,minY:-4.60,maxY:-3.55},   // tool chest
 {minX:-6.55,maxX:-5.40,minY:-4.75,maxY:-3.65}  // dust collector
];

function resolveCollisions(x,y){
 let rx=clamp(x,ROOM.minX+CHAR_RADIUS,ROOM.maxX-CHAR_RADIUS);
 let ry=clamp(y,ROOM.minY+CHAR_RADIUS,ROOM.maxY-CHAR_RADIUS);
 for(const box of obstacles){
  const cx=clamp(rx,box.minX,box.maxX),cy=clamp(ry,box.minY,box.maxY);
  const dx=rx-cx,dy=ry-cy,d=Math.hypot(dx,dy);
  if(d<CHAR_RADIUS){
   if(d>1e-4){const push=(CHAR_RADIUS-d)/d;rx+=dx*push;ry+=dy*push;}
   else{
    const dl=Math.abs(rx-box.minX),dr=Math.abs(box.maxX-rx),db=Math.abs(ry-box.minY),dt=Math.abs(box.maxY-ry);
    const m=Math.min(dl,dr,db,dt);
    if(m===dl)rx=box.minX-CHAR_RADIUS;else if(m===dr)rx=box.maxX+CHAR_RADIUS;else if(m===db)ry=box.minY-CHAR_RADIUS;else ry=box.maxY+CHAR_RADIUS;
   }
  }
 }
 return [rx,ry];
}

/* ========== WORKSHOP & CHARACTER STATE ========== */
const state={
 bandsaw:{fence:SAW_TARGET_MM+SAW_KERF_MM,clamp:false,extraction:false,power:false,estop:false,cutWidth:null,offcutWidth:null},
 printer:{preheat:false,homed:false,queued:false,layerHeight:.2,preview:null},
 laser:{lid:false,extraction:false,focus:0,framed:false,frameProgress:-1},
 bench:{clamped:false,measurement:20,axis:'x',workpiece:null,passed:false},
 desk:{selectedExample:'cad-open-enclosure'}
};

const player={
 x:0,y:.15,z:0,vz:0,yaw:0,targetYaw:0,
 walkPhase:0,speed:0,sprinting:false,moving:false,
 moveTarget:null,pendingStation:null,
 carrying:null, // {kind,label,size,color}
 stepTimer:0,bob:0,nearStation:null
};

const cameraModes=['follow','close','overview'];
let camMode='follow';
const keys=new Set();
const touchInput={x:0,y:0,sprint:false};
const particles=[];
let worldTime=0,lastFrameTs=0,gameRAF=0,animRunning=false;

function spawnBurst(x,y,z,count,color,spread=1.8,upSpeed=2.1,size=.055,life=.65){
 for(let i=0;i<count;i++){
  const a=Math.random()*Math.PI*2,sp=Math.random()*spread;
  particles.push({
   x,y,z,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:upSpeed*(.5+Math.random()*.7),
   size:size*(.6+Math.random()*.7),color,life,maxLife:life
  });
 }
 if(particles.length>120)particles.splice(0,particles.length-120);
}

/* ========== UI SHELL ========== */
const shell=document.createElement('section');
shell.id='shopFloorExperience';shell.className='shop-floor-experience';shell.hidden=true;
shell.innerHTML=`
<header class="shop-floor-top">
 <div><strong>SHOP FLOOR</strong><span id="shopLocation">Free roam · WASD or tap floor</span></div>
 <div class="shop-quest-strip" id="shopQuestStrip" aria-label="Workshop progress"></div>
 <span class="shop-sim-tag">PRACTICE SCENE · NO MACHINE CONNECTED</span>
 <button type="button" id="shopCamMode" title="Cycle camera mode (C)">Cam: Follow</button>
 <button type="button" data-open-diagnostics>Diagnostics</button>
 <button type="button" id="shopExit">Return to CAD</button>
</header>
<div class="shop-floor-grid" id="shopGrid">
 <div class="shop-scene">
  <canvas id="shopScene" aria-label="Interactive 3D workshop with playable engineer character"></canvas>
  <div class="shop-world-panels" id="shopWorldPanels" aria-hidden="true"></div>
  <div class="shop-hud-top">
   <nav class="shop-quick-stations" id="shopQuickStations" aria-label="Quick walk to station"></nav>
   <div class="shop-carry-chip" id="shopCarryChip" hidden>
    <span class="shop-carry-dot"></span>
    <span id="shopCarryText"></span>
    <button type="button" id="shopDropBtn" title="Drop item">Drop</button>
   </div>
  </div>
  <div class="shop-interact-prompt" id="shopInteractPrompt" hidden>
   <button type="button" id="shopInteractBtn"><kbd>E</kbd><span id="shopInteractText">Interact</span></button>
  </div>
  <div class="shop-touch-pad" id="shopTouchPad" aria-label="Character movement controls">
   <button type="button" data-dir="up" aria-label="Move forward"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 3l6 8H2z"/></svg></button>
   <div class="shop-touch-mid">
    <button type="button" data-dir="left" aria-label="Move left"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 8l8-6v12z"/></svg></button>
    <button type="button" data-dir="jump" class="shop-touch-jump" aria-label="Jump"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12V4m0 0L4.5 7.5M8 4l3.5 3.5M3 2.5h10"/></svg></button>
    <button type="button" data-dir="right" aria-label="Move right"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M13 8L5 2v12z"/></svg></button>
   </div>
   <button type="button" data-dir="down" aria-label="Move backward"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 13l-6-8h12z"/></svg></button>
  </div>
  <div class="shop-scene-tip" id="shopSceneTip">WASD move · Shift sprint · Space jump · E interact · Tap floor or machine</div>
 </div>
 <aside class="shop-controls"><div id="shopStationPanel"></div></aside>
</div>`;
document.body.append(shell);

const $=id=>document.getElementById(id);
const panel=$('shopStationPanel'),screenLayer=$('shopWorldPanels');

/* Quick-walk buttons */
const quickBar=$('shopQuickStations');
for(const [id,st] of Object.entries(stations)){
 const b=document.createElement('button');
 b.type='button';b.dataset.station=id;
 b.innerHTML='<kbd>'+st.key+'</kbd> '+st.short;
 b.addEventListener('click',()=>goToStation(id));
 quickBar.append(b);
}

/* World-projected 3D screens mounted on machines */
const worldScreens={
 bandsaw:{size:[160,220],normal:[1,0,0],corners:[[-3.745,-2.25,1.46],[-3.745,-1.98,1.46],[-3.745,-1.98,1.08],[-3.745,-2.25,1.08]]},
 desk:{size:[190,120],normal:[0,1,0],corners:[[-.84,-4.205,1.48],[-.10,-4.205,1.48],[-.10,-4.205,1.08],[-.84,-4.205,1.08]]},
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

function stopLaserFrame(){laserFrameToken++;if(laserFrameRAF)cancelAnimationFrame(laserFrameRAF);laserFrameRAF=0;}
function startLaserFrame(onProgress,onComplete){
 stopLaserFrame();
 const token=laserFrameToken,start=performance.now();let last=-1;
 const step=now=>{
  if(token!==laserFrameToken)return;
  const progress=clamp((now-start)/2200,0,1);
  if(progress===1||progress-last>=.03){last=progress;onProgress(progress);}
  if(progress<1)laserFrameRAF=requestAnimationFrame(step);
  else{laserFrameRAF=0;onComplete();}
 };
 laserFrameRAF=requestAnimationFrame(step);
}
function uiButton(text,fn,cls){
 const b=document.createElement('button');b.type='button';b.className=cls||'';b.textContent=text;b.addEventListener('click',fn);return b;
}
function row(...items){const d=document.createElement('div');d.className='shop-action-row';d.append(...items);return d;}
function card(title,content){const c=document.createElement('section');c.className='shop-machine-card';const h=document.createElement('h3');h.textContent=title;c.append(h,content);return c;}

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
function sliceMeshLayer(sourceMesh,z){
 const segments=[],epsilon=1e-7;
 for(const face of sourceMesh.faces){
  const hits=[];
  for(let i=0;i<face.length;i++){
   const a=sourceMesh.vertices[face[i]],b=sourceMesh.vertices[face[(i+1)%face.length]];
   if((a[2]<=z)===(b[2]<=z))continue;
   const t=(z-a[2])/(b[2]-a[2]),point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   if(!hits.some(p=>Math.hypot(p[0]-point[0],p[1]-point[1])<epsilon))hits.push(point);
  }
  for(let i=0;i+1<hits.length;i+=2)segments.push([hits[i],hits[i+1]]);
 }
 return segments;
}
function createPrinterLayer(sourceMesh,layerHeight,index){
 const dimensions=meshDimensions(sourceMesh);if(!dimensions||dimensions.size[2]<=0)return null;
 const count=Math.max(1,Math.ceil(dimensions.size[2]/layerHeight)),layer=clamp(index|0,0,count-1);
 const z=dimensions.min[2]+Math.min(dimensions.size[2],(layer+.5)*layerHeight);
 return {layer,count,layerHeight,z,segments:sliceMeshLayer(sourceMesh,z)};
}
function appendPrinterLayer(out,preview,dimensions){
 if(!preview?.segments?.length)return;
 const center=[(dimensions.min[0]+dimensions.max[0])/2,(dimensions.min[1]+dimensions.max[1])/2];
 const z=.86+(preview.z-dimensions.min[2])*MM_TO_SCENE,half=.007;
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
 const lower=[],upper=[];
 for(const p of sorted){while(lower.length>1&&turn(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of sorted.slice().reverse()){while(upper.length>1&&turn(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 lower.pop();upper.pop();return lower.concat(upper);
}
function laserFootprint(source,dimensions){
 if(!source||!dimensions)return null;
 const hull=convexHull(source.vertices.map(p=>[p[0],p[1]]));if(hull.length<3)return null;
 const center=[(dimensions.min[0]+dimensions.max[0])/2,(dimensions.min[1]+dimensions.max[1])/2];
 return hull.map(p=>[3.32+(p[0]-center[0])*MM_TO_SCENE,2.28+(p[1]-center[1])*MM_TO_SCENE,.655]);
}
function appendLaserFootprint(out,points){
 if(!points||points.length<3)return;
 const offset=out.vertices.length;out.vertices.push(...points);
 for(let i=1;i<points.length-1;i++){out.faces.push([offset,offset+i,offset+i+1]);out.faceColors.push(state.laser.framed?C.greenBright:C.green);}
}
function laserHeadPosition(points,progress){
 if(!points?.length)return [3.32,2.28];
 if(progress<0)return [3.32+Math.sin(worldTime*.4)*.28,2.28];
 const lengths=points.map((p,i)=>{const q=points[(i+1)%points.length];return Math.hypot(q[0]-p[0],q[1]-p[1]);});
 const perimeter=lengths.reduce((sum,n)=>sum+n,0);if(perimeter<=1e-6)return [points[0][0],points[0][1]];
 let distance=(Math.max(0,progress)%1)*perimeter;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],length=lengths[i];
  if(distance<=length||i===points.length-1){const t=length?Math.min(1,distance/length):0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
  distance-=length;
 }
 return [points[0][0],points[0][1]];
}

/* ========== PLAYABLE CHARACTER & DYNAMIC MESH BUILDER ========== */
function appendCharacterClean(b){
 const x=player.x,y=player.y,z=player.z,yaw=player.yaw;
 const movingAmt=clamp(player.speed/2.8,0,1.35);
 const swing=Math.sin(player.walkPhase)*0.52*movingAmt;
 const bob=player.z>.02?0:(Math.abs(Math.cos(player.walkPhase))*0.045*movingAmt+Math.sin(worldTime*2.4)*0.014);
 const co=Math.cos(yaw),si=Math.sin(yaw);
 const W=(lx,ly,lz)=>[x+lx*co-ly*si,y+lx*si+ly*co,z+lz];

 // Ground contact shadow
 const shadowScale=clamp(1-player.z*.3,.5,1);
 b.addDiskZ(x,y,.015,.30*shadowScale,.004,12,C.shadow,null);

 // Helper to add oriented part at local pivot (px,py,pz) with local pitch around X
 function part(px,py,pz,rx,ry,rz,w,d,h,pitch,col){
  const p=W(px,py,pz);
  b.addRotBox(p[0],p[1],p[2],rx,ry,rz,w,d,h,yaw,pitch,col,null);
 }

 // Left & Right Legs (hip pivot at z=0.56)
 part(-.10,0,.56+bob*.3, -.075,-.08,-.46, .15,.16,.46, swing, C.navy);
 part(-.10,0,.56+bob*.3, -.08,-.09,-.56, .16,.21,.10, swing, C.dark);
 part(.10,0,.56+bob*.3, -.075,-.08,-.46, .15,.16,.46, -swing, C.navy);
 part(.10,0,.56+bob*.3, -.08,-.09,-.56, .16,.21,.10, -swing, C.dark);

 // Utility belt & torso (high-vis Frontier vest)
 const torsoLean=player.sprinting&&movingAmt>.2?0.12:0;
 part(0,0,.58+bob, -.21,-.13,0, .42,.26,.09, torsoLean, C.dark);
 part(0,0,.67+bob, -.20,-.125,0, .40,.25,.42, torsoLean, C.orange);
 // High-vis reflective stripes on vest
 part(0,0,.78+bob, -.205,-.132,0, .41,.264,.045, torsoLean, C.white);
 part(0,0,.92+bob, -.205,-.132,0, .41,.264,.035, torsoLean, C.white);
 // Navy collar / backpack / tool pack
 part(0,0,.72+bob, -.14,-.20,0, .28,.08,.28, torsoLean, C.steel);
 part(0,0,.96+bob, -.08,-.21,0, .16,.05,.06, torsoLean, C.amber);

 // Arms (shoulder pivot at z=1.03)
 const carrying=!!player.carrying;
 const leftArmSwing=carrying?1.18:-swing;
 const rightArmSwing=carrying?1.18:swing;
 part(-.27,0,1.03+bob, -.06,-.06,-.36, .12,.12,.36, leftArmSwing, C.navy);
 part(-.27,0,1.03+bob, -.055,-.055,-.44, .11,.11,.09, leftArmSwing, C.dark);
 part(.27,0,1.03+bob, -.06,-.06,-.36, .12,.12,.36, rightArmSwing, C.navy);
 part(.27,0,1.03+bob, -.055,-.055,-.44, .11,.11,.09, rightArmSwing, C.dark);

 // Head, safety visor, and hard hat
 part(0,0,1.12+bob, -.15,-.14,0, .30,.28,.28, 0, C.skin);
 // Safety glasses / visor facing +Y local (front)
 part(0,0,1.24+bob, -.155,.11,0, .31,.06,.09, 0, C.cyan);
 // Hard hat dome + brim + headlamp
 part(0,0,1.35+bob, -.17,-.16,0, .34,.32,.14, 0, C.amber);
 part(0,0,1.33+bob, -.20,-.19,0, .40,.42,.04, 0, C.orange);
 part(0,0,1.39+bob, -.06,.14,0, .12,.06,.06, 0, C.white);

 // Carried workpiece in front of engineer!
 if(carrying){
  const item=player.carrying;
  const col=item.color||C.woodLight;
  const sx=clamp((item.size?.[0]||40)*MM_TO_SCENE*1.6,.18,.42);
  const sy=clamp((item.size?.[1]||30)*MM_TO_SCENE*1.6,.16,.34);
  const sz=clamp((item.size?.[2]||18)*MM_TO_SCENE*1.8,.09,.22);
  part(0,.42,.90+bob, -sx/2,-sy/2,-sz/2, sx,sy,sz, 0, col);
 }
}

function buildDynamicMesh(){
 const dyn={vertices:[],faces:[],faceColors:[]};
 const b=makeBuilder(dyn,null);

 // 1. Bandsaw moving fence & live stock / split piece
 const saw=state.bandsaw;
 const fenceX=-4.21-saw.fence*MM_TO_SCENE;
 b.addBox(fenceX,-2.46,1.34,.12,1.08,.20,C.steel,null);
 b.addBox(fenceX+.025,-2.43,1.55,.07,.13,.07,C.orange,null);
 const stockX=-4.21-SAW_STOCK[0]*MM_TO_SCENE,stockY=-2.30,stockZ=1.36;
 const stockDepth=SAW_STOCK[1]*MM_TO_SCENE,stockHeight=SAW_STOCK[2]*MM_TO_SCENE;
 if(saw.cutWidth===null){
  b.addBox(stockX,stockY,stockZ,SAW_STOCK[0]*MM_TO_SCENE,stockDepth,stockHeight,C.woodLight,null);
 }else{
  const kerf=SAW_KERF_MM*MM_TO_SCENE,pw=saw.cutWidth*MM_TO_SCENE,ow=saw.offcutWidth*MM_TO_SCENE;
  if(pw>kerf&&!(player.carrying?.kind==='bandsaw cut blank'))b.addBox(-4.21-pw,stockY,stockZ,pw-kerf,stockDepth,stockHeight,C.woodLight,null);
  if(ow>kerf)b.addBox(stockX,stockY,stockZ,ow-kerf,stockDepth,stockHeight,C.wood,null);
 }
 if(saw.power){
  const pulse=.5+.5*Math.sin(worldTime*22);
  b.addBox(-4.23,-2.39,1.34,.085,.18,1.08,pulse>.5?C.amber:C.redBright,null);
 }

 // 2. Voron printer moving gantry & hotend + active CAD mesh / layer slice
 const source=activeCadMesh(),dimensions=meshDimensions(source),laserPath=laserFootprint(source,dimensions);
 const p=state.printer;
 let headX=p.homed?2.93:3.55,headY=-2.30;
 if(p.preview?.segments?.length){
  const seg=p.preview.segments[Math.floor(worldTime*4)%p.preview.segments.length];
  if(seg&&dimensions){
   const cx=(dimensions.min[0]+dimensions.max[0])/2,cy=(dimensions.min[1]+dimensions.max[1])/2;
   headX=clamp(3.23+(seg[0][0]-cx)*MM_TO_SCENE,2.58,3.88);
   headY=clamp(-1.67+(seg[0][1]-cy)*MM_TO_SCENE,-2.32,-1.05);
  }
 }else if(p.homed){
  headX=2.93+Math.sin(worldTime*1.3)*.03;
 }
 b.addBox(2.70,headY+1.26,1.93,1.18,.07,.07,C.dark,null);
 b.addBox(headX-.12,headY-.09,1.73,.25,.18,.25,p.preheat?C.redBright:C.orange,null);
 b.addBox(headX-.04,headY-.12,1.63,.09,.12,.12,C.steel,null);
 b.addBox(headX-.02,headY-.13,1.58,.04,.06,.06,p.preheat?C.amber:C.orange,null);
 if(source&&dimensions){
  if(p.preview)appendPrinterLayer(dyn,p.preview,dimensions);
  else appendPartMesh(dyn,source,dimensions,[3.23,-1.67,.86],MM_TO_SCENE);
  appendLaserFootprint(dyn,laserPath);
 }

 // 3. Laser cutter head & live vertical beam
 const laserPt=laserHeadPosition(laserPath,state.laser.frameProgress);
 b.addBox(laserPt[0]-.075,laserPt[1]-.07,1.30,.15,.14,.12,C.red,null);
 b.addBox(laserPt[0]-.025,laserPt[1]-.02,1.24,.05,.04,.07,C.orange,null);
 if(state.laser.frameProgress>=0&&laserFrameRAF){
  b.addCylinder(laserPt[0],laserPt[1],.65,.018,.60,'z',6,C.redBright,null);
  b.addDiskZ(laserPt[0],laserPt[1],.66,.07,.01,8,C.amber,null);
 }

 // 4. Assembly bench workpiece
 const benchStock=state.bench.workpiece;
 if(benchStock){
  const s=benchStock.size;
  b.addBox(.10,1.80,1.22,s[0]*MM_TO_SCENE,s[1]*MM_TO_SCENE,s[2]*MM_TO_SCENE,C.woodLight,null);
 }else if(source&&dimensions){
  appendPartMesh(dyn,source,dimensions,[.10,1.80,1.22],MM_TO_SCENE);
 }else{
  b.addBox(.10,1.80,1.22,46*MM_TO_SCENE,50*MM_TO_SCENE,20*MM_TO_SCENE,C.wood,null);
 }

 // 5. Active/nearest station floating beacon diamond
 const beaconId=active||player.nearStation;
 if(beaconId&&stations[beaconId]){
  const st=stations[beaconId];
  const bob=Math.sin(worldTime*3.8)*.10;
  b.addDiamond(st.pad[0],st.pad[1],2.15+bob,.16,.24,active===beaconId?C.greenBright:C.amber,null);
  b.addRingZ(st.pad[0],st.pad[1],.018,.34,.44,.018,16,active===beaconId?C.greenBright:C.amber,null);
 }

 // 6. Click-to-move waypoint beacon
 if(player.moveTarget){
  const mt=player.moveTarget,pulse=.5+.5*Math.sin(worldTime*8);
  b.addRingZ(mt[0],mt[1],.02,.10+pulse*.10,.17+pulse*.10,.025,12,C.cyan,null);
  b.addDiamond(mt[0],mt[1],.38+pulse*.10,.08,.12,C.cyan,null);
 }

 // 7. Particles (dust, sawdust, sparks)
 for(const pt of particles){
  const s=pt.size*(pt.life/pt.maxLife);
  if(s>.004)b.addBox(pt.x-s/2,pt.y-s/2,pt.z-s/2,s,s,s,pt.color,null);
 }

 // 8. Playable Engineer Character!
 appendCharacterClean(b);

 return dyn;
}

/* ========== QUEST / PROGRESS CHIPS ========== */
function updateHud(){
 const hasCad=!!activeCadMesh();
 const cutDone=state.bandsaw.cutWidth!==null;
 const benchDone=state.bench.passed;
 const sliceDone=!!state.printer.preview;
 const laserDone=state.laser.framed;
 const strip=$('shopQuestStrip');
 if(strip){
  const items=[['CAD',hasCad,'desk'],['CUT',cutDone,'bandsaw'],['BENCH',benchDone,'bench'],['SLICE',sliceDone,'printer'],['LASER',laserDone,'laser']];
  strip.replaceChildren(...items.map(([label,done,id])=>{
   const b=document.createElement('button');b.type='button';
   b.className='shop-quest-chip'+(done?' done':'');
   b.textContent=(done?'✓ ':'')+label;
   b.title='Go to '+stations[id].name;
   b.addEventListener('click',()=>goToStation(id));
   return b;
  }));
 }
 const carryChip=$('shopCarryChip');
 if(carryChip){
  carryChip.hidden=!player.carrying;
  if(player.carrying)$('shopCarryText').textContent='HOLDING: '+player.carrying.label;
 }
 const prompt=$('shopInteractPrompt');
 if(prompt){
  const show=player.nearStation&&!active;
  prompt.hidden=!show;
  if(show){
   const st=stations[player.nearStation];
   let text=st.name+' · '+st.hint;
   if(player.nearStation==='bench'&&player.carrying)text='Place '+player.carrying.label+' on Bench';
   $('shopInteractText').textContent=text;
  }
 }
 for(const btn of quickBar.querySelectorAll('button')){
  const id=btn.dataset.station;
  btn.classList.toggle('active',active===id);
  btn.classList.toggle('near',player.nearStation===id&&active!==id);
 }
}

/* ========== NAVIGATION & CAMERA ========== */
function goToStation(id){
 const st=stations[id];if(!st)return;
 player.moveTarget=[st.pad[0],st.pad[1]];
 player.pendingStation=id;
 if(active&&active!==id){active=null;renderStation();}
 $('shopLocation').textContent='Walking to '+st.name+'…';
 updateHud();
}
function interactWithStation(id){
 if(!id||!stations[id])return;
 if(id!=='laser'&&laserFrameRAF){stopLaserFrame();state.laser.frameProgress=-1;state.laser.framed=false;}
 // Auto-place carried workpiece when interacting with bench!
 if(id==='bench'&&player.carrying){
  const item=player.carrying;
  state.bench.workpiece={kind:item.kind,size:item.size};
  state.bench.measurement=20;state.bench.passed=false;
  player.carrying=null;
  spawnBurst(.15,1.85,1.35,14,C.greenBright,1.2,1.6,.05,.55);
 }
 active=id;player.pendingStation=null;player.moveTarget=null;
 const st=stations[id];
 player.targetYaw=Math.atan2(st.target[1]-player.y,st.target[0]-player.x)-Math.PI/2;
 $('shopLocation').textContent=st.name;
 shell.classList.add('station-open');
 renderStation();
 if(!sceneView)return;
 const token=++moveToken;if(moveFrame)cancelAnimationFrame(moveFrame);
 const from=[...sceneView.target],fromD=sceneView.distance,to=st.target.slice(),toD=st.distance,start=performance.now();
 const step=now=>{
  if(token!==moveToken)return;
  const t=clamp((now-start)/460,0,1),e=t*t*(3-2*t);
  sceneView.target=from.map((v,i)=>v+(to[i]-v)*e);
  sceneView.distance=fromD+(toD-fromD)*e;sceneView.drawSoon();scheduleWorldDisplayPosition();
  if(t<1)moveFrame=requestAnimationFrame(step);else moveFrame=0;
 };
 moveFrame=requestAnimationFrame(step);
}
function leaveStation(){
 if(!active)return;
 active=null;shell.classList.remove('station-open');
 $('shopLocation').textContent='Free roam · WASD or tap floor';
 renderStation();
}
function walkToPoint(point){
 if(!point)return;
 const [tx,ty]=resolveCollisions(point[0],point[1]);
 player.moveTarget=[tx,ty];
 player.pendingStation=null;
 if(active)leaveStation();
 $('shopLocation').textContent='Walking across floor';
 updateHud();
}
function cycleCamMode(){
 const idx=cameraModes.indexOf(camMode);
 camMode=cameraModes[(idx+1)%cameraModes.length];
 const labels={follow:'Follow',close:'Close',overview:'Overview'};
 $('shopCamMode').textContent='Cam: '+labels[camMode];
 if(sceneView&&!active){
  if(camMode==='overview'){sceneView.target=[0,0,1.0];sceneView.distance=19.5;sceneView.pitch=.72;}
  else if(camMode==='close'){sceneView.distance=6.4;sceneView.pitch=.44;}
  else{sceneView.distance=12.5;sceneView.pitch=.56;}
  sceneView.drawSoon();
 }
}

/* ========== FIXED-STEP GAME LOOP ========== */
function updateSimulation(dt){
 worldTime+=dt;
 // 1. Movement input vector (camera-relative on screen!)
 let ix=touchInput.x,iy=touchInput.y;
 if(keys.has('KeyA')||keys.has('ArrowLeft'))ix-=1;
 if(keys.has('KeyD')||keys.has('ArrowRight'))ix+=1;
 if(keys.has('KeyW')||keys.has('ArrowUp'))iy+=1;
 if(keys.has('KeyS')||keys.has('ArrowDown'))iy-=1;

 let moveX=0,moveY=0;
 const manualLen=Math.hypot(ix,iy);
 if(manualLen>.05){
  // Manual input cancels click-to-move and closes active station smoothly
  player.moveTarget=null;player.pendingStation=null;
  if(active)leaveStation();
  const yaw=sceneView?sceneView.yaw:.72;
  // Screen-right & screen-forward projected onto XY floor plane
  const fwdX=-Math.cos(yaw),fwdY=-Math.sin(yaw);
  const rgtX=-Math.sin(yaw),rgtY=Math.cos(yaw);
  moveX=(rgtX*ix+fwdX*iy)/manualLen;
  moveY=(rgtY*ix+fwdY*iy)/manualLen;
  player.sprinting=keys.has('ShiftLeft')||keys.has('ShiftRight')||touchInput.sprint;
 }else if(player.moveTarget){
  const dx=player.moveTarget[0]-player.x,dy=player.moveTarget[1]-player.y,dist=Math.hypot(dx,dy);
  if(dist<.16){
   player.moveTarget=null;
   if(player.pendingStation){const stId=player.pendingStation;player.pendingStation=null;interactWithStation(stId);}
  }else{
   moveX=dx/dist;moveY=dy/dist;player.sprinting=dist>2.2;
  }
 }else{
  player.sprinting=false;
 }

 const maxSpeed=player.sprinting?4.6:2.85;
 const targetSpeed=Math.hypot(moveX,moveY)*maxSpeed;
 player.speed=lerp(player.speed,targetSpeed,clamp(dt*12,0,1));
 player.moving=player.speed>.12;

 if(player.moving){
  const nx=player.x+moveX*player.speed*dt;
  const ny=player.y+moveY*player.speed*dt;
  // Axis-separated slide collision check!
  const [sx]=resolveCollisions(nx,player.y);
  const [,sy]=resolveCollisions(sx,ny);
  player.x=sx;player.y=sy;
  player.targetYaw=Math.atan2(moveY,moveX)-Math.PI/2;
  player.walkPhase+=dt*(player.sprinting?14:9.5);
  player.stepTimer+=dt;
  if(player.z<=.01&&player.stepTimer>(player.sprinting?.22:.36)){
   player.stepTimer=0;
   spawnBurst(player.x,player.y,.05,player.sprinting?3:1,C.steelLight,.5,.65,.045,.38);
  }
 }

 // Smooth character turning
 player.yaw+=angleDiff(player.targetYaw,player.yaw)*clamp(dt*12,0,1);

 // Vertical jump physics
 if(player.z>0||player.vz>0){
  player.vz-=14.5*dt;
  player.z+=player.vz*dt;
  if(player.z<=0){
   player.z=0;player.vz=0;
   spawnBurst(player.x,player.y,.04,5,C.steelLight,.9,.75,.05,.35);
  }
 }

 // Update particles
 for(let i=particles.length-1;i>=0;i--){
  const pt=particles[i];
  pt.life-=dt;
  if(pt.life<=0){particles.splice(i,1);continue;}
  pt.vz-=6.2*dt;
  pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.z=Math.max(.02,pt.z+pt.vz*dt);
 }

 // Nearest station proximity check
 let nearest=null,bestD=Infinity;
 for(const [id,st] of Object.entries(stations)){
  const d=Math.hypot(player.x-st.pad[0],player.y-st.pad[1]);
  if(d<st.interactRadius&&d<bestD){bestD=d;nearest=id;}
 }
 if(nearest!==player.nearStation){player.nearStation=nearest;updateHud();}

 // Smooth follow camera when not locked to a station or overview
 if(sceneView&&!active&&!moveFrame){
  if(camMode==='follow'||camMode==='close'){
   const tx=player.x,ty=player.y,tz=1.05;
   const k=clamp(dt*5.5,0,1);
   sceneView.target=[lerp(sceneView.target[0],tx,k),lerp(sceneView.target[1],ty,k),lerp(sceneView.target[2],tz,k)];
  }
 }

 // Push dynamic mesh to GPU buffer 4 at 60fps
 if(sceneView){
  sceneView.updateDynamic(buildDynamicMesh());
  positionWorldDisplay();
 }
}

function gameTick(now){
 if(!animRunning||shell.hidden){animRunning=false;return;}
 const dt=lastFrameTs?Math.min((now-lastFrameTs)/1000,.05):.016;
 lastFrameTs=now;
 updateSimulation(dt);
 gameRAF=requestAnimationFrame(gameTick);
}
function startLoop(){
 if(animRunning)return;
 animRunning=true;lastFrameTs=0;
 gameRAF=requestAnimationFrame(gameTick);
}
function stopLoop(){
 animRunning=false;if(gameRAF){cancelAnimationFrame(gameRAF);gameRAF=0;}
}

/* ========== WORLD-PROJECTED SCREENS ========== */
function makeWorldDisplay(id,title,lines,footer,ready=false){
 const spec=worldScreens[id];if(!spec)return;
 const element=spec.element;
 element.querySelector('.shop-world-screen-head strong').textContent=title;
 element.querySelector('.shop-world-screen-head small').textContent=active===id?'LIVE':'IDLE';
 element.querySelector('.shop-world-screen-led').classList.toggle('ready',ready);
 const rows=element.querySelector('.shop-world-screen-lines');rows.replaceChildren();
 for(const [k,v] of lines){
  const r=document.createElement('div');r.className='shop-world-screen-row';
  const n=document.createElement('span');n.textContent=k;
  const val=document.createElement('b');val.textContent=String(v);
  r.append(n,val);rows.append(r);
 }
 element.querySelector('.shop-world-screen-foot').textContent=footer;
}
function updateWorldDisplayContent(){
 const b=state.bandsaw,printer=state.printer,laser=state.laser,bench=state.bench;
 const dimensions=meshDimensions(activeCadMesh()),hasCad=!!dimensions;
 const sawSafe=b.clamp&&b.extraction&&!b.estop;
 makeWorldDisplay('bandsaw','BANDSAW · SETUP',[
  ['FENCE',b.fence+' mm'],['CLAMP',b.clamp?'SECURED':'OPEN'],['EXTRACTION',b.extraction?'ON':'OFF'],['BLADE',b.power?'ON':'OFF'],['PART',b.cutWidth===null?'RAW STOCK':b.cutWidth+' mm CUT']
 ],b.estop?'EMERGENCY STOP':b.cutWidth!==null?'CUT COMPLETE':sawSafe?'READY TO CUT':'SETUP REQUIRED',sawSafe&&b.power);
 makeWorldDisplay('desk','WORKSTATION · CAD',[
  ['MODEL',hasCad?'ACTIVE CAD':'NO MODEL'],['SIZE',dimensions?dimensions.size.map(v=>v.toFixed(0)).join('×')+' mm':'—'],['HANDS',player.carrying?player.carrying.label.slice(0,14):'EMPTY']
 ],hasCad?'PRESS E TO INSPECT':'OPEN AN EXAMPLE',hasCad);
 makeWorldDisplay('printer','KLIPPER · MAINSAIL',[
  ['HOTEND',printer.preheat?'205 °C':'22 °C'],['BED',printer.preheat?'60 °C':'22 °C'],['AXES',printer.homed?'HOMED':'NOT HOMED'],['FILE',printer.preview?'LAYER PREVIEW':hasCad?'CAD · UNSLICED':'NO CAD MODEL']
 ],printer.preview?'LAYER PREVIEW · NO G-CODE':'JOB NOT READY',!!printer.preview);
 const laserFits=!!dimensions&&dimensions.size[0]<=285&&dimensions.size[1]<=220;
 makeWorldDisplay('laser','GRBL · WORKCELL',[
  ['LID',laser.lid?'CLOSED':'OPEN'],['EXTRACTION',laser.extraction?'ON':'OFF'],['CAD BED',dimensions?dimensions.size[0].toFixed(0)+'×'+dimensions.size[1].toFixed(0)+' mm':'NO PART'],['BED FIT',laserFits?'FITS':'CHECK SIZE']
 ],laser.framed?'FRAME CHECKED · INACTIVE':laserFits?'READY TO FRAME':'CAD PART NEEDED',laser.framed);
 updateHud();
}
function projectWorldPoint(point,camera,rect){
 const rel=point.map((v,i)=>v-camera.eye[i]),depth=dot3(rel,camera.forward);
 if(depth<=.001)return null;
 const aspect=rect.width/Math.max(1,rect.height);
 return {x:rect.width/2+(dot3(rel,camera.right)*2.1/aspect/depth)*rect.width/2,
  y:rect.height/2-(dot3(rel,camera.up)*2.1/depth)*rect.height/2};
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
  const div=matrix[col][col];for(let j=col;j<=8;j++)matrix[col][j]/=div;
  for(let row=0;row<8;row++)if(row!==col){const f=matrix[row][col];for(let j=col;j<=8;j++)matrix[row][j]-=f*matrix[col][j];}
 }
 const h=matrix.map(r=>r[8]);
 return 'matrix3d('+[h[0],h[3],0,h[6],h[1],h[4],0,h[7],0,0,1,0,h[2],h[5],0,1].join(',')+')';
}
function positionWorldDisplay(){
 for(const [id,spec] of Object.entries(worldScreens))spec.element.hidden=!sceneView||active!==id;
 if(!sceneView||!active||!worldScreens[active])return;
 const spec=worldScreens[active],camera=sceneView.camera();
 const center=spec.corners.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/4),[0,0,0]);
 const toEye=camera.eye.map((v,i)=>v-center[i]);
 if(dot3(toEye,spec.normal)<=0){spec.element.hidden=true;return;}
 const rect=$('shopScene').getBoundingClientRect(),quad=spec.corners.map(p=>projectWorldPoint(p,camera,rect));
 if(quad.some(p=>!p)){spec.element.hidden=true;return;}
 const transform=solveScreenTransform(spec.size[0],spec.size[1],quad);
 if(!transform){spec.element.hidden=true;return;}
 spec.element.hidden=false;spec.element.style.transform=transform;
}
function syncWorldDisplays(){updateWorldDisplayContent();positionWorldDisplay();}
function scheduleWorldDisplayPosition(){requestAnimationFrame(positionWorldDisplay);}

/* ========== CONTROLS & STATION PANELS ========== */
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
 const track=document.createElement('span');track.className='shop-switch-track';track.append(document.createElement('i'));
 b.append(name,track,stateLabel);
 function paint(){b.setAttribute('aria-pressed',String(value));stateLabel.textContent=value?'ON':'OFF';track.classList.toggle('on',value);}
 paint();b.addEventListener('click',()=>{value=!value;paint();onChange(value);});
 return {element:b,set:next=>{value=!!next;paint();}};
}
function tempTile(label,value,unit){const d=document.createElement('div');d.className='shop-temp-tile';d.innerHTML='<small>'+label+'</small><strong>'+value+'<span>'+unit+'</span></strong>';return d;}

function renderStation(){
 panel.replaceChildren();
 if(!active){
  const h=document.createElement('h2');h.textContent='Workshop Floor';
  const p=document.createElement('p');p.textContent='Move your engineer with WASD / Arrow keys, click the floor to walk, or hit 1–5 to jump to a station.';
  const list=document.createElement('div');list.className='shop-room-map';
  for(const [id,st] of Object.entries(stations)){
   const b=uiButton('['+st.key+'] '+st.name+' — '+st.hint,()=>goToStation(id),'shop-control-button');
   list.append(b);
  }
  const controlsCard=document.createElement('div');controlsCard.className='shop-controls-legend';
  controlsCard.innerHTML='<div><kbd>WASD</kbd> Walk</div><div><kbd>Shift</kbd> Sprint</div><div><kbd>Space</kbd> Jump</div><div><kbd>E</kbd> Interact</div><div><kbd>C</kbd> Camera</div><div><kbd>Esc</kbd> Step back</div>';
  panel.append(h,p,card('Stations',list),card('Controls',controlsCard),card('Active project',makeProjectLink()));
  syncWorldDisplays();return;
 }
 const s=stations[active],head=document.createElement('div');head.className='shop-panel-header-row';
 const titleWrap=document.createElement('div');
 const title=document.createElement('h2');title.textContent=s.name;
 const subtitle=document.createElement('p');subtitle.className='shop-machine-subtitle';subtitle.textContent=s.subtitle;
 titleWrap.append(title,subtitle);
 const back=uiButton('← Walk',leaveStation,'shop-back-btn');
 head.append(titleWrap,back);
 const badge=document.createElement('span');badge.className='shop-live-badge';badge.textContent='INTERACTIVE · LOCAL SIM';
 panel.append(head,badge);
 if(active==='bandsaw')renderBandsaw();
 else if(active==='desk')renderDesk();
 else if(active==='printer')renderPrinter();
 else if(active==='laser')renderLaser();
 else renderBench();
 syncWorldDisplays();
}

function makeProjectLink(){
 const box=document.createElement('div');box.className='shop-project-link';
 const dims=meshDimensions(activeCadMesh());
 const p=document.createElement('p');
 p.textContent=dims
  ?'Active CAD part loaded · '+dims.size.map(v=>v.toFixed(1)).join(' × ')+' mm'
  :'LED indicator enclosure · 40 × 25 mm PCB · 46 × 31 mm cavity';
 const b=uiButton(dims?'Open CAD Editor':'Load Enclosure Example',()=>{
  if(!dims)window.GeometryWorkspace?.openExample('cad-open-enclosure');
  close();
 });
 box.append(p,b);return box;
}

function downloadTextFile(filename,content,mime='text/plain'){
 const blob=new Blob([content],{type:mime});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=filename;
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function generatePrinterGcode(sourceMesh,layerHeight){
 const dims=meshDimensions(sourceMesh);if(!dims||dims.size[2]<=0)return null;
 const lh=clamp(Number(layerHeight)||.2,.08,.4),lineWidth=.42,filArea=Math.PI*(1.75/2)**2;
 const ePerMm=(lh*lineWidth)/filArea,cx=(dims.min[0]+dims.max[0])/2,cy=(dims.min[1]+dims.max[1])/2;
 const bedX=150,bedY=150,layerCount=Math.max(1,Math.ceil(dims.size[2]/lh));
 const maxLayers=Math.min(layerCount,250);
 const lines=[
  '; Generated by Frontier Engineers Workshop — Voron Trident 300',
  '; Part size: '+dims.size.map(v=>v.toFixed(2)).join(' x ')+' mm',
  '; Layer height: '+lh.toFixed(2)+' mm | Layers: '+layerCount,
  'G90 ; absolute positioning','M83 ; relative extruder','G21 ; millimetres',
  'M104 S205 ; set hotend','M140 S60 ; set bed','M109 S205','M190 S60',
  'G28 ; home all axes','G92 E0'
 ];
 let totalDist=0,totalE=0,totalSegs=0;
 for(let i=0;i<maxLayers;i++){
  const z=Math.min(dims.size[2],(i+1)*lh),sliceZ=dims.min[2]+Math.min(dims.size[2],(i+.5)*lh);
  const segs=sliceMeshLayer(sourceMesh,sliceZ);
  if(!segs.length)continue;
  lines.push(';LAYER:'+i,'G0 Z'+z.toFixed(2)+' F600');
  let lastX=null,lastY=null;
  for(const [a,b] of segs){
   const x1=bedX+(a[0]-cx),y1=bedY+(a[1]-cy),x2=bedX+(b[0]-cx),y2=bedY+(b[1]-cy);
   const len=Math.hypot(x2-x1,y2-y1);if(len<.05)continue;
   if(lastX===null||Math.hypot(x1-lastX,y1-lastY)>.15)lines.push('G0 X'+x1.toFixed(2)+' Y'+y1.toFixed(2)+' F6000');
   const e=len*ePerMm;totalE+=e;totalDist+=len;totalSegs++;
   lines.push('G1 X'+x2.toFixed(2)+' Y'+y2.toFixed(2)+' E'+e.toFixed(4)+' F'+(i===0?1200:2400));
   lastX=x2;lastY=y2;
  }
 }
 lines.push('M104 S0 ; hotend off','M140 S0 ; bed off','G91','G0 Z10 F600','G90','G0 X10 Y290 F6000','M84 ; disable steppers');
 const grams=(totalE*filArea*1.24)/1000;
 const minutes=Math.max(.5,(totalDist/38)/60+layerCount*.04);
 return {text:lines.join('\n'),layers:layerCount,segments:totalSegs,filamentMm:totalE,grams,minutes};
}
function generateLaserOutputs(sourceMesh,dims,feedMmMin=600){
 if(!sourceMesh||!dims)return null;
 const hull=convexHull(sourceMesh.vertices.map(p=>[p[0],p[1]]));
 if(hull.length<3)return null;
 const pad=5,w=dims.size[0]+pad*2,h=dims.size[1]+pad*2;
 const pts=hull.map(p=>[p[0]-dims.min[0]+pad,dims.max[1]-p[1]+pad]);
 let perim=0;
 for(let i=0;i<pts.length;i++){const q=pts[(i+1)%pts.length];perim+=Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1]);}
 const svgPts=pts.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w.toFixed(2)+'mm" height="'+h.toFixed(2)+'mm" viewBox="0 0 '+w.toFixed(2)+' '+h.toFixed(2)+'"><polygon points="'+svgPts+'" fill="none" stroke="#ff2a00" stroke-width="0.2"/></svg>';
 const nc=[
  '; GRBL Laser Toolpath — Frontier Engineers Workshop',
  '; Size: '+dims.size[0].toFixed(2)+' x '+dims.size[1].toFixed(2)+' mm | Perimeter: '+perim.toFixed(1)+' mm',
  'G21 ; mm','G90 ; absolute','M5 ; laser off',
  'G0 X'+pts[0][0].toFixed(2)+' Y'+pts[0][1].toFixed(2),
  'M3 S800 ; laser on'
 ];
 for(let i=1;i<=pts.length;i++){
  const p=pts[i%pts.length];
  nc.push('G1 X'+p[0].toFixed(2)+' Y'+p[1].toFixed(2)+' F'+feedMmMin);
 }
 nc.push('M5 ; laser off','G0 X0 Y0');
 return {svg,nc:nc.join('\n'),perimeterMm:perim,seconds:(perim/feedMmMin)*60};
}
function activePcbSizeMm(){
 const snap=window.GeometryWorkspace?.snapshot();
 const doc=snap?.pcbDocument||snap?.document;
 if(doc?.boardWidth&&doc?.boardHeight)return [Number(doc.boardWidth),Number(doc.boardHeight)];
 return [40,25];
}

function renderDesk(){
 const wrap=document.createElement('div');wrap.className='shop-practice-task';
 const src=activeCadMesh(),dims=meshDimensions(src);
 const stats=document.createElement('p');stats.className='shop-artifact-status';
 stats.textContent=src&&dims
  ?'Active CAD model: '+dims.size.map(v=>v.toFixed(1)).join(' × ')+' mm · '+src.vertices.length+' verts · '+src.faces.length+' faces'
  :'No CAD mesh loaded yet. Pick a project below to generate it live.';

 const pcb=activePcbSizeMm(),wall=3;
 const fitBox=document.createElement('p');
 if(dims){
  const cx=(dims.size[0]-pcb[0]-wall*2)/2,cy=(dims.size[1]-pcb[1]-wall*2)/2;
  const ok=cx>=0&&cy>=0;
  fitBox.className='shop-panel-status'+(ok?' ready':'');
  fitBox.textContent=ok
   ?'PASS · '+pcb[0]+'×'+pcb[1]+' mm PCB fits inside '+dims.size[0].toFixed(1)+'×'+dims.size[1].toFixed(1)+' mm part ('+cx.toFixed(1)+' / '+cy.toFixed(1)+' mm clearance per side).'
   :'WARN · '+pcb[0]+'×'+pcb[1]+' mm PCB is tight vs '+dims.size[0].toFixed(1)+'×'+dims.size[1].toFixed(1)+' mm CAD part (delta '+cx.toFixed(1)+' / '+cy.toFixed(1)+' mm).';
 }else{
  fitBox.className='shop-panel-status';
  fitBox.textContent='Load a CAD enclosure to check fit against the '+pcb[0]+' × '+pcb[1]+' mm PCB.';
 }

 const carryBtn=uiButton(player.carrying?.kind==='active CAD part'?'Put down CAD part':'Pick up CAD part',()=>{
  if(player.carrying?.kind==='active CAD part'){player.carrying=null;}
  else if(dims){player.carrying={kind:'active CAD part',label:'CAD part ('+dims.size[0].toFixed(0)+'mm)',size:dims.size,color:C.orange};spawnBurst(player.x,player.y,1.1,8,C.orange,1.0,1.2,.045,.4);}
  renderStation();
 },'shop-control-button');
 carryBtn.disabled=!dims;
 const openCad=uiButton('Open Solid CAD Editor',close,'shop-power');

 const exSelect=document.createElement('select');
 exSelect.setAttribute('aria-label','Choose example project');
 const examples=[
  ['cad-open-enclosure','Open Enclosure (46×31 mm)'],
  ['cad-mounting-plate','Mounting Plate'],
  ['cad-angle-bracket','Angle Bracket'],
  ['cad-bored-boss','Bored Boss'],
  ['cad-stepped-shaft','Stepped Shaft'],
  ['cad-extruded-profile','Extruded Profile']
 ];
 for(const [val,label] of examples)exSelect.add(new Option(label,val));
 exSelect.value=state.desk.selectedExample;
 exSelect.addEventListener('change',()=>{state.desk.selectedExample=exSelect.value;});
 const loadBtn=uiButton('Load & Send to Floor',()=>{
  window.GeometryWorkspace?.openExample(exSelect.value);
  spawnBurst(0,-3.9,1.2,12,C.cyan,1.4,1.6,.05,.55);
  status.textContent='Loaded '+exSelect.selectedOptions[0].text+' · walk to Voron, Laser, or Bench to use it!';
  status.classList.add('ready');
  setTimeout(renderStation,350);
 },'shop-control-button');
 const status=document.createElement('p');status.className='shop-panel-status';
 status.textContent='Pick up your CAD part or swap examples right from the design desk.';
 wrap.append(card('Active CAD artifact',stats),card('PCB-in-enclosure fit check',fitBox),card('Quick actions',row(carryBtn,openCad)),card('Load project example',row(exSelect,loadBtn)),status);
 panel.append(wrap);
}

function renderBandsaw(){
 const s=state.bandsaw,wrap=document.createElement('div'),controls=document.createElement('div');wrap.className='shop-practice-task';
 const intro=document.createElement('p');intro.textContent='Cut a real 35 mm practice blank. Set fence to 36 mm to account for the 1 mm kerf.';
 const fence=makeDial('Fence from blade',0,100,s.fence,' mm',v=>{s.fence=v;refresh();});
 controls.className='shop-control-bank';
 controls.append(fence,makeSwitch('Work clamp',s.clamp,v=>{s.clamp=v;refresh();}).element,makeSwitch('Dust extraction',s.extraction,v=>{s.extraction=v;refresh();}).element);
 const power=uiButton('Power on',()=>{if(safe()&&s.cutWidth===null)s.power=!s.power;refresh();},'shop-power');
 const cut=uiButton('Cut stock',makeCut,'shop-control-button');
 const pickup=uiButton('Pick up & walk',pickupPiece,'shop-control-button');
 const fresh=uiButton('Load fresh stock',loadFreshStock,'shop-control-button');
 const status=document.createElement('p');status.className='shop-panel-status';
 const material=document.createElement('p');material.className='shop-artifact-status';
 function safe(){return s.clamp&&s.extraction&&!s.estop;}
 function makeCut(){
  if(!safe()||!s.power||s.cutWidth!==null)return;
  s.cutWidth=Math.max(1,s.fence-SAW_KERF_MM);s.offcutWidth=Math.max(0,SAW_STOCK[0]-s.fence);s.power=false;
  spawnBurst(-4.21,-2.05,1.45,26,C.woodLight,2.2,2.6,.055,.85);
  spawnBurst(-4.21,-2.05,1.45,10,C.amber,1.8,2.0,.04,.5);
  refresh();
 }
 function pickupPiece(){
  if(s.cutWidth===null)return;
  player.carrying={kind:'bandsaw cut blank',label:s.cutWidth+'mm cut blank',size:[s.cutWidth,SAW_STOCK[1],SAW_STOCK[2]],color:C.woodLight};
  spawnBurst(player.x,player.y,1.0,8,C.woodLight,.9,1.2,.045,.4);
  leaveStation();
  goToStation('bench');
 }
 function loadFreshStock(){s.cutWidth=null;s.offcutWidth=null;s.power=false;refresh();}
 function refresh(){
  if(!safe())s.power=false;
  const cutDone=s.cutWidth!==null;
  material.textContent=cutDone
   ?'Cut piece '+s.cutWidth+' × '+SAW_STOCK[1]+' × '+SAW_STOCK[2]+' mm · offcut '+s.offcutWidth+' mm · kerf '+SAW_KERF_MM+' mm'
   :'Stock '+SAW_STOCK.join(' × ')+' mm · target '+SAW_TARGET_MM+' mm · fence target '+(SAW_TARGET_MM+SAW_KERF_MM)+' mm';
  power.textContent=s.power?'Power off':'Power on';power.disabled=!safe()||cutDone;power.setAttribute('aria-pressed',String(s.power));
  cut.disabled=!safe()||!s.power||cutDone;pickup.disabled=!cutDone;fresh.disabled=!cutDone;
  status.textContent=s.estop?'Emergency stop engaged':cutDone?'Cut complete! Pick up the piece and carry it to the bench.':!s.clamp?'Clamp the stock before cutting.':!s.extraction?'Enable dust extraction before cutting.':s.fence===SAW_TARGET_MM+SAW_KERF_MM?'Setup ready · power blade, then cut!':'Fence is '+s.fence+' mm · finished piece will be '+Math.max(1,s.fence-SAW_KERF_MM)+' mm.';
  status.classList.toggle('ready',safe()&&s.power||cutDone);syncWorldDisplays();
 }
 wrap.append(intro,card('Machine controls',controls),card('Blade power & cut',row(power,cut)),card('Material flow',row(pickup,fresh)),card('Workpiece result',material),status);
 panel.append(wrap);refresh();
}

const TRIDENT_EMBED_URL='https://psych0h3ad.github.io/3d-print-rig/embed/?machine=voron_trident_300&v=1&viewer=trident.html&theme=light';
function printerModelEmbed(){
 const details=document.createElement('details');details.className='shop-printer-model';
 const summary=document.createElement('summary');summary.textContent='Explore detailed VORON Trident 300';
 const note=document.createElement('p');note.textContent='Interactive printer assembly · loads only when opened.';
 const stage=document.createElement('div');stage.className='shop-printer-model-stage';
 const credit=document.createElement('a');credit.href='https://github.com/Psych0h3ad/3d-print-rig';credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='3D Print Rig source and credits';
 details.append(summary,note,stage,credit);
 let loaded=false;
 details.addEventListener('toggle',()=>{
  if(!details.open||loaded)return;loaded=true;
  const frame=document.createElement('iframe');frame.title='Interactive VORON Trident 300 printer model';
  frame.src=TRIDENT_EMBED_URL;frame.loading='lazy';frame.allow='fullscreen';frame.referrerPolicy='strict-origin-when-cross-origin';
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
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(uiButton(s.preheat?'Cool down':'Preheat PLA',()=>{s.preheat=!s.preheat;if(s.preheat)spawnBurst(3.25,-1.65,1.65,10,C.amber,.9,1.2,.04,.45);renderStation();},'shop-control-button'));
 controls.append(uiButton(s.homed?'Homed':'Home axes',()=>{s.homed=true;renderStation();},'shop-control-button'));
 const height=document.createElement('select');height.setAttribute('aria-label','Layer height');
 for(const value of [.12,.20,.28])height.add(new Option(value.toFixed(2)+' mm layers',String(value)));
 height.value=String(s.layerHeight);controls.append(height);
 const slice=uiButton('Slice model',()=>setLayer(0),'shop-control-button');
 const dlGcode=uiButton('Download .gcode',()=>{
  const src=activeCadMesh();if(!src)return;
  const g=generatePrinterGcode(src,Number(height.value));
  if(g)downloadTextFile('frontier-voron-part.gcode',g.text,'text/plain');
 },'shop-power');
 dlGcode.disabled=true;
 const gcodePreview=document.createElement('pre');gcodePreview.className='shop-artifact-status';gcodePreview.style.cssText='max-height:130px;overflow:auto;font-size:10px;white-space:pre';gcodePreview.hidden=true;
 const scrubber=document.createElement('input');scrubber.type='range';scrubber.min='0';scrubber.max='0';scrubber.value='0';scrubber.disabled=true;scrubber.setAttribute('aria-label','Preview layer');scrubber.style.width='100%';
 const layerLabel=document.createElement('p');layerLabel.className='shop-panel-status';
 const estLabel=document.createElement('p');estLabel.className='shop-artifact-status';estLabel.hidden=true;
 function setLayer(index){
  const source=activeCadMesh();if(!source)return;
  s.layerHeight=Number(height.value);s.preview=createPrinterLayer(source,s.layerHeight,index);s.queued=!!s.preview;
  if(s.preview){
   scrubber.max=String(s.preview.count-1);scrubber.value=String(s.preview.layer);scrubber.disabled=false;
   layerLabel.textContent='Layer '+(s.preview.layer+1)+' / '+s.preview.count+' · '+s.preview.segments.length+' perimeter segments';
   layerLabel.classList.add('ready');
   const g=generatePrinterGcode(source,s.layerHeight);
   if(g){
    dlGcode.disabled=false;
    estLabel.hidden=false;
    estLabel.textContent='Est: ~'+g.minutes.toFixed(1)+' min · '+g.grams.toFixed(1)+' g PLA ('+g.filamentMm.toFixed(0)+' mm) · '+g.segments+' moves';
    gcodePreview.hidden=false;
    gcodePreview.textContent=g.text.split('\n').slice(0,26).join('\n')+'\n; ... ('+g.text.split('\n').length+' total lines)';
   }
   spawnBurst(3.23,-1.67,.98,8,C.orange,.8,1.1,.04,.4);
  }
  syncWorldDisplays();
 }
 function refresh(){
  const available=!!activeCadMesh();slice.disabled=!available;dlGcode.disabled=!available||!s.preview;
  if(!s.preview){layerLabel.textContent=available?'Choose layer height, then slice to generate G-code.':'Open a CAD model at the Design Desk first.';estLabel.hidden=true;gcodePreview.hidden=true;}
  syncWorldDisplays();
 }
 height.addEventListener('change',()=>{s.layerHeight=Number(height.value);s.preview=null;s.queued=false;scrubber.disabled=true;refresh();});
 scrubber.addEventListener('input',()=>setLayer(Number(scrubber.value)));
 wrap.append(card('Klipper console · Mainsail-style',screen),card('Machine setup',controls),card('Slice & export G-code',row(slice,dlGcode)),scrubber,layerLabel,estLabel,gcodePreview,card('Detailed printer assembly',printerModelEmbed()));
 panel.append(wrap);refresh();
}

function renderLaser(){
 const s=state.laser,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const artifact=document.createElement('p');artifact.className='shop-artifact-status';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 controls.append(makeSwitch('Lid closed',s.lid,v=>{s.lid=v;refresh();}).element,makeSwitch('Extraction',s.extraction,v=>{s.extraction=v;refresh();}).element);
 controls.append(makeDial('Focus reference',0,20,s.focus,' mm',v=>{s.focus=v;refresh();}));
 const frame=uiButton('Frame job',beginFrame,'shop-control-button');
 const stop=uiButton('Stop frame',()=>{stopLaserFrame();s.frameProgress=-1;s.framed=false;refresh('Frame preview stopped.');},'shop-estop');
 const dlSvg=uiButton('Export .svg',()=>{
  const src=activeCadMesh(),d=meshDimensions(src),out=generateLaserOutputs(src,d,600);
  if(out)downloadTextFile('frontier-laser-cut.svg',out.svg,'image/svg+xml');
 },'shop-control-button');
 const dlNc=uiButton('Export .nc (GRBL)',()=>{
  const src=activeCadMesh(),d=meshDimensions(src),out=generateLaserOutputs(src,d,600);
  if(out)downloadTextFile('frontier-laser-cut.nc',out.nc,'text/plain');
 },'shop-power');
 const cutEst=document.createElement('p');cutEst.className='shop-artifact-status';cutEst.hidden=true;
 const status=document.createElement('p');status.className='shop-panel-status';
 function job(){const src=activeCadMesh(),d=meshDimensions(src);return {source:src,dimensions:d,fits:!!d&&d.size[0]<=285&&d.size[1]<=220};}
 function ready(){const j=job();return s.lid&&s.extraction&&s.focus===10&&j.fits;}
 function beginFrame(){
  if(!ready())return;
  s.framed=false;s.frameProgress=0;refresh('Framing CAD footprint…');
  startLaserFrame(progress=>{
   s.frameProgress=progress;
   frame.textContent='Framing · '+Math.round(progress*100)+'%';
   status.textContent='Tracing projected outline · '+Math.round(progress*100)+'%.';
   syncWorldDisplays();
  },()=>{
   s.frameProgress=1;s.framed=true;
   spawnBurst(3.32,2.28,.75,20,C.greenBright,1.8,2.2,.05,.7);
   refresh('Frame check complete · ready to export SVG / GRBL toolpath.');
  });
 }
 function refresh(message){
  const j=job();
  artifact.textContent=j.dimensions
   ?'CAD footprint '+j.dimensions.size[0].toFixed(1)+' × '+j.dimensions.size[1].toFixed(1)+' mm · bed 285 × 220 mm · '+(j.fits?'fits':'oversize')
   :'No CAD part loaded · open a design at the Design Desk.';
  const out=j.source&&j.dimensions?generateLaserOutputs(j.source,j.dimensions,600):null;
  dlSvg.disabled=!out;dlNc.disabled=!out;
  cutEst.hidden=!out;
  if(out)cutEst.textContent='Contour: '+out.perimeterMm.toFixed(1)+' mm · ~'+out.seconds.toFixed(1)+' s @ 600 mm/min';
  frame.disabled=!ready()||!!laserFrameRAF;
  if(!laserFrameRAF)frame.textContent=s.framed?'Frame checked':'Frame job';
  stop.disabled=!laserFrameRAF;
  status.textContent=message||(s.framed?'Frame preview recorded · export SVG or GRBL .nc below.':j.fits?'Close lid, enable extraction and dial focus to 10 mm.':'Load a CAD part that fits the laser bed.');
  status.classList.toggle('ready',s.framed);syncWorldDisplays();
 }
 wrap.append(card('Live CAD workpiece',artifact),card('Workcell controls',controls),card('Job controls',row(frame,stop)),card('Toolpath export',row(dlSvg,dlNc)),cutEst,status);
 panel.append(wrap);refresh();
}

function renderBench(){
 const s=state.bench,wrap=document.createElement('div');wrap.className='shop-practice-task';
 const artifact=document.createElement('p');artifact.className='shop-artifact-status';
 const controls=document.createElement('div');controls.className='shop-control-bank';
 const axis=document.createElement('select');axis.setAttribute('aria-label','Dimension to measure');
 for(const [v,l] of [['x','X · width'],['y','Y · depth'],['z','Z · height']])axis.add(new Option(l,v));
 axis.value=s.axis||'x';axis.addEventListener('change',()=>{s.axis=axis.value;refresh();});
 controls.append(axis,makeDial('Caliper reading',0,250,s.measurement,' mm',v=>{s.measurement=v;refresh();}));
 controls.append(makeSwitch('Bench clamp',s.clamped,v=>{s.clamped=v;refresh();}).element);
 const result=document.createElement('p');result.className='shop-panel-status';
 function refresh(){
  const part=benchWorkpiece(),dimensions=part.dimensions,target=axisDimension(dimensions,s.axis||'x');
  const accurate=Math.abs(s.measurement-target)<=1,ok=accurate&&s.clamped;
  if(ok&&!s.passed){s.passed=true;spawnBurst(.15,1.85,1.35,18,C.greenBright,1.5,2.0,.055,.7);}
  else if(!ok)s.passed=false;
  artifact.textContent=part.name+' · '+dimensions.size.map(v=>v.toFixed(1)).join(' × ')+' mm';
  result.textContent=ok?'PASS · Caliper matches '+(s.axis||'x').toUpperCase()+' within 1 mm & clamped!':'Set '+(s.axis||'x').toUpperCase()+' caliper to '+target.toFixed(1)+' mm and engage bench clamp.';
  result.classList.toggle('ready',ok);syncWorldDisplays();
 }
 wrap.append(card('Workpiece on bench',artifact),card('Caliper & clamp',controls),card('Measurement',result));
 panel.append(wrap);refresh();
}

/* ========== INPUT LISTENERS ========== */
function onKeyDown(e){
 if(shell.hidden)return;
 const tag=e.target?.tagName;
 if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
 keys.add(e.code);
 if(e.code==='Space'&&player.z<=.01){e.preventDefault();player.vz=5.4;spawnBurst(player.x,player.y,.05,6,C.steelLight,.8,.8,.045,.35);}
 else if(e.code==='KeyE'||e.code==='Enter'){
  if(!active&&player.nearStation){e.preventDefault();interactWithStation(player.nearStation);}
 }else if(e.code==='Escape'||e.code==='Tab'){
  if(active){e.preventDefault();leaveStation();}
 }else if(e.code==='KeyC'){e.preventDefault();cycleCamMode();}
 else if(e.code==='Digit1')goToStation('bandsaw');
 else if(e.code==='Digit2')goToStation('desk');
 else if(e.code==='Digit3')goToStation('printer');
 else if(e.code==='Digit4')goToStation('laser');
 else if(e.code==='Digit5')goToStation('bench');
 else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
}
function onKeyUp(e){keys.delete(e.code);}
window.addEventListener('keydown',onKeyDown);
window.addEventListener('keyup',onKeyUp);
window.addEventListener('blur',()=>{keys.clear();touchInput.x=0;touchInput.y=0;});

// Prevent accidental text selection / Glasp highlight popups on long-press
shell.addEventListener('selectstart',e=>{
 const tag=e.target?.tagName;
 if(tag==='INPUT'||tag==='TEXTAREA'||tag==='PRE'||tag==='CODE')return;
 e.preventDefault();
});
shell.querySelector('#shopTouchPad')?.addEventListener('contextmenu',e=>e.preventDefault());

// Touch / mobile D-pad
for(const btn of shell.querySelectorAll('#shopTouchPad button')){
 btn.addEventListener('contextmenu',e=>e.preventDefault());
 const dir=btn.dataset.dir;
 if(dir==='jump'){
  btn.addEventListener('pointerdown',e=>{e.preventDefault();if(player.z<=.01){player.vz=5.4;spawnBurst(player.x,player.y,.05,6,C.steelLight,.8,.8,.045,.35);}});
  continue;
 }
 const set=(on)=>{
  if(dir==='up')touchInput.y=on?1:0;
  if(dir==='down')touchInput.y=on?-1:0;
  if(dir==='left')touchInput.x=on?-1:0;
  if(dir==='right')touchInput.x=on?1:0;
 };
 btn.addEventListener('pointerdown',e=>{e.preventDefault();set(true);});
 btn.addEventListener('pointerup',()=>set(false));
 btn.addEventListener('pointercancel',()=>set(false));
 btn.addEventListener('pointerleave',()=>set(false));
}

$('shopInteractBtn').addEventListener('click',()=>{if(player.nearStation)interactWithStation(player.nearStation);});
$('shopDropBtn').addEventListener('click',()=>{player.carrying=null;spawnBurst(player.x,player.y,.8,6,C.steelLight,.8,1.0,.04,.35);updateHud();if(active)renderStation();});
$('shopCamMode').addEventListener('click',cycleCamMode);
$('shopExit').addEventListener('click',close);

/* ========== LIFECYCLE ========== */
function buildScene(){
 const canvas=$('shopScene');
 if(!sceneView){
  sceneView=new window.Viewport(canvas,(face,hit)=>{
   const id=faceStation[face];
   if(id){goToStation(id);return;}
   if(hit?.point)walkToPoint(hit.point);
  },msg=>{const n=$('shopSceneTip');if(n)n.textContent=msg;});
  sceneView.setAppearance('workshop');
  sceneView.setGridVisible(false);
  sceneView.showEdges=false;
  sceneView.yaw=.82;sceneView.pitch=.56;sceneView.distance=12.5;
  sceneView.target=[player.x,player.y,1.05];
  sceneView.dragMode='orbit';
  sceneView.update(mesh,null);
  for(const type of ['pointermove','pointerup','wheel'])canvas.addEventListener(type,scheduleWorldDisplayPosition,{passive:true});
  window.addEventListener('resize',scheduleWorldDisplayPosition);
 }else sceneView.drawSoon();
 sceneView.updateDynamic(buildDynamicMesh());
 syncWorldDisplays();
}

window.addEventListener('geometry-workspace-change',()=>{
 state.printer.preview=null;state.printer.queued=false;
 if(!sceneView)return;
 if(active)renderStation();
 else updateWorldDisplayContent();
 sceneView.updateDynamic(buildDynamicMesh());
});

function close(){
 stopLaserFrame();stopLoop();
 state.laser.frameProgress=-1;state.laser.framed=false;
 shell.hidden=true;shell.classList.remove('station-open');
 if(moveFrame)cancelAnimationFrame(moveFrame);
 const geometry=$('geometryShell');if(geometry)geometry.hidden=false;
 window.FrontierWorkspaceTabs?.set('cad');
}
function open(){
 window.FrontierLTspice?.close();window.FrontierMechanical?.close();
 const geometry=$('geometryShell');if(geometry)geometry.hidden=true;
 shell.hidden=false;window.FrontierWorkspaceTabs?.set('shop');
 renderStation();
 requestAnimationFrame(()=>{buildScene();startLoop();});
}

window.GeometryShopFloor={
 open,close,stations,
 getState:()=>({
  available:true,open:!shell.hidden,activeStation:active,
  station:active?stations[active].name:null,
  nearStation:player.nearStation,
  player:{x:Number(player.x.toFixed(2)),y:Number(player.y.toFixed(2)),z:Number(player.z.toFixed(2)),carrying:player.carrying?.label||null},
  sceneReady:!!sceneView,
  canvas:sceneView?{width:$('shopScene').width,height:$('shopScene').height}:null
 })
};

function bindOpen(){
 const b=$('openMachine');if(b)b.onclick=open;
 const h=(location.hash||'').toLowerCase();
 if(h==='#shop'||h==='#shopfloor')setTimeout(open,80);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindOpen,{once:true});
else bindOpen();
})();