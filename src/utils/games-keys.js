// Allowed frontmatter keys of game cards and their labels.
// CommonJS, because gatsby-node.js validates cards against these lists at build time.
// Documented for editors in content/game/README.md: keep it in sync.

const PLATFORMS = {
  web: 'Браузер',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  android: 'Android',
  ios: 'iOS',
  ebook: 'Електронна книга',
  paper: 'Паперова книга',
};

const STATUSES = {
  complete: 'Завершена',
  demo: 'Демо-версія',
  'in-progress': 'В розробці',
  unavailable: 'Недоступна',
};

// links with these types are shown as big buttons, in this order
const PRIMARY_LINKS = [ 'play', 'download', 'buy', 'itch', 'steam', 'googleplay', 'appstore' ];

const LINK_TYPES = {
  play: 'Грати онлайн',
  download: 'Завантажити',
  buy: 'Купити',
  site: 'Сайт гри',
  itch: 'itch.io',
  steam: 'Steam',
  googleplay: 'Google Play',
  appstore: 'App Store',
  ifdb: 'Сторінка на IFDB',
  archive: 'Архівна копія',
  article: 'Стаття',
};

const AI_DISCLOSURE = {
  'no-ai': 'Без ШІ',
  'ai-code': 'Код',
  'ai-graphics': 'Графіка',
  'ai-text': 'Текст',
  'ai-audio': 'Звук',
};

module.exports = {
  PLATFORMS, STATUSES, PRIMARY_LINKS, LINK_TYPES, AI_DISCLOSURE
};
