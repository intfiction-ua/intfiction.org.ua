import React from 'react';

// Stable hue from the title, so a game without a cover always gets the same colour
const hue = (text) => [ ...text ].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 360, 7);

// is-5by4 is Bulma's closest ratio to itch.io's 315x250 cover format
const GameCover = ({ title, cover }) => (
  <figure className="image is-5by4">
    {cover && cover.publicURL ? (
      // Bulma stretches the img to fill the ratio box; crop instead of distorting
      <img src={cover.publicURL} alt={title} loading="lazy" style={{ objectFit: 'cover' }} />
    ) : (
      <div
        className="has-ratio is-flex is-align-items-center is-justify-content-center p-4 has-text-centered has-text-white has-text-weight-bold is-family-secondary is-size-5"
        style={{ backgroundColor: `hsl(${hue(title)}, 35%, 45%)` }}
        aria-hidden="true"
      >
        {title}
      </div>
    )}
  </figure>
);

export default GameCover;
