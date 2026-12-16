const query = `
query {
  allMarkdownRemark(
    filter: { fields: { nodeType: { eq: "game" } } }
  )
  {
    nodes {
      fields {
        slug
      }
    }
  }
}
`;

const template = 'src/templates/game.js';

module.exports = {
  query,
  template,
};
