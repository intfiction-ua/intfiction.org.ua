import React from 'react';
import { graphql, Link } from 'gatsby';
import Layout from '../layout';
import SEO from '../components/seo';
import GameCover from '../components/game-cover';
import { GameByline, GameTags } from '../components/game-card';
import config from '../config';
import {
  PRIMARY_LINKS, joinNames, linkLabel,
} from '../utils/games';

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
            <h1 className="title is-3 mb-3">{fm.title}</h1>
            <p className="is-size-5 mb-3"><GameByline frontmatter={fm} /></p>
            <GameTags frontmatter={fm} />
            {fm.status === 'unavailable' && (
              <p className="notification is-danger is-light is-size-7 p-3 mt-3">
                Твір більше недоступний за оригінальним посиланням.
              </p>
            )}
            {primary.length > 0 && (
              <div className="buttons mt-3">
                {primary.map((l) => (
                  <a key={l.url} className="button is-primary" href={l.url} target="_blank" rel="noopener noreferrer">
                    {linkLabel(l)}
                  </a>
                ))}
              </div>
            )}
          </div>
        </article>

        {tr && (
          <div className="notification is-info is-light">
            Це переклад твору <strong>«{tr.original_title || fm.title}»</strong>
            {tr.original_authors && <> ({joinNames(tr.original_authors)})</>}.
            {tr.translators && <> Переклад: {joinNames(tr.translators)}.</>}
            {tr.original_url && (
              <> <a href={tr.original_url} target="_blank" rel="noopener noreferrer">Оригінал</a>.</>
            )}
          </div>
        )}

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
