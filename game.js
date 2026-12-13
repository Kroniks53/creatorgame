(()=>{'use strict';const $=id=>document.getElementById(id),canvas=$('view'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl){$('error').textContent='Нужен браузер с WebGL 2 (Safari, Chrome, Edge).';$('start').disabled=true;return;}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;document.body.classList.toggle('touch',touch);if(touch)$('controlsText').textContent='Левый джойстик — ходьба. Проведи пальцем справа для обзора. Кнопки действия, прыжка, бега, броска, скрытного передвижения и смены камеры. Ⅱ — пауза.';
const V=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/(Math.hypot(...a)||1)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function look(eye,target){const z=unit(V(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}function mul(a,b){const r=new Float32Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r;}function perspective(f,a,n,h){const s=1/Math.tan(f/2);return new Float32Array([s/a,0,0,0,0,s,0,0,0,0,(h+n)/(n-h),-1,0,0,2*h*n/(n-h),0]);}function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);}
function program(v,f){const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
const header='#version 300 es\n';let main,depth;try{main=program(header+`precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 col;layout(location=3)in vec4 mat;uniform mat4 vp,lightVP,model;out vec3 pos,N,C;out vec4 M,S;void main(){vec4 world=model*vec4(p,1.);pos=world.xyz;N=transpose(inverse(mat3(model)))*n;C=col;M=mat;S=lightVP*world;gl_Position=vp*world;}`,header+`precision highp float;in vec3 pos,N,C;in vec4 M,S;out vec4 frag;uniform sampler2D shadow;uniform vec3 eye,sunDir;uniform float sunPower,ambient,night,lamp,emission,mode,opacity,damageTint,platformGrid;uniform vec2 shadowStep;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float visibility(vec3 n){vec3 q=S.xyz/S.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float bias=max(.0014*(1.-dot(n,sunDir)),.00065);float s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(q.z-bias,texture(shadow,q.xy+vec2(float(i),float(j))*shadowStep*1.6).r);return s/9.;}
float rectDist(vec2 p,vec2 c,vec2 h){return length(max(abs(p-c)-h,0.));}void main(){vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 color=C;float grain=1.;if(M.z>0.5&&M.z<1.5){vec3 w=pos*vec3(5.,64.,95.);grain=.75+.48*noise(w)+.06*sin(w.z+noise(w*.25)*5.);}else if(M.z>1.5&&M.z<2.5){grain=.92+.13*noise(pos*180.);}else if(M.z>2.5){grain=.94+.09*noise(pos*42.);}color*=grain;if(platformGrid>.5&&pos.y<.01&&abs(n.y)>.8){vec2 grid=abs(fract(pos.xz+.5)-.5);float line=1.-smoothstep(.004,.004+max(fwidth(pos.x),fwidth(pos.z)),min(grid.x,grid.y));color*=1.-line*.14;}color=mix(color,color*.56,damageTint);if(M.w>0.1&&emission<.1)color*=.10;
float edge=min(2.-abs(pos.x),1.5-abs(pos.z));float ao=pos.z>1.62?1.:.82+.18*smoothstep(0.,.26,edge);if(pos.y<.09){float d=min(min(rectDist(pos.xz,vec2(-1.23,-.25),vec2(.61,1.06)),rectDist(pos.xz,vec2(.62,-1.04),vec2(.75,.33))),rectDist(pos.xz,vec2(1.69,.7),vec2(.30,.55)));ao*=.52+.48*smoothstep(0.,.24,d);}float win=exp(-length((pos-vec3(.55,1.5,-1.45))*vec3(.43,.5,.5)));vec3 base=vec3(.87,.93,1.)*ambient*ao*(.72+.65*win);base+=vec3(.94,.69,.43)*(.075*(1.-night));if(pos.z>1.62)base=vec3(.87,.93,1.)*ambient*1.35;float sun=max(dot(n,sunDir),0.)*visibility(n)*sunPower;vec3 light=base+sun*mix(vec3(1.,.88,.69),vec3(1.,.57,.30),mode);vec3 L=vec3(.10,1.245,-1.09)-pos;float dist=length(L);float l=max(dot(n,L/max(dist,.01)),0.);light+=vec3(1.,.60,.28)*lamp*l*.50/(.22+dist*dist);vec3 h=normalize(sunDir+normalize(eye-pos));float spec=pow(max(dot(n,h),0.),mix(90.,6.,M.x))*sun*.15;vec3 rgb=color*light+spec*mix(vec3(1.),color,M.y)+color*M.w*emission;rgb=rgb/(rgb+vec3(.70));rgb=pow(max(rgb,0.),vec3(1./2.2));frag=vec4(rgb,opacity);}`);depth=program(header+`layout(location=0)in vec3 p;uniform mat4 lightVP,model;void main(){gl_Position=lightVP*model*vec4(p,1.);}`,header+`precision mediump float;void main(){}`);}catch(e){$('error').textContent=e.message;return;}

function decode(s){const bytes=atob(s),a=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)a[i]=bytes.charCodeAt(i);return a.buffer;}
const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function transform(angle=0,px=0,pz=0,dx=0,dy=0,dz=0){const c=Math.cos(angle),s=Math.sin(angle);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,px-c*px-s*pz+dx,dy,pz+s*px-c*pz+dz,1]);}
function upload(name,vertices,indices){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,3,24],[3,4,36]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,52,offset);}const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);return {vao,count:indices.length,name,vertices,indices,bvh:null};}
const meshes=[],splitCounts={};
function splitGeometry(g){const v=new Float32Array(decode(g.data)),ix=new Uint32Array(decode(g.indices));if(g.name!=='static'){meshes.push(upload(g.name,v,ix));return;}const lists={static:[],doorA:[],doorB:[],book:[],shell:[],front:[],oldExit:[],wallLeft:[],wallRight:[],wallBack:[],blanketOld:[]};
 const inside=(a,b,c,x0,x1,y0,y1,z0,z1)=>[a,b,c].every(i=>{i*=13;return v[i]>=x0&&v[i]<=x1&&v[i+1]>=y0&&v[i+1]<=y1&&v[i+2]>=z0&&v[i+2]<=z1;});
 for(let k=0;k<ix.length;k+=3){const a=ix[k],b=ix[k+1],c=ix[k+2];let group='static';
 // Wardrobe doors (including metal handles), solid carcass and top book.
 if(inside(a,b,c,-2.13,2.13,-.002,2.702,1.499,1.621))group='front';
 else if(inside(a,b,c,.40,1.40,-.002,2.20,1.36,1.499))group='oldExit';
 else if(inside(a,b,c,1.32,1.398,.12,2.18,.70,1.24))group='doorA';
 else if(inside(a,b,c,1.32,1.398,.12,2.18,.16,.70))group='doorB';
 else if(inside(a,b,c,1.394,1.987,.018,2.223,.148,1.252))group='shell';
 else if(inside(a,b,c,1.025,1.295,.807,.910,-1.295,-1.065))group='book';
 else if(inside(a,b,c,-2.121,-1.999,-.002,2.702,-1.501,1.501))group='wallLeft';
 else if(inside(a,b,c,1.999,2.121,-.002,2.702,-1.501,1.501))group='wallRight';
 else if(inside(a,b,c,-2.001,2.001,-.002,2.702,-1.621,-1.499)&&[a,b,c].every(i=>{const x=v[i*13],y=v[i*13+1];return x<=-.25+.0001||x>=1.35-.0001||y<=.98+.0001||y>=2.27-.0001;}))group='wallBack';
 else if(inside(a,b,c,-1.822,-.565,.365,.727,-.802,.762)&&[a,b,c].every(i=>v[i*13+11]>1.5&&v[i*13+11]<2.5&&v[i*13+6]<.38))group='blanketOld';
 lists[group].push(a,b,c);}
 for(const [name,ids] of Object.entries(lists)){splitCounts[name]=ids.length/3;if(!['shell','book','front','oldExit','blanketOld'].includes(name)&&ids.length)meshes.push(upload(name,v,new Uint32Array(ids)));}
 // Replace the originally solid wardrobe with a hollow frame and shelves.
 if(lists.shell.length){const vs=[],is=[];function box(cx,cy,cz,w,h,d,color){const half=[w/2,h/2,d/2],center=[cx,cy,cz];for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,t=(axis+2)%3,base=vs.length/13;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=center.slice(),n=[0,0,0];p[axis]+=half[axis]*sign;p[u]+=half[u]*a;p[t]+=half[t]*b;n[axis]=sign;vs.push(...p,...n,...color,.46,0,1,0);}const q=sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];is.push(...q.map(i=>i+base));}}
 const col=[.32,.18,.08];box(1.69,.06,.70,.59,.08,1.10,col);box(1.69,2.18,.70,.59,.08,1.10,col);box(1.69,1.12,.18,.59,2.12,.06,col);box(1.69,1.12,1.22,.59,2.12,.06,col);box(1.95,1.12,.70,.07,2.12,1.04,col);for(const y of [.65,1.22,1.78])box(1.69,y,.70,.55,.045,1.02,col);meshes.push(upload('shelves',new Float32Array(vs),new Uint32Array(is)));}
}

ROOM_DATA.forEach(splitGeometry);window.ROOM_DATA=null;
// Procedural meshes: fresh non-coplanar book geometry and articulated body.
function builder(){const vs=[],is=[];return {box(center,dim,color,rough=.63){const half=dim.map(n=>n/2);for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,t=(axis+2)%3,base=vs.length/13;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=center.slice(),n=[0,0,0];p[axis]+=half[axis]*sign;p[u]+=half[u]*a;p[t]+=half[t]*b;n[axis]=sign;vs.push(...p,...n,...color,rough,0,0,0);}is.push(...(sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(i=>i+base));}},build(name){return upload(name,new Float32Array(vs),new Uint32Array(is));}};}
function makeBook(b,center,color,th=.032){const [x,y,z]=center,cover=.0035,pg=th-2*cover-.0012;for(const s of [-1,1])b.box([x,y+s*(th-cover)/2,z],[.20,cover,.15],color);b.box([x+.005,y,z],[.183,pg,.137],[.78,.74,.62]);b.box([x-.094,y,z],[.009,pg,.143],color);}

// Open doorway, outdoor sandbox and shop. The door replaces the solid front wall.
const wallBuilder=builder(),wallColor=[.69,.67,.61],doorWood=[.35,.20,.095],trim=[.79,.78,.72];

for(const [id,c,w] of [['wallFrontL',-.8175,2.605],['wallFrontR',1.7175,.805],['wallFrontTop',.9,.828]]){const wb=builder();if(id==='wallFrontTop')wb.box([c,2.391,1.56],[w,.618,.116],wallColor);else wb.box([c,1.35,1.56],[w,2.7,.116],wallColor);meshes.push(wb.build(id));}
for(const a of [.46,1.34])wallBuilder.box([a,1.035,1.485],[.043,2.07,.043],trim);
wallBuilder.box([.90,2.105,1.485],[.92,.043,.043],trim);meshes.push(wallBuilder.build('doorTrim'));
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
const cubeColors=[[.90,.20,.22],[.12,.43,.83],[.96,.68,.12],[.22,.69,.34],[.61,.27,.76],[.96,.40,.13]],cubeModels=cubeColors.map((c,i)=>{const b=builder();b.box([0,0,0],[.4,.4,.4],c,.9);return b.build('cubeTemplate'+i);});

const bookMesh=builder();makeBook(bookMesh,[0,0,0],[.44,.27,.10]);meshes.push(bookMesh.build('book'));
const otherBooks=[[.24,.08,.04],[.09,.18,.26]].map((c,i)=>{const a=builder();makeBook(a,[0,0,0],c,.032);return a.build('bookTemplate'+i);});
const axeBuild=builder();axeBuild.box([0,-.035,0],[.036,.37,.036],[.40,.23,.095]);axeBuild.box([.045,.115,0],[.15,.095,.043],[.21,.24,.25]);axeBuild.box([.121,.115,0],[.012,.094,.045],[.58,.62,.65]);const axeModel=axeBuild.build('axeTemplate');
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
 return upload(name,new Float32Array(vs),new Uint32Array(ix));}
function ellMesh(name,col){const rings=[];for(let i=0;i<=16;i++){const t=Math.PI*i/16,r=Math.max(.00005,Math.sin(t));rings.push([-Math.cos(t),r,r]);}return radialMesh(name,col,rings,.68,24);}
const skin=[.57,.34,.23],shirt=[.13,.28,.25],pants=[.085,.135,.21],shoe=[.046,.049,.052],sole=[.39,.40,.38],hair=[.095,.055,.028];
const bodyMeshes={
 skin:ellMesh('skin',skin),hair:ellMesh('hair',hair),eye:ellMesh('eye',[.76,.78,.74]),pupil:ellMesh('pupil',[.055,.075,.075]),mouth:ellMesh('mouth',[.28,.13,.105]),
 neck:radialMesh('neck',skin,[[-.03,.55,.55],[0,.91,.89],[.24,1,1],[.80,.96,.96],[1.04,.78,.79]]),
 torso:radialMesh('torso',shirt,[[0,.81,.82],[.08,.96,.92],[.32,.91,.95],[.58,1.00,1],[.82,1.06,1.01],[.93,.89,.88],[1,.49,.59],[1.015,.02,.02]]),
 pelvis:radialMesh('pelvis',pants,[[0,.55,.63],[.12,.87,.96],[.44,1,1],[.78,1,1],[1,.89,.88]]),
 sleeve:radialMesh('sleeve',shirt,[[-.08,.30,.34],[0,.88,.90],[.20,1,1],[.55,.90,.88],[.86,.80,.80],[1.04,.70,.72]]),
 upperLeg:radialMesh('upperLeg',pants,[[-.055,.40,.45],[0,.88,.90],[.18,1,1],[.54,.87,.89],[.88,.75,.77],[1.04,.68,.71]]),
 lowerLeg:radialMesh('lowerLeg',pants,[[-.04,.85,.85],[.10,.95,.94],[.30,1,1],[.70,.76,.76],[.94,.64,.65],[1.02,.58,.61]]),
 forearm:radialMesh('forearm',skin,[[-.04,.75,.75],[.08,.91,.93],[.27,1,1],[.60,.78,.76],[.95,.58,.60],[1.025,.55,.56]]),
 palm:radialMesh('palm',skin,[[-.06,.53,.60],[.08,.83,.80],[.36,1,1],[.76,.96,.85],[.97,.70,.68],[1.02,.08,.08]]),
 digit:radialMesh('digit',skin,[[0,.76,.76],[.14,.96,.96],[.65,.91,.91],[.91,.73,.75],[1,.04,.04]],.68,10),
 boot:radialMesh('boot',shoe,[[0,.77,.94,.13],[.12,.96,1,.12],[.36,1,.98,.12],[.58,.88,.87,.04],[.82,.74,.57,-.16],[1,.59,.46,-.20]]),
 sole:radialMesh('sole',sole,[[0,.80,.94,.12],[.13,.97,1,.12],[.82,1,1,.12],[1,.86,.96,.12]],.90,16)
};

function melonMesh(){const vs=[],ix=[],N=18,M=32;for(let i=0;i<=N;i++){const t=Math.PI*i/N;for(let j=0;j<=M;j++){const a=j*Math.PI*2/M,n=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)],dark=Math.sin(a*7+Math.sin(t*8)*.55)>.05,c=dark?[.035,.23,.055]:[.16,.47,.09];vs.push(n[0]*.15,n[1]*.135,n[2]*.15,...n,...c,.62,0,0,0);}}
for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,a+1,b+1,b);}return upload('melonTemplate',new Float32Array(vs),new Uint32Array(ix));}
const melonModel=melonMesh();for(let i=0;i<5;i++){const b=builder(); /* display melons use the same mesh via rigid transforms below */ meshes.push({...melonModel,name:'displayMelon'+i,bvh:null});}
const uniformCache=new Map();const u=(p,n)=>{let m=uniformCache.get(p);if(!m){m=new Map();uniformCache.set(p,m);}if(!m.has(n))m.set(n,gl.getUniformLocation(p,n));return m.get(n);},mat=(p,n,m)=>gl.uniformMatrix4fv(u(p,n),false,m),f=(p,n,v)=>gl.uniform1f(u(p,n),v);gl.enable(gl.DEPTH_TEST);
let shadowSize=1024,shadowTex,shadowFbo,lightVP,sunDir,time=0,dirty=true;const modes=[['☀ День',1.8,.60,0,0,[.40,.75,-.53]],['◒ Вечер',1.2,.29,.30,1,[.72,.38,-.59]],['☾ Ночь',.0,.13,1,0,[.40,.75,-.53]]];function shadowInit(){if(shadowTex)gl.deleteTexture(shadowTex);if(shadowFbo)gl.deleteFramebuffer(shadowFbo);shadowTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);shadowFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer incomplete');gl.bindFramebuffer(gl.FRAMEBUFFER,null);dirty=true;}
function renderShadow(){sunDir=unit(modes[time][5]);const outside=z>1.62,center=outside?[0,1.3,7.5]:[0,1.3,0],sun=center.map((v,i)=>v+sunDir[i]*(outside?22:9));const span=outside?12:3.5;lightVP=mul(ortho(-span,span,-span,span,.1,outside?48:18),look(sun,center));gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);gl.viewport(0,0,shadowSize,shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);mat(depth,'lightVP',lightVP);for(const m of meshes){if(!visibleMesh(m)||m.name==='glassPane'||m.name.endsWith('Cracks')||m.name==='book'&&held||heldProp&&m.name===heldProp.id)continue;mat(depth,'model',modelFor(m.name));gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0);}gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);dirty=false;}

const keys=new Set(),tasks=new Set();let x=.48,z=1.16,yaw=-.24,pitch=-.07,jump=0,vy=0,playing=false,started=false,monitor=false,lampOn=false,joy=[0,0],running=false,drag=null,joyId=null,held=false,seated=null,bookPos=[1.16,.882,-1.18],lockPending=false,lockSerial=0,fallback=false;
let doors=[0,0],doorGoals=[0,0],sense=1,scale=1.1,exitAngle=0,exitGoal=0,coins=30,heldProp=null,props=[],shopOpen=false,shadowZone=false;
let bookLost=false,blanketFolded=false,damage={window:3,monitor:4,wallLeft:5,wallRight:5,wallBack:5,wallFrontL:5,wallFrontR:5,wallFrontTop:5},swing=0,melonSerial=0;
let crouched=false,grounded=true,walkPhase=0,walking=false,sleepTimer=0,bodyVisible=true,bookVel=[0,0,0],bookRot=[0,0,0],bookOmega=[0,0,0],bookRest=true,bookContact=0;
const BED_TOP=.72,BOOK_HALF=[.10,.016,.075];
const radius=.15,obstacles=[
 {name:'bed',rect:[-1.88,-.59,-1.39,.81],h:.82},
 {name:'desk',rect:[-.14,1.38,-1.39,-.70],h:.80},
 {name:'chair',rect:[.29,.87,-.63,-.035],h:1.04},
 {name:'wardrobe',rect:[1.395,1.99,.15,1.25],h:2.22}
];
function forward(){return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];}

function eyePos(){return [x,seated==='sleep'?.93:seated==='bed'?1.42:seated==='floor'?.82:seated==='chair'?1.18:(crouched?1.06:1.58)+jump,z];}
function rotation3(r){const [a,b,c]=r,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);return [cb*cc,cb*sc,-sb,sa*sb*cc-ca*sc,sa*sb*sc+ca*cc,sa*cb,ca*sb*cc+sa*sc,ca*sb*sc-sa*cc,ca*cb];}
function poseMatrix(p,r){const m=rotation3(r);return new Float32Array([m[0],m[1],m[2],0,m[3],m[4],m[5],0,m[6],m[7],m[8],0,p[0],p[1],p[2],1]);}
function modelFor(name){if(name==='exitDoor')return transform(exitAngle,1.315,1.56);if(name.startsWith('displayMelon')){const i=Number(name.slice(12));return poseMatrix([4.22+i*.24,1.15,6.69],[0,i*.7,0]);}const prop=props.find(p=>p.id===name);if(prop){const p=prop.held?propHold(prop).pos:prop.pos;const rr=prop.kind==='axe'&&prop.held?[.15+swing*1.6,-yaw, -.25-swing*.8]:prop.rot||[0,0,0];return poseMatrix(p,rr);}if(name==='doorA')return transform(doors[0],1.38,1.22);if(name==='doorB')return transform(doors[1],1.38,.18);if(name==='book'){const p=held?holdPose():{pos:bookPos,rot:bookRot};return poseMatrix(p.pos,p.rot);}return identity;}
function boxBounds(cx,cy,cz,w,h,d){return [cx-w/2,cx+w/2,cy-h/2,cy+h/2,cz-d/2,cz+d/2];}
const fixedBookBoxes=[
 [-2.2,-2,-.20,2.7,-1.7,1.62],[2,2.2,-.20,2.7,-1.7,1.62],[-2.12,2.12,-.20,2.7,-1.62,-1.5],[-2.2,.485,-.20,2.7,1.5,1.62],[1.315,2.2,-.20,2.7,1.5,1.62],[.485,1.315,2.08,2.7,1.5,1.62],
 [-2,2,-.2,.018,-1.5,1.5],[-2,2,2.7,2.85,-1.5,1.5],
 boxBounds(.02,.029,.40,1.37,.022,1.69),boxBounds(-1.23,.23,-.25,1.22,.32,2.12),boxBounds(-1.23,.47,-.25,1.16,.25,2.02),boxBounds(-1.23,.635,-.02,1.18,.17,1.56),boxBounds(-1.23,.68,-1.33,1.28,1.16,.10),
 boxBounds(-1.48,.67,-.99,.49,.18,.43),boxBounds(-.98,.67,-.99,.49,.18,.43),
 boxBounds(.62,.76,-1.04,1.52,.065,.68),boxBounds(1.16,.43,-1.02,.36,.57,.52),
 boxBounds(.51,1.11,-1.22,.63,.38,.055),boxBounds(.51,.81,-1.20,.27,.025,.18),boxBounds(.51,.90,-1.23,.055,.19,.055),
 boxBounds(.48,.817,-.88,.39,.036,.14),boxBounds(.85,.825,-.89,.084,.044,.13),boxBounds(.10,1.31,-1.09,.15,.09,.15),boxBounds(-.015,.81,-1.24,.19,.035,.19),
 boxBounds(1.25,.87,-.88,.15,.13,.15),
 boxBounds(.58,.48,-.33,.46,.10,.45),boxBounds(.58,.80,-.10,.44,.43,.09),boxBounds(.58,.27,-.33,.07,.38,.07),
 boxBounds(1.69,.06,.70,.59,.08,1.10),boxBounds(1.69,2.18,.70,.59,.08,1.10),boxBounds(1.69,1.12,.18,.59,2.12,.06),boxBounds(1.69,1.12,1.22,.59,2.12,.06),boxBounds(1.95,1.12,.70,.07,2.12,1.04),
 ...[.65,1.22,1.78].map(y=>boxBounds(1.69,y,.70,.55,.045,1.02))
];for(const a of [-.05,1.29])for(const b of [-.78,-1.30])fixedBookBoxes.push(boxBounds(a,.39,b,.045,.72,.045));
function bookBoxes(){return fixedBookBoxes.filter((_,i)=>!(i===0&&damage.wallLeft===0||i===1&&damage.wallRight===0||i===2||i===3&&damage.wallFrontL===0||i===4&&damage.wallFrontR===0||i===5&&damage.wallFrontTop===0||i===11&&blanketFolded)).concat(damage.wallBack>0?[[-2.12,-.25,0,2.7,-1.62,-1.5],[1.35,2.12,0,2.7,-1.62,-1.5],[-.25,1.35,0,.98,-1.62,-1.5],[-.25,1.35,2.27,2.7,-1.62,-1.5]]:[],damage.window>0?[[-.25,1.35,.98,2.27,-1.562,-1.55]]:[],blanketFolded?[boxBounds(-1.23,.665,.56,1.16,.11,.4)]:[],outsideBoxes,exitCollider(),doors.map((a,i)=>{const px=1.38,pz=i===0?1.22:.18,len=i===0?-.51:.51,ex=px+Math.sin(a)*len,ez=pz+Math.cos(a)*len;return [Math.min(px,ex)-.025,Math.max(px,ex)+.025,.12,2.18,Math.min(pz,ez)-.025,Math.max(pz,ez)+.025];}));}
function bookExtent(r){const m=rotation3(r);return [0,1,2].map(i=>Math.abs(m[i])*BOOK_HALF[0]+Math.abs(m[i+3])*BOOK_HALF[1]+Math.abs(m[i+6])*BOOK_HALF[2]);}
function intersects(p,e,b){return p[0]+e[0]>b[0]+.0001&&p[0]-e[0]<b[1]-.0001&&p[1]+e[1]>b[2]+.0001&&p[1]-e[1]<b[3]-.0001&&p[2]+e[2]>b[4]+.0001&&p[2]-e[2]<b[5]-.0001;}
function freeBook(p,e,boxes=bookBoxes()){return !boxes.some(b=>intersects(p,e,b));}
function holdPose(){const e=eyePos(),d=forward(),right=[Math.cos(yaw),0,Math.sin(yaw)],up=unit(cross(right,d)),r=[-.10,-yaw,0],ext=bookExtent(r),boxes=bookBoxes().concat(props.filter(p=>!p.held).map(propBox)),p=e.map((v,i)=>v+d[i]*.48+right[i]*.18-up[i]*.19);for(let k=0;k<=10;k++){const t=1-k*.075,q=e.map((v,i)=>v+(p[i]-v)*t);if(freeBook(q,ext,boxes))return {pos:q,rot:r};}return {pos:bookPos.slice(),rot:bookRot.slice()};}
function releaseBook(throwing=false){if(!playing||!held||sleepTimer>0)return;const p=holdPose(),d=forward();bookPos=p.pos;bookRot=p.rot;held=false;bookRest=false;bookContact=0;bookVel=d.map((v,i)=>v*(throwing?4.6:.16)+(i===1&&throwing?.35:0));bookOmega=throwing?[6.2,2.0,-3.3]:[.4,.15,.3];inventory();dirty=true;message(throwing?'Книга брошена':'Книга отпущена');}
function stepBook(dt){if(held){const p=holdPose();bookPos=p.pos;bookRot=p.rot;return;}const boxes=bookBoxes().concat(props.filter(p=>!p.held).map(propBox));if(bookLost)return;if(bookRest){const e=bookExtent(bookRot),below=[bookPos[0],bookPos[1]-.004,bookPos[2]];if(freeBook(bookPos,e,boxes)&&!freeBook(below,e,boxes))return;bookRest=false;}
 const n=Math.max(1,Math.ceil(dt/(1/120))),h=dt/n;for(let step=0;step<n;step++){
  bookVel[1]-=9.81*h;for(let i=0;i<3;i++){bookRot[i]+=bookOmega[i]*h;bookOmega[i]*=Math.exp(-.6*h);}
  let ext=bookExtent(bookRot),ground=false,groundY=-Infinity;
  // Position-based minimum-translation repair for rotating shapes and moving doors.
  for(let iter=0;iter<5;iter++){let found=false;for(const b of boxes){if(!intersects(bookPos,ext,b))continue;found=true;let best=null;for(let i=0;i<3;i++){const lo=b[2*i]-ext[i]-.0007-bookPos[i],hi=b[2*i+1]+ext[i]+.0007-bookPos[i];for(const d of [lo,hi])if(!best||Math.abs(d)<Math.abs(best.d))best={i,d};}const {i,d}=best;bookPos[i]+=d;if(bookVel[i]*d<0)bookVel[i]*=-.24;if(i===1&&d>0){ground=true;groundY=Math.max(groundY,b[3]);}}
   if(!found)break;}
  // Small substeps prevent tunnelling; resolve the nearest face on each axis.
  for(const i of [0,2,1]){const delta=bookVel[i]*h;if(!delta)continue;const prev=bookPos[i];let next=prev+delta;for(const b of boxes){const q=bookPos.slice();q[i]=next;if(!intersects(q,ext,b))continue;const edge=delta>0?b[2*i]-ext[i]-.0007:b[2*i+1]+ext[i]+.0007;next=delta>0?Math.min(next,Math.max(prev,edge)):Math.max(next,Math.min(prev,edge));if(i===1&&delta<0){ground=true;groundY=Math.max(groundY,b[3]);}}
   bookPos[i]=next;if(Math.abs(next-prev-delta)>1e-6)bookVel[i]*=-.24;}
  if(ground){const friction=Math.exp(-9*h);bookVel[0]*=friction;bookVel[2]*=friction;bookOmega=bookOmega.map(v=>v*Math.exp(-10*h));if(Math.abs(bookVel[1])<.20)bookVel[1]=0;bookContact+=h;}else bookContact=0;
  if(ground&&bookContact>.12&&Math.hypot(...bookVel)<.19&&Math.hypot(...bookOmega)<.70){const flat=[0,bookRot[1],0],e=bookExtent(flat),p=[bookPos[0],groundY+e[1]+.001,bookPos[2]];if(freeBook(p,e,boxes)){bookPos=p;bookRot=flat;bookVel=[0,0,0];bookOmega=[0,0,0];bookRest=true;break;}}
 }
 if(!bookPos.every(Number.isFinite)||bookPos[1]<-6){bookLost=true;bookRest=true;bookVel=[0,0,0];bookOmega=[0,0,0];message('Книга упала в пустоту');}
 dirty=true;
}

/* Humanoid joint rig. Limbs connect at anatomical joints; shoes remain at floor level.
   First person hides only the head; third person draws the entire same rig. */
function bodyParts(){if(!playing||sleepTimer>0||(cameraEffective==='first'&&!bodyVisible))return [];const out=[],right=[Math.cos(yaw),0,Math.sin(yaw)],f=[Math.sin(yaw),0,-Math.cos(yaw)],e=eyePos(),up=[0,1,0];
 const local=(a,b,c)=>[x+right[0]*a+f[0]*c,b,z+right[2]*a+f[2]*c],add=(a,b)=>a.map((v,i)=>v+b[i]),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),offset=(p,d,s)=>p.map((v,i)=>v+d[i]*s);
 function inst(mesh,p,axisX,axisY,axisZ){out.push({mesh:bodyMeshes[mesh],model:new Float32Array([...axisX,0,...axisY,0,...axisZ,0,...p,1])});}
 function ell(mesh,p,sx,sy,sz){inst(mesh,p,right.map(v=>v*sx),up.map(v=>v*sy),f.map(v=>-v*sz));}
 function bone(mesh,a,b,rx,rz=rx){const vec=V(b,a),len=Math.hypot(...vec);if(len<.002)return;const y=unit(vec);let z=unit(cross(right,y));if(Math.hypot(...z)<.1)z=unit(cross([0,0,1],y));const xx=unit(cross(y,z));inst(mesh,a,xx.map(v=>v*rx),y.map(v=>v*len),z.map(v=>v*rz));}
 const sit=!!seated,feet=jump,hipY=seated==='chair'?.58:seated==='bed'?.84:seated==='floor'?.25:feet+(crouched?.53:.84),shoulderY=e[1]-.24,lean=crouched&&!sit?.10:.00;
 const pelvis=local(0,hipY-.10,-.075),waist=local(0,hipY+.10,-.075),shoulders=local(0,Math.max(hipY+.26,shoulderY),-.08+lean),neck=local(0,e[1]-.135,-.065+lean);
 bone('pelvis',pelvis,waist,.19,.115);bone('torso',waist,shoulders,.228,.125);if(cameraEffective==='third')bone('neck',shoulders,neck,.063,.058);
 if(cameraEffective==='third'){const head=local(0,e[1]-.012,-.052+lean);ell('skin',head,.103,.145,.104);ell('hair',local(0,e[1]+.071,-.084+lean),.109,.089,.111);ell('hair',local(0,e[1]+.025,-.126+lean),.103,.105,.045);
  for(const s of [-1,1]){ell('skin',local(s*.102,e[1]-.018,-.054+lean),.019,.034,.023);ell('eye',local(s*.040,e[1]+.003,.042+lean),.023,.014,.009);ell('pupil',local(s*.040,e[1]+.003,.050+lean),.009,.010,.006);}
  ell('skin',local(0,e[1]-.030,.051+lean),.019,.028,.025);ell('mouth',local(0,e[1]-.074,.038+lean),.031,.006,.007);}
 for(const s of [-1,1]){
  const phase=walkPhase+(s===1?Math.PI:0),stride=walking&&!sit?(crouched?.105:.185)*Math.sin(phase):0,lift=walking&&!sit?Math.max(0,Math.cos(phase))*(crouched?.035:.078):0;
  let hip=local(s*.099,hipY,-.055),knee,ankle,footBase;
  if(seated==='floor'){knee=local(s*.20,.17,.27);ankle=local(s*.14,.095,.57);footBase=.018;}
  else if(seated==='chair'||seated==='bed'){knee=local(s*.118,hipY-.035,.32);ankle=local(s*.12,.10,.46);footBase=.018;}
  else{knee=local(s*.108,feet+(crouched?.30:.45),crouched?.19+stride*.42:.025+stride*.42);ankle=local(s*.105,feet+.095+lift,crouched?-.02+stride:stride);footBase=feet+lift+.018;}
  bone('upperLeg',hip,knee,.093,.092);bone('lowerLeg',knee,ankle,.076,.073);
  const toe=offset(ankle,f,.078),base=[toe[0],footBase,toe[2]],sx=right.map(v=>v*.081),sz=f.map(v=>v*.137);
  inst('sole',base,sx,up.map(v=>v*.026),sz.map(v=>-v));inst('boot',offset(base,up,.022),sx,up.map(v=>v*.106),sz.map(v=>-v));
  // Arm joints remain attached to shoulders rather than to the screen.
  let shoulder=offset(shoulders,right,s*.205),elbow=local(s*.245,shoulderY-.265,-.025-stride*.30),wrist=local(s*.222,shoulderY-.48,.08-stride*.48);
  if(seated){elbow=local(s*.247,shoulderY-.24,.08);wrist=local(s*.15,hipY+.055,.32);}
  if((held||heldProp)&&s===1){const p=held?holdPose().pos:propHold(heldProp).pos;wrist=add(p,[right[0]*.105,-.050,right[2]*.105]);const m=mix(shoulder,wrist,.48);elbow=offset(offset(m,right,.12),up,-.105);}
  bone('sleeve',shoulder,elbow,.071,.074);bone('forearm',elbow,wrist,.050,.046);
  const handDir=unit(V(wrist,elbow)),handEnd=offset(wrist,handDir,.082);bone('palm',wrist,handEnd,.037,.021);
  const across=unit(cross(handDir,up));const spread=Math.hypot(...across)<.01?right:across;
  for(let i=0;i<4;i++){const a=offset(handEnd,spread,(i-1.5)*.017),b=offset(a,handDir,[.046,.057,.055,.043][i]);bone('digit',a,b,.009,.009);}
  const thumb=offset(offset(wrist,handDir,.033),spread,s*.033),thumbEnd=offset(offset(thumb,handDir,.037),spread,s*.022);bone('digit',thumb,thumbEnd,.011,.010);
 }
 return out;
}

/* Exact ray/triangle picking, BVH indexed per rigid scene mesh. */
function buildPickTree(mesh){if(mesh.bvh)return mesh.bvh;const v=mesh.vertices,ix=mesh.indices,count=ix.length/3,boxes=new Float32Array(count*6),cent=new Float32Array(count*3);
 for(let t=0;t<count;t++)for(let a=0;a<3;a++){const i=ix[t*3]*13+a,j=ix[t*3+1]*13+a,k=ix[t*3+2]*13+a;const lo=Math.min(v[i],v[j],v[k]),hi=Math.max(v[i],v[j],v[k]);boxes[t*6+2*a]=lo;boxes[t*6+2*a+1]=hi;cent[t*3+a]=(lo+hi)*.5;}
 const order=Array.from({length:count},(_,i)=>i);
 function build(start,end){const b=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];for(let q=start;q<end;q++){const t=order[q]*6;for(let a=0;a<3;a++){b[2*a]=Math.min(b[2*a],boxes[t+2*a]);b[2*a+1]=Math.max(b[2*a+1],boxes[t+2*a+1]);}}if(end-start<=10)return {b,start,end};let a=0;for(let k=1;k<3;k++)if(b[2*k+1]-b[2*k]>b[2*a+1]-b[2*a])a=k;const sorted=order.slice(start,end).sort((i,j)=>cent[i*3+a]-cent[j*3+a]);for(let k=0;k<sorted.length;k++)order[start+k]=sorted[k];const mid=(start+end)>>1;return {b,left:build(start,mid),right:build(mid,end)};}
 if(!count)return null;mesh.bvh={root:build(0,count),order};return mesh.bvh;
}
function rayBox(o,d,b,limit){let lo=0,hi=limit;for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-9){if(o[a]<b[2*a]-.00001||o[a]>b[2*a+1]+.00001)return Infinity;continue;}let t0=(b[2*a]-o[a])/d[a],t1=(b[2*a+1]-o[a])/d[a];if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi+1e-7)return Infinity;}return lo;}
function rayTri(o,d,v,ix,t){const a=ix[t*3]*13,b=ix[t*3+1]*13,c=ix[t*3+2]*13;const ax=v[a],ay=v[a+1],az=v[a+2],e1x=v[b]-ax,e1y=v[b+1]-ay,e1z=v[b+2]-az,e2x=v[c]-ax,e2y=v[c+1]-ay,e2z=v[c+2]-az,px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-10)return Infinity;const inv=1/det,tx=o[0]-ax,ty=o[1]-ay,tz=o[2]-az,u=(tx*px+ty*py+tz*pz)*inv;if(u< -1e-6||u>1+1e-6)return Infinity;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,w=(d[0]*qx+d[1]*qy+d[2]*qz)*inv;if(w< -1e-6||u+w>1+1e-6)return Infinity;const dist=(e2x*qx+e2y*qy+e2z*qz)*inv;return dist>.0001?dist:Infinity;}
function localRay(o,d,m){const p=[o[0]-m[12],o[1]-m[13],o[2]-m[14]],r=a=>[dot(a,[m[0],m[1],m[2]]),dot(a,[m[4],m[5],m[6]]),dot(a,[m[8],m[9],m[10]])];return [r(p),r(d)];}
function meshRay(mesh,o,d,limit){const tree=buildPickTree(mesh);if(!tree)return null;const [p,q]=localRay(o,d,modelFor(mesh.name));let best=limit,tri=-1;function visit(n){if(rayBox(p,q,n.b,best)===Infinity)return;if(n.left){const a=rayBox(p,q,n.left.b,best),b=rayBox(p,q,n.right.b,best);if(a<b){if(a!==Infinity)visit(n.left);if(b!==Infinity)visit(n.right);}else{if(b!==Infinity)visit(n.right);if(a!==Infinity)visit(n.left);}return;}for(let i=n.start;i<n.end;i++){const t=tree.order[i],hit=rayTri(p,q,mesh.vertices,mesh.indices,t);if(hit<best){best=hit;tri=t;}}}visit(tree.root);return tri<0?null:{distance:best,tri,mesh,point:o.map((v,i)=>v+d[i]*best)};}
const pickBoxes=[
 ['monitor',boxBounds(.51,1.11,-1.22,.632,.382,.058)],['monitor',boxBounds(.51,.90,-1.23,.057,.192,.057)],['monitor',boxBounds(.51,.81,-1.20,.272,.027,.182)],
 ['lamp',boxBounds(-.015,.81,-1.24,.194,.039,.194)],['lamp',boxBounds(-.015,1.04,-1.24,.040,.456,.040)],['lamp',boxBounds(.043,1.295,-1.165,.160,.140,.210)],['lamp',boxBounds(.10,1.304,-1.09,.154,.112,.154)],
 ['chair',boxBounds(.58,.52,-.30,.64,1.07,.69)],['bed',boxBounds(-1.23,.64,-.25,1.32,1.29,2.29)],
 ['window',boxBounds(.55,1.625,-1.53,1.606,1.296,.136)],['window',boxBounds(.55,.98,-1.445,1.726,.05,.276)]
];
function tagHit(hit){const name=hit.mesh.name;if(name.startsWith('wall'))return name;if(name==='glassPane'||name==='glassCracks')return 'window';if(name==='monitorCracks')return 'monitor';if(name.startsWith('blanket'))return 'blanket';if(name==='axe'||name.startsWith('bookExtra'))return name;if(name==='exitDoor')return 'exitDoor';if(name==='vendor'||name==='booth'||name.startsWith('displayMelon'))return 'vendor';if(name.startsWith('cube')||name.startsWith('melon'))return name;if(name==='lamp'||name==='monitor'||name==='book')return name;if(name==='doorA'||name==='doorB'||name==='shelves')return 'wardrobe';if(name!=='static')return null;const v=hit.mesh.vertices,ix=hit.mesh.indices,ids=[ix[hit.tri*3],ix[hit.tri*3+1],ix[hit.tri*3+2]];for(const [id,b] of pickBoxes){if(ids.every(j=>[0,1,2].every(a=>v[j*13+a]>=b[2*a]-.004&&v[j*13+a]<=b[2*a+1]+.004)))return id;}return null;}
function worldRay(o,d,limit=5,windowPlane=false){let best=null;for(const m of meshes){if(!visibleMesh(m)||held&&m.name==='book'||heldProp&&m.name===heldProp.id)continue;const h=meshRay(m,o,d,best?best.distance:limit);if(h)best=h;}if(windowPlane&&damage.window>0&&Math.abs(d[2])>1e-8){const t=(-1.535-o[2])/d[2],p=o.map((v,i)=>v+d[i]*t);if(t>.0001&&t<(best?best.distance:limit)&&p[0]>=-.22&&p[0]<=1.32&&p[1]>=1.03&&p[1]<=2.22)best={distance:t,point:p,id:'window'};}if(best&&!best.id)best.id=tagHit(best);return best;}
let cameraMode='first',cameraEffective='first',sneakToggle=false;

function cameraPose(){const e=eyePos(),d=forward();if(cameraMode==='first'||sleepTimer>0){cameraEffective='first';return {eye:e,dir:d};}
 const focus=[e[0],e[1]-.08,e[2]],right=[Math.cos(yaw),0,Math.sin(yaw)];
 function shoulder(sign){const desired=focus.map((v,i)=>v-d[i]*2.05+right[i]*.54*sign+(i===1?.26:0)),delta=V(desired,focus),dist=Math.hypot(...delta),ray=unit(delta),h=worldRay(focus,ray,dist,false);let length=h?Math.max(0,h.distance-.17):dist;
  for(const axis of [0,1,2]){const bounds=(z>1.63?[[-7.85,7.85],[.14,6.5],[1.65,13.35]]:[[-1.88,1.88],[.14,2.56],[-1.38,1.38]])[axis];if(ray[axis]>.0001)length=Math.min(length,(bounds[1]-focus[axis])/ray[axis]);else if(ray[axis]<-.0001)length=Math.min(length,(bounds[0]-focus[axis])/ray[axis]);}
  return {length,eye:focus.map((v,i)=>v+ray[i]*length)};
 }
 const primary=shoulder(1),alt=primary.length<1.6?shoulder(-1):primary,best=alt.length>primary.length+.25?alt:primary;
 if(best.length<.55){cameraEffective='first';return {eye:e,dir:d};}
 cameraEffective='third';const aim=e.map((v,i)=>v+d[i]*3);return {eye:best.eye,dir:unit(V(aim,best.eye))};
}
function updateMode(){const txt=(cameraMode==='third'?(cameraEffective==='first'?'3-е лицо (тесно)':'3-е лицо'):'1-е лицо')+' · '+(seated?'Сидит':crouched?'Крадётся':'Ходьба');if($('viewMode').textContent!==txt)$('viewMode').textContent=txt;$('crouch').setAttribute('aria-pressed',String(crouched));}
function setCamera(mode){cameraMode=mode==='third'?'third':'first';$('cameraMode').value=cameraMode;cameraPose();updateMode();}
function cycleCamera(){if(sleepTimer>0)return;setCamera(cameraMode==='first'?'third':'first');}

function nearRect(a,b,rect,r=radius){const [x1,x2,z1,z2]=rect;return Math.hypot(a-clamp(a,x1,x2),b-clamp(b,z1,z2))<r;}
function doorHit(a,b,index,angle){const px=1.38,pz=index===0?1.22:.18,len=index===0?-.51:.51;const dx=Math.sin(angle)*len,dz=Math.cos(angle)*len,t=clamp(((a-px)*dx+(b-pz)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(a-px-t*dx,b-pz-t*dz)<radius+.035;}


function blocked(a,b,feet=0){if(worldBlocked(a,b,feet))return true;if(b>1.62)return false;if(obstacles.some(o=>(o.name==='bed'?feet<BED_TOP-.004:true)&&nearRect(a,b,o.rect)))return true;
 if(nearRect(a,b,[-1.88,-.58,-1.40,-1.26]))return true;
 if(doors.some((d,i)=>doorHit(a,b,i,d)))return true;return false;}
function onBed(a,b){return a>=-1.83&&a<=-.63&&b>=-1.24&&b<=.78;}
function move(dt){swing=Math.max(0,swing-dt*3.4);if(sleepTimer>0){sleepTimer-=dt;if(sleepTimer<=0){sleepTimer=0;document.body.classList.remove('sleeping');seated='bed';x=-.83;z=-.35;yaw=Math.PI/2;pitch=-.12;jump=0;vy=0;time=0;$('time').textContent=modes[0][0];dirty=true;message('Доброе утро!');}return;}
 for(let i=0;i<2;i++){if(doors[i]!==doorGoals[i]){const delta=doorGoals[i]-doors[i],next=doors[i]+Math.sign(delta)*Math.min(Math.abs(delta),dt*2.7);if(!doorHit(x,z,i,next)){doors[i]=next;dirty=true;}else doorGoals[i]=doors[i];}}
 stepExit(dt);stepBook(dt);stepProps(dt);walking=false;if(seated)return;refreshSneak();
 const fw0=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joy[1],side0=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy[0];const mag=Math.max(1,Math.hypot(fw0,side0)),fw=fw0/mag,side=side0/mag,speed=(crouched?.78:keys.has('ShiftLeft')||keys.has('ShiftRight')||running?2.45:1.45)*dt,dx=(Math.sin(yaw)*fw+Math.cos(yaw)*side)*speed,dz=(-Math.cos(yaw)*fw+Math.sin(yaw)*side)*speed;
 const ox=x,oz=z;if(Math.hypot(dx,dz)>.0001){const p=props.find(p=>!p.held&&p.kind==='cube'&&p.pos[1]<.28&&jump<.25&&nearRect(x+dx,z+dz,[p.pos[0]-.2,p.pos[0]+.2,p.pos[2]-.2,p.pos[2]+.2]));if(p){p.vel[0]=dx/Math.max(dt,.001)*.9;p.vel[2]=dz/Math.max(dt,.001)*.9;}}const slices=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));for(let i=0;i<slices;i++){if(!blocked(x+dx/slices,z,jump))x+=dx/slices;if(!blocked(x,z+dz/slices,jump))z+=dz/slices;}walking=Math.hypot(x-ox,z-oz)>.0005;if(walking){walkPhase+=Math.hypot(x-ox,z-oz)*9;if(!held&&!bookLost&&bookPos[1]<jump+.17&&bookPos[1]>jump-.04&&Math.hypot(x-bookPos[0],z-bookPos[2])<radius+.12){const dir=unit([bookPos[0]-x,0,bookPos[2]-z]);bookRest=false;bookVel[0]=dir[0]*.85;bookVel[2]=dir[2]*.85;bookVel[1]=Math.max(bookVel[1],.18);bookOmega[1]=1.7;}}
 const bedSupport=z<1.6&&nearRect(x,z,[-1.88,-.59,-1.39,.81],radius-.002);const cubeSupport=props.filter(p=>!p.held&&p.kind==='cube'&&nearRect(x,z,[p.pos[0]-.2,p.pos[0]+.2,p.pos[2]-.2,p.pos[2]+.2],radius-.002)&&jump>=p.pos[1]+p.half[1]-.035).reduce((max,p)=>Math.max(max,p.pos[1]+p.half[1]),0);const support=Math.max(cubeSupport,bedSupport&&jump>=BED_TOP-.035?BED_TOP:0);
 if(grounded&&jump>support+.02)grounded=false;
 if(!grounded||vy>0){vy-=9.81*dt;const previous=jump,next=jump+vy*dt,maxFeet=z>1.62?4:2.66-(crouched?1.15:1.66);if(next>=maxFeet&&vy>0){jump=maxFeet;vy=0;}else if(vy<=0&&next<=support&&previous>=support-.04){jump=support;vy=0;grounded=true;}else if(vy<=0&&next<BED_TOP&&bedSupport&&previous>=BED_TOP){jump=BED_TOP;vy=0;grounded=true;}else{jump=Math.max(0,next);if(jump===0){vy=0;grounded=true;}}}else jump=support;
}

const items={
 monitor:['monitor','Монитор',1.9],lamp:['lamp','Лампа',1.8],window:['window','Окно',1.8],
 chair:['chair','Сесть на стул',1.55],bed:['bed','Сесть на кровать',1.7],
 wardrobe:['wardrobe','Открыть / закрыть шкаф',1.5],book:['book','Взять книгу',1.65],exitDoor:['exitDoor','Открыть / закрыть дверь',1.9],vendor:['vendor','Паклудоша — поговорить',2.5],blanket:['blanket','Застелить / расстелить одеяло',1.8]
};
function target(){if(sleepTimer>0)return null;if(seated)return [seated,seated==='bed'&&time===2?'Встать · F — спать':'Встать'];const cam=cameraPose(),hit=interactionRay(cam.eye,cam.dir);if(!hit)return null;const prop=props.find(p=>p.id===hit.id);const item=(heldProp?.kind==='axe'&&damage[hit.id]>0?[hit.id,'Ударить · '+damage[hit.id]+' прочности',2.0]:null)||items[hit.id]||(prop&&!prop.held?[prop.id,'Взять '+(prop.kind==='cube'?'кубик':prop.kind==='book'?'книгу':prop.kind==='axe'?'топор':'арбуз'),2.0]:null),e=eyePos(),delta=V(hit.point,e),dist=Math.hypot(...delta);if(!item)return null;if(dist>item[2])return null;
 // Third-person crosshair must not allow interacting through furniture between player and target.
 if(cameraEffective==='third'&&dist>.06){const block=worldRay(e,unit(delta),Math.max(.0001,dist-.035),true);if(block&&block.id!==hit.id)return null;}
 return hit.id==='bed'&&time===2?['bed','Лечь спать']:item;}
function message(s){const log=$('toast'),line=document.createElement('div');line.textContent=s;log.appendChild(line);while(log.children.length>3)log.firstElementChild.remove();setTimeout(()=>line.remove(),4500);}
function done(s){const before=tasks.size;tasks.add(s);$('goal').textContent='Задачи: '+tasks.size+' / 6';if(before<6&&tasks.size===6)message('Все задачи выполнены!');}
function cycle(){if(sleepTimer>0)return;time=(time+1)%3;$('time').textContent=modes[time][0];dirty=true;done('window');}
function inventory(){ $('inventory').textContent=held?'В руках: книга':heldProp?'В руках: '+({cube:'кубик',book:'книга',axe:'топор',melon:'арбуз'}[heldProp.kind]):'Руки свободны';$('coins').textContent='Монеты: '+coins;}

function stand(){if(sleepTimer>0)return;const candidates=seated==='chair'?[[.58,.20],[.10,-.31],[.92,-.10]]:seated==='floor'?[[x,z],[x+.22,z],[x-.22,z]]:[[-.38,-.35],[-.38,.15],[-.35,.65],[-1.2,1.05]];const p=candidates.find(p=>!blocked(...p));if(!p){message('Нет свободного места, чтобы встать');return;}[x,z]=p;seated=null;jump=vy=0;grounded=true;message('Ты встал');}
function sitFloor(){if(!playing||sleepTimer>0)return;if(seated){stand();return;}if(grounded&&jump>=BED_TOP-.01&&onBed(x,z)){seated='bed';crouched=false;x=-.83;z=-.35;yaw=Math.PI/2;pitch=-.12;jump=vy=0;message('Сидишь на кровати');return;}if(jump>.06||!grounded){message('Сначала приземлись на пол');return;}seated='floor';crouched=false;walking=false;message('Сидишь на полу. E / X — встать');}
function refreshSneak(){const wanted=!seated&&(sneakToggle||keys.has('ControlLeft')||keys.has('ControlRight'));if(!wanted&&crouched&&jump+1.66>2.66)return;crouched=wanted;updateMode();}
function toggleCrouch(){if(!playing||sleepTimer>0)return;if(seated){stand();return;}sneakToggle=!sneakToggle;refreshSneak();}
function sleep(){if(!playing||sleepTimer>0)return;if(time!==2){message('Спать можно только ночью');return;}const near=onBed(x,z)||Math.hypot(x+1.23,z+.25)<1.50;if(seated!=='bed'&&!near){message('Подойди к кровати');return;}if(held)releaseBook(false);if(heldProp)releaseProp(false);seated='sleep';crouched=false;x=-1.23;z=-.60;yaw=Math.PI;pitch=1.30;jump=vy=0;walking=false;sleepTimer=2.8;document.body.classList.add('sleeping');message('Ты засыпаешь…');}
function interact(){if(!playing||sleepTimer>0)return;if(seated){stand();return;}const t=target();if(!t){message('Подойди и наведи прицел на предмет');return;}if(props.some(p=>p.id===t[0])){takeProp(t[0]);return;}switch(t[0]){
 case 'exitDoor':toggleExit();break;
 case 'vendor':openShop();break;
 case 'blanket':toggleBlanket();break;
 case 'monitor':if(damage.monitor===0){message('Монитор сломан');break;}monitor=!monitor;message(monitor?'Монитор включён':'Монитор выключен');done('monitor');break;
 case 'lamp':lampOn=!lampOn;message(lampOn?'Лампа включена':'Лампа выключена');done('lamp');break;
 case 'window':cycle();break;
 case 'chair':seated='chair';crouched=false;x=.58;z=-.33;yaw=0;pitch=-.12;jump=vy=0;message('Сидишь на стуле. E / ЛКМ — встать');done('chair');break;
 case 'bed':if(time===2){sleep();break;}seated='bed';crouched=false;x=-.83;z=-.35;yaw=Math.PI/2;pitch=-.12;jump=vy=0;message('Сидишь на кровати. E — встать');break;
 case 'wardrobe':{const open=doorGoals.every(a=>Math.abs(a)<.1),goals=open?[Math.PI*.48,-Math.PI*.48]:[0,0];if(goals.some((g,i)=>Array.from({length:12},(_,k)=>doors[i]+(g-doors[i])*(k+1)/12).some(a=>doorHit(x,z,i,a)))){message('Отойди от дверей шкафа');return;}doorGoals=goals;message(open?'Шкаф открыт':'Шкаф закрыт');if(open)done('wardrobe');break;}
 case 'book':if(heldProp){message('Сначала освободи руки');break;}held=true;bookRest=false;bookVel=[0,0,0];bookOmega=[0,0,0];inventory();dirty=true;message('Книга в руках. ПКМ — бросить, Q — отпустить');done('book');break;
}}
function drop(){if(heldProp)releaseProp(false);else releaseBook(false);}
function throwBook(){if(heldProp)releaseProp(true);else releaseBook(true);}
function reset(){bookLost=false;blanketFolded=false;damage={window:3,monitor:4,wallLeft:5,wallRight:5,wallBack:5,wallFrontL:5,wallFrontR:5,wallFrontTop:5};swing=0;resetSandbox();x=.48;z=1.16;yaw=-.24;pitch=-.07;jump=vy=0;monitor=lampOn=held=false;seated=null;bookPos=[1.16,.882,-1.18];bookRot=[0,0,0];bookVel=[0,0,0];bookOmega=[0,0,0];bookRest=true;bookContact=0;crouched=false;sneakToggle=false;grounded=true;walking=false;sleepTimer=0;document.body.classList.remove('sleeping');$('toast').textContent='';doors=[0,0];doorGoals=[0,0];time=0;dirty=true;tasks.clear();$('goal').textContent='Задачи: 0 / 6';$('time').textContent=modes[0][0];inventory();message('Комната сброшена');}
function leap(){if(sleepTimer>0)return;if(seated){stand();return;}if(grounded){vy=crouched?3.4:4.5;grounded=false;}}
function cameraMove(dx,dy){if(sleepTimer>0)return;yaw+=dx*.0032*sense;pitch=clamp(pitch-dy*.0032*sense,-1.35,1.35);}

/* Sandbox: shared item meshes, collision boxes, deterministic initial positions. */
const outsideBoxes=[
 [-8,8,-.3,0,1.5,13.5],[-8.05,-7.90,0,.92,1.5,13.5],[7.90,8.05,0,.92,1.5,13.5],[-8,8,0,.92,13.40,13.52],
 [-8,-2.24,0,.92,1.42,1.62],[2.24,8,0,.92,1.42,1.62],
 boxBounds(4.7,.48,6.8,1.55,.93,.70),boxBounds(4.7,.98,6.8,1.66,.08,.78),boxBounds(4.7,1.05,7.30,.65,1.95,.36),boxBounds(4.7,2.13,6.9,1.7,.12,1.0)
];
function exitSegment(angle=exitAngle){return [1.315,1.56,1.315-.812*Math.cos(angle),1.56+.812*Math.sin(angle)];}
function exitHit(a,b,angle=exitAngle,r=radius+.028){const [px,pz,ex,ez]=exitSegment(angle),dx=ex-px,dz=ez-pz,t=clamp(((a-px)*dx+(b-pz)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(a-px-t*dx,b-pz-t*dz)<r;}
function exitCollider(){const [a,b,c,d]=exitSegment();const boxes=[];for(let i=0;i<9;i++){const t=(i+.5)/9;boxes.push(boxBounds(a+(c-a)*t,1.035,b+(d-b)*t,.13,2.05,.13));}return boxes;}
function toggleExit(){const goal=exitGoal>.1?0:Math.PI*.52;if(Array.from({length:16},(_,i)=>exitAngle+(goal-exitAngle)*(i+1)/16).some(a=>exitHit(x,z,a))){message('Отойди от двери');return;}exitGoal=goal;message(goal?'Дверь открывается':'Дверь закрывается');}
function stepExit(dt){if(Math.abs(exitGoal-exitAngle)<.00001)return;const d=exitGoal-exitAngle,next=exitAngle+Math.sign(d)*Math.min(Math.abs(d),dt*2.7);if(exitHit(x,z,next)){exitGoal=exitAngle;return;}exitAngle=next;dirty=true;}

function worldBlocked(a,b,feet){if(b< -1.5+radius||b>13.45-radius||Math.abs(a)>7.95-radius)return true;
 // The room floor and the platform form one safe walkable area. Broken front
 // panels become real passages; side/back edges still prevent player falls.
 if(b<1.50&&Math.abs(a)>2-radius)return true;
 if(b>=1.35&&b<=1.62+radius){
  if(Math.abs(a)>=2.12-radius&&b<1.62+radius)return true;
  if(damage.wallFrontL>0&&nearRect(a,b,[-2.12,.485,1.50,1.62]))return true;
  if(damage.wallFrontR>0&&nearRect(a,b,[1.315,2.12,1.50,1.62]))return true;
  if(damage.wallFrontTop>0&&feet+(crouched?1.12:1.65)>2.08&&nearRect(a,b,[.485,1.315,1.50,1.62]))return true;
 }
 if(exitHit(a,b))return true;
 if(props.some(p=>!p.held&&feet<p.pos[1]+p.half[1]-.008&&feet+(crouched?1.12:1.65)>p.pos[1]-p.half[1]&&nearRect(a,b,[p.pos[0]-p.half[0],p.pos[0]+p.half[0],p.pos[2]-p.half[2],p.pos[2]+p.half[2]])))return true;
 if(b>1.62&&(nearRect(a,b,[3.87,5.53,6.41,7.19])||nearRect(a,b,[4.36,5.04,7.12,7.48])))return true;
 return false;
}
function resetSandbox(){for(let i=meshes.length-1;i>=0;i--)if(/^(cube|melon|bookExtra|axe$)/.test(meshes[i].name))meshes.splice(i,1);props=[];heldProp=null;exitAngle=exitGoal=0;coins=30;shopOpen=false;melonSerial=0;
 for(let i=0;i<24;i++){const col=i%6,p={id:'cube'+i,kind:'cube',pos:[-5.8+(i%6)*.61,.20,4.0+Math.floor(i/6)*.63],vel:[0,0,0],half:[.20,.20,.20],held:false};props.push(p);meshes.push({...cubeModels[col],name:p.id,bvh:null});}for(let i=0;i<2;i++){const p={id:'bookExtra'+i,kind:'book',pos:[1.16,.8125+i*.034,-1.18],vel:[0,0,0],half:[.10,.016,.075],held:false};props.push(p);meshes.push({...otherBooks[i],name:p.id,bvh:null});}const axe={id:'axe',kind:'axe',pos:[1.68,1.448,.67],vel:[0,0,0],half:[.13,.205,.03],held:false};props.push(axe);meshes.push({...axeModel,name:'axe',bvh:null});inventory();dirty=true;}
function propBox(p){return [p.pos[0]-p.half[0],p.pos[0]+p.half[0],p.pos[1]-p.half[1],p.pos[1]+p.half[1],p.pos[2]-p.half[2],p.pos[2]+p.half[2]];}
function propBoxes(p){const a=bookBoxes().concat(props.filter(q=>q!==p&&!q.held).map(propBox));if(!held&&!bookLost)a.push([bookPos[0]-.10,bookPos[0]+.10,bookPos[1]-.016,bookPos[1]+.016,bookPos[2]-.075,bookPos[2]+.075]);return a;}
function propHold(p){const e=eyePos(),d=forward(),right=[Math.cos(yaw),0,Math.sin(yaw)],up=unit(cross(right,d)),boxes=propBoxes(p);const goal=e.map((v,i)=>v+d[i]*.72+right[i]*.19-up[i]*.22);for(let k=0;k<11;k++){const a=1-k*.065,q=e.map((v,i)=>v+(goal[i]-v)*a);if(freeBook(q,p.half,boxes))return {pos:q};}return {pos:p.pos.slice()};}
function takeProp(id){if(held||heldProp){message('Сначала освободи руки');return;}const p=props.find(p=>p.id===id);if(!p||p.held)return;p.held=true;p.vel=[0,0,0];heldProp=p;inventory();dirty=true;message({cube:'Кубик взят',book:'Книга взята',axe:'Топор взят',melon:'Арбуз взят'}[p.kind]);if(p.kind==='book')done('book');}
function releaseProp(throwing){if(!heldProp||!playing||sleepTimer)return;const p=heldProp;p.pos=propHold(p).pos;const d=forward();p.vel=throwing?d.map((v,i)=>v*4.2+(i===1?.4:0)):[0,0,0];p.held=false;heldProp=null;inventory();dirty=true;message(throwing?'Предмет брошен':'Предмет отпущен');}
function placeCube(){if(!playing||!heldProp||heldProp.kind!=='cube')return;const p=heldProp,cam=cameraPose(),hit=worldRay(cam.eye,cam.dir,5,false);if(!hit||Math.hypot(...V(hit.point,eyePos()))>3.1){message('Наведи прицел на кубик или поверхность в пределах 3 м');return;}
 const q=props.find(a=>a.id===hit.id&&a.kind==='cube'),v=hit.point;let dest=q?[q.pos[0],q.pos[1]+q.half[1]+p.half[1]+.001,q.pos[2]]:[Math.round(v[0]/.4)*.4,v[1]+p.half[1]+.001,Math.round(v[2]/.4)*.4];
 if(!freeBook(dest,p.half,propBoxes(p))){message('Тут нет свободного места');return;}if(Math.hypot(dest[0]-x,dest[2]-z)<.33&&dest[1]<jump+1.6){message('Нельзя поставить кубик в персонажа');return;}
 p.pos=dest;p.vel=[0,0,0];p.held=false;heldProp=null;inventory();dirty=true;message('Кубик установлен');}
function stepProps(dt){if(heldProp)heldProp.pos=propHold(heldProp).pos;const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;let changed=false;for(let sub=0;sub<n;sub++)for(const p of props){if(p.held)continue;const old=p.pos.slice(),boxes=propBoxes(p);if(Math.hypot(...p.vel)<.00001&&!freeBook([p.pos[0],p.pos[1]-.002,p.pos[2]],p.half,boxes)&&freeBook(p.pos,p.half,boxes))continue;p.vel[1]-=9.81*h;
 // Resolve moving AABBs axis by axis. Cubes stay upright for stable stacking.
 for(const i of [0,2,1]){const dv=p.vel[i]*h;if(!dv)continue;const prev=p.pos[i];let next=prev+dv;let hit=false;for(const b of boxes){const q=p.pos.slice();q[i]=next;if(!intersects(q,p.half,b))continue;const edge=dv>0?b[i*2]-p.half[i]-.0004:b[i*2+1]+p.half[i]+.0004;next=dv>0?Math.min(next,Math.max(prev,edge)):Math.max(next,Math.min(prev,edge));hit=true;}p.pos[i]=next;if(hit){if(i===1&&dv<0){p.vel[0]*=.76;p.vel[2]*=.76;if(Math.abs(p.vel[1])<.7)p.vel[1]=0;else p.vel[1]*=p.kind==='cube'?-.12:-.26;}else p.vel[i]*=-.18;}}
 if(p.pos[1]<-6||!p.pos.every(Number.isFinite))p.lost=true;
 if(Math.hypot(...V(p.pos,old))>.0005)changed=true;}
 for(const p of props.filter(p=>p.lost)){const i=meshes.findIndex(m=>m.name===p.id);if(i>=0)meshes.splice(i,1);message('Предмет упал в пустоту');}if(props.some(p=>p.lost)){props=props.filter(p=>!p.lost);changed=true;}if(changed)dirty=true;}
function interactionRay(o,d){const hit=worldRay(o,d,5,true);if(hit&&hit.id!=='window'&&hit.id!==null)return hit;
 // Only a very small tolerance for thin lamp edges (12 mm), not the old broad cone.
 const right=unit(cross(d,[0,1,0])),up=unit(cross(right,d));let best=null;
 for(const v of [right,up])for(const sign of [-1,1]){const a=o.map((x,i)=>x+v[i]*.012*sign),h=worldRay(a,d,5,false);if(h?.id==='lamp'&&h.distance<(hit?hit.distance:5)-.015&&(!best||h.distance<best.distance))best=h;}
 return best||hit;}
function openShop(){if(!playing)return;pause();shopOpen=true;$('mainMenu').hidden=true;$('settingsMenu').hidden=true;$('shopMenu').hidden=false;$('menuTitle').textContent='Паклудоша';$('shopCoins').textContent='Твой баланс: '+coins+' монет';$('shopStatus').textContent='';}
function buyMelon(){if(!shopOpen)return;if(coins<5){$('shopStatus').textContent='Не хватает монет';return;}if(held||heldProp){$('shopStatus').textContent='Сначала освободи руки';return;}const id='melon'+melonSerial++,p={id,kind:'melon',pos:[4.7,1.2,6.25],vel:[0,0,0],half:[.15,.135,.15],held:true};coins-=5;props.push(p);meshes.push({...melonModel,name:id,bvh:null});heldProp=p;inventory();$('shopCoins').textContent='Твой баланс: '+coins+' монет';$('shopStatus').textContent='Арбуз куплен и теперь у тебя в руках!';dirty=true;}
function closeShop(){shopOpen=false;showMenu();resume();}
function updateNpcLabel(vp,eye){const el=$('npcLabel'),p=[4.7,1.91,7.3,1],q=[0,0,0,0];for(let i=0;i<4;i++)for(let k=0;k<4;k++)q[i]+=vp[k*4+i]*p[k];const visible=playing&&z>1.62&&q[3]>.01&&Math.abs(q[0]/q[3])<1&&Math.abs(q[1]/q[3])<1&&Math.hypot(...V(p.slice(0,3),eye))<12;el.hidden=!visible;if(visible){el.style.left=(q[0]/q[3]*.5+.5)*100+'%';el.style.top=(.5-q[1]/q[3]*.5)*100+'%';}}

function visibleMesh(m){const n=m.name;if(n==='book'&&bookLost)return false;if(n==='blanketSpread'&&blanketFolded||n==='blanketFolded'&&!blanketFolded)return false;if(n==='glassPane'&&damage.window===0||n==='glassCracks'&&damage.window!==2&&damage.window!==1)return false;if(n==='monitorCracks'&&damage.monitor===4)return false;if(n.startsWith('wall')&&damage[n]===0)return false;return true;}
function toggleBlanket(){blanketFolded=!blanketFolded;dirty=true;message(blanketFolded?'Одеяло сложено':'Кровать застелена');}
function blanketAction(){if(!playing||sleepTimer||seated||heldProp||held)return;const t=target();if(t?.[0]==='bed'||t?.[0]==='blanket')toggleBlanket();else message('Наведи прицел на кровать');}
function attack(){if(!playing||sleepTimer||seated||heldProp?.kind!=='axe'||swing>0)return;const cam=cameraPose(),hit=worldRay(cam.eye,cam.dir,5,true);swing=1;if(!hit||!damage[hit.id]||Math.hypot(...V(hit.point,eyePos()))>2)return;if(cameraEffective==='third'){const d=V(hit.point,eyePos()),dist=Math.hypot(...d),block=worldRay(eyePos(),unit(d),dist-.035,true);if(block&&block.id!==hit.id)return;}const id=hit.id;damage[id]--;dirty=true;if(id==='monitor'&&damage[id]===0)monitor=false;message(damage[id]?'Повреждение: '+damage[id]+' прочности':id==='window'?'Стекло разбито':id==='monitor'?'Монитор сломан':'Секция стены разрушена');}
function clearInputs(){keys.clear();refreshSneak();joy=[0,0];running=false;drag=null;joyId=null;$('knob').style.transform='none';}
function showMenu(settings=false){$('shopMenu').hidden=true;$('mainMenu').hidden=settings;$('settingsMenu').hidden=!settings;$('menuTitle').textContent=settings?'Настройки':started?'Пауза':'Room / 01';}
function pause(){shopOpen=false;lockSerial++;lockPending=false;playing=false;fallback=false;clearInputs();document.body.classList.remove('playing');document.body.classList.add('paused');$('overlay').hidden=false;showMenu();$('start').textContent=started?'Продолжить':'Начать игру';if(document.pointerLockElement===canvas)document.exitPointerLock?.();}
function activate(){started=true;playing=true;clearInputs();document.body.classList.remove('paused');document.body.classList.add('playing');$('overlay').hidden=true;}
function resume(){if(lockPending)return;const serial=++lockSerial;activate();if(touch)return;if(document.pointerLockElement===canvas)return;lockPending=true;
 const failed=()=>{if(serial!==lockSerial||!playing)return;lockPending=false;fallback=true;message('Захват мыши недоступен. Обзор без зажатия кнопок; P — пауза');};
 if(!canvas.requestPointerLock){failed();return;}try{const p=canvas.requestPointerLock();p?.catch?.(failed);setTimeout(()=>{if(serial===lockSerial&&lockPending&&document.pointerLockElement!==canvas)failed();},650);}catch(e){failed();}}
$('start').onclick=resume;$('pause').onclick=pause;$('settings').onclick=()=>showMenu(true);$('back').onclick=()=>showMenu(false);$('reset').onclick=()=>{reset();showMenu();};$('cycleTime').onclick=cycle;
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas){lockPending=false;fallback=false;if(!playing)document.exitPointerLock?.();}else if(playing&&!lockPending&&!fallback)pause();});
document.addEventListener('pointerlockerror',()=>{if(lockPending&&playing){lockPending=false;fallback=true;message('Захват мыши недоступен; P — пауза');}});
document.addEventListener('mousemove',e=>{if(playing&&!touch&&(document.pointerLockElement===canvas||fallback))cameraMove(e.movementX||0,e.movementY||0);});
const keyCode=e=>e.code&&e.code!=='Unidentified'?e.code:({'w':'KeyW','ц':'KeyW','a':'KeyA','ф':'KeyA','s':'KeyS','ы':'KeyS','d':'KeyD','в':'KeyD','e':'KeyE','у':'KeyE','q':'KeyQ','й':'KeyQ','p':'KeyP','з':'KeyP','t':'KeyT','е':'KeyT','c':'KeyC','с':'KeyC','x':'KeyX','ч':'KeyX','f':'KeyF','а':'KeyF','v':'KeyV','м':'KeyV','r':'KeyR','к':'KeyR','b':'KeyB','и':'KeyB','g':'KeyG','п':'KeyG',' ':'Space','Shift':'ShiftLeft'}[e.key]||e.key);
document.addEventListener('keydown',e=>{const k=keyCode(e);if(k==='Escape'||k==='KeyP'){if(shopOpen){e.preventDefault();closeShop();return;}if(playing){e.preventDefault();pause();}else if(k==='Escape'&&!$('settingsMenu').hidden){e.preventDefault();showMenu();}return;}if(!playing)return;if(['KeyW','KeyA','KeyS','KeyD','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyQ','KeyT','KeyC','KeyX','KeyF','KeyV','KeyR','KeyB','KeyG','ControlLeft','ControlRight'].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='KeyE')interact();if(k==='KeyQ')drop();if(k==='Space')leap();if(k==='KeyT'&&!sleepTimer)cycle();if(k==='KeyC')toggleCrouch();if(k==='ControlLeft'||k==='ControlRight')refreshSneak();if(k==='KeyV')cycleCamera();if(k==='KeyR')placeCube();if(k==='KeyB')blanketAction();if(k==='KeyG')attack();if(k==='KeyX')sitFloor();if(k==='KeyF')sleep();});
document.addEventListener('keyup',e=>{const k=keyCode(e);keys.delete(k);if(k==='ControlLeft'||k==='ControlRight')refreshSneak();});window.addEventListener('blur',()=>{if(playing)pause();else clearInputs();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
document.addEventListener('mousedown',e=>{if(!playing||touch||(!fallback&&document.pointerLockElement!==canvas))return;if(e.button===0){if(heldProp?.kind==='axe')attack();else interact();}if(e.button===1)leap();if(e.button===2)throwBook();e.preventDefault();});document.addEventListener('contextmenu',e=>{if(playing)e.preventDefault();});
canvas.addEventListener('pointerdown',e=>{if(!playing||e.pointerType==='mouse')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){cameraMove(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
const J=$('joy');function joyMove(e){const r=J.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,d=Math.max(42,Math.hypot(a,b));joy=[a/d,b/d];$('knob').style.transform='translate('+joy[0]*40+'px,'+joy[1]*40+'px)';}J.onpointerdown=e=>{if(!playing)return;joyId=e.pointerId;J.setPointerCapture(joyId);joyMove(e);};J.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e);};J.onpointerup=J.onpointercancel=J.onlostpointercapture=e=>{if(e.pointerId===joyId){joyId=null;joy=[0,0];$('knob').style.transform='none';}};
$('interact').onclick=interact;$('attack').onclick=attack;$('blanket').onclick=blanketAction;$('drop').onclick=drop;$('build').onclick=placeCube;$('buyMelon').onclick=buyMelon;$('shopBack').onclick=closeShop;$('throw').onclick=throwBook;$('crouch').onclick=toggleCrouch;$('camera').onclick=cycleCamera;$('cameraMode').onchange=e=>setCamera(e.target.value);$('sit').onclick=sitFloor;$('showBody').onchange=e=>{bodyVisible=e.target.checked;};$('jump').onclick=leap;$('run').onpointerdown=e=>{running=true;$('run').setPointerCapture(e.pointerId);};$('run').onpointerup=$('run').onpointercancel=$('run').onlostpointercapture=()=>running=false;
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>message('Полный экран недоступен'));else message('На iPhone добавь игру на экран «Домой».');};
resetSandbox();
function quality(){const v=$('quality').value;scale=v==='low'?.60:v==='high'?1.1:.85;shadowSize=v==='low'?512:v==='high'?2048:1024;shadowInit();}$('quality').value='high';$('quality').onchange=quality;$('sensitivity').oninput=e=>{sense=Number(e.target.value)||1;};quality();
let last=performance.now(),frames=0,second=last;function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;if(playing)move(dt);if(shadowZone!==(z>1.62)){shadowZone=z>1.62;dirty=true;}const ratio=Math.min(devicePixelRatio||1,1.5)*scale,w=Math.max(1,Math.floor(canvas.clientWidth*ratio)),h=Math.max(1,Math.floor(canvas.clientHeight*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}if(dirty)renderShadow();gl.viewport(0,0,w,h);gl.clearColor(...(time===2?[.07,.10,.18,1]:time===1?[.72,.43,.27,1]:[.57,.75,.91,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const camera=cameraPose(),eye=camera.eye,dir=camera.dir;const vp=mul(perspective(Math.PI/2.5,w/h,.035,50),look(eye,eye.map((v,i)=>v+dir[i])));gl.useProgram(main);mat(main,'vp',vp);updateNpcLabel(vp,eye);mat(main,'lightVP',lightVP);gl.uniform3fv(u(main,'eye'),eye);gl.uniform3fv(u(main,'sunDir'),sunDir);gl.uniform2f(u(main,'shadowStep'),1/shadowSize,1/shadowSize);f(main,'sunPower',modes[time][1]);f(main,'ambient',modes[time][2]);f(main,'night',modes[time][3]);f(main,'mode',modes[time][4]);f(main,'lamp',lampOn?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.uniform1i(u(main,'shadow'),0);f(main,'opacity',1);for(const m of meshes){if(!visibleMesh(m)||m.name==='glassPane')continue;mat(main,'model',modelFor(m.name));f(main,'damageTint',m.name.startsWith('wall')?(5-(damage[m.name]??5))*.15:m.name==='monitor'?(4-damage.monitor)*.20:0);f(main,'platformGrid',m.name==='platform'?1:0);f(main,'emission',m.name==='lamp'?(lampOn?1:0):m.name==='monitor'?(monitor&&damage.monitor>0?2:0):1);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0);}f(main,'damageTint',0);f(main,'platformGrid',0);for(const part of bodyParts()){mat(main,'model',part.model);f(main,'emission',1);gl.bindVertexArray(part.mesh.vao);gl.drawElements(gl.TRIANGLES,part.mesh.count,gl.UNSIGNED_INT,0);}if(damage.window>0){const glass=meshes.find(m=>m.name==='glassPane');gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);f(main,'opacity',.15);mat(main,'model',identity);f(main,'emission',1);gl.bindVertexArray(glass.vao);gl.drawElements(gl.TRIANGLES,glass.count,gl.UNSIGNED_INT,0);gl.depthMask(true);gl.disable(gl.BLEND);f(main,'opacity',1);}if(playing){$('attack').hidden=heldProp?.kind!=='axe';const t=target();updateMode();document.querySelector('.cross').classList.toggle('hit',!!t&&!seated);$('hint').textContent=sleepTimer?'Спишь…':t?(heldProp?.kind==='axe'&&damage[t[0]]>0?(touch?'Удар':'ЛКМ / G'):(heldProp?.kind==='axe'?'E':touch?'Действие':'E / ЛКМ'))+' — '+t[1]:(held||heldProp)?(touch?'Бросить / отпустить':'ПКМ / Q')+' — бросить / отпустить':'Наведи прицел на предмет';}frames++;if(now-second>800){$('fps').textContent=Math.round(frames*1000/(now-second))+' FPS';frames=0;second=now;}requestAnimationFrame(frame);}requestAnimationFrame(frame);
window.roomTest={state:()=>({x,z,yaw,pitch,time,monitor,lampOn,playing,tasks:tasks.size,held,seated,doors:[...doors],doorGoals:[...doorGoals],bookPos:[...bookPos],bookVel:[...bookVel],bookRest,jump,grounded,crouched,sleepTimer,cameraMode,cameraEffective,exitAngle,exitGoal,coins,bookLost,blanketFolded,damage:{...damage},swing,heldProp:heldProp?.id||null,shopOpen,props:props.map(p=>({id:p.id,kind:p.kind,pos:[...p.pos],vel:[...p.vel],held:p.held})),quality:$('quality').value}),blocked,reset,interact,drop,throwBook,cycle,pause,resume,target,splitCounts,toggleBlanket,blanketAction,attack,toggleExit,openShop,buyMelon,closeShop,placeCube,leap,toggleCrouch,sitFloor,sleep,setCamera,cycleCamera,cameraPose,bodyParts,interactionRay:(o,d)=>{const h=interactionRay(o,unit(d));return h?{id:h.id,point:h.point,distance:h.distance}:null;},ray:(o,d,limit=5)=>{const h=worldRay(o,unit(d),limit,true);return h?{id:h.id,point:h.point,distance:h.distance}:null;},step:dt=>move(dt),setPose:(a,b,c,d=0)=>{x=a;z=b;yaw=c;pitch=d;}};
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
