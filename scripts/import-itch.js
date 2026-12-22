#!/usr/bin/env node
/**
 * Creates a draft game card from an itch.io page:
 *   npm run import-itch -- https://author.itch.io/game [--translation] [--force]
 *
 * Writes content/game/<slug>/index.md and downloads the cover next to it.
 * The result is a draft: check authors, genres and description by hand.
 */
const fs = require('fs');
const path = require('path');

const GAMES_DIR = path.join(__dirname, '..', 'content', 'game');
const USER_AGENT = 'Mozilla/5.0 (compatible; itch-import-script)';

// itch.io "Platforms" row -> our platform keys (src/utils/games-keys.js)
const PLATFORM_MAP = {
  html5: 'web',
  windows: 'windows',
  macos: 'macos',
  linux: 'linux',
  android: 'android',
  ios: 'ios',
};

// itch.io "Status" row -> our status keys
const STATUS_MAP = {
  released: null,
  'in development': 'in-progress',
  'on hold': 'in-progress',
  prototype: 'demo',
};

// lowercased itch.io genre or tag -> our genre
const GENRE_MAP = {
  adventure: 'пригоди',
  puzzle: 'головоломка',
  'role playing': 'рольова',
  strategy: 'стратегія',
  simulation: 'симулятор',
  survival: 'виживання',
  horror: 'хорор',
  'psychological horror': 'психологічний хорор',
  'lovecraftian horror': 'лавкрафтівський хорор',
  mystery: 'детектив',
  detective: 'детектив',
  fantasy: 'фентезі',
  'dark fantasy': 'темне фентезі',
  'sci-fi': 'наукова фантастика',
  'science fiction': 'наукова фантастика',
  comedy: 'комедія',
  funny: 'комедія',
  romance: 'романтика',
  'post-apocalyptic': 'постапокаліпсис',
  cyberpunk: 'кіберпанк',
  steampunk: 'стімпанк',
  surreal: 'сюрреалізм',
  historical: 'історичний',
  thriller: 'трилер',
  drama: 'драма',
  'slice of life': 'повсякденність',
  'dungeon crawler': 'підземелля',
  'escape game': 'квест-втеча',
};

// lowercased "Made with" value or tag -> engine name
const ENGINE_MAP = {
  twine: 'Twine',
  harlowe: 'Twine',
  sugarcube: 'Twine',
  ink: 'Ink',
  inky: 'Ink',
  atrament: 'Atrament',
  inform: 'Inform',
  inform7: 'Inform',
  'inform 7': 'Inform',
  choicescript: 'ChoiceScript',
  squiffy: 'Squiffy',
  texture: 'Texture',
  adventuron: 'Adventuron',
  dialog: 'Dialog',
  tads: 'TADS',
  quest: 'Quest',
  qsp: 'Qsp',
  "ren'py": "Ren'Py",
  renpy: "Ren'Py",
  bitsy: 'Bitsy',
  decker: 'Decker',
  godot: 'Godot',
  unity: 'Unity',
};

const usage = () => {
  console.log('Використання: npm run import-itch -- <URL сторінки на itch.io> [--translation] [--force]');
  console.log('  --translation  твір є перекладом: створити блок translation');
  console.log('  --force        перезаписати наявну картку');
  process.exit(1);
};

// ---------- HTML helpers ----------

const decodeEntities = (text) => text
  .replace(/&nbsp;/g, ' ')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (m, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([0-9a-f]+);/gi, (m, code) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/&amp;/g, '&');

const stripTags = (html) => decodeEntities(html.replace(/<[^>]*>/g, '')).trim();

const metaContent = (html, property) => {
  const re = new RegExp(`<meta[^>]*content="([^"]*)"[^>]*property="${property}"`, 'i');
  const re2 = new RegExp(`<meta[^>]*property="${property}"[^>]*content="([^"]*)"`, 'i');
  const m = html.match(re) || html.match(re2);
  return m ? decodeEntities(m[1]) : null;
};

// inner HTML of the first <div> whose opening tag matches `marker`, with nested divs
const divContent = (html, marker) => {
  const start = html.search(marker);
  if (start < 0) return null;
  const open = html.indexOf('>', start) + 1;
  const re = /<\/?div\b[^>]*>/gi;
  re.lastIndex = open;
  let depth = 1;
  let m = re.exec(html);
  while (m) {
    depth += m[0][1] === '/' ? -1 : 1;
    if (depth === 0) return html.slice(open, m.index);
    m = re.exec(html);
  }
  return html.slice(open);
};

// rows of the "More information" table: { Status: { text, html }, ... }
const infoRows = (html) => {
  const panel = divContent(html, /class="[^"]*game_info_panel_widget/) || '';
  const rows = {};
  const re = /<tr><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g;
  let m = re.exec(panel);
  while (m) {
    rows[stripTags(m[1])] = { html: m[2], text: stripTags(m[2]) };
    m = re.exec(panel);
  }
  return rows;
};

const linkTexts = (cellHtml) => [ ...(cellHtml || '').matchAll(/<a[^>]*>(.*?)<\/a>/g) ]
  .map((m) => stripTags(m[1]))
  .filter(Boolean);

const linkHrefs = (cellHtml) => [ ...(cellHtml || '').matchAll(/<a[^>]*href="([^"]+)"/g) ]
  .map((m) => decodeEntities(m[1]));

// Small HTML -> Markdown converter for itch.io descriptions
const htmlToMarkdown = (html) => {
  let md = html
    .replace(/\r?\n/g, ' ')
    .replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (m, level, text) => `\n\n${'#'.repeat(Math.max(Number(level), 2))} ${stripTags(text)}\n\n`)
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, tag, text) => (text.trim() ? `**${text.trim()}**` : ''))
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, tag, text) => (text.trim() ? `*${text.trim()}*` : ''))
    .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, href, text) => `[${stripTags(text).replace(/\s+/g, ' ')}](${decodeEntities(href)})`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (m, text) => `\n* ${text.trim()}`)
    .replace(/<\/?(ul|ol)[^>]*>/gi, '\n\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (m, text) => `\n\n> ${text.trim()}\n\n`)
    .replace(/<hr[^>]*>/gi, '\n\n---\n\n')
    .replace(/<\/?(p|div)[^>]*>/gi, '\n\n')
    .replace(/<[^>]*>/g, '');
  md = decodeEntities(md)
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/([^\n])\n(-{3,}|={3,})\n/g, '$1\n\n$2\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return md;
};

// ---------- YAML helpers ----------

const q = (text) => `"${String(text).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const yamlList = (name, items, indent = '') => (items.length
  ? [ `${indent}${name}:`, ...items.map((i) => `${indent}    - ${q(i)}`) ]
  : []);

const guessLinkType = (url) => {
  if (/store\.steampowered/.test(url)) return 'steam';
  if (/play\.google/.test(url)) return 'googleplay';
  if (/apps\.apple/.test(url)) return 'appstore';
  if (/ifdb\.org/.test(url)) return 'ifdb';
  if (/itch\.io/.test(url)) return 'itch';
  return 'site';
};

// ---------- main ----------

const fetchText = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
};

const download = async (url, file) => {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
};

const unique = (items) => [ ...new Set(items) ];

async function main() {
  const args = process.argv.slice(2);
  const isTranslation = args.includes('--translation');
  const force = args.includes('--force');
  const url = args.find((a) => !a.startsWith('--'));
  if (!url) usage();

  const parsed = new URL(url);
  const slug = parsed.pathname.split('/').filter(Boolean)[0];
  if (!/\.itch\.io$/.test(parsed.hostname) || !slug) {
    console.error('Потрібна адреса сторінки гри: https://<автор>.itch.io/<гра>');
    process.exit(1);
  }
  const pageUrl = `https://${parsed.hostname}/${slug}`;
  const dir = path.join(GAMES_DIR, slug);
  if (fs.existsSync(path.join(dir, 'index.md')) && !force) {
    console.error(`Картка ${path.relative(process.cwd(), dir)} вже існує. Додайте --force, щоб перезаписати.`);
    process.exit(1);
  }

  const html = await fetchText(pageUrl);
  let data = {};
  try {
    data = JSON.parse(await fetchText(`${pageUrl}/data.json`));
  } catch (e) {
    console.warn(`Не вдалося отримати data.json (${e.message}), працюю лише зі сторінкою.`);
  }

  const warnings = [];
  const rows = infoRows(html);
  const title = data.title || metaContent(html, 'og:title') || slug;
  const tagline = metaContent(html, 'og:description');

  // authors: the "Author(s)" row has display names, data.json has usernames
  const authorRow = rows.Author || rows.Authors;
  const authors = authorRow
    ? linkTexts(authorRow.html)
    : (data.authors || []).map((a) => a.name);

  // year: "Release date" if set, otherwise "Published"
  const dateRow = rows['Release date'] || rows.Published;
  const dateText = dateRow ? `${dateRow.html} ${dateRow.text}` : '';
  const yearMatch = dateText.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? Number(yearMatch[0]) : null;
  if (!year) warnings.push('itch.io не показує дату публікації — заповніть year вручну');

  // platforms
  const platforms = unique(linkTexts(rows.Platforms && rows.Platforms.html)
    .map((p) => PLATFORM_MAP[p.toLowerCase()])
    .filter(Boolean));

  // status
  let status = null;
  if (rows.Status) {
    const key = rows.Status.text.toLowerCase();
    if (key in STATUS_MAP) status = STATUS_MAP[key];
    else warnings.push(`статус на itch.io «${rows.Status.text}» — оберіть status вручну`);
  }

  // tags: data.json has slugs, the table has readable names
  const tagNames = linkTexts(rows.Tags && rows.Tags.html);
  const genreNames = linkTexts(rows.Genre && rows.Genre.html);
  const tagKey = (t) => t.toLowerCase().replace(/[-_]+/g, ' ');
  const allTags = [];
  [ ...genreNames, ...tagNames, ...(data.tags || []) ].forEach((t) => {
    if (!allTags.some((known) => tagKey(known) === tagKey(t))) allTags.push(t);
  });

  // engine: "Made with" row, otherwise a known engine among tags
  const engineCandidates = [ ...linkTexts(rows['Made with'] && rows['Made with'].html), ...allTags ];
  const engine = engineCandidates.map((e) => ENGINE_MAP[e.toLowerCase()]).find(Boolean) || null;
  if (!engine) warnings.push('рушій не визначено — заповніть engine вручну');

  const genres = unique(allTags.map((t) => GENRE_MAP[tagKey(t)] || GENRE_MAP[t.toLowerCase()])
    .filter(Boolean));

  if (allTags.some((t) => /visual[ -]novel/i.test(t)) || engine === "Ren'Py") {
    warnings.push('схоже на візуальну новелу — такі твори до каталогу не додаються');
  }
  const languages = rows.Languages ? rows.Languages.text : '';
  if (languages && !/ukrainian/i.test(languages)) {
    warnings.push(`мови на itch.io: ${languages} — української серед них немає`);
  }

  // AI disclosure: tag slugs from itch.io/games/<slug> links, e.g. "ai-assisted", "ai-code"
  // (the free-text statement is dropped), plus the separate "No AI" tag
  const aiCell = rows['AI Disclosure']
    ? rows['AI Disclosure'].html.replace(/<div class="ai_disclosure_statement">[\s\S]*?<\/div>/i, '')
    : '';
  const aiDisclosure = unique([
    ...[ ...aiCell.matchAll(/href="[^"]*\/games\/([a-z0-9-]+)"/gi) ].map((m) => m[1]),
    ...(/href="[^"]*\/games\/(?:[a-z0-9-]+\/)*tag-no-ai(?:[?"#])/i.test(html) ? [ 'no-ai' ] : []),
  ]);

  // links: the itch page itself, store buttons, the "Links" row
  const links = [ { type: platforms.includes('web') ? 'play' : 'itch', url: pageUrl } ];
  const storeBlock = divContent(html, /class="[^"]*app_store_links/) || '';
  const external = [ ...linkHrefs(storeBlock), ...linkHrefs(rows.Links && rows.Links.html) ];
  unique(external).forEach((href) => {
    if (/^https?:/.test(href) && !href.startsWith(pageUrl)) {
      links.push({ type: guessLinkType(href), url: href });
    }
  });

  // description
  const descriptionHtml = divContent(html, /class="[^"]*formatted_description/) || '';
  let description = htmlToMarkdown(descriptionHtml);
  if (tagline && !description.includes(tagline)) {
    description = `${tagline}\n\n${description}`.trim();
  }
  const ifdbLink = (descriptionHtml.match(/https?:\/\/(?:www\.)?ifdb\.(?:org|tads\.org)\/viewgame\?id=[\w]+/) || [])[0];
  if (ifdbLink && !links.some((l) => l.url === ifdbLink)) links.push({ type: 'ifdb', url: ifdbLink });
  if (!isTranslation && /переклад|translat/i.test(`${tagline} ${description}`)) {
    warnings.push('в описі згадано переклад — якщо це переклад, запустіть скрипт із --translation');
  }

  // cover: og:image is the original upload, data.json has a 315x250 crop
  fs.mkdirSync(dir, { recursive: true });
  let coverFile = null;
  const coverUrl = metaContent(html, 'og:image') || data.cover_image;
  if (coverUrl) {
    const ext = (path.extname(new URL(coverUrl).pathname) || '.png').toLowerCase();
    coverFile = `cover${ext}`;
    try {
      await download(coverUrl, path.join(dir, coverFile));
    } catch (e) {
      warnings.push(`не вдалося завантажити обкладинку: ${e.message}`);
      coverFile = null;
    }
  } else {
    warnings.push('обкладинки на сторінці немає');
  }

  // frontmatter
  const lines = [ '---', `title: ${q(title)}` ];
  if (isTranslation) {
    lines.push(
      'translation:',
      `    original_title: ${q(title)}  # TODO: назва оригіналу`,
      '    # TODO: автор(и) оригіналу',
      '    # original_authors:',
      '    #     - "…"',
      '    # original_url: "https://…"',
      ...yamlList('translators', authors, '    '),
    );
  } else {
    lines.push(...yamlList('authors', authors));
  }
  if (year) lines.push(`year: ${year}`);
  if (engine) lines.push(`engine: ${q(engine)}`);
  lines.push(...yamlList('platforms', platforms));
  lines.push(...yamlList('genres', genres));
  if (allTags.length) lines.push(`# теги на itch.io: ${allTags.join(', ')}`);
  if (status) lines.push(`status: ${status}`);
  if (coverFile) lines.push(`cover: ./${coverFile}`);
  lines.push(...yamlList('ai_disclosure', aiDisclosure));
  lines.push('links:');
  links.forEach((l) => lines.push(`    - type: ${l.type}`, `      url: ${q(l.url)}`));
  lines.push('---', '', description || 'TODO: опис твору', '');

  fs.writeFileSync(path.join(dir, 'index.md'), lines.join('\n'));

  console.log(`Створено ${path.relative(process.cwd(), path.join(dir, 'index.md'))}${coverFile ? ` і ${coverFile}` : ''}`);
  console.log('Перевірте вручну: імена авторів (на itch.io це часто нікнейми), жанри та опис.');
  warnings.forEach((w) => console.warn(`  ! ${w}`));
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = {
  divContent, infoRows, linkHrefs, linkTexts, htmlToMarkdown,
};
