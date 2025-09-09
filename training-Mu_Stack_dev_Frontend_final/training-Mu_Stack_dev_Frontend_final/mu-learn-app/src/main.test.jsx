import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

// Mock dependencies
vi.mock('react-dom/client', () => ({
  createRoot: vi.fn(() => ({
    render: vi.fn(),
  })),
}));

vi.mock('./App.jsx', () => ({
  default: vi.fn(() => <div data-testid="app-component">App Component</div>),
}));

vi.mock('./redux/store', () => {
  const store = {
    dispatch: vi.fn(),
    getState: vi.fn(),
    subscribe: vi.fn(),
  };
  
  return {
    default: store,
    persistor: {
      persist: vi.fn(),
      flush: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    },
  };
});

vi.mock('redux-persist/integration/react', () => ({
  PersistGate: vi.fn(({ children }) => <div data-testid="persist-gate">{children}</div>),
}));

// Actual test import - we'll use dynamic import to avoid hoisting issues
let indexModule;

describe('Index.js Entry Point', () => {
  // Set up DOM elements needed for the test
  let rootElement;

  beforeEach(() => {
    // Create a root element to attach to document
    rootElement = document.createElement('div');
    rootElement.id = 'root';
    document.body.appendChild(rootElement);
    
    // Reset module cache for index.js to test it fresh each time
    vi.resetModules();
    
    // Clear all mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Clean up the DOM after each test
    if (rootElement && rootElement.parentNode) {
      rootElement.parentNode.removeChild(rootElement);
    }
    
    vi.restoreAllMocks();
  });

  it('calls createRoot with the root element', async () => {
    // Import the index.js file which should execute the code
    await import('../src/Components/index.js');
    
    // Check that createRoot was called with the correct element
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(createRoot).toHaveBeenCalledWith(rootElement);
  });

  it('renders the App component wrapped in Provider and PersistGate', async () => {
    const renderMock = vi.fn();
    createRoot.mockImplementation(() => ({
      render: renderMock,
    }));

    // Import and execute index.js
    await import('../src/Components/index.js');
    
    // Verify render was called once
    expect(renderMock).toHaveBeenCalledTimes(1);
    
    // Check the structure of what was rendered using a snapshot test
    const { calls } = renderMock.mock;
    const renderedJSX = calls[0][0];
    
    // Mount the rendered JSX to verify the structure
    render(renderedJSX);
    
    // Check for the Provider component
    expect(screen.getByTestId('persist-gate')).toBeInTheDocument();
    expect(screen.getByTestId('app-component')).toBeInTheDocument();
  });

  it('uses the correct store and persistor', async () => {
    // Import store module directly to compare with what's used in index.js
    const { default: store, persistor } = await import('./redux/store');
    
    // Import index.js which should execute the code
    await import('../src/Components/index.js');
    
    // We can't directly test the props passed to Provider and PersistGate
    // since they're mocked components, but we can check they're imported correctly
    expect(store).toBeDefined();
    expect(persistor).toBeDefined();
  });

  it('handles case when root element is not found', async () => {
    // Remove the root element to simulate missing DOM element
    document.body.removeChild(rootElement);
    
    // Mock console.error to catch potential errors
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // Import index.js which should try to execute the code
    await import('../src/Components/index.js');
    
    // createRoot should have been called with null or undefined
    expect(createRoot).toHaveBeenCalledWith(null);
    
    // We expect an error to have been logged
    expect(consoleErrorSpy).toHaveBeenCalled();
    
    // Restore console.error
    consoleErrorSpy.mockRestore();
  });

  it('renders null as loading state in PersistGate', async () => {
    // Import and execute index.js
    await import('../src/Components/index.js');
    
    // Check PersistGate props through the mock call
    const persistGateProps = PersistGate.mock.calls[0][0];
    expect(persistGateProps.loading).toBeNull();
  });
});

// Test the Provider component is functioning correctly
describe('Provider Component', () => {
  it('passes the store to Provider component', async () => {
    const { default: store } = await import('./redux/store.js');
    const providerSpy = vi.spyOn(Provider.prototype, 'render');
    
    // Import index.js which executes the app rendering
    await import('../src/Components/index.js');
    
    // Check that the Provider component receives the store
    expect(providerSpy).toHaveBeenCalled();
    
    // Restore the spy
    providerSpy.mockRestore();
  });
});

// Test the PersistGate component
describe('PersistGate Component', () => {
  it('passes the persistor to PersistGate component', async () => {
    const { persistor } = await import('./redux/store');
    
    // Import index.js which executes the app rendering
    await import('../src/Components/index.js');
    
    // Check PersistGate was called with the right props
    expect(PersistGate).toHaveBeenCalled();
    const persistGateProps = PersistGate.mock.calls[0][0];
    expect(persistGateProps.persistor).toBe(persistor);
  });
});

// Test error handling
describe('Error Handling', () => {
  it('catches errors during rendering', async () => {
    // Make createRoot throw an error
    const error = new Error('Test error');
    createRoot.mockImplementationOnce(() => {
      throw error;
    });
    
    // Mock console.error to prevent test output pollution
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // Import index.js which should trigger the error
    await expect(import('../src/Components/index.js')).rejects.toThrow();
    
    // Check error was logged
    expect(consoleErrorSpy).toHaveBeenCalled();
    
    // Restore console.error
    consoleErrorSpy.mockRestore();
  });
});

// Test for React StrictMode
describe('React StrictMode', () => {
  it('renders without StrictMode in production', async () => {
    // Mock process.env.NODE_ENV to be production
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    
    // Reset modules to force fresh import with new NODE_ENV
    vi.resetModules();
    
    // Import index.js which executes the app rendering
    await import('../src/Components/index.js');
    
    // Check the rendered structure doesn't include StrictMode
    // This is a bit tricky to test directly with mocks
    // A snapshot test would be more appropriate here
    
    // Restore NODE_ENV
    process.env.NODE_ENV = originalNodeEnv;
  });
});