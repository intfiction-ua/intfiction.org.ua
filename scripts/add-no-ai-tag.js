#!/usr/bin/env node
/**
 * Adds the itch.io "No AI" tag to the `ai_disclosure` front matter list:
 *   npm run add-no-ai-tag [-- --dry-run]
 *
 * For every content/game/<slug>/index.md with an itch.io link, fetches the
 * page and, if the game carries the "No AI" tag (itch.io/games/tag-no-ai),
 * appends "no-ai" to `ai_disclosure` (creating the block if missing).
 * Games without the tag are left untouched.
 */
const fs = require('fs');
const path = require('path');

const GAMES_DIR = path.join(__dirname, '..', 'content', 'game');
const USER_AGENT = 'Mozilla/5.0 (compatible; itch-no-ai-tag-script)';
const DRY_RUN = process.argv.includes('--dry-run');
const TAG = 'no-ai';

function findItchUrl(frontMatter) {
  const m = frontMatter.match(/https?:\/\/[a-z0-9_-]+\.itch\.io\/[a-z0-9_-]+/i);
  return m ? m[0] : null;
}

function hasNoAiTag(html) {
  return /href="[^"]*\/games\/(?:[a-z0-9-]+\/)*tag-no-ai(?:[?"#])/i.test(html);
}

function applyTag(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  let fm = m[1];
  const existing = fm.match(/^ai_disclosure:[^\n]*(?:\r?\n[ \t]+-[^\n]*)*/m);
  if (existing) {
    const tags = [ ...existing[0].matchAll(/^[ \t]+-\s*"?([a-z0-9-]+)"?/gim) ].map((x) => x[1]);
    if (tags.includes(TAG)) return content;
    const block = [ 'ai_disclosure:', ...[ ...tags, TAG ].map((t) => `    - "${t}"`) ].join(eol);
    fm = fm.replace(existing[0], () => block);
  } else {
    const block = `ai_disclosure:${eol}    - "${TAG}"`;
    fm = /^links:/m.test(fm) ? fm.replace(/^links:/m, `${block}${eol}links:`) : `${fm}${eol}${block}`;
  }
  return `---${eol}${fm}${eol}---${content.slice(m[0].length)}`;
}

async function main() {
  const slugs = fs.readdirSync(GAMES_DIR).filter((d) => fs.existsSync(path.join(GAMES_DIR, d, 'index.md')));
  let changed = 0;
  for (const slug of slugs) {
    const file = path.join(GAMES_DIR, slug, 'index.md');
    const content = fs.readFileSync(file, 'utf8');
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const url = fmMatch && findItchUrl(fmMatch[1]);
    if (!url) continue;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!hasNoAiTag(await res.text())) { console.log(`- ${slug}: no "No AI" tag`); continue; }
      const updated = applyTag(content);
      if (updated === content) { console.log(`= ${slug}: up to date`); continue; }
      if (!DRY_RUN) fs.writeFileSync(file, updated);
      changed++;
      console.log(`+ ${slug}: ${TAG}`);
    } catch (e) {
      console.error(`! ${slug}: ${url} - ${e.message}`);
    }
  }
  console.log(`${DRY_RUN ? 'Would update' : 'Updated'} ${changed} game(s).`);
}

main();
