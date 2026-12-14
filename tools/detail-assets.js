/* Room 2.0.4 authored procedural replacement meshes. Units: meters. Stable game IDs. */
(function(root){'use strict';
function build(){
 const out=[];
 function mesh(name){const v=[],ix=[];function point(p,n,c,r=.8,m=0,t=0){const id=v.length/13;v.push(...p,...n,...c,r,m,t,0);return id;}
 function norm(a){const l=Math.hypot(...a)||1;return a.map(x=>x/l);}
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
 function sub(a,b){return a.map((x,i)=>x-b[i]);}
 function tri(a,b,c,color,rough,metal,tex){const n=norm(cross(sub(b,a),sub(c,a))),i=point(a,n,color,rough,metal,tex);point(b,n,color,rough,metal,tex);point(c,n,color,rough,metal,tex);ix.push(i,i+1,i+2);}
 function box(center,dim,color,rough=.8,metal=0,tex=0,bevel=0){const h=dim.map(d=>d/2),rad=Math.min(bevel,...h.map(d=>d*.45)),core=h.map(d=>d-rad);for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,w=(axis+2)%3,A=rad?[-h[u],-core[u],core[u],h[u]]:[-h[u],h[u]],B=rad?[-h[w],-core[w],core[w],h[w]]:[-h[w],h[w]],off=v.length/13;for(const b of B)for(const a of A){const p=[0,0,0];p[axis]=sign*h[axis];p[u]=a;p[w]=b;let n=[0,0,0];n[axis]=sign;let q=p;if(rad){q=p.map((x,i)=>Math.max(-core[i],Math.min(core[i],x)));n=norm(sub(p,q));q=q.map((x,i)=>x+n[i]*rad);}point(q.map((x,i)=>x+center[i]),n,color,rough,metal,tex);}for(let j=0;j<B.length-1;j++)for(let i=0;i<A.length-1;i++){const a=off+j*A.length+i,b=a+A.length;ix.push(...(sign>0?[a,a+1,b+1,a,b+1,b]:[a,b+1,a+1,a,b,b+1]));}}}
 function handle(rings,color){const N=16,off=v.length/13;for(const [y,x,rx,rz] of rings)for(let k=0;k<N;k++){const a=k*2*Math.PI/N;point([x+rx*Math.cos(a),y,rz*Math.sin(a)],norm([Math.cos(a)/rx,0,Math.sin(a)/rz]),color,.78,0,1);}for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=off+j*N+i,b=off+(j+1)*N+i,c=off+j*N+(i+1)%N,d=off+(j+1)*N+(i+1)%N;ix.push(a,b,c,c,b,d);}for(let j of [0,rings.length-1]){const [y,x]=rings[j],c=point([x,y,0],[0,j?1:-1,0],color,.78,0,1);for(let k=0;k<N;k++){const a=off+j*N+k,b=off+j*N+(k+1)%N;ix.push(...(j?[c,b,a]:[c,a,b]));}}}
 function blade(poly,z,color,rough,metal){const c=poly.reduce((p,q)=>[p[0]+q[0]/poly.length,p[1]+q[1]/poly.length],[0,0]);for(const sign of [-1,1])for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];if(sign<0)[a,b]=[b,a];tri([...c,z*sign],[...a,z*sign],[...b,z*sign],color,rough,metal,0);}for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];tri([...a,-z],[...b,-z],[...b,z],color,rough,metal,0);tri([...a,-z],[...b,z],[...a,z],color,rough,metal,0);}}
 function finish(){out.push({name,vertices:new Float32Array(v),indices:new Uint32Array(ix)});}
 return {box,handle,blade,finish};}
 // Same original booth envelope: 3.85..5.55 / .015..2.19 / 6.40..7.40.
 {const b=mesh('booth'),wood=[.32,.19,.085],edge=[.48,.29,.12],green=[.14,.36,.19],cream=[.65,.62,.40];
 b.box([4.7,.48,6.8],[1.55,.93,.70],wood,.85,0,1,.012);
 for(let i=0;i<9;i++){const x=3.925+(i+.5)*1.55/9;b.box([x,.48,6.453],[.162,.83,.008],i%2?[.35,.20,.09]:[.30,.175,.075],.87,0,1,.002);}
 for(const y of [.07,.89])b.box([4.7,y,6.458],[1.51,.075,.016],edge,.75,0,1,.004);
 b.box([4.7,.98,6.8],[1.66,.08,.78],[.66,.48,.25],.64,0,1,.018);
 for(const x of [4,5.4]){b.box([x,1.55,7.06],[.065,1.10,.065],wood,.74,0,1,.008);b.box([x,1.06,7.06],[.078,.075,.078],[.18,.19,.18],.48,.5,0,.005);}
 // Canopy with alternating textile panels and a narrow front valance.
 b.box([4.7,2.13,6.9],[1.70,.12,1],green,.92,0,2,.016);
 for(let i=0;i<9;i++){let x=3.85+(i+.5)*1.70/9;if(i%2===0)b.box([x,2.183,6.9],[1.70/9-.005,.014,.96],[.23,.48,.27],.93,0,2,.003);b.box([x,2.063,6.425],[1.70/9-.006,.075,.035],i%2?green:cream,.92,0,2,.006);}
 // Small inset service panel, no new obstacle outside the original booth footprint.
 b.box([4.7,.52,6.451],[.64,.32,.012],[.13,.27,.12],.82,0,1,.006);
 b.box([4.7,.52,6.444],[.55,.25,.006],[.19,.40,.19],.83,0,0,.002);
 b.finish();}
 const covers=[[.44,.27,.10],[.24,.08,.04],[.09,.18,.26]];
 for(let j=0;j<3;j++){const b=mesh(j===0?'template/book':'template/bookTemplate'+(j-1)),c=covers[j],trim=c.map(v=>v*.60+.06);
 b.box([0,-.0138,0],[.20,.0044,.15],c,.77,0,2,.0012);
 b.box([0,.0138,0],[.20,.0044,.15],c,.77,0,2,.0012);
 b.box([.004,0,0],[.184,.023,.139],[.78,.74,.62],.94,0,3,.001);
 b.box([-.094,0,0],[.012,.025,.146],trim,.85,0,2,.002);
 for(let i=0;i<6;i++){const y=-.010+i*.004;b.box([.096,y,0],[.002,.00065,.136],[.58,.55,.46],.95,0,0,.0001);for(const z of [-.070,.070])b.box([.004,y,z],[.18,.00065,.001],[.64,.60,.50],.95,0,0,.0001);}
 for(const z of [-.054,.054])b.box([.004,.016,z],[.145,.0006,.002],trim,.64,0,0,.0001);
 for(const x of [-.068,.076])b.box([x,.016,0],[.002,.0006,.108],trim,.64,0,0,.0001);
 for(let i=0;i<3;i++)b.box([.012,.016,.014+i*.007],[.080-i*.018,.0007,.0025],[.65,.48,.21],.52,.12,0,.0001);
 b.finish();}
 {const a=mesh('template/axeTemplate');a.handle([[-.205,-.015,.014,.012],[-.186,-.014,.018,.014],[-.12,-.008,.016,.013],[-.04,0,.014,.012],[.06,.007,.015,.013],[.14,.008,.018,.015],[.16,.007,.015,.013]],[.41,.24,.10]);
 a.box([.018,.115,0],[.075,.088,.047],[.22,.25,.27],.42,.78,0,.007);
 a.blade([[.035,.079],[.103,.066],[.122,.067],[.122,.163],[.103,.165],[.035,.151]],.019,[.23,.26,.28],.38,.80);
 a.blade([[.103,.066],[.129,.071],[.129,.160],[.103,.165]],.012,[.53,.59,.63],.24,.85);
 a.finish();}
 return out;
}
root.Room2DetailAssets={build};})(globalThis);
