module.exports = {
  rootDir: __dirname,
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/**/*.spec.ts'],
  testTimeout: 30000,
  transform: { '^.+\.ts$': ['ts-jest', { tsconfig: { strict: false, esModuleInterop: true, target: 'ES2022', module: 'commonjs', types: ['jest', 'node'] } }] },
};
