window.mv=(x,y)=>dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse'}));
window.live=async(n,x,y)=>{for(let i=0;i<40&&!window.MERUW.lights;i++)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,900));for(let i=0;i<n;i++){mv((x||innerWidth*.45)+i%2,y||innerHeight*.5);__tick(1)}return 1};
