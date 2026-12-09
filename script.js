/* ISI DENGAN DATA PROJECT SUPABASE KAMU (Project Settings > API) */
const SUPABASE_URL = "https://oytdpkirlrlgmwnrkwqa.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_TOBFgH3rVqZ51aZl_pllkg_9O_wk7iK";

/* Warna kartu Sisa: hijau saat >= HIJAU, makin merah mendekati MERAH, merah penuh saat <= MERAH */
const MERAH = 10, HIJAU = 30;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function rpc(fn, args) {
  if (SUPABASE_URL.includes("XXXX")) throw new Error("Isi SUPABASE_URL dan SUPABASE_ANON_KEY di index.html terlebih dahulu.");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY },
    body: JSON.stringify(args || {})
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error((body && body.message) || "Terjadi kesalahan. Coba lagi.");
  return body;
}

const bulanIni = new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
$("totalLbl").textContent = "Voucher " + bulanIni;

function warnaSisa(n) {
  const t = Math.min(1, Math.max(0, (n - MERAH) / (HIJAU - MERAH)));   // 0 = merah, 1 = hijau
  const h = Math.round(t * 130);
  return { solid: `hsl(${h} 75% 42%)`, soft: `hsl(${h} 80% 45% / ${0.08 + (1 - t) * 0.14})` };
}

async function loadStats() {
  try {
    const [s] = await rpc("get_stats");
    $("total").textContent = s.total;
    $("sisa").textContent = s.sisa;
    const c = warnaSisa(s.sisa), card = $("sisaCard");
    card.style.borderLeftColor = c.solid; card.style.background = c.soft; $("sisa").style.color = c.solid;
  } catch (e) { $("hasil").innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

$("formAmbil").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("btnAmbil"); btn.disabled = true; btn.textContent = "Mengambil...";
  $("hasil").innerHTML = "";
  try {
    const kode = await rpc("claim_voucher", {
      p_nama: $("nama").value, p_tujuan: $("tujuan").value, p_keperluan: $("keperluan").value
    });
    $("hasil").innerHTML = `<div class="result"><small>Kode voucher kamu</small><code id="kode">${esc(kode)}</code><button type="button" class="ghost" id="btnSalin">Salin kode</button></div>`;
    $("btnSalin").onclick = async () => {
      try { await navigator.clipboard.writeText(kode); $("btnSalin").textContent = "Tersalin"; } catch (_) { $("btnSalin").textContent = "Salin manual"; }
    };
    $("tujuan").value = ""; $("keperluan").value = "";
    loadStats();
  } catch (err) {
    $("hasil").innerHTML = `<p class="err">${esc(err.message)}</p>`;
    loadStats();
  }
  btn.disabled = false; btn.textContent = "Ambil Kode";
});

$("formHist").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("btnHist"); btn.disabled = true;
  try {
    const rows = await rpc("get_history", { p_nama: $("namaHist").value });
    $("hist").innerHTML = rows.length
      ? "<ul>" + rows.map(r => `<li><code>${esc(r.kode)}</code><small>${esc(r.tujuan)} · ${esc(r.keperluan)}</small><small>${new Date(r.diambil_pada).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}</small></li>`).join("") + "</ul>"
      : `<p class="empty">Belum ada kode yang diambil oleh "${esc($("namaHist").value.trim())}" bulan ini.</p>`;
  } catch (err) { $("hist").innerHTML = `<p class="err">${esc(err.message)}</p>`; }
  btn.disabled = false;
});

loadStats();
