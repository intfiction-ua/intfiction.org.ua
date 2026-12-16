import React from 'react';
import { Link } from 'gatsby';
import GameCover from './game-cover';
import {
  joinNames, platformLabel, statusLabel,
} from '../utils/games';

export const GameByline = ({ frontmatter }) => {
  const tr = frontmatter.translation;
  if (tr) {
    const original = tr.original_title && tr.original_title !== frontmatter.title
      ? `«${tr.original_title}», ` : '';
    return (
      <>
        <span>{original}{joinNames(tr.original_authors)}</span>
        {tr.translators && <span className="has-text-grey"> · переклад: {joinNames(tr.translators)}</span>}
      </>
    );
  }
  return <span>{joinNames(frontmatter.authors)}</span>;
};

export const GameTags = ({ frontmatter }) => {
  const {
    translation, status, year, engine, platforms, genres,
  } = frontmatter;
  return (
    <div className="tags mb-1">
      {translation && <span className="tag is-info">Переклад</span>}
      {status && status !== 'complete' && (
        <span className={`tag ${status === 'unavailable' ? 'is-danger' : 'is-warning'}`}>{statusLabel(status)}</span>
      )}
      {year && <span className="tag is-light">{year}</span>}
      {engine && <span className="tag is-light">{engine}</span>}
      {(platforms || []).map((p) => <span key={p} className="tag is-light">{platformLabel(p)}</span>)}
      {(genres || []).map((g) => <span key={g} className="tag is-white">{g}</span>)}
    </div>
  );
};

const GameCard = ({ game }) => {
  const { frontmatter, fields, excerpt } = game;
  return (
    <article className="card is-flex-grow-1">
      <Link to={fields.slug} tabIndex="-1" className="card-image">
        <GameCover title={frontmatter.title} cover={frontmatter.cover} />
      </Link>
      <div className="card-content p-4">
        <p className="title is-5 is-spaced">
          <Link to={fields.slug} className="has-text-dark">{frontmatter.title}</Link>
        </p>
        <p className="subtitle is-6 mb-3"><GameByline frontmatter={frontmatter} /></p>
        <p className="content is-small is-family-secondary has-text-grey mb-3">{excerpt}</p>
        <GameTags frontmatter={frontmatter} />
      </div>
    </article>
  );
};

export default GameCard;
