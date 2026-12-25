#!/usr/bin/env node
// Renders one "maà had" job with HyperFrames.
// Usage: node render.mjs <job.json> [--out path/to/out.mp4] [--keep]
// job.json (remote mode):
// { jobId, target, style, template, palette, title, scenes:[{text, imageUrl, audioUrl}], assetBase, callbackUrl, callbackToken }
// Local mode: scenes use local file paths and no callbackUrl.

import fs from 'node:s';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURL } from 'node:url';
import { buildHtml } from './templates.mjs\;

