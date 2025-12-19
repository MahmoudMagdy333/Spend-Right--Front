#!/usr/bin/env node
const fs = require('fs').promises;
const path = require('path');

const distDir = path.resolve(__dirname, '../dist');

// Default targets that we will replace (safe, specific host:port patterns and plain origins)
const DEFAULT_TARGETS = [
  // plain origins (added to catch runtime fallbacks)
  'http://localhost',
  'http://127.0.0.1',

  // host:port variants we commonly see in dev
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://localhost:5174'
];

async function walk(dir, callback) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, callback);
    else await callback(full);
  }
}

(async function main() {
  const replaceTo = process.env.FRONTEND_REPLACE_TO || process.env.FRONTEND_VITE_API || process.env.VITE_API_URL || '';
  const fromList = (process.env.FRONTEND_REPLACE_FROM || DEFAULT_TARGETS.join(',')).split(',').map(s => s.trim()).filter(Boolean);

  if (!replaceTo) {
    console.log('[remove-localhost] No replacement target provided in env (FRONTEND_REPLACE_TO|FRONTEND_VITE_API|VITE_API_URL).');
    console.log('[remove-localhost] Will only report occurrences but will not modify files.');
  } else {
    console.log('[remove-localhost] Replacement target:', replaceTo);
  }

  const exts = new Set(['.js', '.html', '.css', '.json', '.map', '.svg']);
  let occurrences = 0;
  let replacements = 0;

  try {
    await fs.access(distDir);
  } catch (e) {
    console.warn('[remove-localhost] dist directory not found, skipping.');
    process.exit(0);
  }

  await walk(distDir, async file => {
    const ext = path.extname(file).toLowerCase();
    if (!exts.has(ext)) return;
    let content = await fs.readFile(file, 'utf8');
    let matched = false;

    for (const from of fromList) {
      if (content.indexOf(from) !== -1) {
        occurrences++;
        matched = true;
        if (replaceTo) {
          // Replace all exact matches of `from` with replaceTo
          const re = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
          content = content.replace(re, replaceTo);
          replacements++;
        }
      }
    }

    if (matched && replaceTo) {
      await fs.writeFile(file, content, 'utf8');
      console.log('[remove-localhost] Patched', file);
    } else if (matched) {
      console.log('[remove-localhost] Found occurrences (no patch):', file);
    }
  });

  console.log(`[remove-localhost] Done — occurrences: ${occurrences}, replacements: ${replacements}`);
  if (occurrences > 0 && !replaceTo) process.exit(0);
})();
