import React from 'react';
import { Link } from 'gatsby';
import GameCover from './game-cover';
import PlatformIcon from './platform-icon';
import { joinNames, statusLabel } from '../utils/games';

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

// year and engine as a muted caption, platforms as icons
export const GameMeta = ({ frontmatter }) => {
  const { year, engine, platforms } = frontmatter;
  const caption = [ year, engine ].filter(Boolean).join(' · ');
  if (!caption && !(platforms || []).length) return null;
  return (
    <div className="is-flex is-justify-content-space-between is-align-items-center mb-2">
      <span className="is-size-7 has-text-grey">{caption}</span>
      <span className="icon-text is-size-6">
        {(platforms || []).map((p) => <PlatformIcon key={p} platform={p} />)}
      </span>
    </div>
  );
};

export const GameTags = ({ frontmatter }) => {
  const { translation, status, genres } = frontmatter;
  const showStatus = status && status !== 'complete';
  if (!translation && !showStatus && !(genres || []).length) return null;
  return (
    <div className="tags mb-1">
      {translation && <span className="tag is-info">Переклад</span>}
      {showStatus && (
        <span className={`tag ${status === 'unavailable' ? 'is-danger' : 'is-warning'}`}>{statusLabel(status)}</span>
      )}
      {(genres || []).map((g) => <span key={g} className="tag is-light">{g}</span>)}
    </div>
  );
};

const GameCard = ({ game }) => {
  const { frontmatter, fields, excerpt } = game;
  return (
    <article className="card is-flex-grow-1 is-flex is-flex-direction-column">
      <Link to={fields.slug} tabIndex="-1" className="card-image">
        <GameCover title={frontmatter.title} cover={frontmatter.cover} />
      </Link>
      <div className="card-content is-flex-grow-1 p-4">
        <p className="title is-5 is-spaced">
          <Link to={fields.slug} className="has-text-dark">{frontmatter.title}</Link>
        </p>
        <p className="subtitle is-6 mb-3"><GameByline frontmatter={frontmatter} /></p>
        <p className="content is-small is-family-secondary has-text-grey">{excerpt}</p>
      </div>
      <footer className="card-footer is-block px-4 py-3">
        <GameMeta frontmatter={frontmatter} />
        <GameTags frontmatter={frontmatter} />
      </footer>
    </article>
  );
};

export default GameCard;
