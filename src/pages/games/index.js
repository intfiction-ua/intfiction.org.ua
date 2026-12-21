import React, { useEffect, useMemo, useState } from 'react';
import { graphql, Link, navigate } from 'gatsby';
import Layout from '../../layout';
import SEO from '../../components/seo';
import GameCard from '../../components/game-card';
import {
  matchesQuery, platformLabel, searchText,
} from '../../utils/games';
import { PLATFORMS, AI_DISCLOSURE } from '../../utils/games-keys';

const NO_ENGINE = 'none';
const BOOK_PLATFORMS = [ 'ebook', 'paper' ];
const lacksEngine = (g) => {
  const fm = g.frontmatter;
  return !fm.engine && !(fm.platforms || []).some((p) => BOOK_PLATFORMS.includes(p));
};
const engineLabel =(e) => (e === NO_ENGINE ? 'Власний рушій' : e);

const NO_AI = 'none';
const aiLabel = (v) => (v === NO_AI ? 'Не вказано' : AI_DISCLOSURE[v]);

const FILTER_KEYS = [ 'q', 'type', 'engine', 'platform', 'genre', 'ai', 'sort' ];
const EMPTY_FILTERS = {
  q: '', type: '', engine: '', platform: '', genre: '', ai: '', sort: 'random',
};

const uniqueValues = (games, pick) => [ ...new Set(games.flatMap(pick).filter(Boolean)) ]
  .sort((a, b) => a.localeCompare(b, 'uk'));

const Select = ({
  label, value, onChange, options, format = (v) => v,
}) => (
  <div className="field">
    <label className="label is-small" htmlFor={`filter-${label}`}>{label}</label>
    <div className="control">
      <div className="select is-small is-fullwidth">
        <select id={`filter-${label}`} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Усі</option>
          {options.map((o) => <option key={o} value={o}>{format(o)}</option>)}
        </select>
      </div>
    </div>
  </div>
);

const byTitle = (a, b) => a.frontmatter.title.localeCompare(b.frontmatter.title, 'uk');
const byYear = (a, b) => (b.frontmatter.year || 0) - (a.frontmatter.year || 0) || byTitle(a, b);

const GamesCatalog = ({ data }) => {
  const games = useMemo(() => data.allMarkdownRemark.nodes
    .map((node) => ({ ...node, haystack: searchText(node) })), [ data ]);

  const [ filters, setFilters ] = useState(EMPTY_FILTERS);

  // random keys are assigned after mount, so server and client markup match
  const [ randomKeys, setRandomKeys ] = useState(null);
  useEffect(() => {
    setRandomKeys(new Map(games.map((g) => [ g.fields.slug, Math.random() ])));
  }, [ games ]);

  // restore filters from the URL, so a filtered list can be shared by link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const restored = { ...EMPTY_FILTERS };
    FILTER_KEYS.forEach((key) => {
      if (params.get(key)) restored[key] = params.get(key);
    });
    setFilters(restored);
  }, []);

  const applyFilters = (next) => {
    setFilters(next);
    const params = new URLSearchParams();
    FILTER_KEYS.forEach((k) => {
      if (next[k] && next[k] !== EMPTY_FILTERS[k]) params.set(k, next[k]);
    });
    const query = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
  };

  const update = (key) => (value) => applyFilters({ ...filters, [key]: value });

  const knownEngines = uniqueValues(games, (g) => [ g.frontmatter.engine ]);
  const engines = games.some(lacksEngine)
    ? [ ...knownEngines, NO_ENGINE ] : knownEngines;
  const platforms = Object.keys(PLATFORMS);
  const genres = uniqueValues(games, (g) => g.frontmatter.genres || []);
  const aiOptions = [ ...Object.keys(AI_DISCLOSURE), NO_AI ];

  const visible = games
    .filter((g) => {
      const fm = g.frontmatter;
      if (filters.type === 'original' && fm.translation) return false;
      if (filters.type === 'translation' && !fm.translation) return false;
      if (filters.engine === NO_ENGINE) {
        if (!lacksEngine(g)) return false;
      } else if (filters.engine && fm.engine !== filters.engine) return false;
      if (filters.platform && !(fm.platforms || []).includes(filters.platform)) return false;
      if (filters.genre && !(fm.genres || []).includes(filters.genre)) return false;
      const ai = fm.ai_disclosure || [];
      if (filters.ai === NO_AI) {
        if (ai.length) return false;
      } else if (filters.ai && !ai.includes(filters.ai)) return false;
      return matchesQuery(g.haystack, filters.q);
    })
    .sort((a, b) => {
      if (filters.sort === 'year') return byYear(a, b);
      if (filters.sort === 'random' && randomKeys) {
        return randomKeys.get(a.fields.slug) - randomKeys.get(b.fields.slug);
      }
      return byTitle(a, b);
    });

  const isFiltered = FILTER_KEYS.some((k) => filters[k] !== EMPTY_FILTERS[k]);

  const openRandom = () => {
    const pool = visible.length ? visible : games;
    navigate(pool[Math.floor(Math.random() * pool.length)].fields.slug);
  };

  return (
    <Layout>
      <main className="mx-4">
        <SEO
          title="Каталог творів"
          description="Каталог творів інтерактивної літератури українською мовою: оригінальні твори та переклади"
          path="/games/"
        />
        <div className="level is-mobile mb-4">
          <div className="level-left">
            <h1 className="title level-item">Каталог творів</h1>
          </div>
          <div className="level-right">
            <Link className="button is-primary level-item" to="/games/submit/">Подати заявку</Link>
          </div>
        </div>
        <p className="mb-4 is-family-secondary">
          Твори інтерактивної літератури українською мовою:
          оригінальні твори, переклади та книги-ігри.
        </p>

        <div className="box">
          <div className="field">
            <div className="control">
              <input
                className="input"
                type="search"
                placeholder="Пошук за назвою, автором або описом"
                aria-label="Пошук"
                value={filters.q}
                onChange={(e) => update('q')(e.target.value)}
              />
            </div>
          </div>
          <div className="columns is-multiline is-mobile">
            <div className="column is-half-mobile">
              <div className="field">
                <label className="label is-small" htmlFor="filter-type">Тип</label>
                <div className="select is-small is-fullwidth">
                  <select id="filter-type" value={filters.type} onChange={(e) => update('type')(e.target.value)}>
                    <option value="">Усі</option>
                    <option value="original">Оригінальні</option>
                    <option value="translation">Переклади</option>
                  </select>
                </div>
              </div>
            </div>
            {engines.length > 0 && (
              <div className="column is-half-mobile">
                <Select label="Рушій" value={filters.engine} onChange={update('engine')} options={engines} format={engineLabel} />
              </div>
            )}
            {platforms.length > 0 && (
              <div className="column is-half-mobile">
                <Select
                  label="Платформа"
                  value={filters.platform}
                  onChange={update('platform')}
                  options={platforms}
                  format={platformLabel}
                />
              </div>
            )}
            {genres.length > 0 && (
              <div className="column is-half-mobile">
                <Select label="Жанр" value={filters.genre} onChange={update('genre')} options={genres} />
              </div>
            )}
            <div className="column is-half-mobile">
              <Select label="ШІ" value={filters.ai} onChange={update('ai')} options={aiOptions} format={aiLabel} />
            </div>
            <div className="column is-half-mobile">
              <div className="field">
                <label className="label is-small" htmlFor="filter-sort">Сортування</label>
                <div className="select is-small is-fullwidth">
                  <select id="filter-sort" value={filters.sort} onChange={(e) => update('sort')(e.target.value)}>
                    <option value="random">Випадково</option>
                    <option value="title">За назвою</option>
                    <option value="year">Спершу нові</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div className="level is-mobile">
            <div className="level-left">
              <span className="level-item is-size-7 has-text-grey">
                Знайдено: {visible.length} з {games.length}
              </span>
              {isFiltered && (
                <button type="button" className="button is-small is-text level-item" onClick={() => applyFilters(EMPTY_FILTERS)}>
                  Скинути
                </button>
              )}
            </div>
            <div className="level-right">
              <button type="button" className="button is-small is-light level-item" onClick={openRandom}>
                Випадковий твір
              </button>
            </div>
          </div>
        </div>

        <div className="columns is-multiline">
          {visible.map((game) => (
            <div key={game.fields.slug} className="column is-one-third-desktop is-half-tablet is-flex is-flex-direction-column">
              <GameCard game={game} />
            </div>
          ))}
        </div>
        {visible.length === 0 && (
          <div className="notification is-light">
            Нічого не знайдено. Спробуйте змінити запит або <Link to="/games/submit/">запропонуйте твір</Link>.
          </div>
        )}
        <br />
      </main>
    </Layout>
  );
};

export default GamesCatalog;

export const pageQuery = graphql`
  query {
    allMarkdownRemark(filter: { fields: { nodeType: { eq: "game" } } }) {
      nodes {
        fields { slug }
        excerpt(pruneLength: 110)
        fullText: excerpt(pruneLength: 5000)
        frontmatter {
          title
          authors
          year
          engine
          platforms
          genres
          ai_disclosure
          status
          cover { publicURL }
          translation {
            original_title
            original_authors
            translators
          }
        }
      }
    }
  }
`;
