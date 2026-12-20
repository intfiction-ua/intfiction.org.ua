const config = {
  siteTitle: 'Українська Інтерактивна Література', // Site title.
  siteLogo: '/logo/ifiction-ua-128-bg.png', // Logo used for SEO and manifest.
  siteUrl: 'https://intfiction.org.ua', // Domain of your website without pathPrefix.
  siteDescription:
    'Сайт української спільноти авторів та любителів інтерактивної літератури',
  siteKeywords: [
    'інтерактивна література',
    'інтерактивна література українською',
    'текстова гра',
    'текстовий квест',
    'смс квест',
    'візуальна новела',
    'наратив',
    'наративна гра',
    'сюжетна гра',
    'як написати текстову гру',
    'як написати текстовий квест',
    'парсер',
    'твайн',
    'ukrainian interactive fiction',
    'text quest',
    'narrative',
    'twine',
    'ink',
  ],
  siteRss: '/rss.xml',
  siteMap: '/sitemap-index.xml',
  siteLanguage: 'uk',
  siteLocale: 'uk_UA',
  gtagId: 'G-BTT1N2WZZT', // Google Analytics tag
  // Google Apps Script web app that receives /games/submit/ (see scripts/games-form/README.md)
  gamesFormUrl: 'https://script.google.com/macros/s/AKfycbxDb1nwH9iaKTugR6xf_rStBdWjRjKxQjp21rtmj_S6A6dsJDs1dD2ypjPxVqGRzQlo/exec',
};

module.exports = config;
