// Labels and helpers shared by the games catalog, game page and submission form.

import gameKeys from './games-keys';

export const {
  PLATFORMS, STATUSES, PRIMARY_LINKS, LINK_TYPES,
} = gameKeys;

export const platformLabel = (p) => PLATFORMS[p] || p;
export const statusLabel = (s) => STATUSES[s] || s;
export const linkLabel = (link) => link.label || LINK_TYPES[link.type] || link.url;

export const joinNames = (names) => (names || []).join(', ');

// Lowercase, unify apostrophes and ґ/г, drop punctuation: "Пов’язані" ~ "повязані"
export const normalize = (text) => (text || '')
  .toLowerCase()
  .replace(/[’ʼ'`]/g, '')
  .replace(/ґ/g, 'г')
  .replace(/ё/g, 'е')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

export const searchText = (game) => {
  const fm = game.frontmatter;
  const tr = fm.translation || {};
  return normalize([
    fm.title,
    joinNames(fm.authors),
    tr.original_title,
    joinNames(tr.original_authors),
    joinNames(tr.translators),
    fm.engine,
    joinNames(fm.genres),
    game.fullText,
  ].join(' '));
};

// every word of the query has to be found somewhere in the game's text
export const matchesQuery = (haystack, query) => {
  const words = normalize(query).split(' ').filter(Boolean);
  return words.every((w) => haystack.includes(w));
};
