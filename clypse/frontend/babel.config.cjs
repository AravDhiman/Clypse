function transformImportMetaEnv({ types: t }) {
  return {
    visitor: {
      MetaProperty(path) {
        if (
          path.node.meta.name === 'import' &&
          path.node.property.name === 'meta' &&
          path.parentPath.isMemberExpression() &&
          path.parentPath.node.property.name === 'env'
        ) {
          path.parentPath.replaceWith(
            t.memberExpression(t.identifier('process'), t.identifier('env'))
          );
        }
      }
    }
  };
}

module.exports = function (api) {
  const isTest = api.env('test');
  return {
    presets: [
      ['@babel/preset-env', { targets: { node: 'current' } }],
      ['@babel/preset-react', { runtime: 'automatic' }]
    ],
    plugins: isTest ? [transformImportMetaEnv] : []
  };
};
