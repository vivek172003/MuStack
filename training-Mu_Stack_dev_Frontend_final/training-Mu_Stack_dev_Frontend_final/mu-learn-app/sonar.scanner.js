import scanner from 'sonarqube-scanner';

scanner(
  {
    serverUrl: process.env.SONAR_SERVER_URL || 'http://localhost:9000',
    token: process.env.SONAR_TOKEN,
    options: {
      'sonar.projectKey': 'MuStack-Frontend-7', // Matching your sonar-project.properties
      'sonar.projectName': 'MuStack-Frontend-7',
      'sonar.projectVersion': '1.0.0',
      'sonar.sources': 'src',
      'sonar.exclusions': '**/*.test.js,**/*.test.jsx,**/*.spec.js,**/*.spec.jsx,src/setupTests.js,**/mocks/**',
      'sonar.tests': 'src',
      'sonar.test.inclusions': '**/*.test.js,**/*.test.jsx,**/*.spec.js,**/*.spec.jsx',
      'sonar.javascript.lcov.reportPaths': 'coverage/lcov.info',
      'sonar.coverage.exclusions': '**/*.test.js,**/*.test.jsx,**/*.spec.js,**/*.spec.jsx,src/setupTests.js,**/mocks/**',
      'sonar.sourceEncoding': 'UTF-8',
    }
  },
  () => process.exit() // Fixed exit command and using process.env instead of import.meta
);