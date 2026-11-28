import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Engine phải thuần: không đồng hồ, không ngẫu nhiên ngoài RNG có seed, không I/O. (ADR-001)
    files: ['packages/engine/src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'Engine phải thuần: không đọc đồng hồ.' },
        { name: 'performance', message: 'Engine phải thuần.' },
        { name: 'setTimeout', message: 'Engine phải thuần.' },
        { name: 'setInterval', message: 'Engine phải thuần.' },
        { name: 'fetch', message: 'Engine không gọi mạng.' },
        { name: 'process', message: 'Engine không đọc môi trường.' },
        { name: 'crypto', message: 'Dùng RNG có seed trong engine.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Dùng RNG có seed (rng.ts).' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*', 'fs', 'path', 'os', '@diato/*'],
              message: 'Engine không có phụ thuộc.',
            },
          ],
        },
      ],
    },
  },
);
