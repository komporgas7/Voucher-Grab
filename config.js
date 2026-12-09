/* ISI DENGAN DATA PROJECT SUPABASE KAMU (Project Settings > API) */
const SUPABASE_URL = "https://XXXX.supabase.co";
const SUPABASE_ANON_KEY = "ISI_ANON_PUBLIC_KEY";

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
