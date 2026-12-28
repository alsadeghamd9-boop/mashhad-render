// Extra templates (bold-poster, drafting-dark, drafting-light, bento-box,
// card-catalog, terminal-noir, split-flap, data-annotation).
// Visual language borrowed from https://github.com/muhrifqie/hyperkuy (MIT).
// All render Arabic RTL with the local Cairo font and accept scene variables.

const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const toAr = (n) => String(n).replace(/\d/g, (d) => AR[+d]);
function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function fitFont(text, width, maxHeight, maxSize = 108, minSize = 46) {
  const len = (text||'').length;
  let size = maxSize;
  const lines = Math.max(1, Math.ceil(len / Math.max(8, Math.floor(width / (size * 0.55)))));
  while (lines * size * 1.25 > maxHeight && size > minSize) size -= 2;
  return Math.max(minSize, size);
}
const BRAND_MARK = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#6366F1"/><circle cx="32" cy="34" r="18" fill="#FFFFFF" fill-opacity=".14" stroke="#FFFFFF" stroke-width="3.4"/><path d="M14.8 31.2 L49.2 21.4" stroke="#FF7A6E" stroke-width="6.4" stroke-linecap="round"/><polygon points="27.6,27 42.6,34.2 27.6,41.6" fill="#FFFFFF"/><circle cx="48.6" cy="48.8" r="5.4" fill="#FF7A6E" stroke="#6366F1" stroke-width="2.4"/></svg>`;

const FONT_FACES = `\n@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:block;src:url(assets/cairo-arabic.woff2) format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}\n@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:block;src:url(assets/cairo-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF;}\n@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:block;src:url(assets/cairo-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}\n`;
const BASE_CSS = `\n${FONT_FACES}\n*{margin:0;padding:0;box-sizing:border-box}\nhtml,body{width:1080px;height:1920px;overflow:hidden;background:#0B1020;font-family:"Cairo",sans-serif;-webkit-font-smoothing:antialiased}\n#root{position:relative;width:1080px;height:1920px;overflow:hidden}\n.scene{position:absolute;inset:0;overflow:hidden}\n.scene .bg{position:absolute;inset:-80px;background-size:cover;background-position:center;will-change:transform}\n.scene .veil{position:absolute;inset:0}\n.headline{font-weight:900;line-height:1.3;color:#fff;text-align:right;letter-spacing:-.005em;text-wrap:balance;overflow-wrap:break-word}\n#prog{position:absolute;top:0;right:0;left:0;height:10px;z-index:90;background:rgba(255,255,255,.16)}\n#prog i{display:block;height:100%;width:100%;background:linear-gradient(270deg,#6366F1,#FF7A6E);transform-origin:right center}\n`;

const EXTRA = {
  'bold-poster': {
    bg: '#ffffff', dark: '#1c1410', accent: '#d8000f', text: '#1c1410',
    css: (p) => `
.tpl-bold-poster{background:#ffffff;color:#1c1410}
.tpl-bold-poster .scene{background:#ffffff}
.tpl-bold-poster .scene .bg{filter:saturate(1.1)}
.tpl-bold-poster .scene .veil{background:linear-gradient(180deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.85) 100%)}
.tpl-bold-poster .mast{position:absolute;top:120px;right:80px;left:80px;display:flex;justify-content:space-between;align-items:baseline;padding-bottom:14px;border-bottom:6px solid #1c1410;font-family:"Cairo";font-weight:700;font-size:26px;letter-spacing:2px;color:#1c1410;text-transform:uppercase}
.tpl-bold-poster .mast .red{color:#d8000f}
.tpl-bold-poster .copy{position:absolute;right:80px;left:80px;bottom:260px;display:flex;flex-direction:column;gap:24px}
.tpl-bold-poster .rule{width:120px;height:14px;background:#d8000f}
.tpl-bold-poster .headline{color:#1c1410;font-weight:900;line-height:1.05}
.tpl-bold-poster .sub{font-size:34px;color:#1c1410;font-style:italic;border-right:8px solid #d8000f;padding-right:24px}
.tpl-bold-poster .mark{position:absolute;top:60px;right:80px;z-index:40;color:#1c1410;font-weight:800;font-size:30px}
.tpl-bold-poster .chip{position:absolute;top:60px;left:80px;z-index:40;background:#d8000f;color:#fff;font-weight:700;font-size:26px;padding:8px 22px;border-radius:4px}
`,
    block: (sc, i, ctx) => {
      const fs = fitFont(sc.text, 920, 620, 108);
      const bg = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="veil"></div>`
        : `<div class="bg" id="s${i+1}-bg" style="background:#f5f2ef"></div><div class="veil"></div>`;
      return `${bg}
      <div class="mast"><span class="red">مَشْهَد</span><span>٠${toAr(i+1)}</span></div>
      <div class="copy">
        <div class="rule" id="s${i+1}-bar"></div>
        <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
        <div class="sub" id="s${i+1}-sub">${esc(ctx.title || '')}</div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.5,ease:"power3.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0,y:64});tl.to("#${id}-head",{opacity:1,y:0,duration:0.62,ease:"power3.out"},${(t0+0.1).toFixed(3)});`,
      `gsap.set("#${id}-sub",{opacity:0,y:32});tl.to("#${id}-sub",{opacity:1,y:0,duration:0.5,ease:"power2.out"},${(t0+0.3).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.06},{scale:1.16,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name" style="color:#1c1410">مَشْهَد</span></div>`,
    kicker: (label) => label ? `<div class="chip" id="chip">${label}</div>` : ''
  },

  'drafting-dark': {
    bg: '#0B1122', dark: '#E9EDF8', accent: '#3B5BFF', text: '#E9EDF8',
    css: (p) => `
.tpl-drafting-dark{background:#0B1122;color:#E9EDF8}
.tpl-drafting-dark .scene{background:#0B1122}
.tpl-drafting-dark .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(59,91,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(59,91,255,.12) 1px,transparent 1px);background-size:60px 60px}
.tpl-drafting-dark .frame{position:absolute;top:260px;right:90px;left:90px;height:720px;border:2px solid #3B5BFF;border-radius:8px;overflow:hidden;background:#141a33}
.tpl-drafting-dark .frame .bg{inset:-40px}
.tpl-drafting-dark .frame .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,17,34,0) 60%,rgba(11,17,34,.7) 100%)}
.tpl-drafting-dark .corner{position:absolute;width:24px;height:24px;border:3px solid #3B5BFF}
.tpl-drafting-dark .corner.tl{top:250px;right:80px;border-bottom:0;border-left:0}
.tpl-drafting-dark .corner.tr{top:250px;left:80px;border-bottom:0;border-right:0}
.tpl-drafting-dark .corner.bl{bottom:940px;right:80px;border-top:0;border-left:0}
.tpl-drafting-dark .corner.br{bottom:940px;left:80px;border-top:0;border-right:0}
.tpl-drafting-dark .copy{position:absolute;right:90px;left:90px;top:1020px;display:flex;flex-direction:column;gap:20px}
.tpl-drafting-dark .bar{width:80px;height:6px;background:#3B5BFF}
.tpl-drafting-dark .headline{color:#E9EDF8;font-weight:700}
.tpl-drafting-dark .idx{font-family:"Cairo";font-weight:900;font-size:40px;color:#3B5BFF;letter-spacing:4px}
.tpl-drafting-dark .mark{position:absolute;top:70px;right:90px;z-index:40;color:#E9EDF8;font-weight:700;font-size:28px}
`,
    block: (sc, i) => {
      const fs = fitFont(sc.text, 900, 400, 78);
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#141a33,#0B1122)"></div>`;
      return `<div class="grid"></div>
      <div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
      <div class="frame" id="s${i+1}-frame">${media}</div>
      <div class="copy">
        <div class="idx">NODE ${toAr(i+1)}</div>
        <div class="bar" id="s${i+1}-bar"></div>
        <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-frame",{opacity:0,scale:0.96});tl.to("#${id}-frame",{opacity:1,scale:1,duration:0.6,ease:"power3.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.45,ease:"power3.out"},${(t0+0.25).toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0,y:40});tl.to("#${id}-head",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0+0.35).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.14,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name">مَشْهَد</span></div>`,
    kicker: () => ''
  },

  'drafting-light': {
    bg: '#F7F8FB', dark: '#0C1838', accent: '#1E3FE0', text: '#0C1838',
    css: (p) => `
.tpl-drafting-light{background:#F7F8FB;color:#0C1838}
.tpl-drafting-light .scene{background:#F7F8FB}
.tpl-drafting-light .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(30,63,224,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(30,63,224,.08) 1px,transparent 1px);background-size:60px 60px}
.tpl-drafting-light .frame{position:absolute;top:220px;right:100px;left:100px;height:760px;border:2px dashed #1E3FE0;border-radius:16px;overflow:hidden;background:#EDF0F6}
.tpl-drafting-light .frame .bg{inset:-40px}
.tpl-drafting-light .frame .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(247,248,251,0) 60%,rgba(247,248,251,.7) 100%)}
.tpl-drafting-light .copy{position:absolute;right:100px;left:100px;top:1020px;display:flex;flex-direction:column;gap:18px}
.tpl-drafting-light .bar{width:90px;height:8px;background:#1E3FE0;border-radius:4px}
.tpl-drafting-light .headline{color:#0C1838;font-weight:800}
.tpl-drafting-light .idx{font-family:"Cairo";font-weight:900;font-size:36px;color:#1E3FE0;letter-spacing:3px}
.tpl-drafting-light .mark{position:absolute;top:70px;right:100px;z-index:40;color:#0C1838;font-weight:700;font-size:28px}
`,
    block: (sc, i) => {
      const fs = fitFont(sc.text, 880, 380, 76);
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#EDF0F6,#F7F8FB)"></div>`;
      return `<div class="grid"></div>
      <div class="frame" id="s${i+1}-frame">${media}</div>
      <div class="copy">
        <div class="idx">SCENE ${toAr(i+1)}</div>
        <div class="bar" id="s${i+1}-bar"></div>
        <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-frame",{opacity:0,y:40});tl.to("#${id}-frame",{opacity:1,y:0,duration:0.6,ease:"power3.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.45,ease:"power3.out"},${(t0+0.25).toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0,y:36});tl.to("#${id}-head",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0+0.35).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.13,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name" style="color:#0C1838">مَشْهَد</span></div>`,
    kicker: () => ''
  },

  'bento-box': {
    bg: '#14110F', dark: '#F1ECE2', accent: '#B8382B', text: '#F1ECE2',
    css: (p) => `
.tpl-bento-box{background:#14110F;color:#F1ECE2}
.tpl-bento-box .scene{background:#14110F}
.tpl-bento-box .tile{position:absolute;background:#1C1A19;border:1px solid #3A332E;border-radius:24px;overflow:hidden}
.tpl-bento-box .tile.img{top:180px;right:80px;width:500px;height:640px}
.tpl-bento-box .tile.img .bg{inset:-30px}
.tpl-bento-box .tile.img .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,17,15,0) 50%,rgba(20,17,15,.8) 100%)}
.tpl-bento-box .tile.text{top:180px;left:80px;width:420px;height:300px;background:#221E1C;padding:32px;display:flex;flex-direction:column;justify-content:space-between}
.tpl-bento-box .tile.meta{top:500px;left:80px;width:420px;height:320px;background:#2B2421;padding:32px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:16px}
.tpl-bento-box .tile.meta .num{font-family:"Cairo";font-weight:900;font-size:120px;color:#B8382B;line-height:1}
.tpl-bento-box .tile.text .lbl{font-size:22px;color:#8C8176;font-weight:600;letter-spacing:3px;text-transform:uppercase}
.tpl-bento-box .tile.text .headline{font-size:40px;color:#F1ECE2;font-weight:800;line-height:1.25}
.tpl-bento-box .copy{position:absolute;right:80px;left:80px;bottom:200px;display:flex;flex-direction:column;gap:14px}
.tpl-bento-box .bar{width:70px;height:6px;background:#B8382B;border-radius:3px}
.tpl-bento-box .headline{color:#F1ECE2;font-weight:800}
.tpl-bento-box .mark{position:absolute;top:70px;right:80px;z-index:40;color:#F1ECE2;font-weight:700;font-size:28px}
`,
    block: (sc, i) => {
      const fs = fitFont(sc.text, 400, 220, 44);
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#2B2421,#14110F)"></div>`;
      return `<div class="tile img" id="s${i+1}-img">${media}</div>
      <div class="tile text" id="s${i+1}-text">
        <div class="lbl">مشهد ${toAr(i+1)}</div>
        <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
      </div>
      <div class="tile meta" id="s${i+1}-meta">
        <div class="num">${toAr(i+1)}</div>
        <div style="font-size:22px;color:#8C8176">${esc(sc.text).slice(0,18)}</div>
      </div>
      <div class="copy">
        <div class="bar" id="s${i+1}-bar"></div>
        <div class="headline" id="s${i+1}-foot" style="font-size:34px">${esc(sc.text).slice(0,40)}</div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-img",{opacity:0,x:60});tl.to("#${id}-img",{opacity:1,x:0,duration:0.6,ease:"power3.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-text",{opacity:0,y:40});tl.to("#${id}-text",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0+0.1).toFixed(3)});`,
      `gsap.set("#${id}-meta",{opacity:0,scale:0.9});tl.to("#${id}-meta",{opacity:1,scale:1,duration:0.5,ease:"back.out(1.6)"},${(t0+0.2).toFixed(3)});`,
      `gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.4,ease:"power3.out"},${(t0+0.35).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.14,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name">مَشْهَد</span></div>`,
    kicker: () => ''
  },

  'card-catalog': {
    bg: '#F3EEDF', dark: '#2E2410', accent: '#6A4A33', text: '#2E2410',
    css: (p) => `
.tpl-card-catalog{background:#F3EEDF;color:#2E2410}
.tpl-card-catalog .scene{background:#F3EEDF}
.tpl-card-catalog .card{position:absolute;top:200px;right:90px;left:90px;height:1100px;background:#fff;border:3px solid #2E2410;border-radius:12px;overflow:hidden;box-shadow:8px 8px 0 #2E2410}
.tpl-card-catalog .card .tab{position:absolute;top:-2px;right:60px;width:140px;height:40px;background:#6A4A33;border-radius:0 0 8px 8px;color:#fff;font-weight:700;font-size:22px;display:flex;align-items:center;justify-content:center;letter-spacing:2px}
.tpl-card-catalog .card .media{position:absolute;top:60px;right:40px;left:40px;height:560px;border:2px solid #2E2410;overflow:hidden;background:#E8E0CC}
.tpl-card-catalog .card .media .bg{inset:-30px}
.tpl-card-catalog .card .media .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(46,36,16,0) 60%,rgba(46,36,16,.5) 100%)}
.tpl-card-catalog .card .body{position:absolute;top:640px;right:40px;left:40px;bottom:40px;display:flex;flex-direction:column;gap:24px}
.tpl-card-catalog .card .num{font-family:"Cairo";font-weight:900;font-size:60px;color:#6A4A33;line-height:1}
.tpl-card-catalog .card .headline{color:#2E2410;font-weight:800}
.tpl-card-catalog .card .foot{font-size:22px;color:#6B6B6B;font-weight:600;letter-spacing:2px;text-transform:uppercase}
.tpl-card-catalog .mark{position:absolute;top:70px;right:90px;z-index:40;color:#2E2410;font-weight:700;font-size:28px}
`,
    block: (sc, i) => {
      const fs = fitFont(sc.text, 880, 360, 72);
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#E8E0CC,#F3EEDF)"></div>`;
      return `<div class="card" id="s${i+1}-card">
        <div class="tab">ITEM ${toAr(i+1)}</div>
        <div class="media">${media}</div>
        <div class="body">
          <div class="num">${toAr(i+1)}</div>
          <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
          <div class="foot" id="s${i+1}-foot">مَشْهَد · ${toAr(i+1)}</div>
        </div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-card",{opacity:0,y:60,rotation:2});tl.to("#${id}-card",{opacity:1,y:0,rotation:0,duration:0.6,ease:"power3.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0,y:40});tl.to("#${id}-head",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0+0.25).toFixed(3)});`,
      `gsap.set("#${id}-foot",{opacity:0});tl.to("#${id}-foot",{opacity:1,duration:0.4,ease:"power1.out"},${(t0+0.5).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.13,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name" style="color:#2E2410">مَشْهَد</span></div>`,
    kicker: () => ''
  },

  'terminal-noir': {
    bg: '#0d1117', dark: '#e6edf3', accent: '#3fb950', text: '#e6edf3',
    css: (p) => `
.tpl-terminal-noir{background:#0d1117;color:#e6edf3}
.tpl-terminal-noir .scene{background:#0d1117}
.tpl-terminal-noir .term{position:absolute;top:200px;right:80px;left:80px;height:1000px;background:#0f141b;border:1px solid #30363d;border-radius:12px;overflow:hidden;font-family:"Cairo",monospace}
.tpl-terminal-noir .term .bar{display:flex;align-items:center;gap:10px;padding:14px 20px;border-bottom:1px solid #30363d;background:#161b22}
.tpl-terminal-noir .term .dot{width:14px;height:14px;border-radius:50%}
.tpl-terminal-noir .term .dot.r{background:#ff5f56}
.tpl-terminal-noir .term .dot.y{background:#ffbd2e}
.tpl-terminal-noir .term .dot.g{background:#27c93f}
.tpl-terminal-noir .term .title{margin-right:auto;font-size:22px;color:#7d8590;font-weight:600}
.tpl-terminal-noir .term .body{padding:30px 28px;display:flex;flex-direction:column;gap:18px}
.tpl-terminal-noir .term .prompt{color:#3fb950;font-weight:700;font-size:26px}
.tpl-terminal-noir .term .line{font-size:28px;color:#e6edf3;line-height:1.6}
.tpl-terminal-noir .term .headline{color:#a8b1ff;font-weight:700;font-size:46px;line-height:1.4}
.tpl-terminal-noir .term .cursor{display:inline-block;width:12px;height:28px;background:#3fb950;margin-right:6px;animation:blink 1s steps(2) infinite}
.tpl-terminal-noir .term .media{margin-top:18px;height:320px;border:1px solid #30363d;overflow:hidden;background:#0d1117}
.tpl-terminal-noir .term .media .bg{inset:-20px;opacity:.7}
.tpl-terminal-noir .term .media .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,17,23,0) 40%,rgba(13,17,23,.8) 100%)}
.tpl-terminal-noir .mark{position:absolute;top:70px;right:80px;z-index:40;color:#3fb950;font-weight:700;font-size:28px;font-family:"Cairo",monospace}
@keyframes blink{50%{opacity:0}}
`,
    block: (sc, i) => {
      const fs = fitFont(sc.text, 900, 260, 44);
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#0f141b,#0d1117)"></div>`;
      return `<div class="term" id="s${i+1}-term">
        <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span class="title">mashhad — node ${toAr(i+1)}</span></div>
        <div class="body">
          <div class="line"><span class="prompt">$ </span>render --scene ${toAr(i+1)}<span class="cursor"></span></div>
          <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
          <div class="media">${media}</div>
        </div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-term",{opacity:0,y:30});tl.to("#${id}-term",{opacity:1,y:0,duration:0.5,ease:"power2.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0});tl.to("#${id}-head",{opacity:1,duration:0.4,ease:"steps(8)"},${(t0+0.3).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.12,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name">مَشْهَد</span></div>`,
    kicker: () => ''
  },

  'split-flap': {
    bg: '#0E0E0E', dark: '#F3F2EC', accent: '#F0B429', text: '#F3F2EC',
    css: (p) => `
.tpl-split-flap{background:#0E0E0E;color:#F3F2EC}
.tpl-split-flap .scene{background:#0E0E0E}
.tpl-split-flap .board{position:absolute;top:260px;right:80px;left:80px;height:560px;background:#121212;border:2px solid #202020;border-radius:16px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:40px}
.tpl-split-flap .board .flap{font-family:"Cairo";font-weight:900;font-size:96px;color:#F0B429;letter-spacing:6px;text-align:center;line-height:1.1;opacity:0;transform:translateY(40px)}
.tpl-split-flap .board .media{position:absolute;inset:0;opacity:.35}
.tpl-split-flap .board .media .bg{inset:-40px}
.tpl-split-flap .board .media .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,14,14,.4) 0%,rgba(14,14,14,.85) 100%)}
.tpl-split-flap .copy{position:absolute;right:80px;left:80px;top:880px;display:flex;flex-direction:column;gap:24px;align-items:center}
.tpl-split-flap .bar{width:160px;height:8px;background:#F0B429;border-radius:4px}
.tpl-split-flap .headline{color:#F3F2EC;font-weight:800;font-size:52px;text-align:center}
.tpl-split-flap .idx{font-family:"Cairo";font-weight:900;font-size:32px;color:#8A8A84;letter-spacing:6px}
.tpl-split-flap .mark{position:absolute;top:70px;right:80px;z-index:40;color:#F0B429;font-weight:700;font-size:28px}
`,
    block: (sc, i) => {
      const fs = 72;
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#1A1A1A,#0E0E0E)"></div>`;
      return `<div class="board" id="s${i+1}-board">
        <div class="media">${media}</div>
        <div class="flap" id="s${i+1}-flap">${esc(sc.text)}</div>
      </div>
      <div class="copy">
        <div class="idx">FLAP ${toAr(i+1)}</div>
        <div class="bar" id="s${i+1}-bar"></div>
        <div class="headline" id="s${i+1}-head" style="font-size:${fitFont(sc.text,920,200,52)}px">${esc(sc.text)}</div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-board",{opacity:0});tl.to("#${id}-board",{opacity:1,duration:0.4,ease:"power2.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-flap",{opacity:0,y:40});tl.to("#${id}-flap",{opacity:1,y:0,duration:0.7,ease:"back.out(1.8)"},${(t0+0.2).toFixed(3)});`,
      `gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.4,ease:"power3.out"},${(t0+0.5).toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0,y:30});tl.to("#${id}-head",{opacity:1,y:0,duration:0.5,ease:"power2.out"},${(t0+0.6).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.13,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name" style="color:#F0B429">مَشْهَد</span></div>`,
    kicker: () => ''
  },

  'data-annotation': {
    bg: '#FBFBF8', dark: '#17181C', accent: '#1F4FD8', text: '#17181C',
    css: (p) => `
.tpl-data-annotation{background:#FBFBF8;color:#17181C}
.tpl-data-annotation .scene{background:#FBFBF8}
.tpl-data-annotation .canvas{position:absolute;top:180px;right:80px;left:80px;height:900px;background:#fff;border:1px solid #E3E4E0;border-radius:16px;overflow:hidden}
.tpl-data-annotation .canvas .media{position:absolute;inset:40px;border:2px solid #17181C;overflow:hidden;background:#E3E4E0}
.tpl-data-annotation .canvas .media .bg{inset:-20px}
.tpl-data-annotation .canvas .media .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(23,24,28,0) 50%,rgba(23,24,28,.4) 100%)}
.tpl-data-annotation .canvas .callout{position:absolute;bottom:60px;right:60px;background:#1F4FD8;color:#fff;padding:12px 24px;border-radius:8px;font-weight:700;font-size:24px;letter-spacing:1px}
.tpl-data-annotation .canvas .line{position:absolute;bottom:90px;right:120px;width:2px;height:60px;background:#1F4FD8}
.tpl-data-annotation .canvas .dot{position:absolute;bottom:148px;right:113px;width:16px;height:16px;border-radius:50%;background:#1F4FD8}
.tpl-data-annotation .copy{position:absolute;right:80px;left:80px;top:1120px;display:flex;flex-direction:column;gap:18px}
.tpl-data-annotation .bar{width:90px;height:8px;background:#1F4FD8;border-radius:4px}
.tpl-data-annotation .headline{color:#17181C;font-weight:800}
.tpl-data-annotation .idx{font-family:"Cairo";font-weight:900;font-size:120px;color:#1F4FD8;line-height:1;opacity:.12;position:absolute;top:120px;left:60px}
.tpl-data-annotation .mark{position:absolute;top:70px;right:80px;z-index:40;color:#17181C;font-weight:700;font-size:28px}
`,
    block: (sc, i) => {
      const fs = fitFont(sc.text, 900, 360, 74);
      const media = sc.image
        ? `<div class="bg" id="s${i+1}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#E3E4E0,#FBFBF8)"></div>`;
      return `<div class="idx">${toAr(i+1)}</div>
      <div class="canvas" id="s${i+1}-canvas">
        <div class="media">${media}</div>
        <div class="dot"></div>
        <div class="line"></div>
        <div class="callout">مشهد ${toAr(i+1)}</div>
      </div>
      <div class="copy">
        <div class="bar" id="s${i+1}-bar"></div>
        <div class="headline" id="s${i+1}-head" style="font-size:${fs}px">${esc(sc.text)}</div>
      </div>`;
    },
    scripts: (id, i, sc, D, S, t0) => [
      `gsap.set("#${id}-canvas",{opacity:0,y:40});tl.to("#${id}-canvas",{opacity:1,y:0,duration:0.6,ease:"power3.out"},${t0.toFixed(3)});`,
      `gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.45,ease:"power3.out"},${(t0+0.25).toFixed(3)});`,
      `gsap.set("#${id}-head",{opacity:0,y:36});tl.to("#${id}-head",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0+0.35).toFixed(3)});`,
      sc.image ? `gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.13,duration:${(D+0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});` : ''
    ].filter(Boolean),
    brand: `<div class="mark" id="brand">${BRAND_MARK}<span class="name" style="color:#17181C">مَشْهَد</span></div>`,
    kicker: () => ''
  }
};

export const EXTRA_TEMPLATE_IDS = Object.keys(EXTRA);

export function isExtraTemplate(tpl) { return Object.prototype.hasOwnProperty.call(EXTRA, tpl); }

export function buildExtraHtml(job, scenes, total, tpl) {
  const cfg = EXTRA[tpl];
  const palette = job.palette || { primary: '#6366F1', accent: '#FF7A6E', dark: '#0B1020' };
  const styleLabel = { promo: 'إعلان', edu: 'شرح', post: 'منشور' }[job.style] || '';
  const sceneHtml = [];
  const audioHtml = [];
  const scripts = [];
  const n = scenes.length;

  scenes.forEach((sc, i) => {
    const text = sc.text || '';
    const id = `s${i + 1}`;
    const hasImg = !!sc.image;
    const hasVideo = !!sc.video;
    const sc2 = { ...sc, image: hasImg ? sc.image : null };
    // normalize sc for block (needs .image/.video)
    const norm = { text, image: sc.image, video: sc.video };
    const bg = hasVideo
      ? `<video class="bg" id="${id}-bg" src="${sc.video}" autoplay muted loop playsinline style="object-fit:cover;width:100%;height:100%"></video>`
      : hasImg
        ? `<div class="bg" id="${id}-bg" style="background-image:url('${sc.image}')"></div>`
        : '';
    // block() handles its own bg; but pass sc with image/video
    const block = cfg.block({ text, image: sc.image, video: sc.video }, i, { title: job.title });
    sceneHtml.push(`<div class="scene clip" id="${id}" data-start="${sc.start.toFixed(3)}" data-duration="${sc.dur.toFixed(3)}">${block}</div>`);

    const S = sc.start;
    const D = sc.dur;
    const fade = Math.min(0.4, D * 0.25);
    if (i > 0) {
      scripts.push(`gsap.set("#${id}",{opacity:0,x:40});tl.to("#${id}",{opacity:1,x:0,duration:${fade},ease:"power2.out"},${(S - 0.01).toFixed(3)});`);
    }
    const t0 = S + 0.12;
    cfg.scripts(id, i, { text, image: sc.image, video: sc.video }, D, S, t0).forEach((s) => scripts.push(s));

    if (sc.audio) {
      const a = sc.audio;
      audioHtml.push(`<audio src="${a.src}" data-start="${a.start.toFixed(3)}" data-duration="${a.dur.toFixed(3)}" data-media-start="0" data-volume="1"></audio>`);
    }
  });

  const brandBlock = cfg.brand ? `<div class="mark" id="brand">${cfg.brand}</div>` : '';
  // cfg.brand already includes mark wrapper? check: we stored full div. Adjust: brand stored as inner? We stored full `<div class="mark"...`. Use as-is but avoid double. We'll use directly.
  const brandHtml = cfg.brand;
  const kicker = cfg.kicker(styleLabel) || '';

  scripts.unshift(`tl.fromTo("#prog i",{scaleX:0},{scaleX:1,duration:${total.toFixed(3)},ease:"none"},0);`);
  scripts.unshift(`gsap.set("#brand",{opacity:0,y:-26});tl.to("#brand",{opacity:1,y:0,duration:0.5,ease:"power2.out"},0.05);`);
  if (kicker) scripts.unshift(`gsap.set("#chip",{opacity:0,y:-26});tl.to("#chip",{opacity:1,y:0,duration:0.5,ease:"power2.out"},0.12);`);

  return `<!doctype html>
<html lang="ar" dir="rtl" class="tpl-${tpl}">
<head>
<meta charset="utf-8" />
<title>${esc(job.title || 'مَشْهَد')}</title>
<style>${BASE_CSS}${cfg.css(palette)}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total.toFixed(3)}" data-width="1080" data-height="1920" data-fps="30">
${sceneHtml.join('\n')}
${brandHtml}
${kicker}
${audioHtml.join('\n')}
<div id="prog"><i></i></div>
</div>
<script src="assets/gsap.min.js"></script>
<script>
const tl = gsap.timeline({ paused: true });
${scripts.join('\n')}
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>
`;
}