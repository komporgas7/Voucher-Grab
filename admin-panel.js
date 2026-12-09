let pinAdmin = "";   // hanya di memori, hilang saat halaman ditutup atau klik Keluar
let daftarKode = [];

const periodeDefault = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }).slice(0, 7);
$("periode").value = periodeDefault();

function teksStop(on) {
  $("stopInfo").textContent = on
    ? "ON: permintaan dihentikan. Dashboard menampilkan pesan voucher tidak tersedia."
    : "OFF: permintaan berjalan normal.";
}

$("formLogin").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("btnLogin");
  btn.disabled = true; btn.textContent = "Memeriksa...";
  $("loginErr").innerHTML = "";
  try {
    const ok = await rpc("check_admin", { p_pin: $("pin").value });
    if (ok !== true) throw new Error("PIN admin salah.");
    pinAdmin = $("pin").value;
    $("pin").value = "";
    const [s] = await rpc("get_stats");
    $("toggleStop").checked = s.stop === true;
    teksStop(s.stop === true);
    $("formLogin").hidden = true;
    $("adminArea").hidden = false;
  } catch (err) {
    $("loginErr").innerHTML = `<p class="err">${esc(err.message)}</p>`;
  }
  btn.disabled = false; btn.textContent = "Login";
});

$("toggleStop").addEventListener("change", async e => {
  const el = e.target, want = el.checked;
  el.disabled = true; $("stopErr").innerHTML = "";
  try {
    el.checked = (await rpc("set_stop", { p_pin: pinAdmin, p_stop: want })) === true;
  } catch (err) {
    el.checked = !want;
    $("stopErr").innerHTML = `<p class="err">${esc(err.message)}</p>`;
  }
  teksStop(el.checked);
  el.disabled = false;
});

$("btnKeluar").addEventListener("click", () => {
  pinAdmin = ""; daftarKode = [];
  $("formUpload").reset(); $("preview").textContent = ""; $("hasil").innerHTML = ""; $("stopErr").innerHTML = "";
  $("periode").value = periodeDefault();
  $("btnUpload").disabled = true;
  $("adminArea").hidden = true;
  $("formLogin").hidden = false;
});

function bacaKode(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const delim = [";", "\t", ","].find(d => lines[0].includes(d)) || ",";
  const cells = l => l.split(delim).map(c => c.trim().replace(/^"|"$/g, "").trim());
  let idx = cells(lines[0]).map(c => c.toLowerCase()).indexOf("kode"), start = 1;
  if (idx < 0) { idx = 0; start = 0; }
  return [...new Set(lines.slice(start).map(l => cells(l)[idx] || "").filter(Boolean))];
}

$("file").addEventListener("change", async e => {
  const f = e.target.files[0];
  daftarKode = [];
  $("hasil").innerHTML = "";
  if (f) daftarKode = bacaKode(await f.text());
  $("preview").textContent = daftarKode.length
    ? daftarKode.length + " kode terbaca. Contoh: " + daftarKode.slice(0, 3).join(", ")
    : (f ? "Tidak ada kode terbaca. Periksa isi file." : "");
  $("btnUpload").disabled = !daftarKode.length;
});

$("formUpload").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("btnUpload");
  btn.disabled = true; btn.textContent = "Mengupload...";
  $("hasil").innerHTML = "";
  try {
    const [r] = await rpc("import_vouchers", { p_pin: pinAdmin, p_periode: $("periode").value, p_kode: daftarKode });
    $("hasil").innerHTML = `<p class="ok">${r.ditambah} kode ditambahkan untuk ${esc($("periode").value)}.${r.dilewati ? " " + r.dilewati + " dilewati karena sudah ada." : ""}</p>`;
    $("file").value = ""; $("preview").textContent = ""; daftarKode = [];
  } catch (err) {
    $("hasil").innerHTML = `<p class="err">${esc(err.message)}</p>`;
    btn.disabled = !daftarKode.length;
  }
  btn.textContent = "Upload voucher";
});

window.adminSiap = true;   // penanda bahwa file ini selesai dimuat
