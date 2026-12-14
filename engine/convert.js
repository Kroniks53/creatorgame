/* Offline migration of the 1.9 source geometry. Executed only when building or on fallback. */
(function(root){'use strict';function convert(ROOM_DATA){const decode=s=>{const bytes=atob(s),a=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)a[i]=bytes.charCodeAt(i);return a.buffer;},upload=(name,vertices,indices)=>({name,vertices,indices});
const meshes=[],splitCounts={};
function splitGeometry(g){const v=new Float32Array(decode(g.data)),ix=new Uint32Array(decode(g.indices));if(g.name!=='static'){meshes.push(upload(g.name,v,ix));return;}const lists={static:[],doorA:[],doorB:[],book:[],shell:[],front:[],oldExit:[],wallLeft:[],wallRight:[],wallBack:[],blanketOld:[],picture:[],windowFrame:[],curtainLeft:[],curtainRight:[],curtainRod:[],roofOriginal:[]};
 const inside=(a,b,c,x0,x1,y0,y1,z0,z1)=>[a,b,c].every(i=>{i*=13;return v[i]>=x0&&v[i]<=x1&&v[i+1]>=y0&&v[i+1]<=y1&&v[i+2]>=z0&&v[i+2]<=z1;});
 for(let k=0;k<ix.length;k+=3){const a=ix[k],b=ix[k+1],c=ix[k+2];let group='static';
 // Wardrobe doors (including metal handles), solid carcass and top book.
 if(inside(a,b,c,-2.14,2.14,2.699,2.86,-1.64,1.64))group='roofOriginal';
 else if(inside(a,b,c,-2.13,2.13,-.002,2.702,1.499,1.621))group='front';
 else if(inside(a,b,c,.40,1.40,-.002,2.20,1.36,1.499))group='oldExit';
 else if(inside(a,b,c,1.32,1.398,.12,2.18,.70,1.24))group='doorA';
 else if(inside(a,b,c,1.32,1.398,.12,2.18,.16,.70))group='doorB';
 else if(inside(a,b,c,1.394,1.987,.018,2.223,.148,1.252))group='shell';
 else if(inside(a,b,c,1.025,1.295,.807,.910,-1.295,-1.065))group='book';
 else if(inside(a,b,c,-2.001,-1.925,1.425,1.935,-.145,.535))group='picture';
 else if(inside(a,b,c,-.46,1.56,2.37,2.44,-1.43,-1.30)&&[a,b,c].every(i=>v[i*13+6]<.22))group='curtainRod';
 else if(inside(a,b,c,-.78,1.64,.065,2.39,-1.47,-1.12)&&[a,b,c].every(i=>{const k=i*13;return v[k+6]>.70&&v[k+6]<.76&&v[k+7]>.65&&v[k+7]<.73&&Math.abs(v[k+11]-2)<.01;}))group=(v[a*13]+v[b*13]+v[c*13])/3<.55?'curtainLeft':'curtainRight';
 else if(inside(a,b,c,-.34,1.44,.90,2.29,-1.62,-1.28)&&[a,b,c].every(i=>{const k=i*13;return v[k+6]>.77&&v[k+7]>.75&&v[k+11]<.5;}))group='windowFrame';
 else if(inside(a,b,c,-2.121,-1.999,-.002,2.702,-1.501,1.501))group='wallLeft';
 else if(inside(a,b,c,1.999,2.121,-.002,2.702,-1.501,1.501))group='wallRight';
 else if(inside(a,b,c,-2.001,2.001,-.002,2.702,-1.621,-1.499)&&[a,b,c].every(i=>{const x=v[i*13],y=v[i*13+1];return x<=-.25+.0001||x>=1.35-.0001||y<=.98+.0001||y>=2.27-.0001;}))group='wallBack';
 else if(inside(a,b,c,-1.822,-.565,.365,.727,-.802,.762)&&[a,b,c].every(i=>v[i*13+11]>1.5&&v[i*13+11]<2.5&&v[i*13+6]<.38))group='blanketOld';
 lists[group].push(a,b,c);}
 for(const [name,ids] of Object.entries(lists)){splitCounts[name]=ids.length/3;if(!['shell','book','front','oldExit','blanketOld','roofOriginal','wallLeft','wallRight','wallBack'].includes(name)&&ids.length)meshes.push(upload(name,v,new Uint32Array(ids)));}
 // Replace the originally solid wardrobe with a hollow frame and shelves.
 if(lists.shell.length){const vs=[],is=[];function box(cx,cy,cz,w,h,d,color){const half=[w/2,h/2,d/2],center=[cx,cy,cz];for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,t=(axis+2)%3,base=vs.length/13;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=center.slice(),n=[0,0,0];p[axis]+=half[axis]*sign;p[u]+=half[u]*a;p[t]+=half[t]*b;n[axis]=sign;vs.push(...p,...n,...color,.46,0,1,0);}const q=sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];is.push(...q.map(i=>i+base));}}
 const col=[.32,.18,.08];box(1.69,.06,.70,.59,.08,1.10,col);box(1.69,2.18,.70,.59,.08,1.10,col);box(1.69,1.12,.18,.59,2.12,.06,col);box(1.69,1.12,1.22,.59,2.12,.06,col);box(1.95,1.12,.70,.07,2.12,1.04,col);for(const y of [.65,1.22,1.78])box(1.69,y,.70,.55,.045,1.02,col);meshes.push(upload('shelves',new Float32Array(vs),new Uint32Array(is)));}
}

ROOM_DATA.forEach(splitGeometry);
// Procedural meshes: fresh non-coplanar book geometry and articulated body.
function builder(){const vs=[],is=[];return {box(center,dim,color,rough=.63,tex=0){const half=dim.map(n=>n/2);for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,t=(axis+2)%3,base=vs.length/13;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=center.slice(),n=[0,0,0];p[axis]+=half[axis]*sign;p[u]+=half[u]*a;p[t]+=half[t]*b;n[axis]=sign;vs.push(...p,...n,...color,rough,0,tex,0);}is.push(...(sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(i=>i+base));}},build(name){return upload(name,new Float32Array(vs),new Uint32Array(is));}};}
function makeBook(b,center,color,th=.032){const [x,y,z]=center,cover=.0035,pg=th-2*cover-.0012;for(const s of [-1,1])b.box([x,y+s*(th-cover)/2,z],[.20,cover,.15],color);b.box([x+.005,y,z],[.183,pg,.137],[.78,.74,.62],.85,3);b.box([x-.094,y,z],[.009,pg,.143],color);}

// Open doorway, outdoor sandbox and shop. The door replaces the solid front wall.
{const roof=builder();roof.box([0,2.775,0],[4.24,.15,3.24],[.69,.67,.61],.94,3);meshes.push(roof.build('roofIntact'));}for(let i=0;i<6;i++){const b=builder(),cx=-1.413333+(i%3)*1.413333,cz=i<3?-.81:.81;b.box([cx,2.775,cz],[1.409,.15,1.616],[.69,.67,.61],.94,3);meshes.push(b.build('roofPanel'+i));}
const wallBuilder=builder(),wallColor=[.69,.67,.61],doorWood=[.35,.20,.095],trim=[.79,.78,.72];
for(const [id,xx] of [['wallLeft',-2.06],['wallRight',2.06]]){const b=builder();b.box([xx,1.35,0],[.12,2.7,3.0],wallColor,.94,3);meshes.push(b.build(id));}const rear=builder();for(const [cx,cy,w,h] of [[-1.185,1.35,1.87,2.7],[1.735,1.35,.77,2.7],[.55,.49,1.60,.98],[.55,2.485,1.60,.43]])rear.box([cx,cy,-1.56],[w,h,.12],wallColor,.94,3);meshes.push(rear.build('wallBack'));

for(const [id,c,w] of [['wallFrontL',-.8175,2.605],['wallFrontR',1.7175,.805],['wallFrontTop',.9,.830]]){const wb=builder();if(id==='wallFrontTop')wb.box([c,2.391,1.56],[w,.618,.12],wallColor,.94,3);else wb.box([c,1.35,1.56],[w,2.7,.12],wallColor,.94,3);meshes.push(wb.build(id));}
for(const [id,a] of [['trimLeft',.46],['trimRight',1.34]]){const t=builder();t.box([a,1.035,1.485],[.043,2.07,.043],trim);meshes.push(t.build(id));}wallBuilder.box([.90,2.105,1.485],[.92,.043,.043],trim);meshes.push(wallBuilder.build('trimTop'));
const doorBuilder=builder();doorBuilder.box([.90,1.035,1.56],[.812,2.05,.052],doorWood);
for(const side of [-1,1]){doorBuilder.box([.56,1.04,1.56+side*.051],[.035,.13,.052],[.12,.13,.14]);doorBuilder.box([.61,1.04,1.56+side*.080],[.13,.026,.03],[.15,.16,.17]);}
meshes.push(doorBuilder.build('exitDoor'));
const outdoor=builder();
outdoor.box([0,-.116,7.5],[16,.23,12],[.42,.49,.43]);
// Grid is drawn in the shader, no coplanar mesh strips.
const rail=[.25,.31,.29];
for(const xx of [-7.95,7.95]){for(let zz=1.6;zz<=13.45;zz+=1.2)outdoor.box([xx,.46,zz],[.09,.92,.09],rail);for(const y of [.42,.88])outdoor.box([xx,y,7.5],[.07,.06,12],rail);}
for(const zz of [1.55,13.45]){for(let xx=-7.8;xx<=7.8;xx+=1.2){if(zz<2&&Math.abs(xx)<2.30)continue;outdoor.box([xx,.46,zz],[.09,.92,.09],rail);}for(const y of [.42,.88]){if(zz<2){outdoor.box([-5.12,y,zz],[5.76,.06,.07],rail);outdoor.box([5.12,y,zz],[5.76,.06,.07],rail);}else outdoor.box([0,y,zz],[16,.06,.07],rail);}}
outdoor.box([.9,-.043,1.55],[.815,.12,.102],[.52,.47,.39]);meshes.push(outdoor.build('platform'));
const booth=builder();booth.box([4.7,.48,6.8],[1.55,.93,.70],[.37,.22,.11]);booth.box([4.7,.98,6.8],[1.66,.08,.78],[.66,.48,.25]);for(const a of [4.0,5.4])booth.box([a,1.54,7.06],[.065,1.1,.065],[.25,.16,.08]);booth.box([4.7,2.13,6.9],[1.7,.12,1.0],[.17,.43,.23]);meshes.push(booth.build('booth'));
const vendor=builder();vendor.box([4.7,1.10,7.30],[.38,.55,.24],[.14,.42,.26]);for(const dx of [-.115,.115]){vendor.box([4.7+dx,.43,7.30],[.17,.68,.19],[.11,.16,.22]);vendor.box([4.7+dx,.09,7.24],[.19,.13,.30],[.045,.055,.05]);}for(const dx of [-.24,.24]){vendor.box([4.7+dx,1.13,7.29],[.12,.34,.15],[.14,.42,.26]);vendor.box([4.7+dx,.89,7.26],[.10,.18,.12],[.61,.39,.24]);}vendor.box([4.7,1.55,7.30],[.25,.31,.25],[.61,.39,.24]);vendor.box([4.7,1.72,7.30],[.29,.09,.28],[.15,.25,.13]);for(const dx of [-.06,.06])vendor.box([4.7+dx,1.58,7.168],[.029,.025,.012],[.07,.075,.05]);vendor.box([4.7,1.49,7.168],[.09,.015,.013],[.31,.13,.08]);meshes.push(vendor.build('vendor'));

return {meshes,splitCounts};}
root.Room2Convert=convert;})(globalThis);
