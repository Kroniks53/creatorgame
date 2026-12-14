/* 2.0.1 procedural PBR detail. No external textures. Shared uniforms allow quality changes
without recompiling all materials. Static contact AO is an approximation, not baked GI. */
(function(root){'use strict';
function create(T){
 const uniforms={roomDetail:{value:1},roomAO:{value:.75},roomWalls:{value:new T.Vector4(1,1,1,1)}};
 const common=[
 'varying vec3 roomLocal;',
 'uniform float roomDetail, roomAO;',
 'uniform vec4 roomWalls;',
 'float roomHash(vec3 p){p=fract(p*0.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}',
 'float roomNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(roomHash(i),roomHash(i+vec3(1,0,0)),f.x),mix(roomHash(i+vec3(0,1,0)),roomHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(roomHash(i+vec3(0,0,1)),roomHash(i+vec3(1,0,1)),f.x),mix(roomHash(i+vec3(0,1,1)),roomHash(i+vec3(1,1,1)),f.x),f.y),f.z);}',
 'float roomRect(vec2 p,vec2 c,vec2 h){return length(max(abs(p-c)-h,0.));}',
 'float roomFade(vec3 p){return 1.-smoothstep(.36,1.15,max(length(dFdx(p)),length(dFdy(p))));}'
 ].join('\n');
 function inject(shader,tex,staticAO,platform,world){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 roomLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nroomLocal=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+common);
  let color='float roomHeight=0.;';
  if(tex===1)color+='vec3 rp=roomLocal*vec3(7.,61.,93.);float rf=roomFade(rp);float rgrain=roomNoise(rp);float rings=sin(rp.z+5.*roomNoise(rp*.13));roomHeight=(rgrain+.18*rings)*rf;diffuseColor.rgb*=mix(1.,.80+.36*rgrain+.055*rings,rf*roomDetail);';
  else if(tex===2)color+='vec3 rp=roomLocal*86.;float rf=roomFade(rp);float weave=sin(rp.x*2.)*sin(rp.z*2.);roomHeight=(roomNoise(rp)+.12*weave)*rf;diffuseColor.rgb*=1.+roomDetail*rf*(.18*(roomNoise(rp)-.5)+.035*weave);';
  else if(tex>=3)color+='vec3 rp=roomLocal*65.;float rf=roomFade(rp);roomHeight=roomNoise(rp)*rf;diffuseColor.rgb*=1.+.15*roomDetail*rf*(roomHeight-.5);';
  if(platform)color+='if(roomLocal.y<.021&&roomLocal.y>-.025){vec2 grid=abs(fract(roomLocal.xz+.5)-.5);float gap=min(grid.x,grid.y);float aa=max(fwidth(roomLocal.x),fwidth(roomLocal.z));float seam=1.-smoothstep(.003,.004+aa,gap);diffuseColor.rgb*=1.-.23*seam;float tile=roomHash(vec3(floor(roomLocal.xz+.5),0.));diffuseColor.rgb*=.93+.13*tile;}';
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+color);
  if(tex>0)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(roomDetail>.5){vec3 rx=dFdx(-vViewPosition),ry=dFdy(-vViewPosition);vec3 R1=cross(ry,normal),R2=cross(normal,rx);float det=dot(rx,R1);if(abs(det)>1e-10){vec3 grad=sign(det)*(dFdx(roomHeight)*R1+dFdy(roomHeight)*R2);normal=normalize(abs(det)*normal-grad*'+(tex===1?'.00065':tex===2?'.00035':'.00055')+');}}');
  if(staticAO&&world)shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nfloat roomOcc=1.;vec3 q=roomLocal;if(abs(q.x)<2.13&&abs(q.z)<1.64){float eL=(1.-smoothstep(0.,.26,q.x+2.))*roomWalls.x;float eR=(1.-smoothstep(0.,.26,2.-q.x))*roomWalls.y;float eB=(1.-smoothstep(0.,.26,q.z+1.5))*roomWalls.z;float eF=(1.-smoothstep(0.,.26,1.5-q.z))*roomWalls.w;roomOcc-=.21*max(max(eL,eR),max(eB,eF));if(q.y<.095&&q.y>-.03){float d=min(min(roomRect(q.xz,vec2(-1.23,-.25),vec2(.61,1.06)),roomRect(q.xz,vec2(.62,-1.04),vec2(.75,.33))),roomRect(q.xz,vec2(1.69,.7),vec2(.30,.55)));roomOcc*=.58+.42*smoothstep(0.,.28,d);}}float roomOccFinal=mix(1.,roomOcc,roomAO);reflectedLight.indirectDiffuse*=roomOccFinal;reflectedLight.indirectSpecular*=mix(1.,roomOccFinal,.55);');
 }
 function apply(m,{tex,staticAO,platform,world}){if(!tex&&!staticAO&&!platform)return;m.onBeforeCompile=shader=>inject(shader,tex,staticAO,platform,world);m.customProgramCacheKey=()=>['room201',tex,+staticAO,+platform,+world].join('-');}
 function quality(q,night=0){uniforms.roomDetail.value=q==='high'?1:q==='medium'?.60:.14;uniforms.roomAO.value=(q==='low'?.55:.85)*(1-.18*night);}
 function walls(d){uniforms.roomWalls.value.set(d.wallLeft>0?1:0,d.wallRight>0?1:0,d.wallBack>0?1:0,((d.wallFrontL>0?1:0)+(d.wallFrontR>0?1:0))*.5);}
 return {apply,quality,walls,inject,uniforms};
}
root.Room2Surface={create};})(globalThis);
