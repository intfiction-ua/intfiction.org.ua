#!/usr/bin/env node
/**
 * Adds itch.io "AI Disclosure" tags to game cards:
 *   npm run add-ai-disclosure [-- --dry-run]
 *
 * For every content/game/<slug>/index.md with an itch.io link, fetches the
 * page and writes the tags to front matter as `ai_disclosure`, e.g.
 *   ai_disclosure:
 *       - "ai-assisted"
 *       - "ai-code"
 * (slugs come from itch.io tag URLs: itch.io/games/ai-code -> "ai-code").
 * Games without a disclosure row are left untouched; an existing
 * `ai_disclosure` block is replaced.
 */
const fs = require('fs');
const path = require('path');

const GAMES_DIR = path.join(__dirname, '..', 'content', 'game');
const USER_AGENT = 'Mozilla/5.0 (compatible; itch-ai-disclosure-script)';
const DRY_RUN = process.argv.includes('--dry-run');

function findItchUrl(frontMatter) {
  const m = frontMatter.match(/https?:\/\/[a-z0-9_-]+\.itch\.io\/[a-z0-9_-]+/i);
  return m ? m[0] : null;
}

function parseDisclosure(html) {
  const row = html.match(/<td>\s*AI Disclosure\s*<\/td>\s*<td>([\s\S]*?)<\/td>/i);
  if (!row) return null;
  // drop the free-text statement, keep only the tag links
  const cell = row[1].replace(/<div class="ai_disclosure_statement">[\s\S]*?<\/div>/i, '');
  const tags = [ ...cell.matchAll(/href="[^"]*\/games\/([a-z0-9-]+)"/gi) ].map((m) => m[1]);
  return tags.length ? tags : null;
}

function applyTags(content, tags) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  let fm = m[1];
  // remove an existing block
  fm = fm.replace(/^ai_disclosure:[^\n]*(?:\r?\n[ \t]+-[^\n]*)*/m, '').replace(/(\r?\n){2,}/g, eol).replace(/^\s+/, '');
  const block = [ 'ai_disclosure:', ...tags.map((t) => `    - "${t}"`) ].join(eol);
  // keep it before `links:` if present, otherwise at the end
  fm = /^links:/m.test(fm) ? fm.replace(/^links:/m, `${block}${eol}links:`) : `${fm}${eol}${block}`;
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
      const tags = parseDisclosure(await res.text());
      if (!tags) { console.log(`- ${slug}: no AI disclosure`); continue; }
      const updated = applyTags(content, tags);
      if (updated === content) { console.log(`= ${slug}: up to date (${tags.join(', ')})`); continue; }
      if (!DRY_RUN) fs.writeFileSync(file, updated);
      changed++;
      console.log(`+ ${slug}: ${tags.join(', ')}`);
    } catch (e) {
      console.error(`! ${slug}: ${url} - ${e.message}`);
    }
  }
  console.log(`${DRY_RUN ? 'Would update' : 'Updated'} ${changed} game(s).`);
}

main();
