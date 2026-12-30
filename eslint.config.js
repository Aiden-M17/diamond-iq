import a11y from 'eslint-plugin-jsx-a11y'
import hooks from 'eslint-plugin-react-hooks'
import ts from 'typescript-eslint'

export default ts.config(
  { ignores: ['dist', 'dist-cloud', 'dev-dist', 'node_modules', 'supabase', 'test-results', 'playwright-report'] },
  ...ts.configs.recommended,
  { files: ['src/**/*.tsx', 'src/**/*.ts'], ...a11y.flatConfigs.recommended },
  { files: ['src/**/*.tsx', 'src/**/*.ts'], plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' } },
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }], '@typescript-eslint/no-non-null-assertion': 'off' } },
)
