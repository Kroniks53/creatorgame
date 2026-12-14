/* 2.0.3 procedural skinned character. The gameplay pose solver remains authoritative.
   Bind geometry once, drive bones from the existing poses; no changes to collision or picking. */
(function(root){'use strict';
function create(T,scene){
 const actors=new Map(),tmp=new T.Matrix4(),inv=new T.Matrix4();
 const signature=parts=>parts.map(p=>p.mesh.name).join('|');
 function build(parts){
  const pos=[],nor=[],col=[],joint=[],weight=[],ix=[],bones=parts.map(()=>new T.Bone()),rootBone=new T.Bone();
  const rest=parts.map(p=>new T.Matrix4().fromArray(p.bindModel||p.model));const parents=[],last={},limbs=[],skip=new Set();
  for(let i=0;i<parts.length;i++){
   const n=parts[i].mesh.name;let parent=-1;
   if(n==='pelvis')parent=-1;else if(n==='torso'||n==='npcTorso')parent=last.pelvis??-1;else if(n==='neck'||n==='sleeve'||n==='npcSleeve')parent=last.torso??last.npcTorso??-1;
   else if(n==='upperLeg')parent=last.pelvis??-1;else if(n==='lowerLeg')parent=last.upperLeg??-1;
   else if(n==='boot'||n==='sole')parent=last.lowerLeg??-1;else if(n==='forearm')parent=last.sleeve??last.npcSleeve??-1;
   else if(n==='palm')parent=last.forearm??-1;else if(n==='digit')parent=last.palm??-1;
   else if(n==='shirtJoint'||n==='npcJoint')parent=last.sleeve??last.npcSleeve??-1;
   else parent=last.neck??last.torso??last.npcTorso??-1;
   parents.push(parent);last[n]=i;bones[i].name=n+'_'+i;bones[i].matrixAutoUpdate=false;(parent<0?rootBone:bones[parent]).add(bones[i]);
   if(n==='lowerLeg'&&parent>=0){limbs.push([parent,i]);skip.add(parent);skip.add(i);}
   if(n==='forearm'&&parent>=0){limbs.push([parent,i]);skip.add(parent);skip.add(i);}
  }
  function vertex(p,n,c,a,b=a,w=1){pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(...c);joint.push(a,b,0,0);weight.push(w,1-w,0,0);}
  for(let i=0;i<parts.length;i++){
   if(skip.has(i))continue;
   const m=parts[i].mesh,v=m.vertices,nm=new T.Matrix3().getNormalMatrix(rest[i]),off=pos.length/3;
   for(let j=0;j<v.length;j+=13){
    const p=new T.Vector3(v[j],v[j+1],v[j+2]).applyMatrix4(rest[i]),n=new T.Vector3(v[j+3],v[j+4],v[j+5]).applyMatrix3(nm).normalize();
    vertex(p,n,[v[j+6],v[j+7],v[j+8]],i);
   }for(const j of m.indices)ix.push(off+j);
  }
  // Seamless weighted tubes replace the old separate thigh/shin and sleeve/forearm shells.
  const N=16;
  for(const [a,b] of limbs){
   const va=parts[a].mesh.vertices,vb=parts[b].mesh.vertices,ca=[va[6],va[7],va[8]],cb=[vb[6],vb[7],vb[8]],leg=parts[a].mesh.name==='upperLeg';
   const rings=[[a,0,.92,1],[a,.23,1,1],[a,.57,.97,1],[a,.83,.88,.86],[a,1,.80,.5],[b,.16,.98,.14],[b,.46,1,0],[b,.78,.85,0],[b,1,.72,0]];
   const off=pos.length/3;
   for(let j=0;j<rings.length;j++){
    const [k,y,rad,w]=rings[j],m=rest[k],center=new T.Vector3(0,y,0).applyMatrix4(m),ax=new T.Vector3().setFromMatrixColumn(m,0),az=new T.Vector3().setFromMatrixColumn(m,2);
    if(j===4){center.lerp(new T.Vector3().setFromMatrixPosition(rest[b]),.5);ax.lerp(new T.Vector3().setFromMatrixColumn(rest[b],0),.5);az.lerp(new T.Vector3().setFromMatrixColumn(rest[b],2),.5);}
    const c=leg?ca:ca.map((v,i)=>v+(cb[i]-v)*(j<=4?0:1));
    for(let n=0;n<N;n++){const t=2*Math.PI*n/N,normal=ax.clone().normalize().multiplyScalar(Math.cos(t)).addScaledVector(az.clone().normalize(),Math.sin(t)).normalize(),p=center.clone().addScaledVector(ax,rad*Math.cos(t)).addScaledVector(az,rad*Math.sin(t));vertex(p,normal,c,a,b,w);}
   }
   for(let j=0;j<rings.length-1;j++)for(let n=0;n<N;n++){const a0=off+j*N+n,a1=off+j*N+(n+1)%N,b0=a0+N,b1=a1+N;ix.push(a0,b0,a1,a1,b0,b1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));geo.setIndex(ix);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0,side:T.DoubleSide});
  const mesh=new T.SkinnedMesh(geo,material);mesh.add(rootBone);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
  function pose(p){for(let i=0;i<bones.length;i++){tmp.fromArray(p[i].model);if(parents[i]>=0){inv.fromArray(p[parents[i]].model).invert();tmp.premultiply(inv);}bones[i].matrix.copy(tmp);bones[i].matrixWorldNeedsUpdate=true;}mesh.updateMatrixWorld(true);}
  pose(parts.map((p,i)=>({...p,model:rest[i].elements})));const skeleton=new T.Skeleton(bones);mesh.bind(skeleton,new T.Matrix4());mesh.normalizeSkinWeights();scene.add(mesh);pose(parts);
  return {mesh,material,skeleton,pose,sig:signature(parts),dispose(){mesh.removeFromParent();geo.dispose();material.dispose();skeleton.dispose();}};
 }
 function sync(parts,env){const groups=new Map(),used=new Set();for(const a of actors.values())a.mesh.visible=false;for(const p of parts){if(!p.actor||p.actor==='fp'||p.viewModel)continue;if(!groups.has(p.actor))groups.set(p.actor,[]);groups.get(p.actor).push(p);}
  for(const [id,p] of groups){let a=actors.get(id);if(!a||a.sig!==signature(p)){a?.dispose();a=build(p);actors.set(id,a);}a.pose(p);a.material.envMapIntensity=env;a.mesh.visible=true;used.add(id);}
  return parts.filter(p=>!used.has(p.actor)||p.viewModel);
 }
 return {sync,actors,dispose(){for(const a of actors.values())a.dispose();actors.clear();}};
}
root.Room2Rig={create};})(globalThis);
