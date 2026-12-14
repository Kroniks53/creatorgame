/* Deterministic two-stage synthesized footsteps; no external recording claimed. */
(function(root){'use strict';
function stepBuffer(kind,variant,ctx,cache){const key=kind+variant;if(cache.has(key))return cache.get(key);const sr=ctx.sampleRate,len=Math.ceil(sr*.25),b=ctx.createBuffer(1,len,sr),out=b.getChannelData(0);
const p=({wood:[105,1300,145,.76,.10],concrete:[82,2600,100,.88,.19],fabric:[95,520,190,.48,.015],foam:[68,750,210,.63,.025],stone:[98,3300,105,.90,.24],metal:[155,3100,90,.74,.15]})[kind]||[95,1200,140,.7,.08];
let seed=1531+variant*31,lo=0,mid=0;const al=1-Math.exp(-2*Math.PI*180/sr),am=1-Math.exp(-2*Math.PI*p[1]/sr),delay=.059+variant*.004;
for(let i=0;i<len;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const n=seed/2147483648,t=i/sr,u=Math.max(0,t-delay);lo+=al*(n-lo);mid+=am*(n-mid);const heel=(1-Math.exp(-t*630))*Math.exp(-t*p[2]*.32),toe=t>delay?(1-Math.exp(-u*390))*Math.exp(-u*p[2]*.39):0,body=Math.sin(2*Math.PI*(p[0]+variant*4)*t)*Math.exp(-t*62)*Math.min(1,t*800);const scuff=(mid-lo)*(.52*heel+.40*toe)+(n-mid)*p[4]*(heel+toe*.3);out[i]=Math.tanh((lo*1.9*(heel+.45*toe)+scuff+body*.16)*p[3]);}
cache.set(key,b);return b;}
root.Room2Steps={stepBuffer};})(globalThis);