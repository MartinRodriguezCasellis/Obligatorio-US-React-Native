module.exports = function (api) {
  const pruebas = api.env('test');

  return {
    presets: pruebas ? ['babel-preset-expo'] : [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
