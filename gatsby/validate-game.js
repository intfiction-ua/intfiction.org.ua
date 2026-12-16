const fs = require('fs');
const path = require('path');
const {
  PLATFORMS, STATUSES, LINK_TYPES,
} = require('../src/utils/games-keys');

// Checks a game card's frontmatter against content/game/README.md.
// Only warns: a card with a typo still builds, but the problem shows up in the build log.
function validateGame(node, reporter) {
  const fm = node.frontmatter || {};
  const file = path.relative(process.cwd(), node.fileAbsolutePath || '');
  const problems = [];
  const unknown = (field, value, allowed) => problems.push(
    `${field}: невідоме значення "${value}" (можливі: ${Object.keys(allowed).join(', ')})`,
  );

  if (!fm.title) problems.push('немає обов’язкового поля title');

  if (fm.year !== undefined && !/^\d{4}$/.test(String(fm.year))) {
    problems.push(`year: "${fm.year}" має бути роком із чотирьох цифр`);
  }

  (fm.platforms || []).forEach((p) => {
    if (!PLATFORMS[p]) unknown('platforms', p, PLATFORMS);
  });

  if (fm.status !== undefined && !STATUSES[fm.status]) unknown('status', fm.status, STATUSES);

  (fm.links || []).forEach((link, i) => {
    if (!link || !link.url) problems.push(`links[${i}]: немає url`);
    if (link && !LINK_TYPES[link.type]) unknown(`links[${i}].type`, link.type, LINK_TYPES);
  });

  if (fm.cover && node.fileAbsolutePath) {
    const coverPath = path.resolve(path.dirname(node.fileAbsolutePath), fm.cover);
    if (!fs.existsSync(coverPath)) problems.push(`cover: файл "${fm.cover}" не знайдено`);
  }

  if (fm.translation) {
    if (fm.authors) {
      problems.push('authors не показується для перекладів: вкажіть translation.original_authors');
    }
    if (!fm.translation.original_authors) problems.push('translation: немає original_authors');
    if (!fm.translation.translators) problems.push('translation: немає translators');
  } else if (!fm.authors) {
    problems.push('немає authors');
  }

  if (problems.length) {
    reporter.warn(`Картка гри ${file}:\n  - ${problems.join('\n  - ')}`);
  }
}

module.exports = validateGame;
