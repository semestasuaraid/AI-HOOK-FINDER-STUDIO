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
  const platform = $("targetPlatform").value;
  const audience = $("targetAudience").value.trim() || "Penonton umum";
  const niche = $("contentNiche").value.trim() || "Analisis berdasarkan isi transkrip";
  const clipLength = $("clipLength").value;
  const language = $("outputLanguage").value;
  const editStyle = $("editStyle").value;
  const partLabel = transcriptChunks.length ? `bagian ${activeChunkIndex + 1} dari ${transcriptChunks.length}` : "seluruh transkrip";
  currentPrompt = `Bertindaklah sebagai senior short-form video editor, viral content researcher, audience-retention analyst, dan transcript analyst.

TUGAS: Analisis transkrip video panjang berikut. Temukan 3–5 kandidat klip terkuat untuk BAGIAN TRANSKRIP INI. Jangan memaksakan jumlah jika bukti tidak cukup. Kandidat dari seluruh bagian akan digabung dan diperingkat ulang.

METADATA:
Judul: ${title}
Durasi sumber: ${duration}
Platform target: ${platform}
Target audiens: ${audience}
Niche/topik: ${niche}
Durasi klip target: ${clipLength}
Bahasa output: ${language}
Gaya editing: ${editStyle}

KRITERIA EDITORIAL:
- Prioritaskan curiosity gap, kejutan, konflik, humor, emosi, insight praktis, atau storytelling.
- Pilih klip yang dapat dipahami secara mandiri dan punya awal yang langsung menarik.
- Sesuaikan durasi dengan target ${clipLength}; utamakan konteks utuh daripada memotong paksa.
- Jangan memotong kalimat sehingga makna pembicara berubah.
- Kutipan harus benar-benar berasal dari transkrip. Jangan mengarang ucapan, visual, atau fakta.
- Gunakan timestamp yang tersedia. Jika timestamp akhir perlu estimasi, beri catatan verifikasi.
- Hindari kandidat yang mengulang momen atau gagasan yang sama.
- Klasifikasikan jenis momen: curiosity, surprise, conflict, humor, emotion, insight, atau story.
- Berikan catatan editing praktis: titik masuk, jeda yang dapat dipangkas, teks layar, dan pacing.
- B-roll hanya saran opsional. Jangan mengklaim B-roll tersebut ada di video.
- Jelaskan konteks yang dibutuhkan editor dan risiko jika klip dipotong tanpa konteks.
- Skor 1–10 adalah penilaian editorial, bukan prediksi pasti viral.

KELUARAN:
Balas HANYA JSON valid tanpa markdown fence dengan struktur:
{
  "hooks": [
    {
      "rank": 1,
      "start": "00:12:35",
      "end": "00:13:12",
      "duration": "37 detik",
      "quote": "Kutipan asli dari transkrip",
      "hook": "Kalimat pembuka / on-screen hook",
      "summary": "Ringkasan isi klip",
      "reason": "Alasan momen ini layak dipilih",
      "viral_score": 9,
      "retention_score": 8,
      "title": "Judul klip",
      "caption": "Caption singkat dengan hook",
      "subtitle": "Teks subtitle pembuka 1–3 baris",
      "hashtags": ["#Podcast", "#Shorts", "#Reels"],
      "cta": "Ajakan bertindak yang relevan",
      "moment_type": "curiosity / surprise / conflict / humor / emotion / insight / story",
      "emotional_trigger": "Pemicu emosi atau rasa penasaran",
      "opening_visual": "Saran visual pembuka yang sesuai sumber",
      "edit_notes": "Catatan pemotongan, jeda, subtitle, dan pacing",
      "broll_suggestion": "B-roll opsional atau tulis tidak diperlukan",
      "source_context": "Konteks yang harus dipahami editor",
      "risk_note": "Risiko konteks atau timestamp yang perlu diverifikasi",
      "platform_fit": "Alasan kecocokan dengan platform target"
    }
  ]
}

Sertakan maksimal 5 objek untuk ${partLabel}. Gunakan timestamp dari transkrip. Kandidat dari semua bagian akan digabung dan diperingkat ulang. Jangan membuat 20 kandidat dari satu bagian secara paksa.

TRANSKRIP:
${transcript}`;
  $("copyPromptBtn").disabled = false;
  $("openAiBtn").disabled = false;
  $("analysisStatus").textContent = "Prompt Clip Intelligence siap. Salin prompt lalu kirim ke ChatGPT atau Claude.";
  $("progressBar").style.width = "25%";
  toast("Prompt Clip Intelligence berhasil dibuat.");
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
    moment_type: h.moment_type || h.momentType || "",
    emotional_trigger: h.emotional_trigger || h.emotionalTrigger || "",
    opening_visual: h.opening_visual || h.openingVisual || "",
    edit_notes: h.edit_notes || h.editNotes || "",
    broll_suggestion: h.broll_suggestion || h.brollSuggestion || "",
    source_context: h.source_context || h.sourceContext || "",
    risk_note: h.risk_note || h.riskNote || "",
    platform_fit: h.platform_fit || h.platformFit || "",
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
        ${h.moment_type ? `<p class="detail-line"><b>Jenis momen:</b> ${escapeHtml(h.moment_type)}</p>` : ""}
        ${h.emotional_trigger ? `<p class="detail-line"><b>Emotional trigger:</b> ${escapeHtml(h.emotional_trigger)}</p>` : ""}
        ${h.opening_visual ? `<p class="detail-line"><b>Visual pembuka:</b> ${escapeHtml(h.opening_visual)}</p>` : ""}
        ${h.edit_notes ? `<p class="detail-line"><b>Catatan editing:</b> ${escapeHtml(h.edit_notes)}</p>` : ""}
        ${h.broll_suggestion ? `<p class="detail-line"><b>B-roll:</b> ${escapeHtml(h.broll_suggestion)}</p>` : ""}
        ${h.source_context ? `<p class="detail-line"><b>Konteks:</b> ${escapeHtml(h.source_context)}</p>` : ""}
        ${h.risk_note ? `<p class="detail-line"><b>Perlu diperiksa:</b> ${escapeHtml(h.risk_note)}</p>` : ""}
        ${h.platform_fit ? `<p class="detail-line"><b>Platform fit:</b> ${escapeHtml(h.platform_fit)}</p>` : ""}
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
  if ($("exportTxtBtn")) $("exportTxtBtn").disabled = total === 0;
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
    refreshHookOptions();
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
  const headers = ["Rank","Start","End","Duration","Hook","Quote","Summary","Reason","Viral Score","Retention Score","Editorial Score","Title","Caption","Subtitle","Hashtags","CTA","Moment Type","Emotional Trigger","Opening Visual","Edit Notes","B-roll","Source Context","Risk Note","Platform Fit"];
  const rows = currentHooks.map(h=>[h.rank,h.start,h.end,h.duration,h.hook,h.quote,h.summary,h.reason,h.viral_score,h.retention_score,h.editorial_score ?? editorialScore(h),h.title,h.caption,h.subtitle,h.hashtags.join(" "),h.cta,h.moment_type,h.emotional_trigger,h.opening_visual,h.edit_notes,h.broll_suggestion,h.source_context,h.risk_note,h.platform_fit]);
  const csv = "\uFEFF" + [headers,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download="ai-hook-finder-results.csv"; a.click();
  URL.revokeObjectURL(url);
  toast("CSV berhasil diekspor.");
}

function projectData() {
  return {
    app: "AI HOOK FINDER STUDIO", version: "1.7",
    settings: {
      videoUrl: $("videoUrl").value, videoTitle: $("videoTitle").value, videoDuration: $("videoDuration").value,
      targetPlatform: $("targetPlatform").value, targetAudience: $("targetAudience").value,
      contentNiche: $("contentNiche").value, clipLength: $("clipLength").value,
      outputLanguage: $("outputLanguage").value, editStyle: $("editStyle").value
    },
    transcript: $("transcript").value, aiResult: $("aiResult").value,
    hooks: currentHooks, chunks: transcriptChunks, activeChunkIndex
  };
}
function downloadBlob(filename, content, type) {
  const blob = new Blob([content], {type});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportProject() {
  const data = projectData();
  downloadBlob("ahfs-project-v1.7.json", JSON.stringify(data, null, 2), "application/json;charset=utf-8");
  $("projectStatus").textContent = "Cadangan proyek JSON berhasil dibuat. Simpan file ini di perangkat atau Drive.";
  toast("Proyek berhasil diekspor.");
}
function importProjectFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || "{}"));
      if (data.app !== "AI HOOK FINDER STUDIO" || !data.settings) throw new Error("File bukan proyek AI HOOK FINDER STUDIO.");
      const st = data.settings;
      for (const id of ["videoUrl","videoTitle","videoDuration","targetPlatform","targetAudience","contentNiche","clipLength","outputLanguage","editStyle"]) {
        if (st[id] !== undefined && $(id)) $(id).value = st[id];
      }
      $("transcript").value = data.transcript || "";
      $("aiResult").value = data.aiResult || "";
      currentHooks = Array.isArray(data.hooks) ? data.hooks : [];
      transcriptChunks = Array.isArray(data.chunks) ? data.chunks : [];
      activeChunkIndex = Math.min(Number(data.activeChunkIndex)||0, Math.max(0, transcriptChunks.length-1));
      renderChunkWorkspace(); renderResults(); updateStats(); updateTextMeta(); saveState();
      $("projectStatus").textContent = `Proyek v${data.version || "lama"} berhasil dibuka. ${currentHooks.length} kandidat dimuat.`;
      toast("Proyek berhasil dibuka.");
    } catch (err) { toast(err.message || "File proyek tidak dapat dibaca."); }
  };
  reader.readAsText(file);
}
function exportClipBrief() {
  if (!currentHooks.length) return toast("Belum ada hook untuk diekspor.");
  const lines = ["AI HOOK FINDER STUDIO — CLIP BRIEF v1.4", `Judul: ${$("videoTitle").value || "—"}`, `Platform: ${$("targetPlatform").value}`, `Audiens: ${$("targetAudience").value}`, `Niche: ${$("contentNiche").value || "—"}`, ""];
  currentHooks.forEach((h,i) => {
    lines.push(`${i+1}. ${h.hook}`, `Timestamp: ${h.start} → ${h.end} (${h.duration})`, `Skor editorial: ${h.editorial_score ?? editorialScore(h)}/10 | Viral: ${h.viral_score}/10 | Retensi: ${h.retention_score}/10`, `Jenis momen: ${h.moment_type || "—"}`, `Kutipan: ${h.quote || "—"}`, `Ringkasan: ${h.summary || "—"}`, `Caption: ${h.caption || "—"}`, `Subtitle: ${h.subtitle || "—"}`, `Hashtag: ${(h.hashtags||[]).join(" ")}`, `CTA: ${h.cta || "—"}`, `Visual pembuka: ${h.opening_visual || "—"}`, `Catatan editing: ${h.edit_notes || "—"}`, `B-roll: ${h.broll_suggestion || "—"}`, `Konteks: ${h.source_context || "—"}`, `Risiko: ${h.risk_note || "—"}`, "----------------------------------------");
  });
  downloadBlob("ahfs-clip-brief-v1.4.txt", lines.join("\n"), "text/plain;charset=utf-8");
  toast("Clip brief TXT berhasil diekspor.");
}

function saveState() {
  try {
    localStorage.setItem("ahfs_state",JSON.stringify({
      videoUrl:$("videoUrl").value,videoTitle:$("videoTitle").value,videoDuration:$("videoDuration").value,
      transcript:$("transcript").value,aiResult:$("aiResult").value,hooks:currentHooks,chunks:transcriptChunks,activeChunkIndex,
      targetPlatform:$("targetPlatform").value,targetAudience:$("targetAudience").value,contentNiche:$("contentNiche").value,
      clipLength:$("clipLength").value,outputLanguage:$("outputLanguage").value,editStyle:$("editStyle").value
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
    ["targetPlatform","targetAudience","contentNiche","clipLength","outputLanguage","editStyle"].forEach(id=>{ if(data[id]!==undefined) $(id).value=data[id]; });
    currentHooks=Array.isArray(data.hooks)?data.hooks:[];
    transcriptChunks=Array.isArray(data.chunks)?data.chunks:[];
    activeChunkIndex=Math.min(Number(data.activeChunkIndex)||0,Math.max(0,transcriptChunks.length-1));
    renderChunkWorkspace();
    renderResults();refreshHookOptions();updateStats();updateTextMeta();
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
  renderResults();refreshHookOptions();updateStats();updateTextMeta();saveState();toast("Form berhasil dibersihkan.");
});
["videoUrl","videoTitle","videoDuration","transcript","aiResult"].forEach(id=>$(id).addEventListener("change",saveState));
$("languageBtn").addEventListener("click",()=>toast("Antarmuka Beta saat ini menggunakan Bahasa Indonesia dengan istilah English."));
["targetPlatform","targetAudience","contentNiche","clipLength","outputLanguage","editStyle"].forEach(id=>$(id).addEventListener("change",saveState));
$("saveProjectBtn").addEventListener("click",exportProject);
$("loadProjectBtn").addEventListener("click",()=>$("projectFileInput").click());
$("projectFileInput").addEventListener("change",e=>{importProjectFile(e.target.files[0]);e.target.value="";});
$("exportTxtBtn").addEventListener("click",exportClipBrief);
loadState();


// v1.4 Advanced Clip Optimizer — manual AI workflow
function selectedHook(){const raw=$("optHook").value;if(raw==="")return null;const i=Number(raw);return Number.isInteger(i)?currentHooks[i]:null;}
function refreshHookOptions(){const sel=$("optHook");if(!sel)return;const old=sel.value;sel.innerHTML='<option value="">Pilih hook dari hasil analisis</option>'+currentHooks.map((h,i)=>`<option value="${i}">#${i+1} · ${escapeHtml(h.hook).slice(0,75)}</option>`).join('');if(old!==''&&currentHooks[Number(old)])sel.value=old;}
function setV14Prompt(text){$("v14PromptOutput").value=text;$("copyV14PromptBtn").disabled=!text.trim();$("v14PromptOutput").scrollIntoView({behavior:'smooth',block:'center'});}
function platformPrompt(){const h=selectedHook();if(!h)return toast('Pilih satu hook terlebih dahulu.');const platform=$("optPlatform").value;setV14Prompt(`Bertindak sebagai editor short-form video spesialis ${platform}. Optimalkan klip berikut untuk platform tersebut.

HOOK: ${h.hook}
KUTIPAN ASLI: ${h.quote}
RINGKASAN: ${h.summary}
TIMESTAMP: ${h.start} - ${h.end}
DURASI: ${h.duration}
AUDIENS: ${$("targetAudience").value}
NICHE: ${$("contentNiche").value}

Buat: 3 pilihan opening 1-2 detik, struktur editing sesuai perilaku platform, caption, maksimal 5 hashtag relevan, CTA, dan rekomendasi subtitle. Pertahankan fakta dan maksud kutipan asli. Jangan mengarang ucapan, klaim, atau kejadian. Berikan output ringkas dan siap produksi.`);}
function rewritePrompt(){const h=selectedHook();if(!h)return toast('Pilih satu hook terlebih dahulu.');setV14Prompt(`Buat tepat 5 alternatif hook untuk klip ini. Variasikan curiosity, kontradiksi, emosi, pertanyaan, dan direct statement. Maksimal 12 kata per hook. Jangan mengubah fakta atau konteks. Jangan menambahkan klaim yang tidak ada pada kutipan.

Kutipan asli: ${h.quote}
Hook saat ini: ${h.hook}
Ringkasan konteks: ${h.summary}
Audiens: ${$("targetAudience").value}
Bahasa: ${$("outputLanguage").value}

Untuk setiap variasi, jelaskan pemicu perhatian dalam satu kalimat.`);}
function retentionBlueprint(){const d=Math.max(10,Math.min(180,Number($("blueprintDuration").value)||30));const beats=[];for(let s=0;s<d;s+=4){const e=Math.min(d,s+4);let action=s===0?'Cold open: tampilkan momen paling kuat + teks hook':s<8?'Pattern interrupt, close-up atau perubahan framing':e>=d?'Payoff, kesimpulan, lalu CTA singkat':'Potong jeda, tambahkan perubahan visual / subtitle penekanan';beats.push(`${String(s).padStart(2,'0')}–${String(e).padStart(2,'0')} dtk: ${action}`);}setV14Prompt(`RETENTION BLUEPRINT ${d} DETIK\n${beats.join('\n')}\n\nInstruksi: sesuaikan setiap beat dengan isi video asli. Jangan menambahkan visual yang tidak tersedia; tandai kebutuhan B-roll sebagai saran opsional. Variasikan framing, subtitle, dan ritme tanpa membuat editing berlebihan.`);}
function timeToMs(v){const m=String(v).trim().match(/^(\d{2}):(\d{2}):(\d{2})$/);if(!m)return null;return ((+m[1]*3600)+(+m[2]*60)+(+m[3]))*1000;}
function fmtSrt(ms){const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000),z=ms%1000;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(z).padStart(3,'0')}`;}
function makeSrt(){const start=timeToMs($("subtitleStart").value);const lines=$("subtitleLines").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(start===null)return toast('Format waktu harus HH:MM:SS.');if(!lines.length)return toast('Masukkan teks subtitle terlebih dahulu.');const srt=lines.map((line,i)=>`${i+1}\n${fmtSrt(start+i*2500)} --> ${fmtSrt(start+(i+1)*2500)}\n${line}`).join('\n\n');downloadBlob('ahfs-subtitles-approx.srt',srt,'text/plain;charset=utf-8');toast('SRT dibuat. Timing tiap cue masih perkiraan 2,5 detik.');}
function estimateAll(){if(!currentHooks.length)return toast('Belum ada kandidat hook.');const scored=currentHooks.map((h,i)=>{const score=Math.round((clampScore(h.viral_score)*.30+clampScore(h.retention_score)*.30+editorialScore(h)*.25+(timestampStatus(h).valid?10:0)*.15)*10)/10;return {i,score};}).sort((a,b)=>b.score-a.score);$("estimateOutput").textContent='ESTIMASI EDITORIAL (bukan prediksi viral)\n'+scored.map((x,n)=>`${n+1}. ${currentHooks[x.i].hook} — ${x.score}/10`).join('\n');currentHooks=scored.map((x,i)=>({...currentHooks[x.i],performance_estimate:x.score,rank:i+1}));renderResults();refreshHookOptions();saveState();}
function batchTxt(){if(!currentHooks.length)return toast('Belum ada hook.');const body=currentHooks.map((h,i)=>`${i+1}. ${h.hook}\nTimestamp: ${h.start} - ${h.end}\nKutipan: ${h.quote}\nRingkasan: ${h.summary}\nCaption: ${h.caption}\nSubtitle: ${h.subtitle}\nHashtag: ${(h.hashtags||[]).join(' ')}\nCTA: ${h.cta}\n`).join('\n------------------------------\n');downloadBlob('ahfs-v1.4-batch-clip-brief.txt',body,'text/plain;charset=utf-8');}
function batchJson(){if(!currentHooks.length)return toast('Belum ada hook.');downloadBlob('ahfs-v1.4-all-hooks.json',JSON.stringify({app:'AI HOOK FINDER STUDIO',version:'1.4',platform:$("targetPlatform").value,hooks:currentHooks},null,2),'application/json;charset=utf-8');}
function getCalendar(){try{return JSON.parse(localStorage.getItem('ahfs_calendar')||'[]')}catch{return []}}
function renderCalendar(){const list=$("calendarList");if(!list)return;const items=getCalendar().sort((a,b)=>a.date.localeCompare(b.date));list.innerHTML=items.length?items.map((x,i)=>`<div class="calendar-item"><button class="secondary-btn" data-del-calendar="${i}">HAPUS</button><b>${escapeHtml(x.date)} · ${escapeHtml(x.platform)}</b><br>${escapeHtml(x.title)}</div>`).join(''):'<p class="tiny-note">Belum ada jadwal konten.</p>';list.querySelectorAll('[data-del-calendar]').forEach(b=>b.addEventListener('click',()=>{const a=getCalendar();a.splice(Number(b.dataset.delCalendar),1);localStorage.setItem('ahfs_calendar',JSON.stringify(a));renderCalendar();}));}
function addCalendar(){const date=$("calendarDate").value,title=$("calendarHook").value.trim(),platform=$("calendarPlatform").value;if(!date||!title)return toast('Isi tanggal dan ide konten.');const a=getCalendar();a.push({date,title,platform});localStorage.setItem('ahfs_calendar',JSON.stringify(a));$("calendarHook").value='';renderCalendar();toast('Jadwal konten ditambahkan.');}
$("platformPromptBtn").addEventListener('click',platformPrompt);$("rewritePromptBtn").addEventListener('click',rewritePrompt);$("blueprintBtn").addEventListener('click',retentionBlueprint);$("srtBtn").addEventListener('click',makeSrt);$("estimateBtn").addEventListener('click',estimateAll);$("batchTxtBtn").addEventListener('click',batchTxt);$("batchJsonBtn").addEventListener('click',batchJson);$("addCalendarBtn").addEventListener('click',addCalendar);$("copyV14PromptBtn").addEventListener('click',()=>copyText($("v14PromptOutput").value));
refreshHookOptions();renderCalendar();


// v1.5 AI Clipper Automation Engine — local transcript/candidate workflow
function setV15Report(value){$('v15ReportOutput').value=value;$('copyV15ReportBtn').disabled=!value.trim();$('v15ReportOutput').scrollIntoView({behavior:'smooth',block:'center'});}
function parseTranscriptTime(line){const m=String(line).match(/^\s*[\[(]?((?:\d{1,2}:)?\d{1,2}:\d{2})(?:[\])])?\s*/);if(!m)return null;const parts=m[1].split(':').map(Number);if(parts.some(n=>!Number.isFinite(n))||parts.some(n=>n>=60))return null;return parts.length===3?parts[0]*3600+parts[1]*60+parts[2]:parts[0]*60+parts[1];}
function transcriptRows(){return $('transcript').value.split(/\r?\n/).map((line,index)=>({line:line.trim(),index,time:parseTranscriptTime(line)})).filter(x=>x.line);}
function timestampAudit(){const rows=transcriptRows(),timed=rows.filter(x=>x.time!==null);let issues=[];for(let i=1;i<timed.length;i++){if(timed[i].time<timed[i-1].time)issues.push(`Baris ${timed[i].index+1}: timestamp mundur (${timed[i].line.slice(0,65)})`);if(timed[i].time===timed[i-1].time)issues.push(`Baris ${timed[i].index+1}: timestamp sama dengan baris sebelumnya.`);}const invalid=rows.length-timed.length;const candidateIssues=currentHooks.filter(h=>!timestampStatus(h).valid).length;const report=`SMART TIMESTAMP AUDIT\nTotal baris transkrip: ${rows.length}\nBaris dengan timestamp terbaca: ${timed.length}\nBaris tanpa/format timestamp tidak dikenali: ${invalid}\nTimestamp tidak berurutan/duplikat: ${issues.length}\nKandidat dengan rentang timestamp bermasalah: ${candidateIssues}\n\n${issues.slice(0,30).join('\n')||'Tidak ditemukan timestamp mundur atau duplikat pada baris yang terbaca.'}\n\nCatatan: pemeriksaan format tidak membuktikan sinkronisasi dengan audio/video. Verifikasi titik potong di sumber asli.`;$('timestampAuditOutput').textContent=report;setV15Report(report);}
function similarityRatio(a,b){const norm=v=>String(v||'').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();const A=new Set(norm(a).split(' ').filter(t=>t.length>2)),B=new Set(norm(b).split(' ').filter(t=>t.length>2));if(!A.size||!B.size)return 0;let n=0;for(const t of A)if(B.has(t))n++;return n/Math.max(1,Math.min(A.size,B.size));}
function duplicateContextAudit(){if(!currentHooks.length)return toast('Impor hasil analisis terlebih dahulu.');let pairs=[];for(let i=0;i<currentHooks.length;i++)for(let j=i+1;j<currentHooks.length;j++){const sim=similarityRatio(hookText(currentHooks[i]),hookText(currentHooks[j]));if(sim>=.72||intervalSimilarity(currentHooks[i],currentHooks[j])>=.65)pairs.push({i:i+1,j:j+1,sim});}const flags=currentHooks.map((h,i)=>{const q=String(h.quote||'').trim(),summary=String(h.summary||'').trim(),dur=Number(h.duration)||((parseTimestamp(h.end)||0)-(parseTimestamp(h.start)||0));let reasons=[];if(q&&q.split(/\s+/).length<7)reasons.push('kutipan sangat pendek');if(!summary)reasons.push('ringkasan konteks kosong');if(dur>0&&dur<8)reasons.push('durasi di bawah 8 detik');if(!q)reasons.push('kutipan asli kosong');return reasons.length?`#${i+1} ${h.hook}: ${reasons.join(', ')}`:null;}).filter(Boolean);const report=`DUPLICATE & CONTEXT AUDIT\nJumlah kandidat: ${currentHooks.length}\nPasangan yang perlu dibandingkan: ${pairs.length}\nTanda konteks perlu ditinjau: ${flags.length}\n\nKEMIRIPAN\n${pairs.slice(0,30).map(p=>`Kandidat #${p.i} dan #${p.j} — kemiripan ${(p.sim*100).toFixed(0)}%`).join('\n')||'Tidak ditemukan pasangan di atas ambang pemeriksaan.'}\n\nKONTEKS UNTUK DITINJAU\n${flags.join('\n')||'Tidak ada tanda otomatis dari aturan sederhana.'}\n\nCatatan: ini penyaring heuristik. Baca transkrip sebelum dan sesudah timestamp untuk memastikan konteks lengkap.`;$('contextAuditOutput').textContent=report;setV15Report(report);}
function automaticClipSelection(){if(!currentHooks.length)return toast('Impor kandidat dari hasil AI terlebih dahulu.');const count=Number($('clipSelectCount').value)||20;const ranked=currentHooks.map((h,i)=>({h,i,score:editorialScore(h)*.35+clampScore(h.viral_score)*.3+clampScore(h.retention_score)*.25+(timestampStatus(h).valid?1:0)*1})).sort((a,b)=>b.score-a.score);const selected=[];for(const item of ranked){if(selected.length>=count)break;if(selected.every(x=>similarityRatio(hookText(x.h),hookText(item.h))<.72&&intervalSimilarity(x.h,item.h)<.65))selected.push(item);}window.ahfsV15Selection=selected.map(x=>x.h);const report=`AUTOMATIC CLIP SELECTION\nKandidat tersedia: ${currentHooks.length}\nTarget pilihan: ${count}\nTerpilih setelah penyaringan kemiripan: ${selected.length}\n\n${selected.map((x,i)=>`${i+1}. ${x.h.hook}\n   ${x.h.start} – ${x.h.end} | Editorial score ${x.score.toFixed(1)}/10`).join('\n')}\n\nCatatan: peringkat ini berdasarkan metadata kandidat, bukan analisis langsung isi video. Tinjau konteks, audio, visual, hak penggunaan, dan timestamp sebelum memotong.`;$('autoSelectOutput').textContent=`Terpilih ${selected.length} dari ${currentHooks.length} kandidat.`;setV15Report(report);}
function transcriptAssistantPrompt(){const raw=$('transcript').value.trim();if(!raw)return toast('Tempel transkrip terlebih dahulu.');const prompt=`Bertindak sebagai analis short-form video dan clipper profesional. Analisis transkrip berikut secara bertahap.\nJudul: ${$('videoTitle').value||'Tidak diberikan'}\nPlatform target: ${$('targetPlatform').value}\nAudiens: ${$('targetAudience').value}\nNiche: ${$('contentNiche').value}\nDurasi target: ${$('clipLength').value}\n\nTUGAS:\n1. Temukan momen yang punya hook kuat, konflik, insight, emosi, humor, atau payoff.\n2. Pilih maksimal 20 kandidat terbaik yang berdiri sendiri dan mempertahankan konteks.\n3. Cantumkan timestamp mulai/akhir yang benar-benar didukung transkrip. Jangan menebak detik yang tidak tersedia; tandai estimasi.\n4. Sertakan kutipan asli, ringkasan konteks sebelum/sesudah, hook, caption, subtitle, maksimal 5 hashtag, CTA, skor hook dan retensi 1-10, serta alasan pemilihan.\n5. Hindari duplikasi, clickbait menyesatkan, dan pemotongan yang mengubah makna.\n\nKELUARAN: berikan JSON array valid saja dengan key: hook,start,end,duration,quote,summary,caption,subtitle,hashtags,cta,viral_score,retention_score. Timestamp format HH:MM:SS. Jika informasi tidak tersedia, gunakan string kosong atau null; jangan mengarang.\n\nTRANSKRIP:\n${raw}`;setV15Report(prompt);}
function masterClipperPrompt(){const raw=$('transcript').value.trim();if(!raw)return toast('Tempel transkrip terlebih dahulu.');const prompt=`MASTER CLIPPER PROMPT — AI HOOK FINDER STUDIO v1.5\nPeran: Senior podcast/video clip strategist, transcript analyst, short-form editor.\nSumber: ${$('videoTitle').value||'Video tanpa judul'}\nPlatform: ${$('targetPlatform').value} | Audiens: ${$('targetAudience').value} | Niche: ${$('contentNiche').value}\nTarget durasi: ${$('clipLength').value} | Bahasa: ${$('outputLanguage').value} | Gaya: ${$('editStyle').value}\n\nPROSEDUR WAJIB\nA. Analisis hanya bagian transkrip yang diberikan. Jika transkrip dibagi menjadi beberapa chunk, jangan menganggap satu chunk mewakili keseluruhan video.\nB. Cari momen dengan pembuka kuat, payoff, emosi, konflik, kejutan, humor, atau insight praktis.\nC. Pertahankan konteks. Sertakan konteks sebelum/sesudah dan tandai jika butuh pemeriksaan video penuh.\nD. Hindari kandidat duplikat dan timestamp yang tidak didukung. Jangan mengarang ucapan.\nE. Beri skor editorial 1-10 beserta alasan; skor bukan jaminan viral.\nF. Kembalikan maksimal 20 kandidat dalam JSON array dengan key hook,start,end,duration,quote,summary,caption,subtitle,hashtags,cta,viral_score,retention_score.\nG. Setelah JSON, berikan catatan risiko konteks dan daftar timestamp yang perlu diverifikasi.\n\nTRANSKRIP / CHUNK:\n${raw}`;setV15Report(prompt);}
function selectedProductionItems(){const s=window.ahfsV15Selection;if(s&&s.length)return s.slice(0,20);return currentHooks.slice().sort((a,b)=>editorialScore(b)-editorialScore(a)).slice(0,20);}
function productionPack(){const items=selectedProductionItems();if(!items.length)return toast('Belum ada kandidat untuk diekspor.');const pack={app:'AI HOOK FINDER STUDIO',version:'1.6',created_at:new Date().toISOString(),note:'Periksa video dan timestamp asli sebelum editing.',clips:items.map((h,i)=>({number:i+1,...h,capcut_checklist:['Verifikasi timestamp di video asli','Pastikan kalimat tidak terpotong','Buat hook visual pada 1–2 detik awal','Tambahkan subtitle yang akurat','Periksa audio dan rasio 9:16','Tinjau hak penggunaan sebelum publikasi']}))};downloadBlob('ahfs-v1.6-20-clip-production-pack.json',JSON.stringify(pack,null,2),'application/json;charset=utf-8');setV15Report(`PRODUCTION PACK SIAP\nJumlah klip: ${items.length}\nFormat: JSON\nIsi: metadata klip, timestamp, kutipan, caption, hashtag, CTA, dan checklist produksi.\n\nPenting: paket ini adalah brief produksi, bukan file video hasil potong.`);}
function capcutWorkflowExport(){const items=selectedProductionItems();if(!items.length)return toast('Belum ada kandidat untuk diekspor.');const text=items.map((h,i)=>`KLIP ${String(i+1).padStart(2,'0')} — ${h.hook}\nSumber: ${$('videoTitle').value||'Tidak diberikan'}\nTimestamp sumber: ${h.start} – ${h.end}\nKutipan: ${h.quote}\nCaption: ${h.caption}\nSubtitle: ${h.subtitle}\nHashtag: ${(h.hashtags||[]).join(' ')}\nCTA: ${h.cta}\n\nCHECKLIST CAPCUT\n[ ] Import video sumber\n[ ] Split pada timestamp mulai dan akhir\n[ ] Pastikan konteks awal dan akhir utuh\n[ ] Atur kanvas 9:16\n[ ] Tambahkan subtitle akurat dan mudah dibaca\n[ ] Atur audio, jeda, dan pacing\n[ ] Tonton ulang hasil akhir\n[ ] Export sesuai spesifikasi platform\n`).join('\n========================================\n\n');downloadBlob('ahfs-v1.6-capcut-workflow.txt',text,'text/plain;charset=utf-8');setV15Report(`CAPCUT WORKFLOW EXPORTED\nJumlah brief klip: ${items.length}\nChecklist editing disertakan untuk setiap klip.\nTidak ada file video yang dipotong otomatis.`);}
$('transcriptAssistBtn').addEventListener('click',transcriptAssistantPrompt);$('timestampAuditBtn').addEventListener('click',timestampAudit);$('autoSelectBtn').addEventListener('click',automaticClipSelection);$('contextAuditBtn').addEventListener('click',duplicateContextAudit);$('masterPromptBtn').addEventListener('click',masterClipperPrompt);$('productionPackBtn').addEventListener('click',productionPack);$('capcutExportBtn').addEventListener('click',capcutWorkflowExport);$('copyV15ReportBtn').addEventListener('click',()=>copyText($('v15ReportOutput').value));

// v1.6 Intelligence & Workflow Engine
function v16Report(value){$('v16ReportOutput').value=value;$('v16CopyReportBtn').disabled=!String(value).trim();}
function v16Duration(h){const a=parseTimestamp(h.start),b=parseTimestamp(h.end);return a!==null&&b!==null&&b>=a?b-a:null;}
function v16Completeness(h){let n=0;['hook','quote','summary','caption','subtitle','cta'].forEach(k=>{if(String(h[k]||'').trim())n++;});if(Array.isArray(h.hashtags)&&h.hashtags.length)n++;return n/7;}
function v16Score(h){const hook=clampScore(h.viral_score),ret=clampScore(h.retention_score),complete=v16Completeness(h)*10,valid=timestampStatus(h).valid?10:0;const context=(String(h.quote||'').trim().split(/\s+/).filter(Boolean).length>=7&&String(h.summary||'').trim())?10:4;return Math.round((hook*.30+ret*.25+complete*.20+valid*.15+context*.10)*10);}
function v16Scoring(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const ranked=currentHooks.map((h,i)=>({h,i,score:v16Score(h)})).sort((a,b)=>b.score-a.score);const report='ADVANCED HOOK SCORING\nTotal kandidat: '+ranked.length+'\n\n'+ranked.map((x,i)=>`${i+1}. ${x.h.hook}\n   Skor gabungan: ${x.score}/100 | Hook AI: ${clampScore(x.h.viral_score)}/10 | Retensi AI: ${clampScore(x.h.retention_score)}/10`).join('\n\n')+'\n\nMetode: skor gabungan heuristik dari skor hook, retensi, kelengkapan metadata, validitas timestamp, dan konteks. Bukan pengukuran performa aktual.';$('v16ScoreOutput').textContent=report;v16Report(report);}
function v16Viral(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const items=(window.ahfsV15Selection&&window.ahfsV15Selection.length?window.ahfsV15Selection:currentHooks).slice(0,20);const ranked=items.map(h=>({h,score:v16Score(h),duration:v16Duration(h)})).sort((a,b)=>b.score-a.score);const report='VIRAL POTENTIAL INDICATORS\nKandidat dianalisis: '+ranked.length+'\n\n'+ranked.map((x,i)=>{const flags=[];if(!x.h.quote)flags.push('kutipan asli belum ada');if(!x.h.summary)flags.push('konteks perlu dilengkapi');if(x.duration===null)flags.push('timestamp perlu diverifikasi');if(x.duration!==null&&x.duration<8)flags.push('durasi sangat pendek');return `${i+1}. ${x.h.hook}\n   Indeks editorial: ${x.score}/100\n   Indikator: ${x.score>=80?'kuat':x.score>=60?'menengah':'perlu diperbaiki'}\n   Perlu ditinjau: ${flags.join(', ')||'cek visual, audio, dan payoff pada video asli'}`;}).join('\n\n')+'\n\nCatatan: tidak menggunakan data views, watch time, retention aktual, atau tren platform. Ini bukan prediksi viral.';$('v16ViralOutput').textContent=report;v16Report(report);}
function v16OptimizeDuration(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const target=Number($('v16TargetDuration').value);const ranked=currentHooks.map(h=>({h,d:v16Duration(h)})).filter(x=>x.d!==null).map(x=>({...x,delta:Math.abs(x.d-target)})).sort((a,b)=>a.delta-b.delta);const report=`TARGET DURASI: ${target} DETIK\nKandidat dengan timestamp valid: ${ranked.length}\n\n${ranked.slice(0,10).map((x,i)=>`${i+1}. ${x.h.hook}\n   ${x.h.start} – ${x.h.end} | ${x.d} detik | Selisih ${x.delta} detik`).join('\n\n')||'Tidak ada kandidat dengan rentang timestamp valid.'}\n\nSaran: pilih durasi yang mempertahankan satu gagasan utuh. Jangan memangkas jeda atau konteks yang diperlukan hanya demi memenuhi target.`;$('v16DurationOutput').textContent=report;v16Report(report);}
function v16Subtitle(){const raw=$('v16SubtitleText').value.trim()||(currentHooks[0]?(currentHooks[0].subtitle||currentHooks[0].quote||''):'');if(!raw)return toast('Tempel teks subtitle atau impor kandidat.');const words=raw.split(/\s+/).filter(Boolean);const chunks=[];for(let i=0;i<words.length;i+=5)chunks.push(words.slice(i,i+5).join(' '));const important=words.filter(w=>w.replace(/[^\p{L}\p{N}]/gu,'').length>=6).slice(0,8);const out='SUBTITLE DRAFT\n'+chunks.map((x,i)=>`${String(i+1).padStart(2,'0')}. ${x}`).join('\n')+'\n\nHIGHLIGHT WORDS\n'+(important.join(' · ')||'Tidak ada kata highlight otomatis.')+'\n\nCatatan: pembagian baris dan kata highlight bersifat saran berbasis teks. Cocokkan timing dengan audio di editor.';$('v16SubtitleOutput').textContent=out;$('v16SubtitleText').dataset.generated=out;v16Report(out);}
function v16Preset(){const p=$('v16Platform').value;const specs={"Facebook Reels":"Rasio 9:16; resolusi ekspor disarankan 1080 × 1920; format MP4; periksa area aman UI; gunakan caption dan cover yang jelas.","TikTok":"Rasio 9:16; resolusi ekspor disarankan 1080 × 1920; format MP4; subtitle kontras tinggi; sisakan ruang dari elemen UI.","Instagram Reels":"Rasio 9:16; resolusi ekspor disarankan 1080 × 1920; format MP4; cover harus terbaca di grid dan feed.","YouTube Shorts":"Rasio vertikal 9:16; resolusi ekspor disarankan 1080 × 1920; format MP4; judul ringkas dan subtitle mudah dibaca."};const out=`EXPORT PRESET — ${p}\n${specs[p]}\n\nCHECKLIST\n[ ] Verifikasi timestamp pada sumber asli\n[ ] Pastikan hak penggunaan konten\n[ ] Periksa subtitle dan ejaan\n[ ] Dengarkan audio sampai akhir\n[ ] Tonton hasil pada layar HP\n[ ] Pastikan tidak ada watermark yang tidak diinginkan\n\nCatatan: ini preset panduan umum, bukan jaminan kepatuhan terhadap spesifikasi platform yang dapat berubah.`;$('v16PresetOutput').textContent=out;v16Report(out);}
const V16_PROJECT_KEY='ahfs_v16_projects';
function v16GetProjects(){try{const x=JSON.parse(localStorage.getItem(V16_PROJECT_KEY)||'[]');return Array.isArray(x)?x:[];}catch{return [];}}
function v16RenderProjects(){const list=$('v16ProjectList'),projects=v16GetProjects();if(!projects.length){list.textContent='Belum ada snapshot proyek.';return;}list.innerHTML=projects.map(p=>`<div class="v16-project-row"><b>${escapeHtml(p.name)}</b> · ${p.hooks.length} klip <small>${escapeHtml(new Date(p.savedAt).toLocaleString())}</small><div class="v16-project-actions"><button class="secondary-btn" data-v16-load="${escapeHtml(p.id)}">BUKA</button> <button class="secondary-btn" data-v16-delete="${escapeHtml(p.id)}">HAPUS</button></div></div>`).join('');}
function v16SaveProject(){const name=$('v16ProjectName').value.trim()||$('videoTitle').value.trim()||'Proyek tanpa nama';const projects=v16GetProjects();const snapshot={id:'p'+Date.now(),name,savedAt:new Date().toISOString(),title:$('videoTitle').value,url:$('videoUrl').value,transcript:$('transcript').value,hooks:currentHooks,platform:$('targetPlatform').value};projects.unshift(snapshot);try{localStorage.setItem(V16_PROJECT_KEY,JSON.stringify(projects.slice(0,30)));v16RenderProjects();const msg=`Snapshot tersimpan: ${name}\nJumlah kandidat: ${currentHooks.length}\nMaksimal 30 snapshot disimpan pada browser/perangkat ini.`;$('v16ProjectList').insertAdjacentText('afterbegin',msg+'\n');v16Report(msg);toast('Snapshot proyek berhasil disimpan.');}catch(e){toast('Penyimpanan gagal. Ruang browser mungkin penuh.');}}
function v16ProjectAction(e){const load=e.target.closest('[data-v16-load]'),del=e.target.closest('[data-v16-delete]');if(!load&&!del)return;const id=(load||del).dataset[load?'v16Load':'v16Delete'];let projects=v16GetProjects();const p=projects.find(x=>x.id===id);if(!p)return;if(load){if(!confirm('Muat snapshot ini? Data layar saat ini akan diganti.'))return;$('videoTitle').value=p.title||'';$('videoUrl').value=p.url||'';$('transcript').value=p.transcript||'';$('targetPlatform').value=p.platform||'Facebook Reels';currentHooks=Array.isArray(p.hooks)?p.hooks:[];renderResults();refreshHookOptions();updateStats();updateTextMeta();saveState();toast('Snapshot berhasil dimuat.');}else{if(!confirm('Hapus snapshot proyek ini?'))return;projects=projects.filter(x=>x.id!==id);localStorage.setItem(V16_PROJECT_KEY,JSON.stringify(projects));v16RenderProjects();toast('Snapshot dihapus.');}}
function v16QualityControl(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');let issues=[];currentHooks.forEach((h,i)=>{const n=i+1,d=v16Duration(h);if(d===null)issues.push(`#${n}: timestamp tidak valid atau akhir lebih awal dari mulai`);else if(d<=0)issues.push(`#${n}: durasi nol`);else if(d>180)issues.push(`#${n}: durasi lebih dari 180 detik, tinjau target`);if(!String(h.quote||'').trim())issues.push(`#${n}: kutipan asli kosong`);if(!String(h.caption||'').trim())issues.push(`#${n}: caption kosong`);if(!String(h.cta||'').trim())issues.push(`#${n}: CTA kosong`);if(!Array.isArray(h.hashtags)||!h.hashtags.length)issues.push(`#${n}: hashtag kosong`);if((h.hashtags||[]).length>5)issues.push(`#${n}: hashtag lebih dari 5`);});const report=`QUALITY CONTROL REPORT\nKandidat diperiksa: ${currentHooks.length}\nTemuan: ${issues.length}\n\n${issues.join('\n')||'Tidak ditemukan masalah pada pemeriksaan otomatis.'}\n\nPemeriksaan ini hanya memvalidasi data yang tersedia. Pastikan ucapan, konteks, audio, dan visual cocok dengan video sumber.`;$('v16QcOutput').textContent=report;v16Report(report);}
$('v16ScoreBtn').addEventListener('click',v16Scoring);$('v16ViralBtn').addEventListener('click',v16Viral);$('v16DurationBtn').addEventListener('click',v16OptimizeDuration);$('v16SubtitleBtn').addEventListener('click',v16Subtitle);$('v16SubtitleCopyBtn').addEventListener('click',()=>copyText($('v16SubtitleOutput').textContent));$('v16PresetBtn').addEventListener('click',v16Preset);$('v16SaveProjectBtn').addEventListener('click',v16SaveProject);$('v16ProjectList').addEventListener('click',v16ProjectAction);$('v16QcBtn').addEventListener('click',v16QualityControl);$('v16CopyReportBtn').addEventListener('click',()=>copyText($('v16ReportOutput').value));v16RenderProjects();


// v1.7 Intelligence & Production System
function v17Report(value){
  $('v17ReportOutput').value=String(value||'');
  $('v17CopyReportBtn').disabled=!String(value||'').trim();
}
function v17Duration(h){const a=parseTimestamp(h.start),b=parseTimestamp(h.end);return a!==null&&b!==null&&b>a?b-a:null;}
function v17Score(h){
  const words=String(h.hook||'').trim().split(/\s+/).filter(Boolean);
  const quoteWords=String(h.quote||'').trim().split(/\s+/).filter(Boolean);
  const question=/\?|mengapa|kenapa|ternyata|rahasia|jangan|ternyata|how|why|secret|never/i.test(String(h.hook||''));
  const payoff=String(h.summary||'').trim().length>=45;
  const context=String(h.source_context||'').trim().length>15;
  const clarity=words.length>=4&&words.length<=16?10:words.length?6:0;
  const curiosity=question?10:6;
  const completeness=v16Completeness(h)*10;
  const quoteQuality=quoteWords.length>=8?10:quoteWords.length>=3?6:0;
  const timing=timestampStatus(h).valid?10:0;
  const base=clampScore(h.viral_score)*10*.25+clampScore(h.retention_score)*10*.20+clarity*.15+curiosity*.10+completeness*.10+quoteQuality*.05+(payoff?10:4)*.03+(context?10:4)*.02+timing*.10;
  return Math.round(Math.max(0,Math.min(100,base)));
}
function v17Intelligence(){
  if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');
  const rows=currentHooks.map((h,i)=>({h,i,score:v17Score(h)})).sort((a,b)=>b.score-a.score);
  const report='AI HOOK INTELLIGENCE\nKandidat dianalisis: '+rows.length+'\n\n'+rows.map((x,i)=>{
    const h=x.h,flags=[];
    if(String(h.hook||'').trim().split(/\s+/).length>16)flags.push('hook mungkin terlalu panjang');
    if(!h.quote)flags.push('kutipan asli belum ada');
    if(!h.summary)flags.push('payoff/konteks belum jelas');
    if(!timestampStatus(h).valid)flags.push('timestamp perlu verifikasi');
    return `${i+1}. ${h.hook}\n   Intelligence score: ${x.score}/100\n   Kekuatan: ${x.score>=80?'kuat':x.score>=60?'cukup':'perlu pengembangan'}\n   Catatan: ${flags.join('; ')||'periksa kecocokan hook dengan isi video asli'}`;
  }).join('\n\n')+'\n\nMetode: heuristik teks dan metadata kandidat. Tidak membaca video/audio dan bukan prediksi performa.';
  $('v17IntelligenceOutput').textContent=report;v17Report(report);
}
function v17Context(){
  if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');
  const rows=currentHooks.map((h,i)=>{
    const notes=[];
    if(!h.source_context)notes.push('konteks sumber sebelum/sesudah belum dicatat');
    if(!h.summary)notes.push('ringkasan belum tersedia');
    if(!h.quote)notes.push('kutipan asli kosong');
    if(!h.risk_note)notes.push('risiko pemotongan belum dijelaskan');
    if(!timestampStatus(h).valid)notes.push('timestamp tidak valid');
    if(String(h.quote||'').trim().split(/\s+/).length<5)notes.push('kutipan pendek: cek apakah kalimat utuh');
    return {h,i,notes};
  });
  const report='CONTEXT-AWARE CLIP AUDIT\nKandidat diperiksa: '+rows.length+'\nPerlu tinjauan konteks: '+rows.filter(x=>x.notes.length).length+'\n\n'+rows.map((x,i)=>`${i+1}. ${x.h.hook}\n   ${x.notes.length?x.notes.join(' | '):'Metadata konteks tersedia; tetap cek video sumber.'}`).join('\n\n')+'\n\nAudit ini mencari metadata yang hilang. Konteks audio/visual hanya dapat dikonfirmasi dengan menonton video asli.';
  $('v17ContextOutput').textContent=report;v17Report(report);
}
function v17Ranking(){
  if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');
  const count=$('v17RankCount').value;
  const rows=currentHooks.map(h=>({h,score:v17Score(h)})).sort((a,b)=>b.score-a.score);
  const shown=count==='all'?rows:rows.slice(0,Number(count));
  const report=`SMART VIRAL RANKING — ${count==='all'?'SEMUA KANDIDAT':'TOP '+count}\nKandidat tersedia: ${rows.length}\n\n${shown.map((x,i)=>`${i+1}. ${x.h.hook}\n   Ranking score: ${x.score}/100 | ${x.h.start} – ${x.h.end}`).join('\n\n')}\n\nRanking adalah prioritas editorial berdasarkan data kandidat. Tidak menggunakan analytics platform atau data performa aktual.`;
  $('v17RankingOutput').textContent=report;v17Report(report);
}
function v17Retention(){
  if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');
  const rows=currentHooks.map(h=>{
    const hook=String(h.hook||'').trim(),summary=String(h.summary||'').trim(),quote=String(h.quote||'').trim();
    let score=0;const factors=[];
    if(hook.length>=15&&hook.length<=110){score+=25;factors.push('pembuka cukup ringkas');}else factors.push('perbaiki kejelasan/panjang pembuka');
    if(/\?|kenapa|mengapa|bagaimana|ternyata|why|how|what/i.test(hook)){score+=15;factors.push('ada pemicu rasa penasaran');}
    if(quote.split(/\s+/).filter(Boolean).length>=8){score+=20;factors.push('kutipan memiliki substansi');}else factors.push('kutipan perlu diperiksa');
    if(summary.length>=45){score+=20;factors.push('ringkasan/payoff tersedia');}else factors.push('payoff belum cukup jelas');
    if(timestampStatus(h).valid){score+=10;factors.push('rentang waktu valid');}else factors.push('timestamp belum valid');
    if(h.source_context){score+=10;factors.push('konteks tercatat');}else factors.push('konteks perlu dilengkapi');
    return {h,score,factors};
  }).sort((a,b)=>b.score-a.score);
  const report='RETENTION INDICATORS\nKandidat dianalisis: '+rows.length+'\n\n'+rows.map((x,i)=>`${i+1}. ${x.h.hook}\n   Struktur indicator: ${x.score}/100\n   Faktor: ${x.factors.join('; ')}`).join('\n\n')+'\n\nIni bukan prediksi audience retention. Validasi dengan menonton klip dan memeriksa analytics setelah publikasi.';
  $('v17RetentionOutput').textContent=report;v17Report(report);
}
function v17Pack(){
  if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');
  const chosen=(window.ahfsV15Selection&&window.ahfsV15Selection.length?window.ahfsV15Selection:currentHooks.slice().sort((a,b)=>v17Score(b)-v17Score(a))).slice(0,20);
  const pack={app:'AI HOOK FINDER STUDIO',version:'1.7',created_at:new Date().toISOString(),source_title:$('videoTitle').value||'',platform:$('targetPlatform').value,notice:'Production brief only. Verify original video, timestamps, context, rights, audio and visuals before editing.',clips:chosen.map((h,i)=>({number:i+1,ranking_score:v17Score(h),...h,production_checklist:['Verify source timestamp','Check complete sentence and context','Confirm quote against original video','Create 9:16 edit if required','Synchronize subtitles to audio','Review audio and visual quality','Confirm usage rights before publishing']}))};
  const checklist=chosen.map((h,i)=>`CLIP ${String(i+1).padStart(2,'0')} — ${h.hook}\nScore: ${v17Score(h)}/100\nTimestamp: ${h.start} – ${h.end}\nQuote: ${h.quote}\nCaption: ${h.caption}\nSubtitle: ${h.subtitle}\nHashtags: ${(h.hashtags||[]).join(' ')}\nCTA: ${h.cta}\n\n[ ] Verify timestamp and context\n[ ] Confirm quote with original video\n[ ] Edit vertical 9:16 if needed\n[ ] Synchronize subtitles\n[ ] Check audio, visuals, and rights\n`).join('\n----------------------------------------\n\n');
  downloadBlob('ahfs-v1.7-production-pack.json',JSON.stringify(pack,null,2),'application/json;charset=utf-8');
  downloadBlob('ahfs-v1.7-production-checklist.txt',checklist,'text/plain;charset=utf-8');
  const msg=`Production Pack v1.7 berhasil dibuat.\nJumlah kandidat: ${chosen.length}\nFile: JSON metadata + TXT checklist.\nPaket ini bukan video hasil potong otomatis.`;
  $('v17PackOutput').textContent=msg;v17Report(msg);toast('Production Pack v1.7 dibuat.');
}
function v17Backup(){
  const backup={app:'AI HOOK FINDER STUDIO',version:'1.7',created_at:new Date().toISOString(),state:projectData(),projects:v16GetProjects()};
  downloadBlob('ahfs-v1.7-backup.json',JSON.stringify(backup,null,2),'application/json;charset=utf-8');
  $('v17BackupOutput').textContent=`Backup berhasil dibuat.\nKandidat aktif: ${currentHooks.length}\nSnapshot proyek: ${backup.projects.length}\nSimpan file di perangkat atau Drive.`;
  toast('Backup JSON berhasil dibuat.');
}
function v17RestoreFile(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const data=JSON.parse(reader.result);
      const state=data.state||data;
      if(!state||!Array.isArray(state.hooks))throw new Error('Struktur backup tidak dikenali atau tidak memiliki array hooks.');
      if(!confirm('Pulihkan backup ini? Data proyek yang sedang tampil akan diganti.'))return;
      const settings=state.settings||{};
      $('videoUrl').value=settings.videoUrl||state.videoUrl||'';
      $('videoTitle').value=settings.videoTitle||state.videoTitle||'';
      $('videoDuration').value=settings.videoDuration||state.videoDuration||'1–2 jam';
      $('transcript').value=state.transcript||'';
      $('aiResult').value=state.aiResult||'';
      ['targetPlatform','targetAudience','contentNiche','clipLength','outputLanguage','editStyle'].forEach(k=>{if(settings[k]!==undefined)$(k).value=settings[k];});
      currentHooks=state.hooks;
      transcriptChunks=Array.isArray(state.chunks)?state.chunks:[];
      activeChunkIndex=Number(state.activeChunkIndex)||0;
      if(Array.isArray(data.projects))localStorage.setItem(V16_PROJECT_KEY,JSON.stringify(data.projects.slice(0,30)));
      saveState();renderResults();updateStats();updateTextMeta();refreshHookOptions();v16RenderProjects();
      $('v17BackupOutput').textContent=`Restore berhasil.\nKandidat dipulihkan: ${currentHooks.length}\nSnapshot proyek: ${v16GetProjects().length}`;
      toast('Backup berhasil dipulihkan.');
    }catch(e){$('v17BackupOutput').textContent='Restore gagal: '+e.message;toast('File backup tidak valid.');}
  };
  reader.readAsText(file);
}
function v17FinalAudit(){
  if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');
  const findings=[];
  currentHooks.forEach((h,i)=>{
    const id=`#${i+1} ${h.hook||'(tanpa judul)'}`;
    if(!timestampStatus(h).valid)findings.push(`${id}: timestamp perlu diperbaiki`);
    const d=v17Duration(h);if(d!==null&&d>180)findings.push(`${id}: durasi ${d} detik, cek target platform`);
    if(!h.quote)findings.push(`${id}: kutipan asli kosong`);
    if(!h.caption)findings.push(`${id}: caption kosong`);
    if(!h.subtitle)findings.push(`${id}: subtitle belum tersedia`);
    if(!h.cta)findings.push(`${id}: CTA kosong`);
    if(!h.hashtags||!h.hashtags.length)findings.push(`${id}: hashtag kosong`);
    if((h.hashtags||[]).length>5)findings.push(`${id}: hashtag lebih dari 5`);
    if(!h.source_context)findings.push(`${id}: konteks sumber belum dicatat`);
    if(!h.risk_note)findings.push(`${id}: risiko editorial belum dicatat`);
  });
  const ready=currentHooks.length-findings.filter(x=>x.startsWith('#')).length;
  const report=`FINAL CLIP AUDIT — v1.7\nKandidat diperiksa: ${currentHooks.length}\nTemuan yang perlu ditinjau: ${findings.length}\n\n${findings.join('\n')||'Tidak ada kekurangan metadata yang terdeteksi.'}\n\nFINAL CHECKLIST MANUAL\n[ ] Putar video sumber pada setiap timestamp\n[ ] Pastikan kalimat dan konteks tidak terpotong\n[ ] Cocokkan subtitle dengan audio\n[ ] Periksa kualitas audio dan visual\n[ ] Pastikan hak penggunaan konten\n[ ] Tonton hasil edit sampai selesai\n\nCatatan: audit otomatis hanya memeriksa metadata dan format. Tidak dapat mengonfirmasi kualitas video/audio atau hak cipta.`;
  $('v17FinalAuditOutput').textContent=report;v17Report(report);
}
$('v17IntelligenceBtn').addEventListener('click',v17Intelligence);
$('v17ContextBtn').addEventListener('click',v17Context);
$('v17RankingBtn').addEventListener('click',v17Ranking);
$('v17RetentionBtn').addEventListener('click',v17Retention);
$('v17PackBtn').addEventListener('click',v17Pack);
$('v17BackupBtn').addEventListener('click',v17Backup);
$('v17RestoreBtn').addEventListener('click',()=>$('v17RestoreFile').click());
$('v17RestoreFile').addEventListener('change',e=>{v17RestoreFile(e.target.files&&e.target.files[0]);e.target.value='';});
$('v17FinalAuditBtn').addEventListener('click',v17FinalAudit);
$('v17CopyReportBtn').addEventListener('click',()=>copyText($('v17ReportOutput').value));


// v1.8 Advanced Transcript & Production Intelligence — local heuristics, no API.
function v18Report(value){$('v18ReportOutput').value=String(value||'');$('v18CopyReportBtn').disabled=!String(value||'').trim();}
function v18Transcript(){
 const raw=$('transcript').value.trim();if(!raw)return toast('Tempel transkrip terlebih dahulu.');
 const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean), words=raw.match(/[\p{L}\p{N}']+/gu)||[];
 const timed=lines.filter(x=>parseTranscriptTime(x)!==null).length;
 const questions=(raw.match(/[?？]/g)||[]).length;
 const triggers=(raw.match(/\b(ternyata|rahasia|jangan|kenapa|mengapa|bagaimana|bayangkan|akhirnya|masalah|solusi|secret|why|how|never|imagine|finally|problem|solution)\b/gi)||[]).length;
 const avg=lines.length?Math.round(words.length/lines.length*10)/10:0;
 const out=`ADVANCED TRANSCRIPT INTELLIGENCE\nBaris teks: ${lines.length}\nJumlah kata: ${words.length}\nBaris bertimestamp terbaca: ${timed}\nKalimat bertanda tanya: ${questions}\nKata/frasa pemicu terdeteksi: ${triggers}\nRata-rata kata per baris: ${avg}\n\nSaran editorial:\n${avg>24?'Pecah baris panjang menjadi unit gagasan yang lebih pendek.':'Periksa apakah tiap baris cukup konteks untuk dipahami.'}\n${timed?'Gunakan timestamp untuk menyusun kandidat, lalu verifikasi pada video asli.':'Tambahkan timestamp sumber agar titik potong dapat diperiksa.'}\nCatatan: analisis statistik teks, bukan pemahaman video/audio.`;
 $('v18TranscriptOutput').textContent=out;v18Report(out);
}
function v18Language(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const id=/\b(yang|dan|untuk|dengan|tidak|karena|kamu|saya|ini|itu|jangan|ternyata)\b/gi,en=/\b(the|and|for|with|not|because|you|this|that|never|secret|how|why)\b/gi;const rows=currentHooks.map((h,i)=>{const t=[h.hook,h.quote,h.summary].join(' '),a=(t.match(id)||[]).length,b=(t.match(en)||[]).length;const lang=a&&b?'Campuran ID/EN':a?'Indonesia':b?'English':'Tidak pasti / bahasa lain';return `${i+1}. ${h.hook}\n   Indikasi: ${lang} (ID ${a}, EN ${b})`;});const out='MULTI-LANGUAGE HOOK DETECTION\n'+rows.join('\n\n')+'\n\nCatatan: deteksi berbasis kata petunjuk sederhana; nama, istilah teknis, dan teks pendek dapat membuat hasil tidak pasti.';$('v18LanguageOutput').textContent=out;v18Report(out);}
function v18Peaks(){const text=$('transcript').value.trim();if(!text)return toast('Tempel transkrip terlebih dahulu.');const cues=[['EMOSI',/\b(sedih|takut|marah|bahagia|menangis|kecewa|fear|angry|happy|cry|shocked)\b/i],['KONFLIK',/\b(masalah|gagal|kesalahan|melawan|tantangan|problem|fail|mistake|challenge|conflict)\b/i],['KEJUTAN',/\b(ternyata|mengejutkan|rahasia|tidak disangka|unexpected|surprise|secret|shocking)\b/i],['PAYOFF',/\b(hasilnya|akhirnya|solusinya|berhasil|terbukti|result|finally|solution|worked)\b/i],['PERTANYAAN',/[?？]|\b(kenapa|mengapa|bagaimana|why|how)\b/i]];const rows=text.split(/\r?\n/).map((line,i)=>({line:line.trim(),i})).filter(x=>x.line).map(x=>({ ...x,labels:cues.filter(c=>c[1].test(x.line)).map(c=>c[0])})).filter(x=>x.labels.length);const out='EMOTION & STORY PEAKS\nBaris berpola menarik: '+rows.length+'\n\n'+(rows.map(x=>`${parseTranscriptTime(x.line)!==null?x.line.match(/^\s*[\[(]?((?:\d{1,2}:)?\d{1,2}:\d{2})/)[1]+' · ':`Baris ${x.i+1} · `}[${x.labels.join(', ')}] ${x.line}`).join('\n')||'Belum ada pola kata kunci yang terdeteksi.')+'\n\nCatatan: label berasal dari kata kunci; periksa emosi dan alur sebenarnya pada sumber.';$('v18PeakOutput').textContent=out;v18Report(out);}
function v18Sequence(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const rows=currentHooks.map((h,i)=>({h,i,t:parseTimestamp(h.start)})).sort((a,b)=>(a.t??Number.MAX_SAFE_INTEGER)-(b.t??Number.MAX_SAFE_INTEGER));const out='AUTOMATIC CLIP SEQUENCE\nUrutan disusun kronologis berdasarkan timestamp mulai.\n\n'+rows.map((x,i)=>`${i+1}. ${x.h.hook}\n   ${x.h.start||'Waktu tidak tersedia'} – ${x.h.end||'—'}${x.t===null?' · PERLU TIMESTAMP':''}`).join('\n\n')+'\n\nCatatan: susunan ini membantu alur produksi; bukan penggabungan atau pemotongan file video.';$('v18SequenceOutput').textContent=out;v18Report(out);downloadBlob('ahfs-v1.8-clip-sequence.txt',out,'text/plain;charset=utf-8');}
function v18Subtitle(){const style=$('v18SubtitleStyle').value;const guides={bold:'BOLD CREATOR\nFont: sans-serif tebal, 1–2 baris, maksimal 5–7 kata per baris.\nWarna: putih dengan outline gelap; sorot 1 kata kunci dengan warna aksen.\nPosisi: area tengah-bawah, hindari tombol UI platform.',clean:'CLEAN MINIMAL\nFont: sans-serif medium, ukuran konsisten, 1–2 baris.\nWarna: putih/off-white dengan bayangan lembut.\nPosisi: bawah-tengah dengan margin aman dan ruang visual.',podcast:'PODCAST HIGHLIGHT\nFont: sans-serif bold, pembicara dapat dibedakan secara konsisten.\nSorot kata penting per frasa, bukan setiap kata secara acak.\nJaga kontras dan jangan menutupi wajah.',cinematic:'CINEMATIC\nFont: sans-serif atau serif sederhana, ukuran sedang.\nGunakan baris pendek dan jeda sesuai ritme dialog.\nWarna netral, posisi aman, tanpa animasi berlebihan.'};const out=guides[style]+'\n\nCHECKLIST\n[ ] Sinkronkan setiap cue dengan audio asli\n[ ] Periksa ejaan dan tanda baca\n[ ] Pastikan kontras pada layar HP\n[ ] Uji area aman 9:16\n[ ] Jangan menutupi wajah atau informasi penting\n\nPanduan visual saja; tidak merender subtitle ke video.';$('v18SubtitleOutput').textContent=out;v18Report(out);}
function v18Analytics(){const n=currentHooks.length;if(!n)return toast('Impor kandidat terlebih dahulu.');const complete=currentHooks.filter(h=>v16Completeness(h)>=.99).length,valid=currentHooks.filter(h=>timestampStatus(h).valid).length,avg=Math.round(currentHooks.reduce((s,h)=>s+v17Score(h),0)/n),withCaption=currentHooks.filter(h=>String(h.caption||'').trim()).length,withContext=currentHooks.filter(h=>String(h.source_context||h.summary||'').trim()).length;const out=`PRODUCTION ANALYTICS DASHBOARD\nTotal kandidat: ${n}\nMetadata lengkap: ${complete}/${n} (${Math.round(complete/n*100)}%)\nTimestamp valid: ${valid}/${n} (${Math.round(valid/n*100)}%)\nMemiliki caption: ${withCaption}/${n}\nMemiliki konteks/ringkasan: ${withContext}/${n}\nRata-rata skor editorial: ${avg}/100\n\nPrioritas kerja:\n${valid<n?'1. Verifikasi timestamp kandidat.\n':''}${complete<n?'2. Lengkapi metadata kandidat.\n':''}${withContext<n?'3. Tambahkan konteks sumber.\n':''}${valid===n&&complete===n&&withContext===n?'Semua pemeriksaan metadata dasar terpenuhi; lanjutkan pemeriksaan manual video/audio.':''}\nCatatan: bukan analytics performa publikasi atau data penonton aktual.`;$('v18AnalyticsOutput').textContent=out;v18Report(out);}
function v18Workflow(){const out=`FULL WORKFLOW — AI HOOK FINDER STUDIO v1.8\n\nTAHAP 1 · SUMBER\n[ ] Catat judul, URL, durasi, dan izin penggunaan sumber\n[ ] Tempel transkrip yang memiliki timestamp\n[ ] Periksa urutan timestamp\n\nTAHAP 2 · ANALISIS\n[ ] Jalankan Advanced Transcript Intelligence\n[ ] Jalankan Multi-Language Hook Detection\n[ ] Jalankan Emotion & Story Peak Detection\n[ ] Gunakan ChatGPT/Claude secara manual untuk review kandidat bila diperlukan\n\nTAHAP 3 · SELEKSI & URUTAN\n[ ] Periksa skor dan ranking kandidat v1.7\n[ ] Audit konteks dan kutipan terhadap sumber asli\n[ ] Susun urutan klip berdasarkan timestamp\n[ ] Pilih durasi yang mempertahankan satu gagasan utuh\n\nTAHAP 4 · PRODUKSI\n[ ] Buat Production Pack\n[ ] Terapkan subtitle style guide\n[ ] Edit dan sinkronkan di editor video (mis. CapCut)\n[ ] Periksa format dan area aman platform\n\nTAHAP 5 · FINAL REVIEW\n[ ] Jalankan Final Clip Audit\n[ ] Tonton seluruh hasil edit\n[ ] Verifikasi audio, visual, caption, hashtag, dan CTA\n[ ] Pastikan hak penggunaan konten sebelum publikasi\n\nBatasan: aplikasi menyusun analisis teks, metadata, dan checklist; tidak mengunduh, memotong, atau merender video secara otomatis.`;$('v18WorkflowOutput').textContent=out;v18Report(out);downloadBlob('ahfs-v1.8-full-workflow.txt',out,'text/plain;charset=utf-8');}
$('v18TranscriptBtn').addEventListener('click',v18Transcript);
$('v18LanguageBtn').addEventListener('click',v18Language);
$('v18PeakBtn').addEventListener('click',v18Peaks);
$('v18SequenceBtn').addEventListener('click',v18Sequence);
$('v18SubtitleBtn').addEventListener('click',v18Subtitle);
$('v18AnalyticsBtn').addEventListener('click',v18Analytics);
$('v18WorkflowBtn').addEventListener('click',v18Workflow);
$('v18CopyReportBtn').addEventListener('click',()=>copyText($('v18ReportOutput').value));


// v1.9 Advanced Creator Intelligence — transparent local heuristics, no API.
function v19Report(s){$('v19ReportOutput').value=String(s||'');$('v19CopyReportBtn').disabled=!String(s||'').trim();}
function v19ScoreText(s){const t=String(s||'').trim(), words=t.match(/[\p{L}\p{N}']+/gu)||[];let score=0;if(words.length>=4&&words.length<=16)score+=30;else if(words.length>0)score+=15;if(/[!?]/.test(t))score+=15;if(/\b(jangan|rahasia|ternyata|kenapa|bagaimana|cara|stop|secret|why|how|mistake|never)\b/i.test(t))score+=30;if(/\b(kamu|anda|you|your)\b/i.test(t))score+=15;if(/\d/.test(t))score+=10;return Math.min(100,score);}
function v19Clip(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const rows=currentHooks.map((h,i)=>({h,i,score:Math.round((v17Score(h)*.45)+(v19ScoreText(h.hook)*.35)+((String(h.summary||h.source_context||'').length>25)?10:0)+(timestampStatus(h).valid?10:0))})).sort((a,b)=>b.score-a.score);const out='ADVANCED AI CLIP INTELLIGENCE\n'+rows.map((x,i)=>`${i+1}. ${x.h.hook}\n   Skor gabungan editorial: ${Math.min(100,x.score)}/100 · Timestamp ${timestampStatus(x.h).valid?'valid':'perlu diperiksa'}`).join('\n\n')+'\n\nSkor adalah heuristik untuk membantu prioritas review, bukan prediksi viral.';$('v19ClipOutput').textContent=out;v19Report(out);}
function v19Platform(){const platform=$('v19Platform').value;const presets={'Facebook Reels':'9:16 · Hook langsung pada 1–2 detik pertama · Caption singkat · CTA komentar atau follow · Periksa safe zone Reels.','YouTube Shorts':'9:16 · Janjikan satu manfaat spesifik · Pertahankan satu gagasan utama · Judul ringkas dan relevan.','TikTok':'9:16 · Pembuka terasa natural · Gunakan teks layar yang mudah dibaca · CTA percakapan yang relevan.','Instagram Reels':'9:16 · Visual pembuka kuat · Subtitle kontras · Caption ringkas · CTA simpan atau bagikan bila relevan.'};const out=`OPTIMASI ${platform}\n${presets[platform]}\n\nChecklist: verifikasi hak konten, subtitle, audio, area aman, dan durasi pada aplikasi editor sebelum publikasi.`;$('v19PlatformOutput').textContent=out;v19Report(out);}
function v19AB(){const a=$('v19HookA').value.trim(),b=$('v19HookB').value.trim();if(!a||!b)return toast('Isi Hook A dan Hook B terlebih dahulu.');const sa=v19ScoreText(a),sb=v19ScoreText(b),winner=sa===sb?'Skor setara — uji keduanya pada audiens yang sebanding.':sa>sb?'Hook A memiliki sinyal teks lebih kuat.':'Hook B memiliki sinyal teks lebih kuat.';const out=`SMART HOOK A/B REVIEW\nHook A: ${sa}/100\n${a}\n\nHook B: ${sb}/100\n${b}\n\n${winner}\n\nSkor bukan hasil eksperimen audiens. Validasi dengan pengujian publikasi yang terkontrol.`;$('v19ABOutput').textContent=out;v19Report(out);}
function v19Retention(){const raw=$('transcript').value.trim();if(!raw)return toast('Tempel transkrip terlebih dahulu.');const lines=raw.split(/\r?\n/).filter(x=>x.trim()),n=lines.length;const out=`AUDIENCE RETENTION STRATEGY\nBaris transkrip: ${n}\n\n0–3 detik: mulai dari pertanyaan, konflik, atau hasil paling menarik.\nBagian awal: jelaskan konteks tanpa intro panjang.\nBagian tengah: berikan perkembangan atau bukti baru secara berkala.\nBagian akhir: sampaikan payoff yang dijanjikan dan CTA singkat.\n\nReview transkrip: ${n>12?'Pilih beberapa titik perubahan gagasan; hindari penjelasan berulang.':'Pastikan konteks cukup dan tidak terburu-buru.'}\n\nIni rekomendasi editorial berbasis teks, bukan pengukuran retensi penonton aktual.`;$('v19RetentionOutput').textContent=out;v19Report(out);}
function v19Calendar(){const count=Number($('v19CalendarCount').value),hooks=currentHooks;if(!hooks.length)return toast('Impor kandidat terlebih dahulu.');const rows=Array.from({length:count},(_,i)=>{const h=hooks[i%hooks.length];return `${i+1}. Slot ${i+1} — ${h.hook}\n   Format: video vertikal 9:16 · CTA: sesuaikan dengan tujuan konten`;});const out='CONTENT CALENDAR DRAFT\n'+rows.join('\n\n')+'\n\nJadwal adalah draft slot, bukan rekomendasi jam terbaik berdasarkan analytics akun.';$('v19CalendarOutput').textContent=out;v19Report(out);downloadBlob('ahfs-v1.9-content-calendar.txt',out,'text/plain;charset=utf-8');}
function v19Export(type){if(!currentHooks.length)return toast('Tidak ada kandidat untuk diekspor.');const data={version:'1.9',exportedAt:new Date().toISOString(),note:'Metadata kandidat; tidak termasuk file video.',candidates:currentHooks};const content=type==='json'?JSON.stringify(data,null,2):['AI HOOK FINDER STUDIO v1.9 — BATCH EXPORT','',...currentHooks.map((h,i)=>`${i+1}. ${h.hook}\nTimestamp: ${h.start||'—'} – ${h.end||'—'}\nCaption: ${h.caption||'—'}\nSummary: ${h.summary||'—'}`)].join('\n\n');downloadBlob(`ahfs-v1.9-batch-export.${type}`,content,type==='json'?'application/json':'text/plain;charset=utf-8');$('v19ExportOutput').textContent=`Ekspor ${type.toUpperCase()} dibuat untuk ${currentHooks.length} kandidat.`;v19Report($('v19ExportOutput').textContent);}
function v19Monitor(){const ids=['v19ClipBtn','v19PlatformBtn','v19ABBtn','v19RetentionBtn','v19CalendarBtn','v19JsonBtn','v19TxtBtn','v19MonitorBtn'];const missing=ids.filter(id=>!$(id));let storage='tersedia';try{localStorage.setItem('ahfs_v19_monitor','ok');localStorage.removeItem('ahfs_v19_monitor');}catch(e){storage='tidak tersedia / dibatasi browser';}const out=`SYSTEM PERFORMANCE MONITOR\nTombol modul terpasang: ${ids.length-missing.length}/${ids.length}\nKandidat aktif: ${currentHooks.length}\nLocal storage: ${storage}\nBrowser: ${navigator.userAgent.includes('Android')?'Android':'perangkat/browser lain'}\n\n${missing.length?'Elemen hilang: '+missing.join(', '):'Pemeriksaan elemen dasar: OK'}\nCatatan: pemeriksaan ringan di sisi browser, bukan benchmark kecepatan atau audit keamanan.`;$('v19MonitorOutput').textContent=out;v19Report(out);}
$('v19ClipBtn').addEventListener('click',v19Clip);$('v19PlatformBtn').addEventListener('click',v19Platform);$('v19ABBtn').addEventListener('click',v19AB);$('v19RetentionBtn').addEventListener('click',v19Retention);$('v19CalendarBtn').addEventListener('click',v19Calendar);$('v19JsonBtn').addEventListener('click',()=>v19Export('json'));$('v19TxtBtn').addEventListener('click',()=>v19Export('txt'));$('v19MonitorBtn').addEventListener('click',v19Monitor);$('v19CopyReportBtn').addEventListener('click',()=>copyText($('v19ReportOutput').value));


// v2.0 FINAL — consolidated workflow and local project utilities.
function v20Report(s){$('v20ReportOutput').value=String(s||'');$('v20CopyReportBtn').disabled=!String(s||'').trim();}
function v20Dashboard(){const n=currentHooks.length,valid=currentHooks.filter(h=>timestampStatus(h).valid).length,complete=currentHooks.filter(h=>v16Completeness(h)>=.99).length;const out=`UNIFIED WORKFLOW DASHBOARD\nKandidat aktif: ${n}\nTimestamp valid: ${valid}/${n}\nMetadata lengkap: ${complete}/${n}\n\nTahap kerja: sumber → analisis → seleksi → production pack → edit manual → audit final.\n\n${n?'Data kandidat tersedia. Lanjutkan pemeriksaan editorial dan video asli.':'Belum ada kandidat. Impor kandidat dari modul utama terlebih dahulu.'}\nCatatan: ringkasan lokal, bukan status publikasi platform.`;$('v20DashboardOutput').textContent=out;v20Report(out);}
function v20Production(){if(!currentHooks.length)return toast('Impor kandidat terlebih dahulu.');const list=currentHooks.slice(0,20);const out=`20-CLIP PRODUCTION SYSTEM\nKandidat tersedia: ${currentHooks.length}\nMasuk paket: ${list.length}\n\n`+list.map((h,i)=>`${i+1}. ${h.hook||'(tanpa hook)'}\nTimestamp: ${h.start||'—'} – ${h.end||'—'}\nCaption: ${h.caption||'Belum ada'}\nCTA: ${h.cta||'Perlu dibuat'}\nHashtag: ${(h.hashtags||[]).join(' ')||'Perlu dibuat'}`).join('\n\n')+'\n\nPaket ini berisi metadata, bukan file video hasil render.';$('v20ProductionOutput').textContent=out;v20Report(out);downloadBlob('ahfs-v2.0-production-pack.txt',out,'text/plain;charset=utf-8');}
function v20Projects(){const key=typeof V16_PROJECT_KEY!=='undefined'?V16_PROJECT_KEY:'ahfs_v16_projects';let projects=[];try{projects=JSON.parse(localStorage.getItem(key)||'[]');}catch(e){}return {key,projects:Array.isArray(projects)?projects:[]};}
function v20SaveProject(){const name=$('v20ProjectName').value.trim()||`Snapshot ${new Date().toLocaleString('id-ID')}`;const {key,projects}=v20Projects();projects.unshift({id:'v20-'+Date.now(),name,createdAt:new Date().toISOString(),hooks:currentHooks});try{localStorage.setItem(key,JSON.stringify(projects.slice(0,30)));$('v20ProjectOutput').textContent=`Snapshot tersimpan: ${name}\nKandidat: ${currentHooks.length}\nTotal snapshot: ${Math.min(projects.length,30)}`;v20Report($('v20ProjectOutput').textContent);}catch(e){toast('Penyimpanan browser tidak tersedia.');}}
function v20ListProjects(){const {projects}=v20Projects();const out=projects.length?projects.map((x,i)=>`${i+1}. ${x.name||'Tanpa nama'} · ${(x.hooks||[]).length} kandidat`).join('\n'):'Belum ada snapshot tersimpan.';$('v20ProjectOutput').textContent=out;v20Report(out);}
function v20Preset(){const platform=$('v20Preset').value;const data={'Facebook Reels':'Vertikal 9:16; hook langsung; caption ringkas; CTA komentar/follow; cek safe zone.','YouTube Shorts':'Vertikal 9:16; satu gagasan utama; judul spesifik; payoff jelas; cek kebijakan Shorts.','TikTok':'Vertikal 9:16; pembuka natural; subtitle mudah dibaca; CTA percakapan; cek tren dan kebijakan terkini.','Instagram Reels':'Vertikal 9:16; visual pembuka kuat; subtitle kontras; caption ringkas; CTA simpan/bagikan bila relevan.'};const out=`GLOBAL PLATFORM PRESET — ${platform}\n${data[platform]}\n\nPreset adalah checklist editorial umum. Periksa spesifikasi dan kebijakan terbaru di platform sebelum publikasi.`;$('v20PresetOutput').textContent=out;v20Report(out);}
function v20Backup(){const payload={app:'AI HOOK FINDER STUDIO',version:'2.0 FINAL',createdAt:new Date().toISOString(),candidates:currentHooks,projects:v20Projects().projects};downloadBlob('ahfs-v2.0-final-backup.json',JSON.stringify(payload,null,2),'application/json');const out=`Backup dibuat.\nKandidat: ${currentHooks.length}\nSnapshot proyek: ${payload.projects.length}\nSimpan file JSON di perangkat atau penyimpanan aman.`;$('v20BackupOutput').textContent=out;v20Report(out);}
function v20Restore(file){if(!file)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||!Array.isArray(d.candidates))throw new Error('Struktur backup tidak dikenali');currentHooks=d.candidates; if(Array.isArray(d.projects)){const {key}=v20Projects();localStorage.setItem(key,JSON.stringify(d.projects.slice(0,30)));}saveState();renderResults();updateStats();updateTextMeta();refreshHookOptions();v16RenderProjects();const out=`Restore selesai.\nKandidat dipulihkan: ${currentHooks.length}\nSnapshot proyek: ${(d.projects||[]).length}\nPeriksa kembali data setelah pemulihan.`;$('v20BackupOutput').textContent=out;v20Report(out);toast('Backup v2.0 berhasil dipulihkan.');}catch(e){$('v20BackupOutput').textContent='Restore gagal: '+e.message;toast('Backup tidak valid.');}};r.readAsText(file);}
function v20Diagnostics(){const required=['v20DashboardBtn','v20ProductionBtn','v20SaveProjectBtn','v20ListProjectBtn','v20PresetBtn','v20BackupBtn','v20DiagnosticsBtn','v20GuideBtn'];const missing=required.filter(id=>!$(id));let storage='OK';try{localStorage.setItem('ahfs_v20_test','1');localStorage.removeItem('ahfs_v20_test');}catch(e){storage='DIBATASI';}const out=`FINAL SYSTEM DIAGNOSTICS\nModul tombol: ${required.length-missing.length}/${required.length} terdeteksi\nPenyimpanan lokal: ${storage}\nKandidat aktif: ${currentHooks.length}\nJavaScript aktif: OK (fungsi diagnostik berjalan)\nElemen hilang: ${missing.length?missing.join(', '):'Tidak ada'}\n\nPemeriksaan ini bukan audit keamanan, benchmark, atau pengujian lintas-browser menyeluruh.`;$('v20DiagnosticsOutput').textContent=out;v20Report(out);}
function v20Guide(){const out=`PANDUAN PENGGUNA — AI HOOK FINDER STUDIO v2.0 FINAL\n\n1. Siapkan transkrip video dan timestamp yang sudah diperiksa.\n2. Impor atau masukkan kandidat melalui modul utama.\n3. Jalankan analisis hook, konteks, bahasa, emosi, dan ranking.\n4. Tinjau kandidat; jangan mengandalkan skor heuristik sebagai prediksi viral.\n5. Susun maksimal 20 kandidat dalam Production System.\n6. Buat caption, subtitle, hashtag, CTA, dan preset platform.\n7. Ekspor metadata atau backup JSON secara berkala.\n8. Edit video secara manual di editor pilihan.\n9. Jalankan Final Clip Audit dan tonton hasil akhir.\n10. Pastikan hak penggunaan konten dan kebijakan platform sebelum publikasi.\n\nPENYIMPANAN: data lokal dapat terikat pada browser/perangkat. Ekspor backup untuk menghindari kehilangan data.\nBATASAN: tanpa API; tidak mengambil video/transkrip YouTube secara otomatis, tidak memotong/merender video, dan tidak membaca analytics akun.`;$('v20GuideOutput').textContent=out;v20Report(out);downloadBlob('AI-HOOK-FINDER-STUDIO-v2.0-USER-GUIDE.txt',out,'text/plain;charset=utf-8');}
$('v20DashboardBtn').addEventListener('click',v20Dashboard);$('v20ProductionBtn').addEventListener('click',v20Production);$('v20SaveProjectBtn').addEventListener('click',v20SaveProject);$('v20ListProjectBtn').addEventListener('click',v20ListProjects);$('v20PresetBtn').addEventListener('click',v20Preset);$('v20BackupBtn').addEventListener('click',v20Backup);$('v20RestoreFile').addEventListener('change',e=>{v20Restore(e.target.files&&e.target.files[0]);e.target.value='';});$('v20DiagnosticsBtn').addEventListener('click',v20Diagnostics);$('v20GuideBtn').addEventListener('click',v20Guide);$('v20CopyReportBtn').addEventListener('click',()=>copyText($('v20ReportOutput').value));
