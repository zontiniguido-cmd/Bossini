// BOSSINI'S EMERGENCY KIT — versione dimostrativa locale
// Cambia le password in questo file prima di usare la demo.
// ATTENZIONE: le password nel frontend NON sono sicure per un sito pubblico.
// Per la pubblicazione definitiva serve autenticazione lato server.
const ACCESS_CODE = "TOMMASO-2026";
const DEFAULT_ADMIN_PASSWORD = "BossiniAdmin2026!";
const START = new Date("2026-12-24T00:00:00+01:00");
const DAYS = 30;
const $ = (id) => document.getElementById(id);
let contents = JSON.parse(localStorage.getItem("bek_contents") || "{}");
let adminPassword = localStorage.getItem("bek_admin_password") || DEFAULT_ADMIN_PASSWORD;
let activeDay = 1;
let mediaDb;

function openModal(id){$(id).classList.remove("hidden")}
function closeModal(id){$(id).classList.add("hidden")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
$("adminOpen").addEventListener("click",()=>{openModal("adminModal");$("adminLogin").classList.remove("hidden");$("adminPanel").classList.add("hidden")});
$("enterButton").addEventListener("click",()=>openModal("accessModal"));
$("accessForm").addEventListener("submit",e=>{e.preventDefault();if($("accessCode").value===ACCESS_CODE){closeModal("accessModal");$("intro").classList.add("hidden");$("kit").classList.remove("hidden");renderDays();updateCountdown();}else{$("accessError").textContent="Codice non corretto. Riprova."}});
$("adminLoginForm").addEventListener("submit",e=>{e.preventDefault();if($("adminPassword").value===adminPassword){$("adminLogin").classList.add("hidden");$("adminPanel").classList.remove("hidden");fillDaySelect();loadEditor()}else{$("adminError").textContent="Password amministratore non corretta."}});
$("adminLogout").addEventListener("click",()=>{ $("adminPanel").classList.add("hidden");$("adminLogin").classList.remove("hidden");$("adminPassword").value="";});
$("changeAdminPassword").addEventListener("click",()=>{const p=$("newAdminPassword").value;if(p.length<8){$("saveStatus").textContent="La password deve contenere almeno 8 caratteri.";return;}adminPassword=p;localStorage.setItem("bek_admin_password",p);$("newAdminPassword").value="";$("saveStatus").textContent="Password aggiornata su questo browser."});
$("contentType").addEventListener("change",toggleFields);
$("daySelect").addEventListener("change",()=>{activeDay=Number($("daySelect").value);loadEditor()});
$("saveDay").addEventListener("click",saveDay);
$("deleteDay").addEventListener("click",deleteDay);

function dayDate(n){return new Date(START.getTime()+(n-1)*86400000)}
function isUnlocked(n){return Date.now()>=dayDate(n).getTime()}
function dateLabel(n){return dayDate(n).toLocaleDateString("it-IT",{day:"2-digit",month:"short"})}
function renderDays(){
 const grid=$("daysGrid");grid.innerHTML="";
 let unlocked=0;
 for(let n=1;n<=DAYS;n++){
  const ok=isUnlocked(n);if(ok)unlocked++;
  const data=contents[n];
  const b=document.createElement("button");b.className="day-card "+(ok?"unlocked":"locked");
  b.innerHTML=`<span class="day-num">${String(n).padStart(2,"0")}</span><small>${dateLabel(n).toUpperCase()} · ${ok?(data?labelType(data.type):"DISPONIBILE"):"BLOCCATA"}</small>`;
  b.disabled=!ok;b.addEventListener("click",()=>showDay(n));grid.appendChild(b);
 }
 $("unlockedCount").textContent=unlocked;
}
function labelType(t){return ({quote:"FRASE",audio:"AUDIO",video:"VIDEO",link:"LINK"})[t]||"CONTENUTO"}
function showDay(n){
 document.querySelectorAll(".day-card").forEach((el,i)=>el.classList.toggle("selected",i===n-1));
 const box=$("dayDetail");box.classList.remove("hidden");
 const d=contents[n];if(!d){box.innerHTML=`<h3>Giorno ${n} · ${dateLabel(n)}</h3><p>Questa tappa è aperta. La sorpresa non è ancora stata inserita.</p>`;box.scrollIntoView({behavior:"smooth",block:"nearest"});return;}
 let body="";
 if(d.type==="quote")body=`<div class="quote">“${escapeHtml(d.text||"")}”</div>${d.author?`<div class="author">${escapeHtml(d.author)}</div>`:""}`;
 else if(d.type==="audio")body=`<p class="media-title">${escapeHtml(d.title||"Audio del giorno")}</p><audio controls src="${d.url}"></audio>`;
 else if(d.type==="link"&&d.embed)body=`<p class="media-title">${escapeHtml(d.title||(d.platform==="soundcloud"?"Brano del giorno":"Video del giorno"))}</p><iframe class="embed embed-${escapeHtml(d.platform||"")}" src="${escapeHtml(d.embed)}" title="${escapeHtml(d.title||"Contenuto del giorno")}" loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="embed-open" href="${escapeHtml(d.link||"#")}" target="_blank" rel="noopener noreferrer">APRI SU ${d.platform==="soundcloud"?"SOUNDCLOUD":"YOUTUBE"} ↗</a>`;
 else body=`<p class="media-title">${escapeHtml(d.title||"Video del giorno")}</p><video controls playsinline src="${d.url}"></video>`;
 box.innerHTML=`<div class="eyebrow">TAPPA ${String(n).padStart(2,"0")}</div><h3>${dateLabel(n)} · ${labelType(d.type)}</h3>${body}`;
 box.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function updateCountdown(){
 const now=Date.now();let next=1;while(next<=DAYS&&isUnlocked(next))next++;
 if(next>DAYS){$("countdown").textContent="PERCORSO COMPLETATO";$("countdownLabel").textContent="Hai raggiunto l'ultima tappa.";return;}
 const diff=Math.max(0,dayDate(next).getTime()-now);const h=Math.floor(diff/3600000),m=Math.floor(diff%3600000/60000),s=Math.floor(diff%60000/1000);
 $("countdown").textContent=`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
 $("countdownLabel").textContent=`La tappa ${next} si aprirà il ${dayDate(next).toLocaleDateString("it-IT",{day:"numeric",month:"long"})} alle 00:00.`;
}
setInterval(updateCountdown,1000);
function fillDaySelect(){const s=$("daySelect");s.innerHTML="";for(let n=1;n<=DAYS;n++){const o=document.createElement("option");o.value=n;o.textContent=`Giorno ${n} — ${dateLabel(n)}`;s.appendChild(o)}s.value=activeDay}
function toggleFields(){const t=$("contentType").value;$("quoteFields").classList.toggle("hidden",t!=="quote");$("mediaFields").classList.toggle("hidden",t!=="audio"&&t!=="video");$("linkFields").classList.toggle("hidden",t!=="link");if(t==="audio"||t==="video"){$("mediaFile").accept=t==="audio"?"audio/*":"video/*";$("mediaLabel").textContent=t==="audio"?"Carica file audio":"Carica file video";}}
function loadEditor(){const d=contents[activeDay];$("contentType").value=d?.type||"quote";$("quoteText").value=d?.text||"";$("quoteAuthor").value=d?.author||"";$("mediaTitle").value=d?.type==="link"?"":(d?.title||"");$("linkUrl").value=d?.type==="link"?(d.link||""):"";$("linkTitle").value=d?.type==="link"?(d.title||""):"";$("mediaFile").value="";toggleFields();$("saveStatus").textContent=d?"Contenuto già presente per questa giornata.":"Nessun contenuto ancora inserito."}
function parseEmbed(raw){
 let u;try{u=new URL(String(raw).trim())}catch(e){return null}
 if(u.protocol!=="https:"&&u.protocol!=="http:")return null;
 const h=u.hostname.toLowerCase().replace(/^(www|m)\./,"");
 const okId=(x)=>/^[\w-]{11}$/.test(x||"");
 if(h==="youtu.be"){const id=u.pathname.split("/")[1];if(okId(id))return{platform:"youtube",embed:`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`}}
 if(h==="youtube.com"||h==="music.youtube.com"){
  let id=u.pathname==="/watch"?u.searchParams.get("v"):null;
  if(!id){const m=u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/);id=m&&m[1]}
  if(okId(id))return{platform:"youtube",embed:`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`}
 }
 if((h==="soundcloud.com"||h==="on.soundcloud.com")&&u.pathname.length>1){
  return{platform:"soundcloud",embed:`https://w.soundcloud.com/player/?url=${encodeURIComponent(u.origin+u.pathname)}&color=%23c5c8ce&auto_play=false&hide_related=true&show_comments=false&show_reposts=false&visual=false`}
 }
 return null;
}
function saveContents(){localStorage.setItem("bek_contents",JSON.stringify(contents))}
async function saveDay(){
 const type=$("contentType").value;let d={type};
 if(type==="quote"){d.text=$("quoteText").value.trim();d.author=$("quoteAuthor").value.trim();if(!d.text){$("saveStatus").textContent="Inserisci il testo della frase.";return;}}
 else if(type==="link"){const link=$("linkUrl").value.trim();const p=parseEmbed(link);if(!p){$("saveStatus").textContent="Link non valido: incolla un link di YouTube o di SoundCloud.";return;}d.link=link;d.platform=p.platform;d.embed=p.embed;d.title=$("linkTitle").value.trim()||(p.platform==="soundcloud"?"Brano del giorno":"Video del giorno");}
 else {const file=$("mediaFile").files[0];if(file){if(file.size>80*1024*1024){$("saveStatus").textContent="Il file supera il limite demo di 80 MB.";return;}d.url=await storeMedia(file);d.title=$("mediaTitle").value.trim()||file.name;d.fileName=file.name;}else if(contents[activeDay]?.type===type&&contents[activeDay].url){d=contents[activeDay];d.title=$("mediaTitle").value.trim()||d.title;}else{$("saveStatus").textContent="Seleziona un file audio o video.";return;}}
 if(contents[activeDay]?.url&&contents[activeDay].url!==d.url&&String(contents[activeDay].url).startsWith("media_"))await deleteMedia(contents[activeDay].url);
 contents[activeDay]=d;saveContents();$("saveStatus").textContent="Tappa salvata. È stato scelto un solo contenuto per questa giornata.";renderDays();
}
async function deleteDay(){const d=contents[activeDay];if(d?.url&&String(d.url).startsWith("media_"))await deleteMedia(d.url);delete contents[activeDay];saveContents();loadEditor();renderDays();$("saveStatus").textContent="Contenuto rimosso."}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

// Archivio file IndexedDB: evita di salvare file audio/video direttamente nel localStorage.
function openMediaDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open("bek_media",1);req.onupgradeneeded=()=>req.result.createObjectStore("files");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function storeMedia(file){mediaDb=mediaDb||await openMediaDb();const id="media_"+Date.now()+"_"+Math.random().toString(36).slice(2);await new Promise((res,rej)=>{const tx=mediaDb.transaction("files","readwrite");tx.objectStore("files").put(file,id);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});return id}
async function getMedia(id){mediaDb=mediaDb||await openMediaDb();return new Promise((res,rej)=>{const r=mediaDb.transaction("files").objectStore("files").get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function deleteMedia(id){mediaDb=mediaDb||await openMediaDb();return new Promise(res=>{const tx=mediaDb.transaction("files","readwrite");tx.objectStore("files").delete(id);tx.oncomplete=res;tx.onerror=res})}
// Rebuild local media URLs when showing a stored audio/video entry.
const originalShowDay=showDay;
showDay=async function(n){
 const d=contents[n];if(d?.url&&d.url.startsWith("media_")){const file=await getMedia(d.url);if(file)d.url=URL.createObjectURL(file);}
 originalShowDay(n);
};
toggleFields();


// Diagnostica caricamento 3D
const bossiniModel = document.getElementById('heroModel');
const modelStatus = document.getElementById('modelStatus');
if (bossiniModel && modelStatus) {
  bossiniModel.addEventListener('progress', (event) => {
    const pct = Math.round((event.detail.totalProgress || 0) * 100);
    modelStatus.textContent = pct < 100 ? `Caricamento modello 3D: ${pct}%` : 'Elaborazione del modello 3D…';
    modelStatus.classList.remove('error');
  });
  bossiniModel.addEventListener('load', () => {
    modelStatus.textContent = 'Modello 3D caricato. Trascina per ruotarlo.';
    modelStatus.classList.remove('error');
  });
  bossiniModel.addEventListener('error', (event) => {
    modelStatus.textContent = `Impossibile caricare il modello 3D (${event.detail?.type || 'errore'}). Controlla che bossini.glb sia presente nel repository e caricato integralmente.`;
    modelStatus.classList.add('error');
    console.error('Errore modello 3D:', event.detail);
  });
  setTimeout(() => {
    if (!customElements.get('model-viewer')) {
      modelStatus.textContent = 'Visualizzatore 3D non caricato: controlla la connessione o prova con Chrome/Safari aggiornato.';
      modelStatus.classList.add('error');
    }
  }, 8000);
}
