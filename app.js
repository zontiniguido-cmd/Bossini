const START = new Date("2026-12-24T00:00:00+01:00");
const TOTAL_DAYS = 30;
const ACCESS_CODE = "CAMBIA-QUESTO-CODICE"; // Demo only. Do not use as secure production authentication.
const $ = (id) => document.getElementById(id);
const gate = $("gate"), experience = $("experience");
const storeKey = "bossinis-emergency-kit-content-v1";
let content = loadContent();

function loadContent(){ try{return JSON.parse(localStorage.getItem(storeKey)||"{}")}catch{return {}} }
function saveContent(){ localStorage.setItem(storeKey, JSON.stringify(content)); }
function unlockedDays(now=new Date()){
  const elapsed = Math.floor((now.getTime()-START.getTime())/86400000)+1;
  return Math.max(0,Math.min(TOTAL_DAYS,elapsed));
}
function unlockDate(day){ return new Date(START.getTime()+(day-1)*86400000); }
function fmt(n){return String(n).padStart(2,"0")}
function dayData(day){return content[String(day)]||{}}

$("access-form").addEventListener("submit",e=>{
  e.preventDefault();
  const code=$("access-code").value.trim();
  if(code===ACCESS_CODE){
    sessionStorage.setItem("bek-access","1"); showExperience();
  } else {$("access-error").textContent="Codice non valido. Riprova."; $("access-code").select();}
});
function showExperience(){
  gate.classList.add("hidden"); experience.classList.remove("hidden");
  renderJourney(); renderDay(); updateCountdown();
  if(!window.bekTimer) window.bekTimer=setInterval(()=>{updateCountdown();renderDay();},1000);
}
if(sessionStorage.getItem("bek-access")==="1") showExperience();

function updateCountdown(){
  const now=new Date(), unlocked=unlockedDays(now);
  const next=unlocked>=TOTAL_DAYS?null:unlockDate(unlocked+1);
  const target=unlocked===0?START:next;
  if(!target){$("countdown-label").textContent="ALL CHAPTERS UNLOCKED";["cd-days","cd-hours","cd-minutes","cd-seconds"].forEach(id=>$(id).textContent="00");}
  else{
    $("countdown-label").textContent=unlocked===0?"THE JOURNEY BEGINS IN":"NEXT CHAPTER IN";
    let ms=Math.max(0,target-now);
    const d=Math.floor(ms/86400000);ms%=86400000;const h=Math.floor(ms/3600000);ms%=3600000;const m=Math.floor(ms/60000);const s=Math.floor(ms%60000/1000);
    $("cd-days").textContent=fmt(d);$("cd-hours").textContent=fmt(h);$("cd-minutes").textContent=fmt(m);$("cd-seconds").textContent=fmt(s);
  }
  $("unlocked-count").textContent=`${unlocked} / ${TOTAL_DAYS} UNLOCKED`;
  $("journey-progress").style.width=`${unlocked/TOTAL_DAYS*100}%`;
}
function renderJourney(){
  const grid=$("journey-grid");grid.innerHTML="";
  const unlocked=unlockedDays();
  for(let day=1;day<=TOTAL_DAYS;day++){
    const btn=document.createElement("button");btn.className="journey-day "+(day<=unlocked?"done":"locked")+(day===unlocked?" active":"");
    btn.type="button";btn.disabled=day>unlocked;
    btn.innerHTML=`<span>${day<=unlocked?"AVAILABLE":"LOCKED"}</span><strong>${fmt(day)}</strong>`;
    btn.addEventListener("click",()=>renderDay(day));grid.appendChild(btn);
  }
}
function renderDay(day=unlockedDays()){
  if(day<1){$("today-number").textContent="DAY 01";$("quote-text").textContent="The first chapter is almost ready.";return;}
  day=Math.min(day,TOTAL_DAYS);const d=dayData(day);
  $("today-number").textContent=`DAY ${fmt(day)}`;
  $("quote-text").textContent=d.quote||"Your quote will appear here.";
  $("quote-author").textContent=d.author?`— ${d.author}`:"— THE KIT";
  $("audio-title").textContent=d.audioTitle||"A sound for today.";
  $("audio-note").textContent=d.audioNote||"Daily soundtrack";
  const audio=$("audio-player");audio.pause();audio.src=d.audioUrl||"";audio.style.display=d.audioUrl?"block":"none";
  $("video-title").textContent=d.videoTitle||"A moment worth replaying.";
  $("video-note").textContent=d.videoNote||"Daily video";
  const video=$("video-player");video.pause();video.src=d.videoUrl||"";video.style.display=d.videoUrl?"block":"none";
}
$("admin-open").addEventListener("click",()=>{
  $("edit-day").innerHTML=Array.from({length:TOTAL_DAYS},(_,i)=>`<option value="${i+1}">Day ${fmt(i+1)}</option>`).join("");
  loadEditor();$("admin-dialog").showModal();
});
$("edit-day").addEventListener("change",loadEditor);
function loadEditor(){
  const d=dayData(Number($("edit-day").value||1));
  $("edit-quote").value=d.quote||"";$("edit-author").value=d.author||"";
  $("edit-audio-title").value=d.audioTitle||"";$("edit-audio-note").value=d.audioNote||"";
  $("edit-video-title").value=d.videoTitle||"";$("edit-video-note").value=d.videoNote||"";
  $("edit-audio-file").value="";$("edit-video-file").value="";
}
function fileAsDataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});}
$("content-form").addEventListener("submit",async e=>{
  e.preventDefault();const day=Number($("edit-day").value);const d=dayData(day);
  d.quote=$("edit-quote").value.trim();d.author=$("edit-author").value.trim();
  d.audioTitle=$("edit-audio-title").value.trim();d.audioNote=$("edit-audio-note").value.trim();
  d.videoTitle=$("edit-video-title").value.trim();d.videoNote=$("edit-video-note").value.trim();
  const af=$("edit-audio-file").files[0],vf=$("edit-video-file").files[0];
  if(af)d.audioUrl=await fileAsDataURL(af);if(vf)d.videoUrl=await fileAsDataURL(vf);
  content[String(day)]=d;
  try{saveContent();renderDay(day);$("admin-dialog").close();alert("Contenuti salvati in questo browser.");}
  catch(err){alert("File troppo grandi per il salvataggio locale. Configura lo storage indicato nel README.");}
});
$("export-data").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(content,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="bossinis-content-backup.json";a.click();URL.revokeObjectURL(a.href);
});
