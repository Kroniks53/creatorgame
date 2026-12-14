(function(root){'use strict';
const V=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/(Math.hypot(...a)||1)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function look(eye,target){const z=unit(V(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}function mul(a,b){const r=new Float32Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r;}function perspective(f,a,n,h){const s=1/Math.tan(f/2);return new Float32Array([s/a,0,0,0,0,s,0,0,0,0,(h+n)/(n-h),-1,0,0,2*h*n/(n-h),0]);}function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);}
function rotation3(r){const [a,b,c]=r,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);return [cb*cc,cb*sc,-sb,sa*sb*cc-ca*sc,sa*sb*sc+ca*cc,sa*cb,ca*sb*cc+sa*sc,ca*sb*sc-sa*cc,ca*cb];}
function poseMatrix(p,r){const m=rotation3(r);return new Float32Array([m[0],m[1],m[2],0,m[3],m[4],m[5],0,m[6],m[7],m[8],0,p[0],p[1],p[2],1]);}
function quaternionBasis(q){const {x:a,y:b,z:c,w:d}=q;return [1-2*(b*b+c*c),2*(a*b+c*d),2*(a*c-b*d),2*(a*b-c*d),1-2*(a*a+c*c),2*(b*c+a*d),2*(a*c+b*d),2*(b*c-a*d),1-2*(a*a+b*b)];}
function quaternionPose(p,q){const m=quaternionBasis(q);return new Float32Array([m[0],m[1],m[2],0,m[3],m[4],m[5],0,m[6],m[7],m[8],0,p[0],p[1],p[2],1]);}
function eulerFromQuaternion(q){const m=quaternionBasis(q),b=Math.asin(clamp(-m[2],-1,1));return Math.abs(m[2])<.99999?[Math.atan2(m[5],m[8]),b,Math.atan2(m[1],m[0])]:[0,b,Math.atan2(-m[3],m[4])];}
function boxBounds(cx,cy,cz,w,h,d){return [cx-w/2,cx+w/2,cy-h/2,cy+h/2,cz-d/2,cz+d/2];}

root.Room2Math={V,dot,cross,unit,clamp,look,mul,perspective,ortho,rotation3,poseMatrix,quaternionBasis,quaternionPose,eulerFromQuaternion,boxBounds};
})(globalThis);
