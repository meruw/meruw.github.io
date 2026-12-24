const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,enc=v=>v<=.0031308?12.92*v:1.055*Math.max(v,0)**(1/2.4)-.055;
const lab=(r,g,b)=>{r=lin(r);g=lin(g);b=lin(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const rgb=(L,a,b)=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(enc)};
const hex=c=>'#'+c.map(v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0')).join('');
function show(L,C,h){for(;C>0;C-=.004){const c=rgb(L,C*Math.cos(h),C*Math.sin(h));if(Math.min(...c)>=-.002&&Math.max(...c)<=1.002)return hex(c)}return hex(rgb(L,0,0))}
function pick(d){const px=[];for(let i=0;i<d.length;i+=4){const[L,a,b]=lab(d[i]/255,d[i+1]/255,d[i+2]/255);px.push({L,a,b,C:Math.hypot(a,b),h:Math.atan2(b,a)})}
 const lit=px.filter(p=>p.L>.3),N=36,bins=Array.from({length:N},()=>[]);lit.forEach(p=>{if(p.C>.03)bins[Math.floor((p.h/6.28319+1)%1*N)%N].push(p)});const weigh=p=>p.C**1.3*Math.max(0,p.L-.24)**1.4;
 const w=bins.map(b=>b.reduce((s,p)=>s+weigh(p),0)),soft=w.map((v,i)=>v+.6*(w[(i+1)%N]+w[(i+N-1)%N])),left=soft.slice(),chosen=[],top=Math.max(...soft);
 for(let k=0;k<4;k++){const i=left.indexOf(Math.max(...left));if(left[i]<top*.035)break;const own=[...bins[i],...bins[(i+1)%N],...bins[(i+N-1)%N]].sort((a,b)=>weigh(b)-weigh(a)),best=own.slice(0,Math.max(6,own.length*.18|0));const m=['L','a','b'].map(c=>best.reduce((s,p)=>s+p[c],0)/best.length);chosen.push({L:m[0],C:Math.hypot(m[1],m[2]),h:Math.atan2(m[2],m[1]),w:left[i]/top});for(let j=-3;j<4;j++)left[(i+j+N)%N]*=Math.abs(j)<3?0:.35}
 // too few hues: the same ones, paler and deeper; and always the brightest light of the picture
 const bright=lit.sort((a,b)=>b.L-a.L).slice(0,Math.max(8,px.length*.004|0)),bm=['L','a','b'].map(c=>bright.reduce((s,p)=>s+p[c],0)/bright.length),pale={L:Math.min(.93,bm[0]),C:Math.hypot(bm[1],bm[2]),h:Math.atan2(bm[2],bm[1]),pale:1};
 const main=chosen[0]||pale;while(chosen.length<3)chosen.push(chosen.length===1?{L:main.L*.72,C:main.C*1.05,h:main.h-.12,made:1}:{L:Math.min(.86,main.L*1.2),C:main.C*.62,h:main.h+.14,made:1});if(chosen.length<4)chosen.push(pale);
 const dark=px.map(p=>p).sort((a,b)=>a.L-b.L),band=dark.slice(dark.length*.25|0,dark.length*.6|0),dm=['L','a','b'].map(c=>band.reduce((s,p)=>s+p[c],0)/band.length);
 return{inks:chosen.map(c=>show(Math.max(c.L,.62),c.C,c.h)),raw:chosen.map(c=>show(c.L,c.C,c.h)+(c.made?'m':c.pale?'p':'')+' '+(c.w||0).toFixed(2)),dark:hex(rgb(Math.min(dm[0],.24),dm[1],dm[2]))}}

window.pickInk=pick;