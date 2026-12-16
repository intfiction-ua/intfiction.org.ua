const addMarkdownFields = require('./gatsby/add-markdown-fields');
const articlePagination = require('./gatsby/article-pagination');
const categoryPagination = require('./gatsby/category-pagination');
const gardenPagination = require('./gatsby/garden-pagination');
const tagPagination = require('./gatsby/tag-pagination');
const templateBuilder = require('./gatsby/template-builder');
const addGardenChapters = require('./gatsby/add-garden-chapters');
const validateGame = require('./gatsby/validate-game');

// generate slug out of path for articles
exports.onCreateNode = ({
  node, getNode, actions, reporter,
}) => {
  const { createNodeField } = actions;
  if (node.internal.type === 'MarkdownRemark') {
    addMarkdownFields(node, getNode, createNodeField);
    if (getNode(node.parent).sourceInstanceName === 'game') {
      validateGame(node, reporter);
    }
  }
};

// game frontmatter fields are optional, so declare them explicitly
exports.createSchemaCustomization = ({ actions }) => {
  actions.createTypes(`
    type MarkdownRemarkFrontmatter @infer {
      authors: [String]
      year: Int
      engine: String
      platforms: [String]
      genres: [String]
      status: String
      cover: File @fileByRelativePath
      links: [GameLink]
      translation: MarkdownRemarkFrontmatterTranslation
    }
    type GameLink {
      type: String
      url: String
      label: String
    }
    type MarkdownRemarkFrontmatterTranslation @infer {
      original_title: String
      original_authors: [String]
      original_url: String
      translators: [String]
    }
  `);
};

exports.createPages = async (args) => {
  await templateBuilder(args);
  await articlePagination(args);
  await gardenPagination(args);
  await categoryPagination(args);
  await tagPagination(args);
  await addGardenChapters(args);
};
