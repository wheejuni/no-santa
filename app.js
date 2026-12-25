// Core constants for the Santa‑myth calculator
const KIDS = 2.4e9,
      PER_HOME = 2.5,
      HOMES = KIDS / PER_HOME,
      NIGHT_S = 31 * 3600; // seconds of Christmas night (time‑zones)

const REINDEER_PULL_KG = 300,
      REINDEER_ON_EARTH = 5e6,
      EIFFEL_T = 10100,
      COOKIE_KCAL = 100;

/**
 * Calculate all numbers used on the page for a language and optional slider values.
 * d – distance between houses (km) – default 1
 * w – weight of one gift (kg) – default 1
 * p – price of one gift (USD) – default 20
 */
function calc(lang, d = 1, w = 1, p = 20) {
  const fmt = (v, opt) => new Intl.NumberFormat(lang, opt).format(v);
  const big = v => fmt(v, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
  const num = (v, f = 0) => fmt(v, { maximumFractionDigits: f });
  const usd = v => fmt(v, { style: "currency", currency: "USD", notation: "compact", compactDisplay: "long", minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const usd0 = v => fmt(v, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  const perSec = HOMES / NIGHT_S;               // homes / second
  const speed  = perSec * d;                    // km / s
  const kg     = KIDS * w;
  const reindeer = kg / REINDEER_PULL_KG;
  const total  = KIDS * p;
  const kcal   = HOMES * COOKIE_KCAL;

  return {
    kids:      big(KIDS),
    homes:     big(HOMES),
    perSec:    num(perSec),
    ms:        num(1000 / perSec, 3),
    d:         num(d, 1),
    speed:     num(speed),
    mach:      num(speed * 1000 / 343),
    laps:      num(speed / 40075, 2),
    light:     num(speed / 299792 * 100, 1),
    w:         num(w, 1),
    tonnes:    big(kg / 1000),
    eiffel:    num(kg / 1000 / EIFFEL_T),
    reindeer:  big(reindeer),
    times:     num(reindeer / REINDEER_ON_EARTH, 1),
    p:         usd0(p),
    total:     usd(total),
    years:     num(total / 31557600),
    cookies:   big(HOMES),
    kcal:      big(kcal),
    foodYears: big(kcal / 2000 / 365)
  };
}

/** Replace {placeholders} with formatted data.
 *  html === true → wrap numbers in <span class="n"> for styling.
 */
const fill = (template, data, html) =>
  template.replace(/\{(\w+)\}/g, (_, k) =>
    html ? `<span class="n">${data[k]}</span>` : data[k]
  );

if (typeof module !== "undefined") module.exports = { calc, fill };

// ---------- Browser runtime (executed only when page loads) ----------
if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const L = document.documentElement.lang;
  const T = I18N[L];
  const BASE = "/"; // site lives at the root of the custom domain

  // First‑visit language redirect – runs once per session.
  if (L === "en" && !sessionStorage.picked) {
    const q   = new URLSearchParams(location.search).get("lang");
    const nav = (navigator.languages || [navigator.language])
                  .map(x => x.slice(0, 2))
                  .find(x => I18N[x]);
    const to = q || nav;
    if (to && to !== "en" && I18N[to]) { sessionStorage.picked = 1; location.replace(BASE + to + "/"); }
  }
  sessionStorage.picked = 1;

  const render = () => {
    const V = calc(L, +$("d").value, +$("w").value, +$("p").value);
    document.querySelectorAll("[data-t]").forEach(el => el.innerHTML = fill(T[el.dataset.t], V, true));
  };
  ["d", "w", "p"].forEach(id => $(id).oninput = render);
  $("lang").onchange = e => location.href = BASE + (e.target.value === "en" ? "" : e.target.value + "/");

  // Launch sleigh animation
  $("launch").onclick = () => {
    const s = $("sleigh");
    s.classList.remove("go");
    $("boom").style.display = "none";
    s.textContent = "🦌🦌🛷🎅";
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("go")));
    setTimeout(() => {
      s.classList.remove("go");
      s.textContent = "🔥🔥💨💨";
      $("boom").style.display = "block";
    }, 1300);
  };

  const pageUrl = location.origin + location.pathname;
  $("share").onclick = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: T.seoTitle, text: T.shareText, url: pageUrl }); }
      catch (e) { /* user cancelled */ }
    } else $("copy").click();
  };
  $("copy").onclick = async () => {
    await navigator.clipboard.writeText(pageUrl);
    $("copy").textContent = T.copied;
    setTimeout(render, 1500);
  };

  // Simple snow effect – canvas particles
  const canvas = $("snow"), ctx = canvas.getContext("2d"), flakes = [];
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  resize(); addEventListener("resize", resize);
  for (let i = 0; i < 120; i++)
    flakes.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 1 + Math.random() * 3, s: .5 + Math.random() });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  (function snowFall() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255,255,255,.8)";
    for (const f of flakes) {
      if (!reduced) {
        f.y += f.s;
        f.x += Math.sin(f.y / 40) * .3;
        if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
      }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    if (!reduced) requestAnimationFrame(snowFall);
  })();
}
