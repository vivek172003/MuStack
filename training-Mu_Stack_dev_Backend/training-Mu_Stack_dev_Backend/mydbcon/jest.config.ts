// jest.config.ts
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  // collectCoverageFrom: ['src/**/*.{ts,js}'],
  collectCoverageFrom: [
    "src/**/*.ts",
    "!**/node_modules/**",
    "!**/dist/**",
    "!src/**/*.spec.ts",
    "!**/*.module.ts", // Optional: exclude modules if desired
  ],
  coverageDirectory: './coverage',
  coverageReporters: ['text', 'lcov', 'json-summary'],
  testEnvironment: 'node',
  collectCoverage: true,
  // Add module name mapper for path resolution
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1'
  },
  // Configure coverage providers
  coverageProvider: 'v8',
  // To focus on specific files/folders for coverage
  coveragePathIgnorePatterns: [
    'node_modules',
    'dist',
    '.entity.ts',
    '.dto.ts',
    '.module.ts',
    'main.ts'
  ]
};