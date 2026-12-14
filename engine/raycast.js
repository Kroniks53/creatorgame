(function(root){'use strict';
const {dot}=root.Room2Math;
const pickTreeCache=new WeakMap();
function buildPickTree(mesh){if(mesh.bvh)return mesh.bvh;if(pickTreeCache.has(mesh.indices))return mesh.bvh=pickTreeCache.get(mesh.indices);const v=mesh.vertices,ix=mesh.indices,count=ix.length/3,boxes=new Float32Array(count*6),cent=new Float32Array(count*3);
 for(let t=0;t<count;t++)for(let a=0;a<3;a++){const i=ix[t*3]*13+a,j=ix[t*3+1]*13+a,k=ix[t*3+2]*13+a;const lo=Math.min(v[i],v[j],v[k]),hi=Math.max(v[i],v[j],v[k]);boxes[t*6+2*a]=lo;boxes[t*6+2*a+1]=hi;cent[t*3+a]=(lo+hi)*.5;}
 const order=Array.from({length:count},(_,i)=>i);
 function build(start,end){const b=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];for(let q=start;q<end;q++){const t=order[q]*6;for(let a=0;a<3;a++){b[2*a]=Math.min(b[2*a],boxes[t+2*a]);b[2*a+1]=Math.max(b[2*a+1],boxes[t+2*a+1]);}}if(end-start<=10)return {b,start,end};let a=0;for(let k=1;k<3;k++)if(b[2*k+1]-b[2*k]>b[2*a+1]-b[2*a])a=k;const sorted=order.slice(start,end).sort((i,j)=>cent[i*3+a]-cent[j*3+a]);for(let k=0;k<sorted.length;k++)order[start+k]=sorted[k];const mid=(start+end)>>1;return {b,left:build(start,mid),right:build(mid,end)};}
 if(!count)return null;mesh.bvh={root:build(0,count),order};pickTreeCache.set(mesh.indices,mesh.bvh);return mesh.bvh;
}
function rayBox(o,d,b,limit){let lo=0,hi=limit;for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-9){if(o[a]<b[2*a]-.00001||o[a]>b[2*a+1]+.00001)return Infinity;continue;}let t0=(b[2*a]-o[a])/d[a],t1=(b[2*a+1]-o[a])/d[a];if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi+1e-7)return Infinity;}return lo;}
function rayTri(o,d,v,ix,t){const a=ix[t*3]*13,b=ix[t*3+1]*13,c=ix[t*3+2]*13;const ax=v[a],ay=v[a+1],az=v[a+2],e1x=v[b]-ax,e1y=v[b+1]-ay,e1z=v[b+2]-az,e2x=v[c]-ax,e2y=v[c+1]-ay,e2z=v[c+2]-az,px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-10)return Infinity;const inv=1/det,tx=o[0]-ax,ty=o[1]-ay,tz=o[2]-az,u=(tx*px+ty*py+tz*pz)*inv;if(u< -1e-6||u>1+1e-6)return Infinity;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,w=(d[0]*qx+d[1]*qy+d[2]*qz)*inv;if(w< -1e-6||u+w>1+1e-6)return Infinity;const dist=(e2x*qx+e2y*qy+e2z*qz)*inv;return dist>.0001?dist:Infinity;}
function localRay(o,d,m){const p=[o[0]-m[12],o[1]-m[13],o[2]-m[14]],r=a=>[dot(a,[m[0],m[1],m[2]]),dot(a,[m[4],m[5],m[6]]),dot(a,[m[8],m[9],m[10]])];return [r(p),r(d)];}
function meshRay(mesh,o,d,limit,matrix){const tree=buildPickTree(mesh);if(!tree)return null;const [p,q]=localRay(o,d,matrix);let best=limit,tri=-1;function visit(n){if(rayBox(p,q,n.b,best)===Infinity)return;if(n.left){const a=rayBox(p,q,n.left.b,best),b=rayBox(p,q,n.right.b,best);if(a<b){if(a!==Infinity)visit(n.left);if(b!==Infinity)visit(n.right);}else{if(b!==Infinity)visit(n.right);if(a!==Infinity)visit(n.left);}return;}for(let i=n.start;i<n.end;i++){const t=tree.order[i],hit=rayTri(p,q,mesh.vertices,mesh.indices,t);if(hit<best){best=hit;tri=t;}}}visit(tree.root);return tri<0?null:{distance:best,tri,mesh,point:o.map((v,i)=>v+d[i]*best)};}

root.Room2Raycast={meshRay,rayBox,rayTri};
})(globalThis);
