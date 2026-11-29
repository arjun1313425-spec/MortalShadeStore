(() => {
 const root=document.getElementById("rank-rows");let server="lifesteal",catalogue=window.MORTALSHADE_PRODUCTS||[];
 const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(){
  const products=catalogue.filter(p=>p.server===server&&p.category==="Rank");
  if(!products.length){root.innerHTML='<div class="event-empty">No ranks are listed for this game mode yet. Check the store for updates.</div>';return;}
  root.innerHTML=products.map((p,i)=>'<article class="rank-card '+(p.ultimate||p.topTier?'rank-card-top':p.popular?'rank-card-popular':'')+'"><div class="rank-card-topline"><span class="rank-number">0'+(i+1)+'</span>'+(p.ultimate||p.topTier?'<span class="rank-ribbon">TOP TIER</span>':p.popular?'<span class="rank-ribbon">POPULAR</span>':'')+'</div><div class="rank-card-emblem">✦</div><h3>'+esc(p.name)+'</h3><p class="rank-card-description">'+esc(p.description)+'</p><div class="rank-card-price"><strong>₹'+Number(p.price).toLocaleString("en-IN")+'</strong><span>'+Number(p.coins).toLocaleString("en-IN")+' COINS</span></div><div class="rank-card-duration">'+(p.duration?esc(p.duration):"See store listing")+'</div><a class="rank-card-link" href="./store.html">VIEW IN STORE <span>↗</span></a></article>').join("");
 }
 document.querySelectorAll("[data-server]").forEach(b=>b.addEventListener("click",()=>{server=b.dataset.server;document.querySelectorAll("[data-server]").forEach(x=>x.classList.toggle("active",x===b));render();}));
 render();fetch("/api/site-config",{cache:"no-store"}).then(x=>x.json()).then(data=>{if(Array.isArray(data.products))catalogue=data.products;render();}).catch(()=>{});
})();