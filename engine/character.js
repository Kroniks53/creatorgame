(function(root){'use strict';
const {V,dot,cross,unit,clamp}=root.Room2Math;
function characterParts(st,bodyMeshes,propHold,forward){const {x,z,yaw,jump,seated,crouched,walking,walkPhase,first,heldProp,eye:e,showLegs}=st;let armPass=false;const out=[],right=[Math.cos(yaw),0,Math.sin(yaw)],f=[Math.sin(yaw),0,-Math.cos(yaw)],up=[0,1,0];
 const local=(a,b,c)=>[x+right[0]*a+f[0]*c,b,z+right[2]*a+f[2]*c],add=(a,b)=>a.map((v,i)=>v+b[i]),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),offset=(p,d,s)=>p.map((v,i)=>v+d[i]*s);
 function inst(mesh,p,axisX,axisY,axisZ){out.push({mesh:bodyMeshes[st.npc?({torso:'npcTorso',sleeve:'npcSleeve',shirtJoint:'npcJoint'}[mesh]||mesh):mesh],viewModel:first&&armPass,model:new Float32Array([...axisX,0,...axisY,0,...axisZ,0,...p,1])});}
 function ell(mesh,p,sx,sy,sz){inst(mesh,p,right.map(v=>v*sx),up.map(v=>v*sy),f.map(v=>-v*sz));}
 function bone(mesh,a,b,rx,rz=rx){const vec=V(b,a),len=Math.hypot(...vec);if(len<.002)return;const y=unit(vec);let z=unit(cross(right,y));if(Math.hypot(...z)<.1)z=unit(cross([0,0,1],y));const xx=unit(cross(y,z));inst(mesh,a,xx.map(v=>v*rx),y.map(v=>v*len),z.map(v=>v*rz));}
 const sit=!!seated,feet=jump,hipY=seated==='chair'?.58:seated==='bed'?.84:seated==='floor'?.25:feet+(crouched?.53:.84),shoulderY=e[1]-.24,lean=crouched&&!sit?.10:.00;
 const pelvis=local(0,hipY-.10,-.075),waist=local(0,hipY+.10,-.075),shoulders=local(0,Math.max(hipY+.26,shoulderY),-.08+lean),neck=local(0,e[1]-.135,-.065+lean);
 if(!first)bone('pelvis',pelvis,waist,.17,.105);if(!first){bone('torso',waist,shoulders,.208,.115);bone('neck',shoulders,neck,.063,.058);}
 if(!first){const head=local(0,e[1]-.012,-.052+lean);ell('skin',head,.103,.145,.104);ell('hair',local(0,e[1]+.071,-.084+lean),.109,.089,.111);ell('hair',local(0,e[1]+.025,-.126+lean),.103,.105,.045);
  for(const s of [-1,1]){ell('skin',local(s*.102,e[1]-.018,-.054+lean),.019,.034,.023);ell('eye',local(s*.040,e[1]+.003,.042+lean),.023,.014,.009);ell('pupil',local(s*.040,e[1]+.003,.050+lean),.009,.010,.006);}
  ell('skin',local(0,e[1]-.030,.051+lean),.019,.028,.025);ell('mouth',local(0,e[1]-.074,.038+lean),.031,.006,.007);}
 for(const s of [-1,1]){
  const phase=walkPhase+(s===1?Math.PI:0),gait=sit?0:(st.gait??(walking?1:0)),cycle=((phase/(2*Math.PI))%1+1)%1,swingT=cycle<.42?cycle/.42:0,stanceT=cycle>=.42?(cycle-.42)/.58:0,smooth=swingT*swingT*(3-2*swingT),stride=gait*(crouched?.105:.185)*(cycle<.42?-1+2*smooth:1-2*stanceT),lift=gait*(cycle<.42?Math.sin(swingT*Math.PI):0)*(crouched?.042:.080);
  let hip=local(s*.115,hipY,first?-.16:-.055),knee,ankle,footBase;
  if(seated==='floor'){knee=local(s*.20,.17,.27);ankle=local(s*.14,.095,.57);footBase=.018;}
  else if(seated==='chair'||seated==='bed'){knee=local(s*.118,hipY-.035,.32);ankle=local(s*.12,.10,.46);footBase=.018;}
  else{knee=local(s*.128,feet+(crouched?.30:.45)+lift*.3+(st.airborne?.035:0),crouched?.19+stride*.42:.035+stride*.42+(st.airborne?.11:0));ankle=local(s*.132,feet+.095+lift+(st.airborne?.075:0),crouched?-.02+stride:stride+(st.airborne?.12:0));footBase=feet+lift+.018+(st.airborne?.075:0);}
  if(!first||showLegs){bone('upperLeg',hip,knee,.093,.092);bone('lowerLeg',knee,ankle,.076,.073);
  const toe=offset(ankle,f,.049),base=[toe[0],footBase,toe[2]],sx=right.map(v=>v*.060),sz=f.map(v=>v*.119);
  inst('sole',base,sx,up.map(v=>v*.026),sz.map(v=>-v));inst('boot',offset(base,up,.022),sx,up.map(v=>v*.106),sz.map(v=>-v));}
  // Arm joints remain attached to shoulders rather than to the screen.
  let shoulder=offset(shoulders,right,s*.18),elbow=local(s*.245,shoulderY-.265,-.025-stride*.30),wrist=local(s*.222,shoulderY-.48,.08-stride*.48);
  if(seated){elbow=local(s*.247,shoulderY-.24,.08);wrist=local(s*.15,hipY+.055,.32);}
  if(first&&(!heldProp||s<0))continue;armPass=true;if(heldProp&&s===1){const p=propHold(heldProp).pos;wrist=add(p,[right[0]*.105,-.050,right[2]*.105]);const m=mix(shoulder,wrist,.48);elbow=offset(offset(m,right,.12),up,-.105);}
  if(!first){bone('sleeve',shoulder,elbow,.077,.077);const joint=offset(shoulder,unit(V(elbow,shoulder)),.018);ell('shirtJoint',joint,.078,.079,.075);}else{const d=forward(),cu=unit(cross(right,d)),p=propHold(heldProp).pos;wrist=p.map((v,i)=>v+right[i]*.05-cu[i]*(heldProp.kind==='cube'?.18:.08));elbow=e.map((v,i)=>v+d[i]*.18+right[i]*.43-cu[i]*.65);shoulder=e.map((v,i)=>v+right[i]*.43-cu[i]*.86);bone('sleeve',shoulder,elbow,.066,.065);}bone('forearm',elbow,wrist,.043,.039);
  const handDir=unit(V(wrist,elbow)),handEnd=offset(wrist,handDir,.082);bone('palm',wrist,handEnd,.037,.021);
  const across=unit(cross(handDir,up));const spread=Math.hypot(...across)<.01?right:across;
  for(let i=0;i<4;i++){const a=offset(handEnd,spread,(i-1.5)*.017),b=offset(a,handDir,[.046,.057,.055,.043][i]);bone('digit',a,b,.009,.009);}
  const thumb=offset(offset(wrist,handDir,.033),spread,s*.033),thumbEnd=offset(offset(thumb,handDir,.037),spread,s*.022);bone('digit',thumb,thumbEnd,.011,.010);
 }
 return out;
}


root.Room2Character={characterParts};
})(globalThis);
