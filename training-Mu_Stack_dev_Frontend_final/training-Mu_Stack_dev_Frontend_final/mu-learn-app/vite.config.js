import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
 
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './setupTests.js',
    coverage: {
      provider: 'v8', // Changed from c8 to v8
      reporter: ['text', 'json', 'html', 'lcov'], // lcov is important for SonarQube
      reportsDirectory: './coverage',
      include: [
        'src/**/*.jsx',
        'src/**/*.js'
      ],
      exclude: [
        'node_modules/**',
        'dist/**',
        '**/*.test.js',
        '**/*.test.jsx',
        'src/setupTests.js',
        '**/mocks/**'
      ],
      all: true,
      reportOnFailure: true,
     
    }
  }
})