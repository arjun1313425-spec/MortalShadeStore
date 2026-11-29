(() => {
 const feed=document.getElementById("suggestion-feed"),form=document.getElementById("suggestion-form"),status=document.getElementById("suggestion-status"),refresh=document.getElementById("refresh-suggestions");
 const emoji=["👍","❤️","🔥"];
 const date=value=>new Date(Number(value)*1000).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});
 function makeCard(item){
  const card=document.createElement("article");card.className="suggestion-card";
  const top=document.createElement("div");top.className="suggestion-card-top";
  const tag=document.createElement("span");tag.className="community-tag";tag.textContent=item.category;
  const when=document.createElement("time");when.textContent=date(item.created_at);
  top.append(tag,when);
  const title=document.createElement("h3");title.textContent=item.title;
  const details=document.createElement("p");details.className="suggestion-details";details.textContent=item.details;
  const author=document.createElement("p");author.className="suggestion-author";author.textContent="Suggested by "+item.player_name;
  const reactions=document.createElement("div");reactions.className="suggestion-reactions";reactions.setAttribute("aria-label","React to this suggestion");
  for(const icon of emoji){
   const button=document.createElement("button");button.type="button";button.className="suggestion-reaction"+(item.myReactions.includes(icon)?" is-selected":"");
   button.setAttribute("aria-pressed",String(item.myReactions.includes(icon)));button.setAttribute("aria-label","React "+icon);
   const symbol=document.createElement("span");symbol.textContent=icon;
   const count=document.createElement("strong");count.textContent=String(item.reactions[icon]||0);
   button.append(symbol,count);button.addEventListener("click",()=>react(item.id,icon,button,reactions));reactions.append(button);
  }
  card.append(top,title,details,author,reactions);return card;
 }
 async function load(){
  feed.innerHTML='<div class="event-empty">Loading community suggestions…</div>';refresh.disabled=true;
  try{
   const response=await fetch("/api/suggestions",{credentials:"same-origin",cache:"no-store"}),data=await response.json();
   if(!response.ok)throw new Error(data.error||"Could not load suggestions");
   feed.replaceChildren();
   if(!data.suggestions?.length){const empty=document.createElement("div");empty.className="event-empty";empty.innerHTML='<span class="community-tag">BE THE FIRST</span><h3>No public suggestions yet</h3><p>Submit an idea below. It will appear here after staff approval.</p>';feed.append(empty);return;}
   const grid=document.createElement("div");grid.className="suggestion-grid";data.suggestions.forEach(item=>grid.append(makeCard(item)));feed.append(grid);
  }catch(error){const empty=document.createElement("div");empty.className="event-empty";empty.textContent=error.message||"Could not load suggestions.";feed.replaceChildren(empty);}
  finally{refresh.disabled=false;}
 }
 async function react(id,icon,button,container){
  if(button.disabled)return;button.disabled=true;
  try{
   const response=await fetch("/api/suggestions/react",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({id,emoji:icon})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Reaction failed");
   const card=container.closest(".suggestion-card");
   for(const b of container.querySelectorAll(".suggestion-reaction")){
    const e=b.querySelector("span").textContent,active=data.myReactions.includes(e);
    b.classList.toggle("is-selected",active);b.setAttribute("aria-pressed",String(active));b.querySelector("strong").textContent=String(data.reactions[e]||0);
   }
  }catch(error){status.textContent=error.message||"Could not save reaction.";}
  finally{button.disabled=false;}
 }
 form.addEventListener("submit",async event=>{
  event.preventDefault();const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent="Sending your suggestion for review…";
  const payload=Object.fromEntries(new FormData(form));
  try{const response=await fetch("/api/suggestions",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not submit");form.reset();status.textContent="Thanks! Your suggestion is waiting for staff approval."; }
  catch(error){status.textContent=error.message||"Submission failed. Please try again.";}
  finally{button.disabled=false;}
 });
 refresh.addEventListener("click",load);load();
})();