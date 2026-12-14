(function(root){'use strict';
const {clamp}=root.Room2Math;
function planNpcPath(sx,sz,gx,gz,npcWalkable){const step=.4,W=38,H=28,ox=-7.4,oz=2.1,coord=i=>[ox+(i%W)*step,oz+Math.floor(i/W)*step],cell=(a,b)=>clamp(Math.round((a-ox)/step),0,W-1)+W*clamp(Math.round((b-oz)/step),0,H-1),start=cell(sx,sz),goal=cell(gx,gz),pass=new Uint8Array(W*H);for(let i=0;i<pass.length;i++){const q=coord(i);pass[i]=npcWalkable(...q)?1:0;}const prev=new Int32Array(W*H);prev.fill(-1);const queue=[start];prev[start]=start;let best=start,bestD=Infinity;for(let k=0;k<queue.length;k++){const i=queue[k],p=coord(i),d=(p[0]-gx)**2+(p[1]-gz)**2;if(d<bestD){bestD=d;best=i;}if(i===goal)break;const a=i%W,b=Math.floor(i/W);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=a+dx,v=b+dz,j=u+v*W;if(u<0||u>=W||v<0||v>=H||prev[j]>=0||!pass[j])continue;prev[j]=i;queue.push(j);}}const out=[];for(let i=best;i!==start&&i>=0;i=prev[i])out.push(coord(i));return out.reverse();}

root.Room2Navigation={planNpcPath};
})(globalThis);
