// node _build/build.js — pre-renders one static, indexable page per language + sitemap + OG images.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
process.chdir(path.join(__dirname, ".."));
const I18N = require("../i18n.js"), { calc, fill } = require("../app.js");
const SITE = "https://wheejuni.github.io/no-santa/";
const LANGS = Object.keys(I18N);
const url = l => SITE + (l === "en" ? "" : l + "/");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tpl = fs.readFileSync(path.join(__dirname, "template.html"), "utf8");
const dated = new Date().toISOString().slice(0, 10);

const hreflang = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join("\n")
  + `\n<link rel="alternate" hreflang="x-default" href="${SITE}">`;

for (const L of LANGS) {
  const T = I18N[L], V = calc(L), txt = k => fill(T[k], V, false);
  const faq = [["q1", txt("v_p") + " " + txt("t_p")], ["q2", txt("s_p")], ["q3", txt("b_p")]];
  const img = `${SITE}og/${L}.png`;
  const jsonld = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "No Santa 🎅❌" },
      { "@type": "WebPage", url: url(L), name: T.seoTitle, description: T.seoDesc, inLanguage: L, keywords: T.kw,
        image: img, isPartOf: { "@id": SITE + "#site" }, datePublished: "2025-12-22", dateModified: dated,
        about: [{ "@type": "Thing", name: "Santa Claus" }, { "@type": "Thing", name: "Christmas" }, { "@type": "Thing", name: "Christmas gifts" }] },
      { "@type": "FAQPage", inLanguage: L, mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: T[q], acceptedAnswer: { "@type": "Answer", text: a } })) }
    ]
  }).replace(/</g, "\\u003c");
  const e = encodeURIComponent, u = url(L), st = T.shareText;
  const share = [
    ["X", `https://twitter.com/intent/tweet?text=${e(st)}&url=${e(u)}`],
    ["WhatsApp", `https://wa.me/?text=${e(st + " " + u)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${e(u)}`],
    ["Telegram", `https://t.me/share/url?url=${e(u)}&text=${e(st)}`],
    ["LINE", `https://social-plugins.line.me/lineit/share?url=${e(u)}`]
  ].map(([n, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${n}</a>`).join("");

  let html = tpl
    .replace(/\{\{(\w+)\}\}/g, (_, k) => ({
      lang: L, dir: L === "ar" ? "rtl" : "ltr", seoTitle: esc(T.seoTitle), seoDesc: esc(T.seoDesc), kw: esc(T.kw),
      url: u, img, hreflang, jsonld, sharelinks: share,
      options: LANGS.map(l => `<option value="${l}"${l === L ? " selected" : ""}>${I18N[l].lang}</option>`).join(""),
      langlinks: LANGS.map(l => `<a href="${url(l)}" hreflang="${l}" lang="${l}">${I18N[l].lang}</a>`).join(" "),
      faq: faq.map(([q, a]) => `<h3 data-t="${q}"></h3><p>${esc(a)}</p>`).join("\n    ")
    })[k])
    // pre-render translated text so crawlers see it without running JS
    .replace(/(data-t="(\w+)"[^>]*>)(<\/)/g, (_, open, k, close) => open + fill(T[k], V, true) + close);

  const out = L === "en" ? "index.html" : path.join(L, "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);

  // OG image via headless Chrome
  fs.mkdirSync("og", { recursive: true });
  const og = `/tmp/og-${L}.html`;
  fs.writeFileSync(og, `<!doctype html><html lang="${L}" dir="${L === "ar" ? "rtl" : "ltr"}"><meta charset="utf-8"><body style="margin:0;width:1200px;height:630px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;background:linear-gradient(#0b1033,#2b3f8f);color:#fff;font-family:'Noto Sans','Noto Sans CJK KR',sans-serif"><div style="font-size:150px">🎅❌🦌🎁</div><div style="font-size:60px;font-weight:800;padding:0 60px;line-height:1.2">${esc(T.seoTitle.replace(/🎅\s*/, ""))}</div><div style="font-size:28px;opacity:.7;margin-top:20px">wheejuni.github.io/no-santa</div></body></html>`);
  execFileSync("google-chrome", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630", `--screenshot=${path.resolve("og", L + ".png")}`, "file://" + og], { stdio: "ignore" });
}

// Sitemap with hreflang alternates
fs.writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map(l => `<url><loc>${url(l)}</loc><lastmod>${dated}</lastmod><changefreq>weekly</changefreq><priority>${l === "en" ? "1.0" : "0.9"}</priority>
${LANGS.map(a => `  <xhtml:link rel="alternate" hreflang="${a}" href="${url(a)}"/>`).join("\n")}
  <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}"/></url>`).join("\n")}
</urlset>
`);
console.log("built", LANGS.length, "languages");
