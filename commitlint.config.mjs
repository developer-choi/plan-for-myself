export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        // 공통
        'setting',
        'utils',
        'ui',
        'auth',
        'intro',
        'docs',
        // 기능(도메인)
        'study-record',
        'study-record-stats',
        'demo',
      ],
    ],
    'scope-empty': [2, 'never'],
    'subject-case': [0],
    'body-max-line-length': [2, 'always', 200],
  },
};
