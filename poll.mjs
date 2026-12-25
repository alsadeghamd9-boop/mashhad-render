#!/usr/bin/env node
// Polls the app for queued render jobs and renders them one by one.
// Used by the scheduled workflow when the app has no GitHub token to dispatch directly.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Filled after the app is published.
const SITE_URL = process.env.MASHHAD_SITE_URL || 'https://site-39qwly.freebuff.site';

const MAX_JOBS = 4;
const MAX_MINUTES = 30;
const started = Date.now();

async function claim() {
  const res = await fetch(`${SITE_URL}/api/render/claim`, { headers: { 'user-agent': 'mashhad-render' } });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error('claim HTTP ' + res.status);
  return res.json();
}

for (let n = 0; n < MAX_JOBS; n++) {
  if (Date.now() - started > MAX_MINUTES * 60000) break;
  let job;
  try {
    job = await claim();
  } catch (e) {
    console.error('[poll] claim failed:', e.message);
    break;
  }
  if (!job) {
    console.log('[poll] no queued jobs');
    break;
  }
  console.log('[poll] claimed job', job.jobId);
  const jobFile = path.join(HERE, `job-${job.jobId}.json`);
  fs.writeFileSync(jobFile, JSON.stringify(job));
  const r = spawnSync(process.execPath, [path.join(HERE, 'render.mjs'), jobFile], { stdio: 'inherit' });
  fs.rmSync(jobFile, { force: true });
  console.log('[poll] job', job.jobId, 'exit', r.status);
}
