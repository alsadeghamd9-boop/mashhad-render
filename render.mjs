#!/usr/bin/env node
// Renders one "مَشْهَد" job with HyperFrames.
// Usage: node render.mjs <job.json> [--out path/to/out.mp4] [--keep]
// job.json (remote mode):
// { jobId, target, style, template, palette, title, scenes:[{text, imageUrl, audioUrl}],
//   assetBase, callbackUrl, callbackToken }
// Local mode: scenes[].image / scenes[].audio are local file paths and no callbackUrl.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildHtml } from './templates.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';

const args = process.argv.slice(2);
const jobPath = args.find((a) => !a.startsWith('--'));
const outArgIdx = args.indexOf('--out');
const outArg = outArgIdx >= 0 ? args[outArgIdx + 1] : null;
const emitIdx = args.indexOf('--emit');
const emitDir = emitIdx >= 0 ? args[emitIdx + 1] : null;
if (!jobPath) {
  console.error('usage: node render.mjs <job.json> [--out out.mp4]');
  process.exit(2);
}
const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
const log = (...a) => console.error('[render]', ...a);

function run(cmd, cmdArgs, opts = {}) {
  const r = spawnSync(cmd, cmdArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  if (r.error && r.error.code === 'ENOENT' && cmd === 'ffprobe') return run('ffmpeg', ['-hide_banner', '-i', ...cmdArgs.slice(2)], opts);
  return r;
}

function wavDuration(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(4096);
    fs.readSync(fd, buf, 0, 4096, 0);
    fs.closeSync(fd);
    if (buf.toString('ascii', 0, 4) !== 'RIFF') return null;
    let off = 12;
    let byteRate = 0;
    let dataSize = 0;
    while (off + 8 <= buf.length) {
      const id = buf.toString('ascii', off, off + 4);
      const size = buf.readUInt32LE(off + 4);
      if (id === 'fmt ') byteRate = buf.readUInt32LE(off + 8 + 8);
      if (id === 'data') {
        dataSize = size;
        break;
      }
      off += 8 + size + (size % 2);
    }
    if (byteRate > 0 && dataSize > 0) return dataSize / byteRate;
  } catch {}
  return null;
}

function mediaDuration(file) {
  const r = run(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  const v = parseFloat((r.stdout || '').trim());
  if (Number.isFinite(v) && v > 0) return v;
  const w = wavDuration(file);
  if (w) return w;
  throw new Error('cannot measure duration of ' + file);
}

async function download(url, dest) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      return;
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

function pickTemplate(style, template) {
  if (template === 'bold' || template === 'story' || template === 'cards') return template;
  if (style === 'edu') return 'story';
  if (style === 'post') return 'cards';
  return 'bold';
}

/** Decide scene start/duration and per-scene audio placement to hit the target length. */
function layoutTimings(target, audioDurs, speed) {
  const n = audioDurs.length;
  const hasAudio = audioDurs.some((d) => d > 0);
  const out = [];
  if (!hasAudio) {
    const d = target / n;
    for (let i = 0; i < n; i++) out.push({ start: i * d, dur: d, audioStart: 0, audioDur: 0 });
    return out;
  }
  const a = audioDurs.map((d) => (d > 0 ? d / speed : 1.4));
  let gaps = Array.from({ length: n }, (_, i) => (i === n - 1 ? 0.4 : 0.28));
  let leads = Array.from({ length: n }, (_, i) => (i === 0 ? 0.3 : 0.16));
  const base = a.reduce((x, y) => x + y, 0) + gaps.reduce((x, y) => x + y, 0) + leads.reduce((x, y) => x + y, 0);
  let pads = Array(n).fill(0);
  if (base < target) {
    const extra = (target - base) / n;
    pads = pads.map(() => extra);
  } else if (base > target + 0.05) {
    // squeeze gaps first, then leads
    const cut = Math.min(base - target, gaps.reduce((x, y) => x + y, 0) + leads.reduce((x, y) => x + y, 0) - n * 0.04);
    const gsum = gaps.reduce((x, y) => x + y, 0);
    const lsum = leads.reduce((x, y) => x + y, 0);
    gaps = gaps.map((g) => Math.max(0.04, g - (cut * gsum) / (gsum + lsum) / n));
    leads = leads.map((l) => Math.max(0.04, l - (cut * lsum) / (gsum + lsum) / n));
  }
  let t = 0;
  for (let i = 0; i < n; i++) {
    const dur = leads[i] + a[i] + pads[i] + gaps[i];
    out.push({ start: t, dur, audioStart: t + leads[i], audioDur: a[i] });
    t += dur;
  }
  return out;
}


// ---- LTX image-to-video (free Hugging Face space) ----
const LTX_HOSTS = [
  'https://lightricks-ltx-video-distilled.hf.space',
  'https://linoyts-ltx-video-distilled.hf.space',
];

async function hfUpload(host, file) {
  const buf = fs.readFileSync(file);
  const fd = new FormData();
  fd.append('files', new Blob([buf]), path.basename(file));
  const r = await fetch(host + '/gradio_api/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('upload HTTP ' + r.status);
  const j = await r.json();
  const p = Array.isArray(j) ? j[0] : null;
  if (!p) throw new Error('upload returned no path');
  return p;
}

async function ltxClip(imagePath, prompt, outPath) {
  for (const host of LTX_HOSTS) {
    try {
      const uploaded = await hfUpload(host, imagePath);
      const body = {
        data: [
          prompt,
          'worst quality, inconsistent motion, blurry, jittery, distorted',
          { path: uploaded, meta: { _type: 'gradio.FileData' } },
          null,
          512,
          704,
          'image-to-video',
          3,
          9,
          42,
          true,
          1,
          false,
        ],
      };
      const c = await fetch(host + '/gradio_api/call/image_to_video', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
      if (!c.ok) throw new Error('call HTTP ' + c.status);
      const { event_id: eventId } = await c.json();
      if (!eventId) throw new Error('no event_id');
      const stream = await fetch(`${host}/gradio_api/call/image_to_video/${eventId}`, {
        signal: AbortSignal.timeout(120000),
      });
      const text = await stream.text();
      const m = text.match(/"url"\s*:\s*"([^"]+\.mp4[^"]*)"/);
      if (!m) throw new Error('no video url in stream');
      const url = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
      await download(url, outPath);
      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 10000) return outPath;
      throw new Error('downloaded file too small');
    } catch (e) {
      log('[ltx] failed on', host, String(e && e.message));
    }
  }
  return null;
}

// stretch a short clip to the scene length by looping it
function fitClip(input, out, seconds) {
  const r = run(FFMPEG, [
    '-v', 'error', '-y',
    '-stream_loop', '-1',
    '-i', input,
    '-t', seconds.toFixed(3),
    '-r', '30',
    '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    out,
  ]);
  if (r.status === 0 && fs.existsSync(out)) return out;
  log('[ltx] fitClip failed', (r.stderr || '').slice(-400));
  return null;
}

async function main() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mashhad-'));
  const assets = path.join(work, 'assets');
  fs.mkdirSync(assets, { recursive: true });
  for (const f of ['gsap.min.js', 'cairo-arabic.woff2', 'cairo-latin-ext.woff2', 'cairo-latin.woff2']) {
    fs.copyFileSync(path.join(HERE, 'assets', f), path.join(assets, f));
  }
  fs.writeFileSync(
    path.join(work, 'hyperframes.json'),
    JSON.stringify({ paths: { assets: 'assets' }, media: { autoProxy: true } }, null, 2)
  );
  fs.writeFileSync(path.join(work, 'package.json'), JSON.stringify({ name: 'mashhad-job', private: true }));

  const target = Number(job.target) || 15;
  const scenesIn = Array.isArray(job.scenes) ? job.scenes : [];
  if (!scenesIn.length) throw new Error('job has no scenes');

  // 1. fetch / copy assets
  const local = [];
  for (let i = 0; i < scenesIn.length; i++) {
    const s = scenesIn[i];
    let image = null;
    if (s.image || s.imageUrl) {
      const ext = (String(s.image || s.imageUrl).match(/\.(jpe?g|png|webp|gif)(\?|$)/i) || [null, 'jpg'])[1].toLowerCase().replace('jpeg', 'jpg');
      const name = `assets/img-${i + 1}.${ext === 'jpg' ? 'jpg' : ext}`;
      const dest = path.join(work, name);
      if (s.image) fs.copyFileSync(s.image, dest);
      else await download(s.imageUrl, dest);
      image = name;
    }
    let clip = null;
    if (image) {
      const imgPath = path.join(work, image);
      const base = String(s.imgPrompt || '').trim();
      const prompt = (/[\u0600-\u06FF]/.test(base) || !base ? 'cinematic documentary scene, people and place, natural light' : base) + ', subtle natural motion, cinematic';
      const raw = path.join(work, `assets/raw-${i + 1}.mp4`);
      log('generating clip for scene', i + 1);
      const made = await ltxClip(imgPath, prompt, raw);
      if (made) {
        const fitted = fitClip(made, path.join(work, `assets/vid-${i + 1}.mp4`), Math.max(3, Number(s.durHint) || 4));
        if (fitted) clip = `assets/vid-${i + 1}.mp4`;
      }
      if (!clip) log('scene', i + 1, 'has no clip, using still image');
    }

    let audioFile = null;
    let audioDur = 0;
    if (s.audio || s.audioUrl) {
      const dest = path.join(work, `assets/audio-${i + 1}.wav`);
      if (s.audio) fs.copyFileSync(s.audio, dest);
      else await download(s.audioUrl, dest);
      audioDur = mediaDuration(dest);
      audioFile = dest;
    }
    local.push({ text: String(s.text || '').trim(), image, clip, audioFile, audioDur });
  }

  // 2. plan timings (speed up slightly only when the speech is longer than the target)
  const hasAudio = local.some((s) => s.audioFile);
  let speed = 1;
  if (hasAudio) {
    const n = local.length;
    const raw = local.reduce((x, s) => x + (s.audioFile ? s.audioDur : 1.4), 0) + n * 0.28 + 0.3 + 0.12;
    if (raw > target) speed = Math.min(1.12, raw / target);
  }
  const timings = layoutTimings(target, local.map((s) => s.audioDur), speed);
  const total = Math.max(...timings.map((t) => t.start + t.dur));

  // 3. apply speed to audio when needed
  if (hasAudio && speed > 1.005) {
    for (const s of local) {
      if (!s.audioFile) continue;
      const tmp = s.audioFile.replace('.wav', '.fast.wav');
      const r = run(FFMPEG, ['-v', 'error', '-y', '-i', s.audioFile, '-filter:a', `atempo=${speed.toFixed(4)},aresample=48000`, '-ac', '2', '-c:a', 'pcm_s16le', tmp]);
      if (r.status === 0 && fs.existsSync(tmp)) {
        fs.renameSync(tmp, s.audioFile);
        s.audioDur = s.audioDur / speed;
      } else {
        log('atempo failed, keeping original audio', r.stderr);
      }
    }
  }

  // 4. build composition
  const tpl = pickTemplate(job.style, job.template);
  const scenes = local.map((s, i) => {
    const t = timings[i];
    const audio = s.audioFile && t.audioDur > 0 ? { src: `assets/audio-${i + 1}.wav`, start: t.audioStart, dur: Math.min(t.audioDur, Math.max(0.2, t.dur - (t.audioStart - t.start) - 0.02)) } : null;
    return { text: s.text, image: s.image, video: s.clip, audio, start: t.start, dur: t.dur };
  });
  fs.writeFileSync(path.join(work, 'index.html'), buildHtml(job, scenes, total, tpl));
  log('template', tpl, 'speed', speed.toFixed(2), 'scenes', scenes.length, 'total', total.toFixed(2));
  if (emitDir) {
    fs.rmSync(emitDir, { recursive: true, force: true });
    fs.cpSync(work, emitDir, { recursive: true });
    log('emitted composition to', emitDir);
    return;
  }

  // 5. render with HyperFrames
  const out = path.resolve(outArg || path.join(work, 'out', 'video.mp4'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const hfBin = path.join(HERE, 'node_modules', '.bin', 'hyperframes');
  const bin = fs.existsSync(hfBin) ? hfBin : 'hyperframes';
  const renderArgs = ['render', work, '-o', out, '--fps', '30', '--format', 'mp4', '--quality', 'standard', '--quiet'];
  log('running', bin, renderArgs.join(' '));
  const r = run(bin, renderArgs, { timeout: 25 * 60 * 1000 });
  if (r.status !== 0 || !fs.existsSync(out)) {
    const msg = String(r.stderr || r.stdout || (r.error && r.error.message) || r.error || '');
    throw new Error('hyperframes render failed: ' + msg.slice(-1500));
  }

  // 6. verify output
  const probe = run(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate:format=duration,size', '-of', 'json', out]);
  let info = {};
  try {
    info = JSON.parse(probe.stdout || '{}');
  } catch {}
  const streams = info.streams || [];
  const v = streams.find((s) => s.codec_type === 'video');
  const a = streams.find((s) => s.codec_type === 'audio');
  const summary = {
    ok: !!v,
    codec: v && v.codec_name,
    width: v && v.width,
    height: v && v.height,
    fps: v && v.r_frame_rate,
    audio: a ? a.codec_name : null,
    duration: info.format ? Number(info.format.duration) : null,
    bytes: fs.statSync(out).size,
    template: tpl,
  };
  log('result', JSON.stringify(summary));

  // 7. upload to callback
  if (job.callbackUrl) {
    let uploaded = false;
    for (let i = 0; i < 3 && !uploaded; i++) {
      try {
        const res = await fetch(job.callbackUrl, {
          method: 'POST',
          headers: { 'content-type': 'video/mp4', 'x-job-id': String(job.jobId || ''), 'x-token': String(job.callbackToken || ''), 'x-summary': JSON.stringify(summary) },
          body: fs.readFileSync(out),
        });
        if (!res.ok) throw new Error('callback HTTP ' + res.status + ' ' + (await res.text()).slice(0, 200));
        uploaded = true;
      } catch (e) {
        log('upload attempt', i + 1, 'failed:', e.message);
        await new Promise((r2) => setTimeout(r2, 2500));
      }
    }
    if (!uploaded) throw new Error('could not deliver the finished video');
  }
  fs.rmSync(work, { recursive: true, force: true });
  console.log('__RESULT__' + JSON.stringify(summary));
}

async function notifyFailure(message) {
  if (!job || !job.callbackUrl) return;
  try {
    await fetch(job.callbackUrl, {
      method: 'POST',
      headers: { 'x-job-id': String(job.jobId || ''), 'x-token': String(job.callbackToken || ''), 'x-error': encodeURIComponent(String(message || 'error').slice(0, 200)) },
    });
  } catch (e) {
    console.error('[render] could not report failure', e.message);
  }
}

main().catch(async (e) => {
  console.error('[render] FAILED', e && e.stack ? e.stack : e);
  await notifyFailure((e && e.message) || e);
  console.log('__RESULT__' + JSON.stringify({ ok: false, error: String((e && e.message) || e).slice(0, 500) }));
  process.exit(1);
});
