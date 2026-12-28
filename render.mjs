#!/usr/bin/env node
// Renders one "مَشْهَد" job with HyperFrames.
// Usage: node render.mjs <job.json> [--out path/to/out.mp4] [--keep]
// job.json (remote mode):
// { jobId, target, style, template, palette, title, scenes:[{text, imageUrl, videoUrl, audioUrl}], 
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
      const headers = {};
      if (url.includes('ccmixter.org')) headers['Referer'] = 'https://ccmixter.org/';
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      return;
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

async function imageToLtxVideo(imagePath, prompt, dest) {
  const LTX_BASE = 'https://lightricks-ltx-video-distilled.hf.space';
  const fullPrompt = (prompt || 'sudanese scene') + ', subtle natural motion, cinematic';
  const negPrompt = 'worst quality, inconsistent motion, blurry, jittery, distorted';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // Step 1: Upload image
      const imgBuf = fs.readFileSync(imagePath);
      const blob = new Blob([imgBuf], { type: 'image/jpeg' });
      const formData = new FormData();
      formData.append('files', blob, 'image.jpg');
      const uploadCtrl = new AbortController(); const uploadTid = setTimeout(() => uploadCtrl.abort(), 15000);
      const uploadRes = await fetch(LTX_BASE + '/gradio_api/upload', { method: 'POST', body: formData, signal: uploadCtrl.signal }).finally(() => clearTimeout(uploadTid));
      if (!uploadRes.ok) throw new Error('upload failed ' + uploadRes.status);
      const uploadData = await uploadRes.json();
      const remotePath = Array.isArray(uploadData) ? uploadData[0] : null;
      if (!remotePath) throw new Error('no remote path');

      // Step 2: Call image_to_video
      const callCtrl = new AbortController(); const callTid = setTimeout(() => callCtrl.abort(), 15000);
      const callRes = await fetch(LTX_BASE + '/gradio_api/call/image_to_video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [fullPrompt, negPrompt, { path: remotePath, meta: { _type: 'gradio.FileData' } }, null, 512, 704, 'image-to-video', 3, 9, 42, true, 1, false]
        }),
        signal: callCtrl.signal,
      }).finally(() => clearTimeout(callTid));
      if (!callRes.ok) throw new Error('call failed ' + callRes.status);
      const callData = await callRes.json();
      const eventId = callData.event_id;
      if (!eventId) throw new Error('no event_id');

      // Step 3: Poll SSE (90s deadline)
      let videoUrl = null;
      const deadline = Date.now() + 90000;
      for (let i = 0; i < 25; i++) {
        if (Date.now() > deadline) break;
        await new Promise((r) => setTimeout(r, 4000));
        if (Date.now() > deadline) break;
        try {
          const pollCtrl = new AbortController(); const pollTid = setTimeout(() => pollCtrl.abort(), 10000);
          const pollRes = await fetch(LTX_BASE + '/gradio_api/call/image_to_video/' + eventId, {
            headers: { 'Accept': 'text/event-stream' },
            signal: pollCtrl.signal,
          }).finally(() => clearTimeout(pollTid));
          if (!pollRes.ok) continue;
          const text = await pollRes.text();
          const lines = text.split('\n');
          for (const line of lines) {
            if (line.startsWith('data:')) {
              try {
                const json = JSON.parse(line.slice(5).trim());
                if (Array.isArray(json)) {
                  for (const item of json) {
                    if (item && item.video && item.video.url) { videoUrl = item.video.url; break; }
                  }
                }
                if (!videoUrl && json.video && json.video.url) videoUrl = json.video.url;
                if (videoUrl) break;
              } catch (e) {}
            }
          }
          if (videoUrl) break;
        } catch (e) {}
      }
      if (!videoUrl) throw new Error('no video url');

      // Step 4: Download video
      const vidCtrl = new AbortController(); const vidTid = setTimeout(() => vidCtrl.abort(), 30000);
      const vidRes = await fetch(videoUrl, { signal: vidCtrl.signal }).finally(() => clearTimeout(vidTid));
      if (!vidRes.ok) throw new Error('download failed ' + vidRes.status);
      fs.writeFileSync(dest, Buffer.from(await vidRes.arrayBuffer()));
      log('LTX video generated:', dest);
      return dest;
    } catch (e) {
      log('LTX attempt', attempt + 1, 'failed:', e.message);
      if (attempt === 0) await new Promise((r) => setTimeout(r, 2000));
    }
  }
  return null;
}


function pickTemplate(style, template) {
  const alias = { ad: 'bold', edu: 'story', trailer: 'bold', kids: 'story', shorts: 'cards' };
  if (alias[template]) return alias[template];
  if (['bold', 'story', 'cards'].includes(template)) return template;
  if (style === 'edu') return 'story';
  if (style === 'ad') return 'bold';
  if (style === 'short') return 'cards';
  if (style === 'long') return 'story';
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

function makeZoompan(imagePath, outPath, dur, mode) {
  const frames = Math.max(1, Math.round(dur * 30));
  let zExpr, xExpr, yExpr;
  if (mode === 0) {
    // zoom in (slow)
    zExpr = `min(1.15,1+0.15*on/${frames})`;
    xExpr = `iw/2-(iw/zoom/2)`;
    yExpr = `ih/2-(ih/zoom/2)`;
  } else if (mode === 1) {
    // zoom out (slow)
    zExpr = `max(1,1.15-0.15*on/${frames})`;
    xExpr = `iw/2-(iw/zoom/2)`;
    yExpr = `ih/2-(ih/zoom/2)`;
  } else {
    // pan right (slow)
    zExpr = `1.1`;
    xExpr = `(iw-iw/zoom)*on/${frames}`;
    yExpr = `ih/2-(ih/zoom/2)`;
  }
  const vf = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=1:s=1080x1920:fps=30`;
  const r = run(FFMPEG, [
    '-y', '-loop', '1', '-framerate', '30', '-i', imagePath,
    '-vf', vf,
    '-t', dur.toFixed(3), '-r', '30',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '23',
    '-pix_fmt', 'yuv420p', '-an', outPath,
  ]);
  return r.status === 0 && fs.existsSync(outPath);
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
  // Check if any scene has an image or video
  const hasAnyMedia = scenesIn.some((s) => s.imageUrl || s.videoUrl || s.image || s.video);
  if (!hasAnyMedia) throw new Error('لا توجد صور أو مقاطع، العدة 15 ثانية فاضية');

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
    let video = null;
    if (s.video || s.videoUrl) {
      const name = `assets/vid-${i + 1}.mp4`;
      const dest = path.join(work, name);
      if (s.video) fs.copyFileSync(s.video, dest);
      else await download(s.videoUrl, dest);
      video = name;
    }
    // Static images get ffmpeg zoompan motion later (after timings are known).
    let audioFile = null;
    let audioDur = 0;
    if (s.audio || s.audioUrl) {
      const dest = path.join(work, `assets/audio-${i + 1}.wav`);
      if (s.audio) fs.copyFileSync(s.audio, dest);
      else await download(s.audioUrl, dest);
      audioDur = mediaDuration(dest);
      audioFile = dest;
    }
    local.push({ text: String(s.text || '').trim(), image, video, audioFile, audioDur });
  }

  // 1b. Generate TTS audio with Piper (offline, no keys) when voice === 'piper'
  const voiceOpt = (job.options && job.options.voice) || job.voice || 'piper';
  if (voiceOpt === 'piper') {
    const PIPER_MODEL = process.env.PIPER_MODEL || path.join(HERE, 'models', 'ar_JO-clartts-medium.onnx');
    for (let i = 0; i < local.length; i++) {
      const s = local[i];
      if (!s.text) continue;
      const audioDest = path.join(work, `assets/audio-${i + 1}.wav`);
      try {
        const textFile = path.join(work, `assets/text-${i + 1}.txt`);
        fs.writeFileSync(textFile, s.text);
        // Run piper via shell pipe
        const pyBin = process.env.PIPER_PYTHON || 'python3';
        const cmd = `cat "${textFile}" | ${pyBin} -m piper -m "${PIPER_MODEL}" -f "${audioDest}" 2>&1`;
        const r = spawnSync('bash', ['-c', cmd], { encoding: 'utf8', timeout: 120000 });
        if (r.status === 0 && fs.existsSync(audioDest) && fs.statSync(audioDest).size > 1000) {
          s.audioFile = audioDest;
          s.audioDur = mediaDuration(audioDest);
          log('Piper TTS generated for scene', i + 1, 'duration', s.audioDur.toFixed(2));
        } else {
          log('Piper TTS failed for scene', i + 1, (r.stderr || r.stdout || '').slice(-300));
        }
      } catch (e) {
        log('Piper TTS error for scene', i + 1, e.message);
      }
    }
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

  // 3a. generate ffmpeg zoompan clips for static images (alternating camera motion)
  for (let i = 0; i < local.length; i++) {
    const s = local[i];
    if (s.video || !s.image) continue;
    const t = timings[i];
    const sceneDur = t.dur;
    const imgPath = path.join(work, s.image);
    const vidName = `assets/vid-${i + 1}.mp4`;
    const vidDest = path.join(work, vidName);
    const mode = i % 3; // 0 zoom in, 1 zoom out, 2 pan right
    log('generating ffmpeg zoompan for scene', i + 1, 'mode', mode, 'dur', sceneDur.toFixed(2));
    const ok = makeZoompan(imgPath, vidDest, sceneDur, mode);
    if (ok) {
      s.video = vidName;
      log('zoompan generated for scene', i + 1);
    } else {
      log('zoompan failed for scene', i + 1, '- will use static image');
    }
  }

  // 3b. process video clips to match scene duration and 1080x1920
  for (let i = 0; i < local.length; i++) {
    const s = local[i];
    if (!s.video) continue;
    const t = timings[i];
    const sceneDur = t.dur;
    const srcPath = path.join(work, s.video);
    const outPath = path.join(work, `assets/vid-${i + 1}-proc.mp4`);
    // Scale + crop to 1080x1920, loop to scene duration
    const r = run(FFMPEG, [
      '-v', 'error', '-y',
      '-stream_loop', '-1',
      '-i', srcPath,
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1',
      '-t', sceneDur.toFixed(3),
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '23',
      '-an', '-r', '30',
      outPath
    ]);
    if (r.status === 0 && fs.existsSync(outPath)) {
      s.video = `assets/vid-${i + 1}-proc.mp4`;
      log('video processed for scene', i + 1, 'duration', sceneDur.toFixed(2));
    } else {
      log('video processing failed for scene', i + 1, r.stderr);
      // Fall back to image if available
      s.video = null;
    }
  }

  // 4. build composition
  const tpl = pickTemplate(job.style, job.template);
  const scenes = local.map((s, i) => {
    const t = timings[i];
    const audio = s.audioFile && t.audioDur > 0 ? { src: `assets/audio-${i + 1}.wav`, start: t.audioStart, dur: Math.min(t.audioDur, Math.max(0.2, t.dur - (t.audioStart - t.start) - 0.02)) } : null;
    return { text: s.text, image: s.image, video: s.video, audio, start: t.start, dur: t.dur };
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

  // 5b. mix background music if requested (low volume, fade in/out)
  const musicOpt = (job.options && job.options.music) || job.music || 'none';
  const musicTrack = (job.options && job.options.musicTrack) || job.musicTrack || null;
  let musicFile = null;
  let musicLabel = null;
  if (musicTrack && musicTrack.url && musicTrack.url.startsWith('http')) {
    // Download searched track
    try {
      const ext = musicTrack.url.split('.').pop().split('?')[0] || 'mp3';
      const dlFile = path.join(os.tmpdir(), `music-${Date.now()}.${ext}`);
      await download(musicTrack.url, dlFile);
      if (fs.existsSync(dlFile) && fs.statSync(dlFile).size > 0) {
        musicFile = dlFile;
        musicLabel = musicTrack.name || 'searched-track';
        log('downloaded searched music:', musicLabel);
      }
    } catch (e) {
      log('failed to download searched music:', e && e.message);
    }
  }
  if (!musicFile && ['calm', 'funk'].includes(musicOpt)) {
    const f = path.join(HERE, 'music', musicOpt + '.mp3');
    if (fs.existsSync(f)) {
      musicFile = f;
      musicLabel = musicOpt;
    }
  }
  if (musicFile) {
    const musicFile = path.join(HERE, 'music', validMusic + '.mp3');
    const musicOut = out.replace(/\.mp4$/, '.music.mp4');
    const vidDur = total;
    const fadeOutStart = Math.max(0, vidDur - 1.5);
    // check if video has audio stream
    const probe2 = run(FFPROBE, ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', out]);
    const hasVidAudio = (probe2.stdout || '').trim().length > 0;
    let filterComplex;
    if (hasVidAudio) {
      filterComplex = `[1:a]volume=0.15,afade=t=in:st=0:d=1,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=1.5[music];[0:a][music]amix=inputs=2:duration=first:dropout_transition=2[aout]`;
    } else {
      filterComplex = `[1:a]volume=0.15,afade=t=in:st=0:d=1,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=1.5,atrim=0:${vidDur.toFixed(2)}[aout]`;
    }
    const r = run(FFMPEG, [
      '-y', '-i', out, '-stream_loop', '-1', '-i', musicFile,
      '-filter_complex', filterComplex,
      '-map', '0:v', '-map', '[aout]',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k',
      '-t', vidDur.toFixed(3), musicOut,
    ]);
    if (r.status === 0 && fs.existsSync(musicOut)) {
      fs.renameSync(musicOut, out);
      log('background music mixed:', musicLabel);
    } else {
      log('music mixing failed:', (r.stderr || '').slice(-500));
    }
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
