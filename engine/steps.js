(function(root){'use strict';
function stepBuffer(kind,variant,audioCtx,stepBuffers){const key=kind+variant;if(stepBuffers.has(key))return stepBuffers.get(key);const sr=audioCtx.sampleRate,len=Math.ceil(sr*.22),b=audioCtx.createBuffer(1,len,sr),out=b.getChannelData(0),profile={wood:[950,120,.72],concrete:[2100,180,.82],fabric:[540,65,.48],foam:[700,110,1.05],stone:[2600,210,1.10],metal:[3200,240,.85]}[kind]||[1100,100,.7];let seed=1531+variant*31,lo=0,mid=0;const a=1-Math.exp(-2*Math.PI*profile[0]/sr),al=1-Math.exp(-2*Math.PI*profile[1]/sr);for(let i=0;i<len;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const t=i/sr,n=seed/2147483648;lo+=al*(n-lo);mid+=a*(n-mid);const heel=(1-Math.exp(-t*700))*Math.exp(-t*42),u=Math.max(0,t-.058-variant*.003),toe=(1-Math.exp(-u*420))*Math.exp(-u*46)*(t>.058+variant*.003?1:0);out[i]=(lo*2.7+mid*.60+(n-mid)*.06)*(heel*.85+toe*.40)*profile[2];}stepBuffers.set(key,b);return b;}

root.Room2Steps={stepBuffer};
})(globalThis);
