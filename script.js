const $ = (id) => document.getElementById(id);
let selectedAI = "chatgpt";
let currentHooks = [];
let currentPrompt = "";
let transcriptChunks = [];
let activeChunkIndex = 0;
let toastTimer;

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function safeArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return value.split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  return [];
}
function updateTextMeta() {
  const text = $("transcript").value;
  $("charCount").textContent = `${text.length.toLocaleString("id-ID")} karakter`;
  $("lineCount").textContent = `${text ? text.split(/\r?\n/).filter(Boolean).length : 0} baris`;
}
function setAI(ai) {
  selectedAI = ai;
  document.querySelectorAll(".ai-card").forEach(btn => btn.classList.toggle("selected", btn.dataset.ai === ai));
}
function splitTranscript() {
  const raw = $("transcript").value.trim();
  if (!raw) return toast("Tempel transkrip terlebih dahulu.");
  const maxChars = Number($("chunkSize").value) || 12000;
  const lines = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const chunks = []; let current = []; let count = 0;
  for (const line of lines) {
    if (current.length && count + line.length + 1 > maxChars) {
      chunks.push(current.join("\n")); current = []; count = 0;
    }
    current.push(line); count += line.length + 1;
  }
  if (current.length) chunks.push(current.join("\n"));
  transcriptChunks = chunks; activeChunkIndex = 0;
  renderChunkWorkspace(); $("progressBar").style.width = "10%";
  $("analysisStatus").textContent = `${chunks.length} bagian transkrip siap dianalisis.`;
  saveState(); toast(`${chunks.length} bagian berhasil dibuat.`);
}
function renderChunkWorkspace() {
  const workspace = $("chunkWorkspace");
  if (!transcriptChunks.length) { workspace.classList.add("hidden"); return; }
  workspace.classList.remove("hidden");
  const chunk = transcriptChunks[activeChunkIndex] || "";
  $("chunkPosition").textContent = `Bagian ${activeChunkIndex + 1} / ${transcriptChunks.length}`;
  $("chunkInfo").textContent = `${chunk.length.toLocaleString("id-ID")} karakter · ${chunk.split(/\r?\n/).length} baris · Hasil tiap bagian dapat digabung.`;
  $("chunkProgressBar").style.width = `${((activeChunkIndex + 1) / transcriptChunks.length) * 100}%`;
  $("prevChunkBtn").disabled = activeChunkIndex === 0;
  $("nextChunkBtn").disabled = activeChunkIndex >= transcriptChunks.length - 1;
}
function moveChunk(step) {
  activeChunkIndex = Math.max(0, Math.min(transcriptChunks.length - 1, activeChunkIndex + step));
  renderChunkWorkspace();
}
function buildChunkPrompt() {
  if (!transcriptChunks.length) return toast("Bagi transkrip terlebih dahulu.");
  buildPrompt();
  if (currentPrompt) toast(`Prompt bagian ${activeChunkIndex + 1} siap.`);
}
function buildPrompt() {
  const transcript = transcriptChunks.length ? transcriptChunks[activeChunkIndex] : $("transcript").value.trim();
  if (!transcript) {
    toast("Tempel transkrip video terlebih dahulu.");
    $("transcript").focus();
    return;
  }
  const title = $("videoTitle").value.trim() || "Tidak diberikan";
  const duration = $("videoDuration").value;
  currentPrompt = `Bertindaklah sebagai senior short-form video editor, viral content researcher, dan transcript analyst.\n\nTUGAS: Analisis transkrip video panjang berikut dan temukan tepat 20 kandidat klip terbaik untuk Reels, TikTok, dan YouTube Shorts.\n\nMETADATA:\nJudul: ${title}\nDurasi sumber: ${duration}\nBahasa output: Bahasa Indonesia + English bila relevan.\n\nKRITERIA:\n- Prioritaskan momen dengan curiosity gap, kejutan, konflik, humor, emosi, insight praktis, atau cerita kuat.\n- Pilih klip yang dapat dipahami secara mandiri.\n- Durasi ideal 20–60 detik; jangan memaksakan jika konteks membutuhkan sedikit lebih panjang.\n- Awal klip harus masuk langsung ke inti; jangan memotong kalimat sehingga maknanya berubah.\n- Kutipan harus benar-benar berasal dari transkrip. Jangan mengarang ucapan.\n- Gunakan timestamp yang tersedia. Jika tidak ada timestamp akhir yang jelas, estimasikan secara hati-hati dan beri catatan perlu verifikasi.\n- Hindari 20 klip yang mengulang momen atau gagasan yang sama.\n- Jangan menyatakan skor sebagai prediksi pasti viral. Nilai hanya daya tarik editorial.\n\nKELUARAN:\nBalas HANYA JSON valid tanpa markdown fence dengan struktur:\n{\n  "hooks": [\n    {\n      "rank": 1,\n      "start": "00:12:35",\n      "end": "00:13:12",\n      "duration": "37 detik",\n      "quote": "Kutipan asli dari transkrip",\n      "hook": "Kalimat pembuka / on-screen hook",\n      "summary": "Ringkasan isi klip",\n      "reason": "Alasan momen ini layak dipilih",\n      "viral_score": 9,\n      "retention_score": 8,\n      "title": "Judul klip",\n      "caption": "Caption singkat dengan hook",\n      "subtitle": "Teks subtitle pembuka 1–3 baris",\n      "hashtags": ["#Podcast", "#Shorts", "#Reels"],\n      "cta": "Ajakan bertindak yang relevan"\n    }\n  ]\n}\n\nSertakan maksimal 5 objek dalam array hooks untuk bagian ini. Skor 1–10. Jangan mengarang momen. Gunakan timestamp asli. Ini bagian ${transcriptChunks.length ? ` ${activeChunkIndex+1} dari ${transcriptChunks.length}` : "seluruh transkrip"}. Kandidat dari semua bagian akan digabung dan diperingkat ulang.\n\nTRANSKRIP:\n${transcript}`;
  $("copyPromptBtn").disabled = false;
  $("openAiBtn").disabled = false;
  $("analysisStatus").textContent = "Prompt siap. Salin prompt lalu kirim ke AI pilihan Anda.";
  $("progressBar").style.width = "25%";
  toast("Prompt analisis berhasil dibuat.");
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Berhasil disalin.");
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    toast("Berhasil disalin.");
  }
}
function openAI() {
  if (!currentPrompt) return toast("Buat prompt terlebih dahulu.");
  window.open(selectedAI === "claude" ? "https://claude.ai/new" : "https://chatgpt.com/", "_blank", "noopener");
  toast("Tempel prompt yang sudah disalin di tab AI.");
}
function parseHooks(raw) {
  let data;
  try { data = JSON.parse(raw); }
  catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("JSON tidak ditemukan. Minta AI mengirim JSON valid.");
    try { data = JSON.parse(match[0]); }
    catch { throw new Error("Format JSON tidak valid. Periksa tanda kutip dan koma."); }
  }
  const hooks = Array.isArray(data) ? data : data.hooks;
  if (!Array.isArray(hooks)) throw new Error('JSON harus memiliki properti "hooks" berupa array.');
  return hooks.map((h, i) => ({
    rank: Number(h.rank) || i + 1,
    start: h.start || h.timestamp_in || h.timestamp || "Perlu verifikasi",
    end: h.end || h.timestamp_out || "Perlu verifikasi",
    duration: h.duration || "—",
    quote: h.quote || h.original_quote || "",
    hook: h.hook || h.opening_hook || h.title || "Hook belum diberikan",
    summary: h.summary || "",
    reason: h.reason || "",
    viral_score: clampScore(h.viral_score ?? h.score),
    retention_score: clampScore(h.retention_score),
    title: h.title || h.hook || `Hook ${i + 1}`,
    caption: h.caption || "",
    subtitle: h.subtitle || "",
    hashtags: safeArray(h.hashtags),
    cta: h.cta || "",
    editorial_score: 0
  }));
}
function clampScore(n) {
  const value = Number(n);
  return Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 0;
}
function renderResults() {
  const list = $("resultsList");
  if (!currentHooks.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">✧</div><h3>Belum ada hook ditemukan</h3><p>Masukkan transkrip, buat prompt AI, lalu impor hasil JSON untuk melihat kandidat hook.</p></div>`;
    return;
  }
  list.innerHTML = currentHooks.map((h, i) => `
    <article class="hook-card">
      <div class="hook-top"><span class="rank">#${String(h.rank).padStart(2,"0")} · HOOK</span><span class="score">✦ ${h.editorial_score ?? editorialScore(h)}/10 EDITORIAL</span></div>
      <h3>${escapeHtml(h.hook)}</h3>
      ${h.quote ? `<div class="hook-quote">“${escapeHtml(h.quote)}”</div>` : ""}
      <p class="hook-summary">${escapeHtml(h.summary)}</p>
      <div class="hook-meta"><span class="meta-pill">IN ${escapeHtml(h.start)}</span><span class="meta-pill">OUT ${escapeHtml(h.end)}</span><span class="meta-pill">${escapeHtml(h.duration)}</span><span class="meta-pill">RETENTION ${h.retention_score}/10</span><span class="meta-pill">${timestampStatus(h).valid ? "✓ TIME VALID" : "⚠ CHECK TIME"}</span></div>
      <div class="hook-details">
        ${h.reason ? `<p class="detail-line"><b>Alasan:</b> ${escapeHtml(h.reason)}</p>` : ""}
        ${h.title ? `<p class="detail-line"><b>Judul:</b> ${escapeHtml(h.title)}</p>` : ""}
        ${h.caption ? `<p class="detail-line"><b>Caption:</b> ${escapeHtml(h.caption)}</p>` : ""}
        ${h.subtitle ? `<p class="detail-line"><b>Subtitle:</b> ${escapeHtml(h.subtitle)}</p>` : ""}
        ${h.cta ? `<p class="detail-line"><b>CTA:</b> ${escapeHtml(h.cta)}</p>` : ""}
        ${h.hashtags.length ? `<div class="tag-list">${h.hashtags.map(t=>`<span class="tag">${escapeHtml(t.startsWith("#")?t:"#"+t)}</span>`).join("")}</div>` : ""}
      </div>
      <div class="hook-actions"><button class="secondary-btn" data-copy="${i}">▣ SALIN KLIP</button><button class="secondary-btn" data-copy-caption="${i}">SALIN CAPTION</button></div>
    </article>`).join("");
  list.querySelectorAll("[data-copy]").forEach(btn => btn.addEventListener("click", () => copyText(hookText(currentHooks[Number(btn.dataset.copy)]))));
  list.querySelectorAll("[data-copy-caption]").forEach(btn => btn.addEventListener("click", () => {
    const h = currentHooks[Number(btn.dataset.copy)];
    copyText([h.caption,h.cta,h.hashtags.join(" ")].filter(Boolean).join("\n\n"));
  }));
}
function hookText(h) {
  return [`HOOK: ${h.hook}`,`TIMESTAMP: ${h.start} - ${h.end}`,`DURASI: ${h.duration}`,`KUTIPAN: ${h.quote}`,`RINGKASAN: ${h.summary}`,`JUDUL: ${h.title}`,`CAPTION: ${h.caption}`,`SUBTITLE: ${h.subtitle}`,`HASHTAG: ${h.hashtags.join(" ")}`,`CTA: ${h.cta}`].join("\n");
}
function updateStats() {
  const total = currentHooks.length;
  const scores = currentHooks.map(h=>h.viral_score).filter(n=>n>0);
  $("hookTotal").textContent = total;
  $("avgScore").textContent = scores.length ? (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1) : "—";
  $("topScore").textContent = scores.length ? Math.max(...scores) : "—";
  $("progressBar").style.width = `${Math.min(100,total/20*100)}%`;
  $("exportBtn").disabled = total === 0;
  $("analysisStatus").textContent = total ? `${total} kandidat hook berhasil dimuat.` : "Belum ada hasil.";
}
function importResults() {
  try {
    const hooks = parseHooks($("aiResult").value.trim());
    if (!hooks.length) throw new Error("Array hooks masih kosong.");
    const existingKeys = new Set(currentHooks.map(h => `${String(h.start).trim()}|${String(h.end).trim()}`.toLowerCase()));
    let added = 0;
    for (const hook of hooks) {
      const key = `${String(hook.start).trim()}|${String(hook.end).trim()}`.toLowerCase();
      if (!existingKeys.has(key)) { currentHooks.push(hook); existingKeys.add(key); added++; }
    }
    currentHooks.sort((a,b)=>a.start.localeCompare(b.start, undefined, {numeric:true}));
    currentHooks = currentHooks.map((h,i)=>({...h, rank:i+1}));
    renderResults();
    updateStats();
    saveState();
    toast(`${added} hook baru ditambahkan; total ${currentHooks.length}.`);
  } catch (err) { toast(err.message); }
}

function parseTimestamp(value) {
  const text = String(value ?? "").trim();
  if (!text || /perlu verifikasi|unknown|n\/a/i.test(text)) return null;
  const parts = text.split(":");
  if (parts.length !== 2 && parts.length !== 3) return null;
  if (!parts.every(p => /^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  let seconds;
  if (parts.length === 2) {
    if (nums[1] >= 60) return null;
    seconds = nums[0] * 60 + nums[1];
  } else {
    if (nums[1] >= 60 || nums[2] >= 60) return null;
    seconds = nums[0] * 3600 + nums[1] * 60 + nums[2];
  }
  return Number.isSafeInteger(seconds) ? seconds : null;
}
function timestampStatus(h) {
  const start = parseTimestamp(h.start);
  const end = parseTimestamp(h.end);
  if (start === null || end === null) return {valid:false, reason:"Format timestamp tidak valid"};
  if (end <= start) return {valid:false, reason:"Waktu akhir harus setelah waktu mulai"};
  return {valid:true, reason:"Timestamp valid", start, end};
}
function validateTimestamps(showToast = true) {
  if (!currentHooks.length) return toast("Belum ada hook untuk divalidasi.");
  const valid = currentHooks.filter(h => timestampStatus(h).valid).length;
  const invalid = currentHooks.length - valid;
  $("qualityStatus").textContent = `Validasi timestamp: ${valid} valid · ${invalid} perlu diperbaiki. Kandidat tidak dihapus otomatis.`;
  renderResults();
  if (showToast) toast(`${valid} timestamp valid; ${invalid} perlu diperiksa.`);
}
function normalizeForSimilarity(h) {
  return `${h.hook || ""} ${h.quote || ""} ${h.summary || ""}`
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function tokenSimilarity(a, b) {
  const A = new Set(a.split(" ").filter(t => t.length > 2));
  const B = new Set(b.split(" ").filter(t => t.length > 2));
  if (!A.size || !B.size) return 0;
  let intersection = 0;
  for (const t of A) if (B.has(t)) intersection++;
  return intersection / (A.size + B.size - intersection);
}
function intervalSimilarity(a, b) {
  const A = timestampStatus(a), B = timestampStatus(b);
  if (!A.valid || !B.valid) return 0;
  const overlap = Math.max(0, Math.min(A.end,B.end)-Math.max(A.start,B.start));
  const shorter = Math.min(A.end-A.start,B.end-B.start);
  return shorter > 0 ? overlap / shorter : 0;
}
function editorialScore(h) {
  const viral = clampScore(h.viral_score);
  const retention = clampScore(h.retention_score);
  const fields = [h.hook,h.quote,h.summary,h.caption,h.subtitle,h.cta].filter(v => String(v||"").trim()).length;
  const completeness = fields / 6 * 10;
  const timestampBonus = timestampStatus(h).valid ? 10 : 0;
  return Number((viral * 0.45 + retention * 0.30 + completeness * 0.15 + timestampBonus * 0.10).toFixed(2));
}
function filterSimilarHooks() {
  if (!currentHooks.length) return toast("Belum ada hook untuk difilter.");
  const sorted = [...currentHooks].sort((a,b)=>editorialScore(b)-editorialScore(a));
  const kept = [];
  let removed = 0;
  for (const candidate of sorted) {
    const text = normalizeForSimilarity(candidate);
    const duplicate = kept.some(existing => {
      const textScore = tokenSimilarity(text, normalizeForSimilarity(existing));
      const timeScore = intervalSimilarity(candidate, existing);
      return textScore >= 0.72 || timeScore >= 0.82;
    });
    if (duplicate) removed++;
    else kept.push(candidate);
  }
  currentHooks = kept;
  currentHooks.sort((a,b)=>editorialScore(b)-editorialScore(a));
  currentHooks = currentHooks.map((h,i)=>({...h,rank:i+1,editorial_score:editorialScore(h)}));
  renderResults(); updateStats(); saveState();
  $("qualityStatus").textContent = `Filter kemiripan selesai: ${removed} kandidat mirip dihapus · ${currentHooks.length} kandidat dipertahankan. Ambang kemiripan teks 72% atau tumpang tindih timestamp 82%.`;
  toast(`${removed} hook mirip dihapus.`);
}
function rankTop20() {
  if (!currentHooks.length) return toast("Belum ada hook untuk diperingkat.");
  const validHooks = currentHooks.filter(h=>timestampStatus(h).valid);
  const invalidCount = currentHooks.length - validHooks.length;
  validHooks.sort((a,b)=>editorialScore(b)-editorialScore(a));
  currentHooks = validHooks.slice(0,20).map((h,i)=>({...h,rank:i+1,editorial_score:editorialScore(h)}));
  renderResults(); updateStats(); saveState();
  $("qualityStatus").textContent = `Ranking selesai: ${currentHooks.length} hook terbaik ditampilkan. ${invalidCount} kandidat dengan timestamp tidak valid tidak dimasukkan. Skor editorial = viral 45% + retensi 30% + kelengkapan 15% + timestamp valid 10%.`;
  toast(`Top ${currentHooks.length} hook berhasil diperingkat.`);
}
function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g,'""')}"`;
}
function exportCSV() {
  if (!currentHooks.length) return;
  const headers = ["Rank","Start","End","Duration","Hook","Quote","Summary","Reason","Viral Score","Retention Score","Title","Caption","Subtitle","Hashtags","CTA"];
  const rows = currentHooks.map(h=>[h.rank,h.start,h.end,h.duration,h.hook,h.quote,h.summary,h.reason,h.viral_score,h.retention_score,h.title,h.caption,h.subtitle,h.hashtags.join(" "),h.cta]);
  const csv = "\uFEFF" + [headers,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download="ai-hook-finder-results.csv"; a.click();
  URL.revokeObjectURL(url);
  toast("CSV berhasil diekspor.");
}
function saveState() {
  try {
    localStorage.setItem("ahfs_state",JSON.stringify({
      videoUrl:$("videoUrl").value,videoTitle:$("videoTitle").value,videoDuration:$("videoDuration").value,
      transcript:$("transcript").value,aiResult:$("aiResult").value,hooks:currentHooks,chunks:transcriptChunks,activeChunkIndex
    }));
  } catch { toast("Penyimpanan lokal penuh. Ekspor hasil sebagai CSV."); }
}
function loadState() {
  try {
    const data=JSON.parse(localStorage.getItem("ahfs_state")||"null");
    if (!data) return;
    $("videoUrl").value=data.videoUrl||"";
    $("videoTitle").value=data.videoTitle||"";
    $("videoDuration").value=data.videoDuration||"1–2 jam";
    $("transcript").value=data.transcript||"";
    $("aiResult").value=data.aiResult||"";
    currentHooks=Array.isArray(data.hooks)?data.hooks:[];
    transcriptChunks=Array.isArray(data.chunks)?data.chunks:[];
    activeChunkIndex=Math.min(Number(data.activeChunkIndex)||0,Math.max(0,transcriptChunks.length-1));
    renderChunkWorkspace();
    renderResults();updateStats();updateTextMeta();
  } catch {}
}
function showSample() {
  const demo = {hooks:[
    {rank:1,start:"00:12:35",end:"00:13:12",duration:"37 detik",quote:"Saya baru sadar bahwa selama ini saya salah memahami hal tersebut.",hook:"Ternyata selama ini kita salah memahami hal ini!",summary:"Pembicara menjelaskan perubahan sudut pandang yang mengejutkan.",reason:"Memicu rasa penasaran dan menjanjikan jawaban.",viral_score:9,retention_score:9,title:"Kesalahan yang sering tidak disadari",caption:"Pernah mengalami hal seperti ini? Simak sampai akhir.",subtitle:"TERNYATA KITA SALAH PAHAM!",hashtags:["#Podcast","#Insight","#Reels"],cta:"Bagikan pendapatmu di komentar."},
    {rank:2,start:"00:28:10",end:"00:28:48",duration:"38 detik",quote:"Bagian tersulit bukan memulai, tetapi bertahan ketika tidak ada yang melihat.",hook:"Bagian tersulit ternyata bukan saat memulai.",summary:"Pembicara membahas konsistensi dan proses di balik keberhasilan.",reason:"Relatable dan emosional bagi audiens yang sedang berjuang.",viral_score:8,retention_score:8,title:"Rahasia konsistensi",caption:"Proses tidak selalu terlihat, tetapi hasilnya akan berbicara.",subtitle:"BERTAHAN ADALAH BAGIAN TERSULIT",hashtags:["#Motivasi","#Podcast","#Shorts"],cta:"Simpan jika kamu sedang berproses."}
  ]};
  $("aiResult").value=JSON.stringify(demo,null,2);
  importResults();
}
$("transcript").addEventListener("input",()=>{updateTextMeta(); if(transcriptChunks.length){transcriptChunks=[];renderChunkWorkspace();}});
document.querySelectorAll(".ai-card").forEach(btn=>btn.addEventListener("click",()=>setAI(btn.dataset.ai)));
$("buildPromptBtn").addEventListener("click",buildPrompt);
$("splitBtn").addEventListener("click",splitTranscript);
$("prevChunkBtn").addEventListener("click",()=>moveChunk(-1));
$("nextChunkBtn").addEventListener("click",()=>moveChunk(1));
$("analyzeChunkBtn").addEventListener("click",buildChunkPrompt);
$("copyPromptBtn").addEventListener("click",()=>copyText(currentPrompt));
$("openAiBtn").addEventListener("click",openAI);
$("importBtn").addEventListener("click",importResults);
$("validateTimestampsBtn").addEventListener("click",()=>validateTimestamps());
$("filterSimilarBtn").addEventListener("click",filterSimilarHooks);
$("rankTopBtn").addEventListener("click",rankTop20);
$("exportBtn").addEventListener("click",exportCSV);
$("sampleBtn").addEventListener("click",showSample);
$("formatBtn").addEventListener("click",()=>$("formatHelp").classList.toggle("hidden"));
$("openYoutubeBtn").addEventListener("click",()=>{
  const url=$("videoUrl").value.trim();
  if(!url) return toast("Masukkan link YouTube terlebih dahulu.");
  try { const parsed=new URL(url); if(!["youtube.com","www.youtube.com","youtu.be","m.youtube.com"].includes(parsed.hostname)) throw new Error(); window.open(parsed.href,"_blank","noopener"); }
  catch { toast("Link YouTube tidak valid."); }
});
$("clearBtn").addEventListener("click",()=>{
  if(!confirm("Hapus transkrip dan hasil analisis dari layar?")) return;
  $("transcript").value="";$("aiResult").value="";currentHooks=[];currentPrompt="";transcriptChunks=[];activeChunkIndex=0;renderChunkWorkspace();
  $("copyPromptBtn").disabled=true;$("openAiBtn").disabled=true;
  renderResults();updateStats();updateTextMeta();saveState();toast("Form berhasil dibersihkan.");
});
["videoUrl","videoTitle","videoDuration","transcript","aiResult"].forEach(id=>$(id).addEventListener("change",saveState));
$("languageBtn").addEventListener("click",()=>toast("Antarmuka Beta saat ini menggunakan Bahasa Indonesia dengan istilah English."));
loadState();
