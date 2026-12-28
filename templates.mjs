// Builds a HyperFrames composition (index.html) for a job.
// Composition: 1080x1920, 30fps, Arabic RTL, Cairo font, brand colours.

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toAr = (n) => String(n).replace(/\d/g, (d) => AR[+d]);

const BRAND_MARK = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true">
  <rect width="64" height="64" rx="16" fill="#6366F1"/>
  <circle cx="32" cy="34" r="18" fill="#FFFFFF" fill-opacity=".14" stroke="#FFFFFF" stroke-width="3.4"/>
  <path d="M14.8 31.2 L49.2 21.4" stroke="#FF7A6E" stroke-width="6.4" stroke-linecap="round"/>
  <path d="M24 28.4 L28.6 27.1 M32 25.3 L36.6 24 M40 22.2 L44.6 20.9" stroke="#6366F1" stroke-width="2.2" stroke-linecap="round"/>
  <polygon points="27.6,27 42.6,34.2 27.6,41.6" fill="#FFFFFF"/>
  <circle cx="48.6" cy="48.8" r="5.4" fill="#FF7A6E" stroke="#6366F1" stroke-width="2.4"/>
</svg>`;

const FONT_FACES = `
@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:block;src:url(assets/cairo-arabic.woff2) format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}
@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:block;src:url(assets/cairo-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF;}
@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:block;src:url(assets/cairo-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
`;

const BASE_CSS = `
${FONT_FACES}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#0B1020;font-family:"Cairo",sans-serif;-webkit-font-smoothing:antialiased}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;background:#0B1020}
.scene{position:absolute;inset:0;overflow:hidden;background:#0B1020}
.scene .bg{position:absolute;inset:-80px;background-size:cover;background-position:center;will-change:transform}
.scene .veil{position:absolute;inset:0}
.headline{font-weight:900;line-height:1.3;color:#fff;text-align:right;letter-spacing:-.005em;text-wrap:balance;overflow-wrap:break-word}
.mark{display:flex;align-items:center;gap:18px}
.mark .logo{width:72px;height:72px;display:block}
.mark .name{font-weight:800;font-size:38px;color:#fff;line-height:1}
#prog{position:absolute;top:0;right:0;left:0;height:10px;z-index:90;background:rgba(255,255,255,.16)}
#prog i{display:block;height:100%;width:100%;background:linear-gradient(270deg,#6366F1,#FF7A6E);transform-origin:right center}
`;

const cssFor = (tpl, palette) => {
  const { primary, accent } = palette;
  const bold = `
.tpl-bold .scene .veil{background:linear-gradient(180deg,rgba(8,10,28,.30) 0%,rgba(8,10,28,.08) 30%,rgba(8,10,28,.72) 66%,rgba(8,10,28,.96) 100%)}
.tpl-bold .scene .veil.solid{background:radial-gradient(120% 70% at 85% 8%,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 60%),linear-gradient(180deg,rgba(8,10,28,.05) 0%,rgba(8,10,28,.55) 70%,rgba(8,10,28,.9) 100%)}
.tpl-bold .scene .bg.solid{background:linear-gradient(155deg,${primary} 0%,#2A2A6E 52%,#0B1020 100%)}
.tpl-bold .scene .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.16) 2.4px,transparent 2.4px);background-size:48px 48px;opacity:.55}
.tpl-bold .scene .orb{position:absolute;border-radius:50%}
.tpl-bold .scene .orb.o1{width:820px;height:820px;left:-260px;top:-160px;background:radial-gradient(circle at 40% 40%,rgba(255,122,110,.85) 0%,rgba(255,122,110,0) 68%)}
.tpl-bold .scene .orb.o2{width:900px;height:900px;right:-320px;bottom:-220px;background:radial-gradient(circle at 50% 50%,rgba(129,140,248,.75) 0%,rgba(129,140,248,0) 68%)}
.tpl-bold .copy{position:absolute;right:76px;left:76px;bottom:214px;display:flex;flex-direction:column;align-items:flex-start;gap:36px}
.tpl-bold .bar{width:120px;height:14px;border-radius:99px;background:${accent};box-shadow:0 8px 30px rgba(255,122,110,.45)}
.tpl-bold .headline{text-shadow:0 12px 44px rgba(0,0,0,.5)}
.tpl-bold .mark{position:absolute;top:86px;right:76px;z-index:40;background:rgba(8,10,28,.34);padding:12px 26px 12px 12px;border-radius:28px}
.tpl-bold .chip{position:absolute;top:98px;left:76px;z-index:40;color:#fff;font-weight:700;font-size:30px;background:rgba(255,255,255,.16);padding:10px 26px;border-radius:99px}
`;
  const story = `
.tpl-story .scene{background:#0E1126}
.tpl-story .scene .glow{position:absolute;inset:0;background:radial-gradient(80% 50% at 80% 0%,rgba(99,102,241,.42) 0%,rgba(99,102,241,0) 70%),radial-gradient(70% 45% at 10% 100%,rgba(255,122,110,.26) 0%,rgba(255,122,110,0) 70%)}
.tpl-story .frame{position:absolute;top:190px;right:64px;left:64px;height:880px;border-radius:56px;overflow:hidden;background:#1B1F44;box-shadow:0 40px 90px rgba(0,0,0,.45)}
.tpl-story .frame .bg{inset:-60px}
.tpl-story .frame .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,10,28,0) 55%,rgba(8,10,28,.55) 100%)}
.tpl-story .frame .placeholder{position:absolute;inset:0;background:linear-gradient(145deg,${primary} 0%,#23246B 60%,#0E1126 100%);display:flex;align-items:center;justify-content:center}
.tpl-story .frame .placeholder .logo{width:220px;height:220px;opacity:.92}
.tpl-story .num{position:absolute;top:232px;right:104px;z-index:5;width:118px;height:118px;border-radius:50%;background:${accent};color:#fff;font-weight:900;font-size:62px;display:flex;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(255,122,110,.45)}
.tpl-story .copy{position:absolute;right:72px;left:72px;top:1136px;display:flex;flex-direction:column;align-items:flex-start;gap:34px}
.tpl-story .bar{width:104px;height:12px;border-radius:99px;background:${accent}}
.tpl-story .headline{font-weight:800}
.tpl-story .mark{position:absolute;top:76px;right:64px;z-index:40}
`;
  const cards = `
.tpl-cards .scene{background:#FFFFFF}
.tpl-cards .media{position:absolute;top:0;right:0;left:0;height:1120px;overflow:hidden;background:#141633}
.tpl-cards .media .bg{inset:-60px}
.tpl-cards .media .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,10,28,.25) 0%,rgba(8,10,28,0) 40%)}
.tpl-cards .media .placeholder{position:absolute;inset:0;background:linear-gradient(150deg,${primary} 0%,#3730A3 58%,#141633 100%)}
.tpl-cards .media .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.18) 2.4px,transparent 2.4px);background-size:48px 48px;opacity:.6}
.tpl-cards .media .biglogo{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:300px;height:300px;opacity:.95}
.tpl-cards .panel{position:absolute;right:0;left:0;top:1060px;bottom:0;background:#FFFFFF;border-radius:64px 64px 0 0;padding:76px 76px 0}
.tpl-cards .panel .bar{width:112px;height:13px;border-radius:99px;background:${accent};margin-bottom:38px}
.tpl-cards .headline{color:#141633}
.tpl-cards .mark{position:absolute;top:72px;right:72px;z-index:40;background:rgba(8,10,28,.4);padding:12px 26px 12px 12px;border-radius:28px;width:max-content}
.tpl-cards .foot{position:absolute;bottom:64px;right:76px;left:76px;display:flex;align-items:center;justify-content:space-between;color:#6B6F8C;font-weight:600;font-size:30px}
.tpl-cards .foot .pin{width:64px;height:8px;border-radius:99px;background:${primary};opacity:.85}
`;
  return tpl === 'bold' ? bold : tpl === 'story' ? story : cards;
};

// Pick the largest font size that keeps the text block inside the given box.
export function fitFont(text, width, maxHeight, maxSize = 108, minSize = 46) {
  const len = [...String(text || '')].length;
  const sizes = [108, 100, 92, 84, 76, 68, 60, 54, 48, 44].filter((s) => s <= maxSize && s >= minSize);
  for (const s of sizes) {
    const perLine = Math.max(8, Math.floor(width / (0.515 * s)));
    const lines = Math.ceil(len / perLine);
    const h = lines * s * 1.32;
    if (lines <= 6 && h <= maxHeight) return s;
  }
  return minSize;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * job: { style, template, palette:{primary,accent,dark}, title, kicker }
 * scenes: [{ text, image: 'assets/img-1.jpg'|null, audio: {src, start, dur}|null,
 *            start, dur, lead }]
 */
import { isExtraTemplate, buildExtraHtml } from './extra-templates.mjs';

export function buildHtml(job, scenes, total, tpl) {
  if (isExtraTemplate(tpl)) return buildExtraHtml(job, scenes, total, tpl);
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
    let block;
    if (tpl === 'bold') {
      const fs = fitFont(text, 928, 700, 112);
      const bg = hasVideo
        ? `<video class="bg" id="${id}-bg" src="${sc.video}" autoplay muted loop playsinline style="object-fit:cover;width:100%;height:100%"></video><div class="veil"></div>`
        : hasImg
          ? `<div class="bg" id="${id}-bg" style="background-image:url('${sc.image}')"></div><div class="veil"></div>`
          : `<div class="bg solid" id="${id}-bg"><div class="dots"></div><span class="orb o1"></span><span class="orb o2"></span></div><div class="veil solid"></div>`;
      block = `${bg}
      <div class="copy">
        <div class="bar" id="${id}-bar"></div>
        <div class="headline" id="${id}-head" style="font-size:${fs}px">${esc(text)}</div>
      </div>`;
    } else if (tpl === 'story') {
      const fs = fitFont(text, 936, 560, 86);
      const media = hasVideo
        ? `<video class="bg" id="${id}-bg" src="${sc.video}" autoplay muted loop playsinline style="object-fit:cover;width:100%;height:100%"></video><div class="shade"></div>`
        : hasImg
          ? `<div class="bg" id="${id}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
          : `<div class="placeholder">${BRAND_MARK}</div>`;
      block = `<div class="glow"></div>
      <div class="frame" id="${id}-frame">${media}</div>
      <div class="num" id="${id}-num">${toAr(i + 1)}</div>
      <div class="copy">
        <div class="bar" id="${id}-bar"></div>
        <div class="headline" id="${id}-head" style="font-size:${fs}px">${esc(text)}</div>
      </div>`;
    } else {
      const fs = fitFont(text, 928, 470, 84);
      const media = hasVideo
        ? `<video class="bg" id="${id}-bg" src="${sc.video}" autoplay muted loop playsinline style="object-fit:cover;width:100%;height:100%"></video><div class="shade"></div>`
        : hasImg
          ? `<div class="bg" id="${id}-bg" style="background-image:url('${sc.image}')"></div><div class="shade"></div>`
          : `<div class="placeholder"><div class="dots"></div>${BRAND_MARK_AS_BIG}</div>`;
      block = `<div class="media" id="${id}-media">${media}</div>
      <div class="panel" id="${id}-panel">
        <div class="bar" id="${id}-bar"></div>
        <div class="headline" id="${id}-head" style="font-size:${fs}px">${esc(text)}</div>
      </div>
      <div class="foot" id="${id}-foot"><span>${esc(job.title || 'مَشْهَد')}</span><span class="pin"></span></div>`;
    }
    sceneHtml.push(`<div class="scene clip" id="${id}" data-start="${sc.start.toFixed(3)}" data-duration="${sc.dur.toFixed(3)}">${block}</div>`);

    const S = sc.start;
    const D = sc.dur;
    const fade = Math.min(0.4, D * 0.25);
    // scene entrance (only from scene 2 on; scene 1 is visible from frame 0): crossfade + light slide
    if (i > 0) {
      scripts.push(`gsap.set("#${id}",{opacity:0,x:40});tl.to("#${id}",{opacity:1,x:0,duration:${fade},ease:"power2.out"},${(S - 0.01).toFixed(3)});`);
    }
    const t0 = S + 0.12;
    if (tpl === 'bold') {
      scripts.push(`gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.5,ease:"power3.out"},${t0.toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-head",{opacity:0,y:64});tl.to("#${id}-head",{opacity:1,y:0,duration:0.62,ease:"power3.out"},${(t0 + 0.1).toFixed(3)});`);
      if (hasVideo) {
        // motion is baked into the clip; no extra zoom
      } else if (hasImg) {
        const z = i % 2 === 0 ? 1.16 : 1.04;
        scripts.push(`gsap.fromTo("#${id}-bg",{scale:${i % 2 === 0 ? 1.05 : 1.16}},{scale:${z},duration:${(D + 0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});`);
      } else {
        scripts.push(`gsap.fromTo("#${id}-bg .o1",{x:0,y:0,scale:1},{x:${i % 2 ? -60 : 50},y:70,scale:1.18,duration:${(D + 0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});`);
        scripts.push(`gsap.fromTo("#${id}-bg .o2",{x:0,y:0},{x:${i % 2 ? 70 : -50},y:-60,duration:${(D + 0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});`);
      }
    } else if (tpl === 'story') {
      scripts.push(`gsap.set("#${id}-frame",{opacity:0,y:54,scale:0.97});tl.to("#${id}-frame",{opacity:1,y:0,scale:1,duration:0.6,ease:"power3.out"},${t0.toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-num",{opacity:0,scale:0.4});tl.to("#${id}-num",{opacity:1,scale:1,duration:0.5,ease:"back.out(2)"},${(t0 + 0.22).toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.45,ease:"power3.out"},${(t0 + 0.3).toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-head",{opacity:0,y:48});tl.to("#${id}-head",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0 + 0.38).toFixed(3)});`);
      if (hasImg && !hasVideo) scripts.push(`gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.14,duration:${(D + 0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});`);
    } else {
      scripts.push(`gsap.set("#${id}-media",{opacity:0,scale:1.04});tl.to("#${id}-media",{opacity:1,scale:1,duration:0.55,ease:"power2.out"},${t0.toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-panel",{y:140});tl.to("#${id}-panel",{y:0,duration:0.62,ease:"power3.out"},${(t0 + 0.05).toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-bar",{opacity:0,scaleX:0,transformOrigin:"right center"});tl.to("#${id}-bar",{opacity:1,scaleX:1,duration:0.45,ease:"power3.out"},${(t0 + 0.3).toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-head",{opacity:0,y:44});tl.to("#${id}-head",{opacity:1,y:0,duration:0.55,ease:"power3.out"},${(t0 + 0.36).toFixed(3)});`);
      scripts.push(`gsap.set("#${id}-foot",{opacity:0});tl.to("#${id}-foot",{opacity:1,duration:0.5,ease:"power1.out"},${(t0 + 0.6).toFixed(3)});`);
      if (hasImg && !hasVideo) scripts.push(`gsap.fromTo("#${id}-bg",{scale:1.04},{scale:1.13,duration:${(D + 0.2).toFixed(3)},ease:"none"},${S.toFixed(3)});`);
    }

    if (sc.audio) {
      const a = sc.audio;
      audioHtml.push(`<audio src="${a.src}" data-start="${a.start.toFixed(3)}" data-duration="${a.dur.toFixed(3)}" data-media-start="0" data-volume="1"></audio>`);
    }
  });

  const brandBlock = tpl === 'cards' ? '' : `<div class="mark" id="brand">${BRAND_MARK}<span class="name">مَشْهَد</span></div>`;
  const kicker = tpl === 'bold' && styleLabel ? `<div class="chip" id="chip">${styleLabel}</div>` : '';

  scripts.unshift(`tl.fromTo("#prog i",{scaleX:0},{scaleX:1,duration:${total.toFixed(3)},ease:"none"},0);`);
  if (tpl === 'bold') {
    scripts.unshift(`gsap.set("#brand",{opacity:0,y:-26});tl.to("#brand",{opacity:1,y:0,duration:0.5,ease:"power2.out"},0.05);`);
    if (kicker) scripts.unshift(`gsap.set("#chip",{opacity:0,y:-26});tl.to("#chip",{opacity:1,y:0,duration:0.5,ease:"power2.out"},0.12);`);
  } else if (tpl === 'story') {
    scripts.unshift(`gsap.set("#brand",{opacity:0,y:-26});tl.to("#brand",{opacity:1,y:0,duration:0.5,ease:"power2.out"},0.05);`);
  }

  return `<!doctype html>
<html lang="ar" dir="rtl" class="tpl-${tpl}">
<head>
<meta charset="utf-8" />
<title>${esc(job.title || 'مَشْهَد')}</title>
<style>${BASE_CSS}${cssFor(tpl, palette)}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total.toFixed(3)}" data-width="1080" data-height="1920" data-fps="30">
${sceneHtml.join('\n')}
${brandBlock}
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

const BRAND_MARK_AS_BIG = `<div class="biglogo">${BRAND_MARK.replace('class="logo"', 'class="logo" width="300" height="300"')}</div>`;
