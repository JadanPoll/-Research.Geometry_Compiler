/* Single-layer through-hole practice board. Coordinates in millimetres. */
(function(root){
'use strict';
const sample=()=>({width:50,height:35,parts:[
 {id:'J1',name:'Power header',x:6,y:12,angle:0,pads:[{n:'1',x:0,y:0,net:'VCC'},{n:'2',x:0,y:2.54,net:'GND'}]},
 {id:'R1',name:'Resistor',x:18,y:10,angle:0,pads:[{n:'1',x:0,y:0,net:'VCC'},{n:'2',x:7.62,y:0,net:'LED'}]},
 {id:'D1',name:'LED',x:33,y:16,angle:90,pads:[{n:'1',x:0,y:0,net:'LED'},{n:'2',x:2.54,y:0,net:'GND'}]}
 ],tracks:[],clearance:.3,trackWidth:.5});
function pads(b){return b.parts.flatMap(p=>{let a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return p.pads.map(q=>({id:p.id+'.'+q.n,part:p.id,net:q.net,x:p.x+c*q.x-s*q.y,y:p.y+s*q.x+c*q.y,r:1}))})}
function segments(b){let ps=new Map(pads(b).map(p=>[p.id,p]));return b.tracks.map(t=>({a:ps.get(t.from),b:ps.get(t.to),width:t.width})).filter(t=>t.a&&t.b)}
function pointDist(p,a,b){let x=b.x-a.x,y=b.y-a.y,d=x*x+y*y,t=d?Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/d)):0;return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function segDist(a,b,c,d){const orient=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 if(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0)return 0;
 return Math.min(pointDist(a,c,d),pointDist(b,c,d),pointDist(c,a,b),pointDist(d,a,b))}
function check(b){
 let ps=pads(b),ts=segments(b),issues=[],clear=b.clearance;
 for(let p of ps)if(p.x<p.r||p.y<p.r||p.x>b.width-p.r||p.y>b.height-p.r)issues.push(p.id+' outside board');
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){let a=ps[i],c=ps[j];if(a.net!==c.net&&Math.hypot(a.x-c.x,a.y-c.y)<a.r+c.r+clear)issues.push(a.id+' / '+c.id+' pad clearance')}
 for(let t of ts){for(let p of ps)if(p.net!==t.a.net&&pointDist(p,t.a,t.b)<p.r+t.width/2+clear)issues.push(p.id+' near '+t.a.id+' trace');
  for(let p of [t.a,t.b])if(p.x<t.width/2||p.y<t.width/2||p.x>b.width-t.width/2||p.y>b.height-t.width/2)issues.push('Trace outside board');
 }
 for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){let a=ts[i],c=ts[j];if(a.a.net!==c.a.net&&segDist(a.a,a.b,c.a,c.b)<(a.width+c.width)/2+clear)issues.push('Trace clearance '+a.a.net+' / '+c.a.net)}
 let parent=new Map(ps.map(p=>[p.id,p.id]));const find=x=>{while(parent.get(x)!==x)x=parent.get(x);return x};
 for(let t of ts)if(t.a.net===t.b.net)parent.set(find(t.a.id),find(t.b.id));
 let nets=new Map();for(let p of ps){if(!nets.has(p.net))nets.set(p.net,new Set());nets.get(p.net).add(find(p.id))}
 let unrouted=[...nets].filter(([,s])=>s.size>1).map(([n])=>n);
 return {issues:[...new Set(issues)],unrouted};
}
function route(b,from,to,width=.5){let ps=new Map(pads(b).map(p=>[p.id,p])),a=ps.get(from),c=ps.get(to);
 if(!a||!c||a.id===c.id||a.net!==c.net)throw Error('Choose two different pads on the same net.');
 if(!Number.isFinite(width)||width<=0||width>10)throw Error('Invalid trace width');
 if(b.tracks.some(t=>(t.from===from&&t.to===to)||(t.from===to&&t.to===from)))throw Error('Trace already exists');
 b.tracks.push({from,to,width});
}
function move(b,id,x,y){let p=b.parts.find(p=>p.id===id);if(!p||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1e5||Math.abs(y)>1e5)throw Error('Invalid part position');p.x=x;p.y=y}
function rotate(b,id,degrees=90){let p=b.parts.find(p=>p.id===id);if(!p||!Number.isFinite(degrees))throw Error('Invalid rotation');p.angle=(p.angle+degrees)%360}
function addPart(b,id,net1,net2,spacing=2.54,x=b.width/2,y=b.height/2){
 if(typeof id!=='string'||!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(id)||b.parts.some(p=>p.id===id))throw Error('Use a unique component reference.');
 if(![net1,net2].every(n=>typeof n==='string'&&/^[A-Za-z0-9_+\-]{1,24}$/.test(n)))throw Error('Use valid net names.');
 if(!Number.isFinite(spacing)||spacing<2||spacing>100||![x,y].every(Number.isFinite))throw Error('Invalid spacing or position.');
 b.parts.push({id,name:'Two-pin part',x,y,angle:0,pads:[{n:'1',x:0,y:0,net:net1},{n:'2',x:spacing,y:0,net:net2}]});
}
function removePart(b,id){if(!b.parts.some(p=>p.id===id))throw Error('Select a component first.');
 b.parts=b.parts.filter(p=>p.id!==id);b.tracks=b.tracks.filter(t=>!t.from.startsWith(id+'.')&&!t.to.startsWith(id+'.'))}
root.PCB={sample,pads,segments,check,route,move,rotate,addPart,removePart};
})(typeof module!=='undefined'&&module.exports?module.exports:globalThis);
