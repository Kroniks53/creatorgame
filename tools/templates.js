(function(root){'use strict';
function build(){const {V,unit,clamp}=root.Room2Math,all=new Map(),meshes=[];function upload(name,vertices,indices){const m={name,vertices,indices};if(all.has(name))throw Error('Duplicate template '+name);all.set(name,m);return m;}
function builder(){const vs=[],is=[];return {box(center,dim,color,rough=.63,tex=0){const half=dim.map(n=>n/2);for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,t=(axis+2)%3,base=vs.length/13;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=center.slice(),n=[0,0,0];p[axis]+=half[axis]*sign;p[u]+=half[u]*a;p[t]+=half[t]*b;n[axis]=sign;vs.push(...p,...n,...color,rough,0,tex,0);}is.push(...(sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(i=>i+base));}},build(name){return upload(name,new Float32Array(vs),new Uint32Array(is));}};}
function makeBook(b,center,color,th=.032){const [x,y,z]=center,cover=.0035,pg=th-2*cover-.0012;for(const s of [-1,1])b.box([x,y+s*(th-cover)/2,z],[.20,cover,.15],color);b.box([x+.005,y,z],[.183,pg,.137],[.78,.74,.62],.85,3);b.box([x-.094,y,z],[.009,pg,.143],color);}

function foamMesh(name,col){const vs=[],ix=[],S=[-.2,-.188,-.16,0,.16,.188,.2],n=S.length,core=.188;for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,t=(axis+2)%3,base=vs.length/13;for(const b of S)for(const a of S){const p=[0,0,0];p[axis]=sign*.2;p[u]=a;p[t]=b;const q=p.map(v=>clamp(v,-core,core)),normal=unit(V(p,q)),pos=q.map((v,i)=>v+normal[i]*.012);vs.push(...pos,...normal,...col,.98,0,3.2,0);}for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=base+j*n+i,b=a+n;ix.push(...(sign>0?[a,a+1,b+1,a,b+1,b]:[a,b+1,a+1,a,b,b+1]));}}return upload(name,new Float32Array(vs),new Uint32Array(ix));}
const cubeColors=[[.90,.20,.22],[.12,.43,.83],[.96,.68,.12],[.22,.69,.34],[.61,.27,.76],[.96,.40,.13]],cubeModels=cubeColors.map((c,i)=>foamMesh('cubeTemplate'+i,c));

const bookMesh=builder();makeBook(bookMesh,[0,0,0],[.44,.27,.10]);const topBookModel=bookMesh.build('book');meshes.push(topBookModel);
const otherBooks=[[.24,.08,.04],[.09,.18,.26]].map((c,i)=>{const a=builder();makeBook(a,[0,0,0],c,.032);return a.build('bookTemplate'+i);});
const rubbleModels=Array.from({length:5},(_,i)=>{const a=builder();a.box([0,0,0],[.34,.27,.115],[.58+i*.025,.55+i*.024,.49+i*.019],.94);return a.build('rubbleTemplate'+i);});
const axeBuild=builder();axeBuild.box([0,-.035,0],[.036,.37,.036],[.40,.23,.095],.75,1);axeBuild.box([.045,.115,0],[.15,.095,.043],[.21,.24,.25]);axeBuild.box([.121,.115,0],[.012,.094,.045],[.58,.62,.65]);const axeModel=axeBuild.build('axeTemplate');
function blanketMesh(name,folded){const vs=[],ix=[],N=28,M=18;const z0=folded?.37:-.76,z1=.76;for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const u=i/N,t=j/M,xx=-1.81+1.16*u,zz=z0+(z1-z0)*t,y=.61+(folded?.105:.073)+.012*Math.sin(u*19+t*7)*(folded?1.5:1)+.006*Math.sin(t*21);vs.push(xx,y,zz,0,1,0,.16,.28,.22,.85,0,2,0);}for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;ix.push(a,b,a+1,a+1,b,b+1);}return upload(name,new Float32Array(vs),new Uint32Array(ix));}
meshes.push(blanketMesh('blanketSpread',false),blanketMesh('blanketFolded',true));
// An actual translucent pane, separate from the window frame.
const glassBuild=builder();glassBuild.box([.55,1.625,-1.555],[1.50,1.20,.005],[.49,.72,.84],.18);meshes.push(glassBuild.build('glassPane'));
// Crack strokes are actual small surface strips, not overlapping duplicate planes.
function crackMesh(name,center,w,hh){const vs=[],ix=[];const [cx,cy,cz]=center;function stroke(a,b,width){const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1,ox=-dy/n*width,oy=dx/n*width,k=vs.length/13;for(const p of [[a[0]+ox,a[1]+oy],[a[0]-ox,a[1]-oy],[b[0]+ox,b[1]+oy],[b[0]-ox,b[1]-oy]])vs.push(cx+p[0],cy+p[1],cz,0,0,1,.045,.055,.062,.9,0,0,0);ix.push(k,k+1,k+2,k+2,k+1,k+3);}
for(let i=0;i<9;i++){const a=i*6.283/9+.1,q=[Math.cos(a)*w*.47,Math.sin(a)*hh*.47],m=[q[0]*.45+.025*w*Math.sin(i),q[1]*.45];stroke([0,0],m,.0014);stroke(m,q,.001);if(i%2===0)stroke(m,[m[0]+q[1]*.17,m[1]-q[0]*.17],.001);}
return upload(name,new Float32Array(vs),new Uint32Array(ix));}
meshes.push(crackMesh('glassCracks',[.68,1.65,-1.549],1.22,1.05),crackMesh('monitorCracks',[.51,1.11,-1.180],.54,.30));


/* Continuous profiled surfaces for stylized humanoid anatomy/clothing.
   All limb meshes are oriented along local +Y, from joint to joint. */
function radialMesh(name,col,rings,rough=.72,segments=16){const vs=[],ix=[];for(let i=0;i<rings.length;i++){const [y,rx,rz,offset=0]=rings[i],a=rings[Math.max(0,i-1)],b=rings[Math.min(rings.length-1,i+1)],dy=Math.max(.00001,b[0]-a[0]);const sx=(b[1]-a[1])/dy,sz=(b[2]-a[2])/dy,so=((b[3]||0)-(a[3]||0))/dy;for(let j=0;j<=segments;j++){const t=2*Math.PI*j/segments,c=Math.cos(t),s=Math.sin(t),n=unit([c/Math.max(.001,rx),-c*c*sx/Math.max(.001,rx)-s*s*sz/Math.max(.001,rz)-s*so/Math.max(.001,rz),s/Math.max(.001,rz)]);vs.push(rx*c,y,rz*s+offset,...n,...col,rough,0,0,0);}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*(segments+1)+j,b=a+segments+1;ix.push(a,b,a+1,a+1,b,b+1);}
 for(const end of [0,rings.length-1]){const [y,rx,rz,offset=0]=rings[end],center=vs.length/13;vs.push(0,y,offset,0,end===0?-1:1,0,...col,rough,0,0,0);for(let j=0;j<segments;j++){const a=end*(segments+1)+j;ix.push(center,end===0?a:a+1,end===0?a+1:a);}}
 return upload(name,new Float32Array(vs),new Uint32Array(ix));}
function ellMesh(name,col){const rings=[];for(let i=0;i<=16;i++){const t=Math.PI*i/16,r=Math.max(.00005,Math.sin(t));rings.push([-Math.cos(t),r,r]);}return radialMesh(name,col,rings,.68,24);}
const skin=[.57,.34,.23],shirt=[.13,.28,.25],pants=[.085,.135,.21],shoe=[.046,.049,.052],sole=[.39,.40,.38],hair=[.095,.055,.028];
const bodyMeshes={
 npcTorso:radialMesh('npcTorso',[.16,.35,.17],[[0,.85,.82],[.12,.91,.90],[.35,.94,.96],[.58,1,1],[.82,1.04,.98],[.92,.98,.90],[1,.72,.69],[1.035,.40,.48]],.92,24),npcSleeve:radialMesh('npcSleeve',[.16,.35,.17],[[0,.88,.90],[.2,1,1],[.55,.9,.88],[1,.70,.72]],.9),npcJoint:ellMesh('npcJoint',[.16,.35,.17]),shirtJoint:ellMesh('shirtJoint',shirt),skin:ellMesh('skin',skin),hair:ellMesh('hair',hair),eye:ellMesh('eye',[.76,.78,.74]),pupil:ellMesh('pupil',[.055,.075,.075]),mouth:ellMesh('mouth',[.28,.13,.105]),
 neck:radialMesh('neck',skin,[[-.03,.55,.55],[0,.91,.89],[.24,1,1],[.80,.96,.96],[1.04,.78,.79]]),
 torso:radialMesh('torso',shirt,[[0,.85,.82],[.12,.91,.90],[.35,.94,.96],[.58,1.00,1],[.82,1.04,.98],[.92,.98,.90],[1,.72,.69],[1.035,.40,.48]],.92,24),
 pelvis:radialMesh('pelvis',pants,[[0,.55,.63],[.12,.87,.96],[.44,1,1],[.78,1,1],[1,.89,.88]]),
 sleeve:radialMesh('sleeve',shirt,[[-.08,.30,.34],[0,.88,.90],[.20,1,1],[.55,.90,.88],[.86,.80,.80],[1.04,.70,.72]]),
 upperLeg:radialMesh('upperLeg',pants,[[-.055,.40,.45],[0,.88,.90],[.18,1,1],[.54,.87,.89],[.88,.75,.77],[1.04,.68,.71]]),
 lowerLeg:radialMesh('lowerLeg',pants,[[-.04,.85,.85],[.10,.95,.94],[.30,1,1],[.70,.76,.76],[.94,.64,.65],[1.02,.58,.61]]),
 forearm:radialMesh('forearm',skin,[[-.04,.75,.75],[.08,.91,.93],[.27,1,1],[.60,.78,.76],[.95,.58,.60],[1.025,.55,.56]]),
 palm:radialMesh('palm',skin,[[-.06,.53,.60],[.08,.83,.80],[.36,1,1],[.76,.96,.85],[.97,.70,.68],[1.02,.08,.08]]),
 digit:radialMesh('digit',skin,[[0,.76,.76],[.14,.96,.96],[.65,.91,.91],[.91,.73,.75],[1,.04,.04]],.68,10),
 boot:radialMesh('boot',shoe,[[0,.77,.94,-.13],[.12,.96,1,-.12],[.36,1,.98,-.12],[.58,.88,.87,-.04],[.82,.74,.57,.16],[1,.59,.46,.20]],.82,24),
 sole:radialMesh('sole',sole,[[0,.80,.94,-.12],[.13,.97,1,-.12],[.82,1,1,-.12],[1,.86,.96,-.12]],.90,24)
};

function melonMesh(){const vs=[],ix=[],N=18,M=32;for(let i=0;i<=N;i++){const t=Math.PI*i/N;for(let j=0;j<=M;j++){const a=j*Math.PI*2/M,n=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)],dark=Math.sin(a*7+Math.sin(t*8)*.55)>.05,c=dark?[.035,.23,.055]:[.16,.47,.09];vs.push(n[0]*.15,n[1]*.135,n[2]*.15,...n,...c,.62,0,0,0);}}
for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,a+1,b+1,b);}return upload('melonTemplate',new Float32Array(vs),new Uint32Array(ix));}
const melonModel=melonMesh();for(let i=0;i<5;i++){const b=builder(); /* display melons use the same mesh via rigid transforms below */ meshes.push({...melonModel,name:'displayMelon'+i,bvh:null});}

return [...all.values()];}
root.Room2Templates={build};
})(globalThis);
