// TOMMASO BOSSINI — video messaggio protetto da password
//
// Percorso: password -> busto "Chi è lui?" (risposta: goat) -> video.
// Il video NON è nel codice e la password NON è scritta da nessuna parte:
// "video.enc" è cifrato (AES-256-GCM) e si apre solo con la password giusta
// più la risposta al busto. Per crearlo usa "cifra-video.html" (vedi LEGGIMI.txt).

const VIDEO_FILE = "./video.enc";
const BUST_FILE = "./busto.glb";
const VIDEO_MIME = "video/mp4";         // "video/quicktime" solo se il file originale è un .mov
const PBKDF2_ITERATIONS = 600000;       // deve coincidere con cifra-video.html
const MAGIC = [0x42, 0x45, 0x4b, 0x32]; // "BEK2"
const HEADER = 4 + 16 + 32 + 12;        // magic + salt + controllo password + iv

const $ = (id) => document.getElementById(id);
const textEnc = new TextEncoder();
const normPw = (s) => s.normalize("NFC").trim();
// "GOAT", "goat", "Goat", "G.O.A.T." ... diventano tutte "goat"
const normAnswer = (s) => s.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");

function openModal(id) { $(id).classList.remove("hidden"); }
function closeModal(id) { $(id).classList.add("hidden"); }
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(b.dataset.close)));

// ---------- Scaricamento del file cifrato ----------
let downloadPromise = null;

function showProgress(got, total) {
  const mb = (got / 1048576).toFixed(1);
  $("accessStatus").textContent = total
    ? `Preparazione del video: ${Math.min(100, Math.round((got / total) * 100))}%`
    : `Preparazione del video: ${mb} MB`;
}

async function downloadEncrypted() {
  const res = await fetch(VIDEO_FILE);
  if (!res.ok) throw new Error(res.status === 404 ? "missing" : "network");
  const total = Number(res.headers.get("Content-Length")) || 0;
  if (!res.body || !res.body.getReader) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    showProgress(got, total);
  }
  const out = new Uint8Array(got);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out;
}

function startDownload() {
  if (!downloadPromise) {
    downloadPromise = downloadEncrypted().catch((err) => { downloadPromise = null; throw err; });
  }
  return downloadPromise;
}

// ---------- Cifratura ----------
async function deriveMaster(password, salt) {
  const base = await crypto.subtle.importKey("raw", textEnc.encode(normPw(password)), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, base, 256);
}
async function hmac(master, label) {
  const key = await crypto.subtle.importKey("raw", master, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, textEnc.encode(label)));
}
function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// Passo 1: controlla la password. Restituisce la chiave "master" da usare al passo 2.
async function checkPassword(data, password) {
  if (data.length < HEADER + 16 || MAGIC.some((v, i) => data[i] !== v)) throw new Error("format");
  const salt = data.slice(4, 20);
  const master = await deriveMaster(password, salt);
  const check = await hmac(master, "BEK2-check");
  if (!sameBytes(check, data.slice(20, 52))) throw new Error("password");
  return master;
}

// Passo 2: con la risposta al busto decifra il video.
async function decryptVideo(data, master, answer) {
  const keyBytes = await hmac(master, "BEK2-data|" + normAnswer(answer));
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]);
  const iv = data.slice(52, 64);
  try {
    return await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data.subarray(HEADER));
  } catch (e) {
    throw new Error("answer");
  }
}

// ---------- Interfaccia ----------
let session = null; // { data, master } dopo la password corretta
const bustModel = $("bustModel");

$("enterButton").addEventListener("click", () => {
  $("accessError").textContent = "";
  openModal("accessModal");
  $("accessCode").focus();
  if (bustModel && !bustModel.getAttribute("src")) bustModel.setAttribute("src", BUST_FILE);
  startDownload().then(() => { $("accessStatus").textContent = ""; }).catch(() => {});
});

$("accessForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("accessError");
  const status = $("accessStatus");
  const btn = $("accessSubmit");
  err.textContent = "";
  if (!window.crypto || !crypto.subtle) {
    err.textContent = "Questo browser non può aprire il messaggio. Usi l'indirizzo https del sito con un browser aggiornato.";
    return;
  }
  btn.disabled = true;
  try {
    const data = await startDownload();
    status.textContent = "Controllo della password…";
    const master = await checkPassword(data, $("accessCode").value);
    session = { data, master };
    $("accessCode").value = "";
    status.textContent = "";
    closeModal("accessModal");
    $("intro").classList.add("hidden");
    $("bust").classList.remove("hidden");
    window.scrollTo({ top: 0 });
    setTimeout(() => $("bustAnswer").focus({ preventScroll: true }), 300);
  } catch (error) {
    status.textContent = "";
    const m = error && error.message;
    if (m === "password") err.textContent = "Password non corretta. Riprovi.";
    else if (m === "missing") err.textContent = "Il video non è ancora disponibile. Riprovi più tardi.";
    else if (m === "format") err.textContent = "Il file del video non è valido.";
    else err.textContent = "Impossibile scaricare il video. Controlli la connessione e riprovi.";
  } finally {
    btn.disabled = false;
  }
});

$("bustForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!session) return;
  const err = $("bustError");
  const btn = $("bustSubmit");
  err.textContent = "";
  if (normAnswer($("bustAnswer").value).length !== 4) {
    err.textContent = "Sono 4 lettere. Riprovi!";
    return;
  }
  btn.disabled = true;
  try {
    const plain = await decryptVideo(session.data, session.master, $("bustAnswer").value);
    const url = URL.createObjectURL(new Blob([plain], { type: VIDEO_MIME }));
    $("messageVideo").src = url;
    session = null;
    downloadPromise = null;
    $("bust").classList.add("hidden");
    $("message").classList.remove("hidden");
    window.scrollTo({ top: 0 });
  } catch (error) {
    err.textContent = "Non è lui. Riprovi!";
  } finally {
    btn.disabled = false;
  }
});

// ---------- Diagnostica caricamento 3D ----------
const bossiniModel = document.getElementById("heroModel");
const modelStatus = document.getElementById("modelStatus");
if (bossiniModel && modelStatus) {
  bossiniModel.addEventListener("progress", (event) => {
    const pct = Math.round((event.detail.totalProgress || 0) * 100);
    modelStatus.textContent = pct < 100 ? `Caricamento modello 3D: ${pct}%` : "Elaborazione del modello 3D…";
    modelStatus.classList.remove("error");
  });
  bossiniModel.addEventListener("load", () => {
    modelStatus.textContent = "Modello 3D caricato. Trascini per ruotarlo.";
    modelStatus.classList.remove("error");
  });
  bossiniModel.addEventListener("error", (event) => {
    modelStatus.textContent = `Impossibile caricare il modello 3D (${event.detail?.type || "errore"}). Controlli che bossini.glb sia presente nel repository e caricato integralmente.`;
    modelStatus.classList.add("error");
    console.error("Errore modello 3D:", event.detail);
  });
  setTimeout(() => {
    if (!customElements.get("model-viewer")) {
      modelStatus.textContent = "Visualizzatore 3D non caricato: controlli la connessione o provi con Chrome/Safari aggiornato.";
      modelStatus.classList.add("error");
    }
  }, 8000);
}

const bustStatus = document.getElementById("bustStatus");
if (bustModel && bustStatus) {
  bustModel.addEventListener("load", () => { bustStatus.textContent = ""; });
  bustModel.addEventListener("error", (event) => {
    bustStatus.textContent = `Impossibile caricare il busto 3D (${event.detail?.type || "errore"}). Controlli che busto.glb sia nel repository.`;
    bustStatus.classList.add("error");
    console.error("Errore busto 3D:", event.detail);
  });
}
