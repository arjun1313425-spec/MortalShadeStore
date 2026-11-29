(() => {
  const gate = document.getElementById("admin-gate");
  const workspace = document.getElementById("admin-workspace");
  const status = document.getElementById("admin-status");
  const login = document.getElementById("admin-login");
  const userLabel = document.getElementById("admin-user");
  const editor = document.getElementById("products-json");
  const saveState = document.getElementById("save-state");
  const saveButton = document.getElementById("save-products");
  const reloadButton = document.getElementById("reload-products");
  const siteFields = document.getElementById("site-fields");
  const siteSaveState = document.getElementById("site-save-state");
  const siteSaveButton = document.getElementById("save-site");
  const siteReloadButton = document.getElementById("reload-site");
  const sectionsRoot = document.getElementById("custom-sections");
  const productUploadInput = document.getElementById("product-art-upload");
  const productUploadButton = document.getElementById("product-art-upload-button");
  const productUploadStatus = document.getElementById("product-art-status");
  const productUploadPath = document.getElementById("product-art-path");
  let currentSite = {};
  let currentProducts = [];

  const groups = [
    {title:"Brand and images",fields:[["brandLogo","Website logo image","image"],["heroLogo","Large homepage hero image","image"]]},
    {title:"Homepage hero",fields:[["homeHeroTitle","Main heading — first line"],["homeHeroAccent","Main heading — highlighted line"],["homeHeroCopy","Intro paragraph","long"],["homeHeroButton","Main button text"],["homeHeroButtonLink","Main button link"],["serverIp","Minecraft server address"],["bedrockPort","Bedrock port"],["heroNote","Small note below server address"]]},
    {title:"Game modes",fields:[
      ["gameHeading","Game section heading"],["gameAccent","Highlighted heading word"],["gameIntro","Game section intro","long"],
      ["gameSurvivalTitle","Survival title"],["gameSurvivalCopy","Survival description","long"],["gameSurvivalTag","Survival small tagline"],["gameSurvivalImage","Survival image","image"],
      ["gameLifestealTitle","LifeSteal title"],["gameLifestealCopy","LifeSteal description","long"],["gameLifestealTag","LifeSteal small tagline"],["gameLifestealImage","LifeSteal image","image"],
      ["gameBedwarsTitle","BedWars title"],["gameBedwarsCopy","BedWars description","long"],["gameBedwarsTag","BedWars small tagline"],["gameBedwarsImage","BedWars image","image"],
      ["gamePvpTitle","PvP title"],["gamePvpCopy","PvP description","long"],["gamePvpTag","PvP small tagline"],["gamePvpImage","PvP image","image"],
      ["gameMinigamesTitle","Mini-games title"],["gameMinigamesCopy","Mini-games description","long"],["gameMinigamesTag","Mini-games small tagline"],["gameMinigamesImage","Mini-games image","image"]
    ]},
    {title:"Homepage lower sections",fields:[
      ["recentTitle","Recent buyers heading"],["recentAccent","Recent buyers highlighted word"],["recentIntro","Recent buyers intro","long"],["faqTitle","Quick questions heading"],["faqAccent","Quick questions highlighted word"],["faqIntro","Quick questions intro","long"],
      ["faq1Question","FAQ 1 question"],["faq1Answer","FAQ 1 answer","long"],["faq2Question","FAQ 2 question"],["faq2Answer","FAQ 2 answer","long"],["faq3Question","FAQ 3 question"],["faq3Answer","FAQ 3 answer","long"],["faq4Question","FAQ 4 question"],["faq4Answer","FAQ 4 answer","long"]
    ]},
    {title:"Events and countdown",fields:[["eventTitle","Upcoming event title"],["eventDescription","Event description","long"],["eventDate","Event date and time (ISO, e.g. 2026-12-20T18:00:00+05:45)"],["eventLabel","Event badge label"]]},
    {title:"Store and community",fields:[["storeTitle","Store page heading"],["storeAccent","Store highlighted word"],["discordInvite","Discord invite URL"],["footerNote","Footer copyright text"]]}
  ];

  const defaults = {
    brandLogo:"",heroLogo:"",homeHeroTitle:"ENTER THE",homeHeroAccent:"MORTALSHADE.",homeHeroCopy:"A network built for bold plays, close allies and unforgettable battles. Find your mode, make your mark, and play your way.",homeHeroButton:"EXPLORE THE STORE",homeHeroButtonLink:"./store.html",serverIp:"play.mortalshade.fun",bedrockPort:"19135",heroNote:"JAVA + BEDROCK SUPPORTED · FOUR WAYS TO PLAY",
    gameHeading:"FIND YOUR",gameAccent:"GAME.",gameIntro:"Jump into a game mode, team up with friends, and make your mark on MortalShade.",
    gameSurvivalTitle:"SURVIVAL",gameSurvivalCopy:"Gather resources, build your base, explore the world, and create your own story.",gameSurvivalTag:"BUILD · EXPLORE · THRIVE",gameSurvivalImage:"",
    gameLifestealTitle:"LIFESTEAL",gameLifestealCopy:"Fight for hearts, take risks, form alliances, and rise to the top.",gameLifestealTag:"FIGHT · STEAL · SURVIVE",gameLifestealImage:"",
    gameBedwarsTitle:"BEDWARS",gameBedwarsCopy:"Protect your bed, collect resources, and outplay rival teams.",gameBedwarsTag:"TEAM UP · DEFEND · WIN",gameBedwarsImage:"",
    gamePvpTitle:"PVP",gamePvpCopy:"Sharpen your skills, challenge other players, and prove your combat mastery.",gamePvpTag:"DUEL · TRAIN · DOMINATE",gamePvpImage:"",
    gameMinigamesTitle:"MINI-GAMES",gameMinigamesCopy:"Take a break with quick challenges, fun modes, and friendly competition.",gameMinigamesTag:"PLAY · LAUGH · REPEAT",gameMinigamesImage:"",
    recentTitle:"RECENT",recentAccent:"BUYERS.",recentIntro:"Latest verified purchases from the MortalShade Store.",faqTitle:"QUICK",faqAccent:"QUESTIONS.",faqIntro:"Helpful answers before you purchase from MortalShade.",
    faq1Question:"How do I purchase a rank or key?",faq1Answer:"Choose your item in the store and add it to your cart. Checkout is currently a preview only, so no payment is collected automatically yet.",faq2Question:"Can I pay using PayPal?",faq2Answer:"PayPal manual payments can be arranged with our staff. The PayPal payment email is Prashantch037@gmail.com. Please contact staff on Discord at https://discord.gg/FRk5gZ32hZ to confirm your order and total before sending any money. Do not pay through the website checkout yet.",faq3Question:"What should I include with my payment?",faq3Answer:"Share your Minecraft username, the item you want, and the server it belongs to with staff so they can confirm the order.",faq4Question:"What if I need help with a purchase?",faq4Answer:"Open a support request in our Discord community at https://discord.gg/FRk5gZ32hZ and include your order details. Never share your account password.",
    storeTitle:"CHOOSE YOUR",storeAccent:"UPGRADE.",discordInvite:"https://discord.gg/FRk5gZ32hZ",footerNote:"MortalShade Network. All rights reserved.",eventTitle:"",eventDescription:"",eventDate:"",eventLabel:"UPCOMING EVENT",customSections:[]
  };

  function showGate(message, needsLogin = false) { status.textContent = message; if (login) login.hidden = !needsLogin; }
  function setProductEditor(products) { currentProducts = products; editor.value = JSON.stringify(products, null, 2); saveState.textContent = "Loaded"; }
  function markSiteDirty(){ siteSaveState.textContent = "Unsaved changes"; }

  async function uploadImage(file, statusElement) {
    if (!file) return null;
    if (!/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type)) { statusElement.textContent = "Use PNG, JPG, GIF, WebP or AVIF."; return null; }
    if (file.size > 8 * 1024 * 1024) { statusElement.textContent = "Image must be 8 MB or smaller."; return null; }
    statusElement.textContent = "Uploading image…";
    const form = new FormData(); form.append("file", file);
    try {
      const response = await fetch("/api/admin/upload", {method:"POST",credentials:"same-origin",body:form});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Upload failed");
      statusElement.textContent = "Uploaded successfully";
      return data.path;
    } catch(error) { statusElement.textContent = error.message || "Upload failed"; return null; }
  }

  function fieldControl(key,label,type,value) {
    const wrap=document.createElement("label"); wrap.className="site-field";
    const caption=document.createElement("span"); caption.textContent=label;
    let control;
    if(type==="long"){control=document.createElement("textarea");control.rows=3;}
    else{control=document.createElement("input");control.type="text";}
    control.dataset.siteKey=key;control.value=value??"";
    control.placeholder=type==="image"?"Upload an image or paste a URL": "Enter "+label.toLowerCase();
    wrap.append(caption,control);
    if(type==="image"){
      const preview=document.createElement("img");preview.className="upload-preview";preview.alt=label+" preview";preview.hidden=!control.value; if(control.value)preview.src=control.value;
      const picker=document.createElement("input");picker.type="file";picker.accept="image/png,image/jpeg,image/gif,image/webp,image/avif";picker.className="image-file-input";picker.setAttribute("aria-label","Choose "+label+" file");
      const uploadButton=document.createElement("button");uploadButton.type="button";uploadButton.className="admin-button secondary upload-button";uploadButton.textContent="Upload image file";
      const uploadStatus=document.createElement("small");uploadStatus.className="upload-status";uploadStatus.textContent="PNG, JPG, GIF, WebP or AVIF · max 8 MB";
      uploadButton.addEventListener("click",async()=>{if(!picker.files?.[0]){uploadStatus.textContent="Choose an image file first.";return;}uploadButton.disabled=true;const path=await uploadImage(picker.files[0],uploadStatus);if(path){control.value=path;preview.src=path;preview.hidden=false;control.dispatchEvent(new Event("input",{bubbles:true}));picker.value="";}uploadButton.disabled=false;});
      control.addEventListener("input",()=>{if(control.value){preview.src=control.value;preview.hidden=false;}else preview.hidden=true;});
      wrap.append(picker,uploadButton,uploadStatus,preview);
    }
    return wrap;
  }

  function renderSiteFields(site){
    siteFields.replaceChildren();
    groups.forEach(group=>{const section=document.createElement("section");section.className="site-field-group";const heading=document.createElement("h3");heading.textContent=group.title;section.append(heading);const grid=document.createElement("div");grid.className="site-field-grid";group.fields.forEach(([key,label,type])=>grid.append(fieldControl(key,label,type,site[key]??defaults[key]??"")));section.append(grid);siteFields.append(section);});
  }
  function renderSections(sections){
    sectionsRoot.replaceChildren();
    (sections||[]).forEach((section,index)=>{
      const card=document.createElement("article");card.className="custom-section-card";
      const top=document.createElement("div");top.className="custom-section-top";
      const title=document.createElement("strong");title.textContent="Custom section "+(index+1);
      const remove=document.createElement("button");remove.type="button";remove.className="admin-button danger";remove.textContent="Remove";
      remove.addEventListener("click",()=>{currentSite.customSections.splice(index,1);renderSections(currentSite.customSections);markSiteDirty();});
      top.append(title,remove);
      const fields=document.createElement("div");fields.className="site-field-grid";
      const make=(key,label,type="text")=>fieldControl(key,label,type,section[key]||"");
      fields.append(make("title","Section heading"),make("body","Paragraph text","long"),make("image","Section image","image"),make("buttonLabel","Optional button label"),make("buttonUrl","Optional button link"));
      const enabledLabel=document.createElement("label");enabledLabel.className="section-enabled";const enabled=document.createElement("input");enabled.type="checkbox";enabled.checked=section.enabled!==false;enabled.dataset.sectionEnabled="true";enabledLabel.append(enabled,document.createTextNode("Show this section on homepage"));fields.append(enabledLabel);
      card.append(top,fields);sectionsRoot.append(card);
    });
  }

  function collectSite(){
    const site={...currentSite};
    siteFields.querySelectorAll("[data-site-key]").forEach(control=>{site[control.dataset.siteKey]=control.value.trim();});
    site.customSections=Array.from(sectionsRoot.querySelectorAll(".custom-section-card")).map(card=>{
      const values={};card.querySelectorAll("[data-site-key]").forEach(control=>{values[control.dataset.siteKey]=control.value.trim();});
      values.enabled=card.querySelector("[data-section-enabled]")?.checked!==false;
      return {title:values.title||"",body:values.body||"",image:values.image||"",buttonLabel:values.buttonLabel||"",buttonUrl:values.buttonUrl||"",enabled:values.enabled};
    });
    return site;
  }

  async function loadSuggestions(){
    const root=document.getElementById("admin-suggestions-list");if(!root)return;
    root.textContent="Loading suggestions…";
    try{
      const response=await fetch("/api/admin/suggestions",{credentials:"same-origin",cache:"no-store"});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Could not load suggestions");
      root.replaceChildren();
      if(!data.suggestions?.length){root.textContent="No player suggestions have been submitted yet.";return;}
      data.suggestions.forEach(item=>{
        const card=document.createElement("article");card.className="admin-suggestion-card";
        const title=document.createElement("h3");title.textContent=item.title;
        const meta=document.createElement("p");meta.className="editor-help";meta.textContent=item.player_name+" · "+item.category+" · "+new Date(item.created_at*1000).toLocaleString()+" · "+item.status;
        const details=document.createElement("p");details.textContent=item.details;
        const actions=document.createElement("div");actions.className="editor-toolbar";
        for(const state of ["approved","rejected","pending"]){const b=document.createElement("button");b.type="button";b.className="admin-button "+(state==="rejected"?"danger":"secondary");b.textContent=state[0].toUpperCase()+state.slice(1);b.addEventListener("click",async()=>{b.disabled=true;try{const r=await fetch("/api/admin/suggestions",{method:"PATCH",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({id:item.id,status:state})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Update failed");meta.textContent=item.player_name+" · "+item.category+" · "+new Date(item.created_at*1000).toLocaleString()+" · "+state;}catch(e){meta.textContent=e.message;}finally{b.disabled=false;}});actions.append(b);}
        card.append(title,meta,details,actions);root.append(card);
      });
    }catch(error){root.textContent=error.message||"Could not load suggestions";}
  }

  async function loadAdmin(){
    try{
      const response=await fetch("/api/admin/config",{credentials:"same-origin",cache:"no-store"});const data=await response.json().catch(()=>({}));
      if(response.status===401){showGate("Sign in with your Discord account on the main website, then return here.",true);return;}
      if(response.status===403){showGate("Access denied. This panel is reserved for the configured MortalShade owner Discord ID.");return;}
      if(!response.ok){showGate(data.error||"Admin service is not ready. Check the database setup guide.");return;}
      userLabel.textContent="Discord ID: 1227425503384698967";gate.hidden=true;workspace.hidden=false;
      const products=Array.isArray(data.products)?data.products:(Array.isArray(window.MORTALSHADE_PRODUCTS)?window.MORTALSHADE_PRODUCTS:[]);
      setProductEditor(products);currentSite={...defaults,...(data.site||{})};renderSiteFields(currentSite);renderSections(currentSite.customSections);
      siteSaveState.textContent=data.site?"Saved content loaded":"Using website defaults";
    }catch(_){showGate("Could not connect to the admin service. Check that the latest Cloudflare Pages deployment is active.");}
  }

  async function saveProducts(){
    let products;try{products=JSON.parse(editor.value);}catch(_){saveState.textContent="Invalid JSON — fix the syntax";return;}
    if(!Array.isArray(products)){saveState.textContent="The top-level value must be an array";return;}
    saveButton.disabled=true;saveState.textContent="Saving…";
    try{const response=await fetch("/api/admin/config",{method:"PUT",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({products})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Save failed");setProductEditor(products);saveState.textContent="Saved successfully";}
    catch(error){saveState.textContent=error.message||"Could not save";}finally{saveButton.disabled=false;}
  }
  async function saveSite(){
    const site=collectSite();siteSaveButton.disabled=true;siteSaveState.textContent="Publishing…";
    try{const response=await fetch("/api/admin/config",{method:"PUT",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({site})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Publish failed");currentSite=site;siteSaveState.textContent="Published successfully";}
    catch(error){siteSaveState.textContent=error.message||"Could not publish";}finally{siteSaveButton.disabled=false;}
  }

  async function uploadProductArtwork(){
    const file=productUploadInput?.files?.[0];if(!file){productUploadStatus.textContent="Choose an image file first.";return;}
    productUploadButton.disabled=true;const path=await uploadImage(file,productUploadStatus);
    if(path){productUploadPath.value=path;productUploadPath.hidden=false;productUploadPath.select();productUploadStatus.textContent="Uploaded. Copy this path into the product's art field in the JSON editor.";}
    productUploadButton.disabled=false;
  }

  document.querySelectorAll("[data-panel]").forEach(button=>button.addEventListener("click",()=>{
    document.querySelectorAll("[data-panel]").forEach(tab=>tab.classList.toggle("active",tab===button));
    document.querySelectorAll(".admin-panel").forEach(panel=>{panel.hidden=panel.id!=="panel-"+button.dataset.panel;});if(button.dataset.panel==="suggestions")loadSuggestions();
  }));
  const reloadSuggestions=document.getElementById("reload-suggestions");
  if(reloadSuggestions)reloadSuggestions.addEventListener("click",loadSuggestions);
  if(saveButton)saveButton.addEventListener("click",saveProducts);
  if(reloadButton)reloadButton.addEventListener("click",loadAdmin);
  if(siteSaveButton)siteSaveButton.addEventListener("click",saveSite);
  if(siteReloadButton)siteReloadButton.addEventListener("click",loadAdmin);
  if(editor)editor.addEventListener("input",()=>{saveState.textContent="Unsaved changes";});
  if(siteFields)siteFields.addEventListener("input",markSiteDirty);
  if(sectionsRoot)sectionsRoot.addEventListener("input",markSiteDirty);
  if(productUploadButton)productUploadButton.addEventListener("click",uploadProductArtwork);
  const addSection=document.getElementById("add-section");
  if(addSection)addSection.addEventListener("click",()=>{
    currentSite.customSections=currentSite.customSections||[];
    if(currentSite.customSections.length>=12){siteSaveState.textContent="Maximum 12 custom sections";return;}
    currentSite.customSections.push({title:"New section",body:"Write your announcement or information here.",image:"",buttonLabel:"",buttonUrl:"",enabled:true});
    renderSections(currentSite.customSections);markSiteDirty();
  });
  loadAdmin();
})();
