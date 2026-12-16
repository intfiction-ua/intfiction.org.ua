/**
 * Приймає заявки з форми /games/submit/ на сайті intfiction.org.ua:
 * додає рядок у Google-таблицю і надсилає лист власнику скрипта
 * з готовою чернеткою content/game/<slug>/index.md.
 *
 * Як розгорнути — див. README.md поруч.
 */

const SHEET_NAME = 'Заявки';
const MAX_LENGTH = 5000;

const FIELDS = [
  'kind', 'update_for', 'title', 'authors', 'original_title', 'original_authors',
  'original_url', 'translators', 'year', 'engine', 'platforms', 'genres', 'status',
  'description', 'links', 'cover', 'contact', 'comment',
];

function doPost(e) {
  const p = e.parameter || {};
  // honeypot: людина цього поля не бачить
  if (p.website) return ok_();

  const data = {};
  FIELDS.forEach((key) => {
    data[key] = String(p[key] || '').trim().slice(0, MAX_LENGTH);
  });
  if (!data.title) return ok_();

  const sheet = getSheet_();
  sheet.appendRow([ new Date() ].concat(FIELDS.map((key) => data[key])));

  const subject = (data.update_for ? 'Оновлення в каталозі: ' : 'Нова заявка до каталогу: ') + data.title;
  const body = [
    data.update_for ? 'Оновлення для: ' + data.update_for : null,
    data.contact ? 'Контакт: ' + data.contact : null,
    data.comment ? 'Коментар: ' + data.comment : null,
    data.cover ? 'Обкладинка: ' + data.cover : null,
    '',
    'Таблиця: ' + sheet.getParent().getUrl(),
    '',
    'Чернетка content/game/' + slugify_(data.original_title || data.title) + '/index.md:',
    '',
    toMarkdown_(data),
  ].filter((line) => line !== null).join('\n');

  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, body);
  return ok_();
}

function ok_() {
  return ContentService.createTextOutput('ok');
}

function getSheet_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Каталог ІЛ — заявки');
    props.setProperty('SHEET_ID', ss.getId());
  }
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName(SHEET_NAME);
    sheet.appendRow([ 'date' ].concat(FIELDS));
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function list_(text) {
  return text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
}

function q_(text) {
  return '"' + text.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

function yamlList_(name, items, indent) {
  if (!items.length) return [];
  const pad = indent || '';
  return [ pad + name + ':' ].concat(items.map((i) => pad + '    - ' + q_(i)));
}

function guessLinkType_(url) {
  if (/ifdb\.org/.test(url)) return 'ifdb';
  if (/itch\.io/.test(url)) return 'itch';
  if (/store\.steampowered/.test(url)) return 'steam';
  if (/play\.google/.test(url)) return 'googleplay';
  if (/apps\.apple/.test(url)) return 'appstore';
  return 'play';
}

function toMarkdown_(d) {
  const lines = [ '---', 'title: ' + q_(d.title) ];
  if (d.kind !== 'translation') lines.push.apply(lines, yamlList_('authors', list_(d.authors)));
  if (/^\d{4}$/.test(d.year)) lines.push('year: ' + d.year);
  if (d.engine) lines.push('engine: ' + q_(d.engine));
  lines.push.apply(lines, yamlList_('platforms', list_(d.platforms)));
  lines.push.apply(lines, yamlList_('genres', list_(d.genres.toLowerCase())));
  if (d.status && d.status !== 'complete') lines.push('status: ' + d.status);
  if (d.cover) lines.push('cover: ./cover.jpg');
  if (d.kind === 'translation') {
    lines.push('translation:');
    if (d.original_title) lines.push('    original_title: ' + q_(d.original_title));
    lines.push.apply(lines, yamlList_('original_authors', list_(d.original_authors), '    '));
    if (d.original_url) lines.push('    original_url: ' + q_(d.original_url));
    lines.push.apply(lines, yamlList_('translators', list_(d.translators), '    '));
  }
  const links = d.links.split('\n').map((s) => s.trim()).filter(Boolean);
  if (links.length) {
    lines.push('links:');
    links.forEach((url) => {
      lines.push('    - type: ' + guessLinkType_(url));
      lines.push('      url: ' + q_(url));
    });
  }
  lines.push('---', '', d.description, '');
  return lines.join('\n');
}

const TRANSLIT_ = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y',
  і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's',
  т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
};

function slugify_(text) {
  return text.toLowerCase()
    .split('').map((ch) => (TRANSLIT_[ch] !== undefined ? TRANSLIT_[ch] : ch)).join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
