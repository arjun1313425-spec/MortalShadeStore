(() => {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || document.querySelector(".ms-particle-canvas")) return;
  const canvas = document.createElement("canvas");
  canvas.className = "ms-particle-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) { canvas.remove(); return; }
  let width=0,height=0,particles=[],raf=0,last=0;
  const mobile=()=>window.innerWidth<700;
  const resize=()=>{
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    width=window.innerWidth;height=window.innerHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    canvas.style.width=width+"px";canvas.style.height=height+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(mobile()?28:65,Math.floor(width*height/(mobile()?19000:15500)));
    particles=Array.from({length:count},()=>({x:Math.random()*width,y:Math.random()*height,r:.7+Math.random()*1.7,vx:(Math.random()-.5)*.22,vy:-.12-Math.random()*.25,a:.18+Math.random()*.42,phase:Math.random()*Math.PI*2}));
  };
  const draw=(time)=>{
    if(document.hidden){raf=0;return;}
    if(time-last<32){raf=requestAnimationFrame(draw);return;}last=time;
    ctx.clearRect(0,0,width,height);
    for(const p of particles){
      p.x+=p.vx+Math.sin(time*.00035+p.phase)*.08;p.y+=p.vy;
      if(p.y<-5){p.y=height+5;p.x=Math.random()*width;}
      if(p.x<-5)p.x=width+5;if(p.x>width+5)p.x=-5;
      const glow=.65+.35*Math.sin(time*.001+p.phase);
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fillStyle="rgba(190,145,255,"+(p.a*glow)+")";ctx.fill();
    }
    raf=requestAnimationFrame(draw);
  };
  const start=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(draw);};
  const stop=()=>{if(raf){cancelAnimationFrame(raf);raf=0;}};
  resize();start();
  window.addEventListener("resize",resize,{passive:true});
  document.addEventListener("visibilitychange",()=>document.hidden?stop():start());
})();