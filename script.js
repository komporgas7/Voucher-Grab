/* Tampilan kartu (database hanya mengirim status, tidak ada angka voucher):
   - tersedia      : "Voucher Tersedia" (hijau)
   - hampir_habis  : "Voucher Hampir Habis !" (kuning)
   - kritis        : "Voucher Hampir Habis !" (merah)
   - habis         : "Voucher Habis"
   - stop admin    : pesan mohon maaf, tombol Ambil Kode dinonaktifkan
   Batas angka (20 dan 10) diatur di setup-status.sql */
let blokir = false;

function tampilStatus(s) {
  let hue, label;
  blokir = false;
  if (s.stop) {
    hue = 0; label = "Mohon Maaf, Voucher Sedang Tidak Tersedia / Sedang Limit"; blokir = true;
  } else if (s.status === "habis") {
    hue = 0; label = "Voucher Habis"; blokir = true;
  } else if (s.status === "kritis") {
    hue = 0; label = "Voucher Hampir Habis !";
  } else if (s.status === "hampir_habis") {
    hue = 40; label = "Voucher Hampir Habis !";
  } else {
    hue = 130; label = "Voucher Tersedia";
  }
  const solid = `hsl(${hue} 75% 40%)`;
  const card = $("statusCard");
  card.style.borderLeftColor = solid;
  card.style.background = `hsl(${hue} 80% 45% / .1)`;
  $("statusLbl").textContent = label;
  $("btnAmbil").disabled = blokir;
}

async function loadStats() {
  try {
    const [s] = await rpc("get_stats");
    tampilStatus(s);
  } catch (e) {
    $("statusLbl").textContent = "Data voucher belum bisa dimuat";
    console.error(e);
  }
}

function tampilKode(daftar, box) {
  const list = Array.isArray(daftar) ? daftar : [daftar], multi = list.length > 1;
  box.innerHTML = `<div class="result${multi ? " multi" : ""}"><small>${multi ? list.length + " kode voucher kamu" : "Kode voucher kamu"}</small>` +
    (multi ? "<ul>" + list.map(k => `<li><code>${esc(k)}</code></li>`).join("") + "</ul>" : `<code>${esc(list[0])}</code>`) +
    `<button type="button" class="ghost">${multi ? "Salin semua" : "Salin kode"}</button></div>`;
  const btn = box.querySelector("button");
  btn.onclick = async () => {
    try { await navigator.clipboard.writeText(list.join("\n")); btn.textContent = "Tersalin"; } catch (_) { btn.textContent = "Salin manual"; }
  };
}

$("formAmbil").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("btnAmbil"); btn.disabled = true; btn.textContent = "Mengambil...";
  $("hasil").innerHTML = "";
  try {
    const kode = await rpc("claim_voucher", {
      p_nama: $("nama").value, p_tujuan: $("tujuan").value, p_keperluan: $("keperluan").value
    });
    tampilKode(kode, $("hasil"));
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
