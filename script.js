/* Tampilan kartu:
   - sisa di atas AMBANG   : "Voucher Tersedia" (hijau)
   - sisa <= AMBANG        : "Voucher Hampir Habis !" (kuning, makin merah mendekati MERAH)
   - sisa 0                : "Voucher Habis"
   - admin menyalakan stop : pesan mohon maaf, tombol Ambil Kode dinonaktifkan */
const AMBANG = 20, MERAH = 10;

const bulanIni = new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
let blokir = false;

function tampilStatus(s) {
  let hue, label, angka = String(s.sisa), sub = `dari ${s.total} voucher ${bulanIni}`;
  blokir = false;
  if (s.stop) {
    hue = 0; label = "Mohon Maaf, Voucher Sedang Tidak Tersedia / Sedang Limit"; angka = ""; sub = ""; blokir = true;
  } else if (s.sisa <= 0) {
    hue = 0; label = "Voucher Habis"; blokir = true;
  } else if (s.sisa <= AMBANG) {
    hue = Math.round(Math.min(1, Math.max(0, (s.sisa - MERAH) / (AMBANG - MERAH))) * 60);
    label = "Voucher Hampir Habis !";
  } else {
    hue = 130; label = "Voucher Tersedia";
  }
  const solid = `hsl(${hue} 75% 40%)`;
  const card = $("statusCard");
  card.style.borderLeftColor = solid;
  card.style.background = `hsl(${hue} 80% 45% / .1)`;
  $("statusLbl").textContent = label;
  $("statusSub").textContent = sub;
  $("statusNum").textContent = angka;
  $("statusNum").style.color = solid;
  $("btnAmbil").disabled = blokir;
}

async function loadStats() {
  try {
    const [s] = await rpc("get_stats");
    tampilStatus(s);
  } catch (e) {
    $("statusLbl").textContent = "Data voucher belum bisa dimuat";
    $("statusSub").textContent = e.message;
  }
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
  } catch (err) {
    $("hasil").innerHTML = `<p class="err">${esc(err.message)}</p>`;
  }
  await loadStats();
  btn.disabled = blokir; btn.textContent = "Ambil Kode";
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
