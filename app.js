// Shared by the browser (live sliders) and build.js (pre-rendered HTML for search engines).
const KIDS = 2.4e9, PER_HOME = 2.5, HOMES = KIDS / PER_HOME, NIGHT_S = 31 * 3600;
const REINDEER_PULL_KG = 300, REINDEER_ON_EARTH = 5e6, EIFFEL_T = 10100, COOKIE_KCAL = 100;

function calc(L, d = 1, w = 1, p = 20) {
  const big = v => new Intl.NumberFormat(L, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 }).format(v);
  const num = (v, f = 0) => new Intl.NumberFormat(L, { maximumFractionDigits: f }).format(v);
  const usd = v => new Intl.NumberFormat(L, { style: "currency", currency: "USD", notation: "compact", compactDisplay: "long", minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(v);
  const usd0 = v => new Intl.NumberFormat(L, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);
  const perSec = HOMES / NIGHT_S, speed = perSec * d; // km/s
  const kg = KIDS * w, reindeer = kg / REINDEER_PULL_KG, total = KIDS * p, kcal = HOMES * COOKIE_KCAL;
  return {
    kids: big(KIDS), homes: big(HOMES), perSec: num(perSec), ms: num(1000 / perSec, 3),
    d: num(d, 1), speed: num(speed), mach: num(speed * 1000 / 343), laps: num(speed / 40075, 2),
    light: num(speed / 299792 * 100, 1),
    w: num(w, 1), tonnes: big(kg / 1000), eiffel: num(kg / 1000 / EIFFEL_T), reindeer: big(reindeer),
    times: num(reindeer / REINDEER_ON_EARTH, 1),
    p: usd0(p), total: usd(total), years: num(total / 31557600),
    cookies: big(HOMES), kcal: big(kcal), foodYears: big(kcal / 2000 / 365)
  };
}

// html=true wraps numbers for highlighting; strings and numbers are our own, not user input.
const fill = (s, V, html) => s.replace(/\{(\w+)\}/g, (_, k) => html ? `<span class="n">${V[k]}</span>` : V[k]);

if (typeof module !== "undefined") module.exports = { calc, fill };

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const L = document.documentElement.lang, T = I18N[L], BASE = "/";

  // Root page (English, x-default): send first-time visitors to their language once per session.
  if (L === "en" && !sessionStorage.picked) {
    const q = new URLSearchParams(location.search).get("lang"); // old ?lang= links
    const nav = (navigator.languages || [navigator.language]).map(x => x.slice(0, 2)).find(x => I18N[x]);
    const to = q || nav;
    if (to && to !== "en" && I18N[to]) { sessionStorage.picked = 1; location.replace(BASE + to + "/"); }
  }
  sessionStorage.picked = 1;

  const render = () => {
    const V = calc(L, +$("d").value, +$("w").value, +$("p").value);
    document.querySelectorAll("[data-t]").forEach(el => el.innerHTML = fill(T[el.dataset.t], V, true));
  };
  const track = (name, params) => window.gtag && gtag("event", name, params);
  ["d", "w", "p"].forEach(id => {
    $(id).oninput = render;
    $(id).onchange = () => track("slider_change", { slider: { d: "distance", w: "gift_weight", p: "gift_price" }[id], value: +$(id).value });
  });
  document.querySelectorAll(".share a").forEach(a => a.onclick = () => track("share", { method: a.textContent, content_type: "page" }));
  $("lang").onchange = e => (track("select_language", { language: e.target.value }), location.href = BASE + (e.target.value === "en" ? "" : e.target.value + "/"));

  $("launch").onclick = () => {
    track("launch_sleigh");
    const s = $("sleigh");
    s.classList.remove("go"); $("boom").style.display = "none"; s.textContent = "🦌🦌🛷🎅";
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("go")));
    setTimeout(() => { s.classList.remove("go"); s.textContent = "🔥🔥💨💨"; $("boom").style.display = "block"; }, 1300);
  };

  const url = location.origin + location.pathname;
  $("share").onclick = async () => {
    if (navigator.share) track("share", { method: "native", content_type: "page" }); // else copy click tracks it
    if (navigator.share) { try { await navigator.share({ title: T.seoTitle, text: T.shareText, url }); } catch {} }
    else $("copy").click();
  };
  $("copy").onclick = async () => {
    track("share", { method: "copy_link", content_type: "page" });
    await navigator.clipboard.writeText(url);
    $("copy").textContent = T.copied;
    setTimeout(render, 1500);
  };

  // Snow
  const c = $("snow"), g = c.getContext("2d"), flakes = [];
  const size = () => { c.width = innerWidth; c.height = innerHeight; };
  size(); addEventListener("resize", size);
  for (let i = 0; i < 120; i++) flakes.push({ x: Math.random() * c.width, y: Math.random() * c.height, r: 1 + Math.random() * 3, s: .5 + Math.random() });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  (function fall() {
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = "rgba(255,255,255,.8)";
    for (const f of flakes) {
      if (!reduce) { f.y += f.s; f.x += Math.sin(f.y / 40) * .3; if (f.y > c.height) { f.y = -5; f.x = Math.random() * c.width; } }
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill();
    }
    if (!reduce) requestAnimationFrame(fall);
  })();
}
