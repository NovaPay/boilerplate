import antfu from '@antfu/eslint-config';

export default antfu({
  ignores: ['dist/**', 'migrations/**'],
  stylistic: {
    indent: 2,
    quotes: 'single',
    semi: true,
  },
  test: false,
  typescript: true,
});
