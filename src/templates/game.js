import React from 'react';
import { graphql, Link } from 'gatsby';
import Layout from '../layout';
import SEO from '../components/seo';
import GameCover from '../components/game-cover';
import config from '../config';
import {
  PRIMARY_LINKS, joinNames, linkLabel, platformLabel, statusLabel,
} from '../utils/games';
import { AI_DISCLOSURE } from '../utils/games-keys';

// "Characteristics" table next to the cover: one labelled row per known field
const GameFacts = ({ frontmatter: fm }) => {
  const tr = fm.translation;
  const noAi = (fm.ai_disclosure || []).includes('no-ai');
  const rows = [
    [ 'Оригінал', tr && tr.original_title && `«${tr.original_title}»` ],
    [ 'Рік', fm.year ],
    [ 'Рушій', fm.engine ],
    [ 'Платформи', (fm.platforms || []).map(platformLabel).join(', ') ],
    [ 'Жанри', joinNames(fm.genres) ],
    [ 'Статус', fm.status && fm.status !== 'complete' && statusLabel(fm.status) ],
    noAi
      ? [ 'Без ШІ', ' ' ]
      : [ 'Використання ШІ', (fm.ai_disclosure || []).filter((k) => AI_DISCLOSURE[k]).map((k) => AI_DISCLOSURE[k]).join(', ') ],
  ].filter(([ , value ]) => value);
  if (rows.length === 0) return null;
  return (
    <table className="table is-narrow is-size-7 mb-4">
      <tbody>
        {rows.map(([ label, value ]) => (
          <tr key={label}>
            <th className="is-narrow pr-5 has-text-grey-dark">{label}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const JsonLd = ({ game }) => {
  const { frontmatter: fm, fields, excerpt } = game;
  const isBook = (fm.platforms || []).includes('paper');
  const tr = fm.translation;
  const person = (name) => ({ '@type': 'Person', name });
  const data = {
    '@context': 'https://schema.org',
    '@type': isBook ? 'Book' : 'Game',
    name: fm.title,
    url: `${config.siteUrl}${fields.slug}`,
    description: excerpt,
    inLanguage: 'uk',
    author: ((tr && tr.original_authors) || fm.authors || []).map(person),
    ...(tr && tr.translators ? { translator: tr.translators.map(person) } : {}),
    ...(fm.year ? { datePublished: String(fm.year) } : {}),
    ...(fm.cover ? { image: `${config.siteUrl}${fm.cover.publicURL}` } : {}),
  };
  return <script type="application/ld+json">{JSON.stringify(data)}</script>;
};

const Game = ({ data }) => {
  const game = data.markdownRemark;
  const { frontmatter: fm, fields, excerpt } = game;
  const links = fm.links || [];
  const primary = PRIMARY_LINKS.flatMap((type) => links.filter((l) => l.type === type));
  const secondary = links.filter((l) => !PRIMARY_LINKS.includes(l.type));
  const tr = fm.translation;
  const authors = joinNames((tr && tr.original_authors) || fm.authors);

  return (
    <Layout>
      <main className="mx-4">
        <SEO
          title={fm.title}
          description={excerpt}
          path={fields.slug}
          image={fm.cover ? fm.cover.publicURL : undefined}
        >
          <JsonLd game={game} />
        </SEO>
        <nav className="breadcrumb is-small" aria-label="breadcrumbs">
          <ul>
            <li><Link to="/games/">Каталог творів</Link></li>
            <li className="is-active"><Link to={fields.slug} aria-current="page">{fm.title}</Link></li>
          </ul>
        </nav>
        <article className="columns mb-4">
          <div className="column is-two-fifths">
            <GameCover title={fm.title} cover={fm.cover} />
          </div>
          <div className="column">
            <h1 className="title is-3 mb-2">{fm.title}</h1>
            {(authors || (tr && tr.translators)) && (
              <p className="subtitle is-5 mb-4">
                {authors}
                {tr && tr.translators && (
                  <span className="has-text-grey">{authors && ' · '}переклад: {joinNames(tr.translators)}</span>
                )}
              </p>
            )}
            <GameFacts frontmatter={fm} />
            {fm.status === 'unavailable' && (
              <p className="notification is-danger is-light is-size-7 p-3 mt-3">
                Твір більше недоступний за оригінальним посиланням.
              </p>
            )}
            {(primary.length > 0 || (tr && tr.original_url)) && (
              <div className="buttons mt-3">
                {primary.map((l) => (
                  <a key={l.url} className="button is-primary" href={l.url} target="_blank" rel="noopener noreferrer">
                    {linkLabel(l)}
                  </a>
                ))}
                {tr && tr.original_url && (
                  <a className="button is-light" href={tr.original_url} target="_blank" rel="noopener noreferrer">
                    Оригінал
                  </a>
                )}
              </div>
            )}
          </div>
        </article>

        <div className="content is-family-secondary" dangerouslySetInnerHTML={{ __html: game.html }} />

        {secondary.length > 0 && (
          <div className="content">
            <h2 className="is-size-5">Посилання</h2>
            <ul>
              {secondary.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer">{linkLabel(l)}</a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <hr />
        <p className="is-size-7 has-text-grey mb-5">
          Помітили помилку або маєте оновлення?{' '}
          <Link to={`/games/submit/?update=${encodeURIComponent(fm.title)}`}>Напишіть</Link>.
        </p>
      </main>
    </Layout>
  );
};

export default Game;

/* eslint no-undef: "off" */
export const pageQuery = graphql`
  query GameBySlug($slug: String!) {
    markdownRemark(fields: { nodeType: { eq: "game" }, slug: { eq: $slug } }) {
      html
      excerpt(pruneLength: 200)
      fields { slug }
      frontmatter {
        title
        authors
        year
        engine
        platforms
        genres
        status
        ai_disclosure
        cover { publicURL }
        links { type url label }
        translation {
          original_title
          original_authors
          original_url
          translators
        }
      }
    }
  }
`;
