// TOMMASO BOSSINI — video messaggio protetto da password
//
// Il video NON è nel codice e la password NON è scritta da nessuna parte:
// il file "video.enc" è cifrato (AES-256-GCM) con la password e viene
// decifrato solo nel browser di chi la conosce. Per creare "video.enc"
// usa lo strumento "cifra-video.html" (vedi LEGGIMI.txt).

const VIDEO_FILE = "./video.enc";
const VIDEO_MIME = "video/mp4";        // cambia in "video/quicktime" solo se il file originale è un .mov
const PBKDF2_ITERATIONS = 600000;      // deve coincidere con cifra-video.html
const MAGIC = [0x42, 0x45, 0x4b, 0x31]; // "BEK1"

const $ = (id) => document.getElementById(id);
const normPw = (s) => s.normalize("NFC").trim();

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

// ---------- Decifratura ----------
async function decryptVideo(data, password) {
  if (data.length < 33 || MAGIC.some((v, i) => data[i] !== v)) throw new Error("format");
  const salt = data.slice(4, 20);
  const iv = data.slice(20, 32);
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(normPw(password)), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  try {
    return await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data.subarray(32));
  } catch (e) {
    throw new Error("password");
  }
}

// ---------- Interfaccia ----------
$("enterButton").addEventListener("click", () => {
  $("accessError").textContent = "";
  openModal("accessModal");
  $("accessCode").focus();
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
    const plain = await decryptVideo(data, $("accessCode").value);
    const url = URL.createObjectURL(new Blob([plain], { type: VIDEO_MIME }));
    $("messageVideo").src = url;
    $("accessCode").value = "";
    status.textContent = "";
    downloadPromise = null;
    closeModal("accessModal");
    $("intro").classList.add("hidden");
    $("message").classList.remove("hidden");
    window.scrollTo({ top: 0 });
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
