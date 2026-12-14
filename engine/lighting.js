/* 2.0.1 dynamic lighting. Generated sky reflection, no HDRI dependency. */
(function(root){'use strict';
function skyTexture(T){
 const w=256,h=128,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++){const v=y/(h-1),e=Math.sin((v-.5)*Math.PI);for(let x=0;x<w;x++){
  const u=x/(w-1),horizon=Math.exp(-Math.abs(e)*4),cloud=Math.max(0,Math.sin(u*31+Math.sin(v*13)*2)*Math.cos(u*17-v*9))*.12*Math.max(0,e);
  const c=e>=0?[.34+.42*horizon+cloud,.52+.29*horizon+cloud,.80+.12*horizon+cloud]:[.22+.35*horizon,.21+.37*horizon,.19+.42*horizon];
  const i=(y*w+x)*4;for(let j=0;j<3;j++)data[i+j]=Math.round(255*Math.min(1,c[j]));data[i+3]=255;
 }}
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.UnsignedByteType);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function create(T,scene,view,renderer){
 const sky=new T.Color(),hemi=new T.HemisphereLight(0xcfe3ff,0x897566,.7),sun=new T.DirectionalLight(0xffe6c6,2),lamp=new T.SpotLight(0xffc28a,0,3.8,Math.PI*.29,.65,2),lampFill=new T.PointLight(0xffb978,0,2,2),screen=new T.PointLight(0x74b8ff,0,1.5,2);
 sun.castShadow=true;sun.shadow.autoUpdate=false;sun.shadow.camera.near=.1;sun.shadow.camera.far=45;sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;sun.shadow.radius=3;
 lamp.position.set(.10,1.245,-1.09);lamp.target.position.set(.29,.76,-1.03);lamp.shadow.autoUpdate=false;lamp.shadow.camera.near=.035;lamp.shadow.camera.far=3.8;lamp.shadow.bias=-.00025;lamp.shadow.normalBias=.008;lamp.shadow.radius=2;
 lampFill.position.copy(lamp.position);screen.position.set(.51,1.11,-1.13);
 const moon=new T.DirectionalLight(0x9ab8ed,0);moon.position.set(-5,8,3);scene.add(hemi,sun,sun.target,lamp,lamp.target,lampFill,screen,moon);
 const vh=new T.HemisphereLight(0xe4efff,0x9a8b7b,.9),vl=new T.DirectionalLight(0xffefd7,1.2);vl.position.set(1,3,2);view.add(vh,vl);
 const env=skyTexture(T);let lastQuality='',lastShadow=-Infinity,lastZone=null,lastLamp=false,lastActor='',lastHeld=null,lastFirst=null,lastSun=true;
 const sunVector=new T.Vector3();
 function resizeShadow(light,size){if(light.shadow.map){light.shadow.map.dispose();light.shadow.map=null;}light.shadow.mapSize.set(size,size);light.shadow.needsUpdate=true;}
 function update(s,stamp){
  const q=s.quality,night=s.light[3],outside=s.eye[2]>1.62,span=outside?11.2:3.7;
  const changed=q!==lastQuality,hasSun=s.light[1]>.025,hasLamp=s.lampOn&&q!=='low';
  if(changed){resizeShadow(sun,q==='high'?2048:q==='medium'?1024:512);resizeShadow(lamp,q==='high'?1024:512);scene.environment=q==='low'?null:env;lastQuality=q;lastShadow=-Infinity;}
  sky.setRGB(...s.light[6]);scene.background=sky;
  hemi.intensity=.12+s.light[2]*1.18+.08*night;moon.intensity=.24*night;hemi.color.setRGB(.75+.17*(1-night),.82+.13*(1-night),1);
  sun.intensity=s.light[1]*1.48;sun.color.setRGB(1,.94-.30*s.light[4],.82-.43*s.light[4]);sun.castShadow=hasSun;
  sun.target.position.set(0,1.2,outside?7.5:0);sun.position.copy(sun.target.position).addScaledVector(sunVector.fromArray(s.light[5]).normalize(),outside?22:12);
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});sun.shadow.camera.updateProjectionMatrix();
  lamp.intensity=s.lampOn?2.7:0;lampFill.intensity=s.lampOn?.22:0;lamp.castShadow=hasLamp;screen.intensity=s.monitor&&s.damage.monitor>0?.18:0;
  vh.intensity=.24+.72*(1-night)+(s.lampOn&&!outside?.27:0);vl.intensity=.18+.86*(1-night);
  const actor=s.parts.filter(p=>!p.viewModel).map(p=>[p.mesh.name,...Array.from(p.model).map(v=>Math.round(v*80))].join(',')).join('|');
  const moved=actor!==lastActor||s.heldId!==lastHeld||s.first!==lastFirst;
  // Retain pending movement until a shadow map is actually updated.
  const due=stamp-lastShadow>=(q==='low'?100:s.meshes.length>70?66:33);
  const urgent=changed||lastZone!==outside||lastLamp!==hasLamp||lastSun!==hasSun||lastShadow===-Infinity;
  const updated=urgent||due&&(s.shadowDirty||moved);
  if(updated){if(hasSun)sun.shadow.needsUpdate=true;if(hasLamp)lamp.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=hasSun||hasLamp;lastShadow=stamp;lastZone=outside;lastLamp=hasLamp;lastSun=hasSun;lastActor=actor;lastHeld=s.heldId;lastFirst=s.first;}
  return {shadowUpdated:updated,environmentIntensity:q==='low'?0:(.22+.22*(1-night)),lampShadow:hasLamp,sunShadow:hasSun};
 }
 return {update,dispose(){env.dispose();sun.shadow.map?.dispose();lamp.shadow.map?.dispose();},sun,lamp,screen,hemi};
}
root.Room2Lighting={create,skyTexture};})(globalThis);
