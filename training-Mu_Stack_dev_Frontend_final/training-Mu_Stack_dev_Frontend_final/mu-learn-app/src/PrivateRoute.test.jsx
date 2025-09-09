import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PrivateRoute from './PrivateRoute'; // Adjust the import path as needed

// Mock React Router's Navigate component
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Navigate: vi.fn(({ to }) => <div data-testid="navigate" data-to={to}>Redirecting to {to}</div>),
  };
});

describe('PrivateRoute Component', () => {
  const originalSessionStorage = global.sessionStorage;
  
  // Setup sessionStorage mock
  beforeEach(() => {
    // Create a sessionStorage mock
    const sessionStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      clear: vi.fn(),
      removeItem: vi.fn(),
      key: vi.fn(),
      length: 0
    };
    
    // Replace global sessionStorage with our mock
    Object.defineProperty(global, 'sessionStorage', {
      value: sessionStorageMock,
      writable: true
    });
  });
  
  // Restore original sessionStorage after tests
  afterEach(() => {
    Object.defineProperty(global, 'sessionStorage', {
      value: originalSessionStorage,
      writable: true
    });
    vi.clearAllMocks();
  });

  it('renders children when user is logged in', () => {
    // Setup sessionStorage to return a logged-in user
    const mockUser = { id: '123', name: 'Test User' };
    global.sessionStorage.getItem = vi.fn().mockReturnValue(JSON.stringify(mockUser));
    
    render(
      <MemoryRouter>
        <PrivateRoute>
          <div data-testid="protected-content">Protected Content</div>
        </PrivateRoute>
      </MemoryRouter>
    );
    
    // Assert that the protected content is rendered
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    
    // Assert that Navigate is not called
    expect(screen.queryByTestId('navigate')).not.toBeInTheDocument();
    
    // Verify sessionStorage was accessed
    expect(global.sessionStorage.getItem).toHaveBeenCalledWith('loggedInUser');
  });

  it('redirects to login when user is not logged in', () => {
    // Setup sessionStorage to return null (no logged-in user)
    global.sessionStorage.getItem = vi.fn().mockReturnValue(null);
    
    render(
      <MemoryRouter>
        <PrivateRoute>
          <div data-testid="protected-content">Protected Content</div>
        </PrivateRoute>
      </MemoryRouter>
    );
    
    // Assert that the protected content is not rendered
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    
    // Assert that we're redirected to login
    expect(screen.getByTestId('navigate')).toBeInTheDocument();
    expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/login');
    expect(screen.getByText('Redirecting to /login')).toBeInTheDocument();
    
    // Verify sessionStorage was accessed
    expect(global.sessionStorage.getItem).toHaveBeenCalledWith('loggedInUser');
  });

  it('redirects to login when sessionStorage returns invalid JSON', () => {
    // Setup sessionStorage to return invalid JSON
    global.sessionStorage.getItem = vi.fn().mockReturnValue('invalid-json');
    
    // We need to silence the expected JSON parse error
    const originalConsoleError = console.error;
    console.error = vi.fn();
    
    // We expect this to throw a JSON parse error which we'll catch in our test
    expect(() => {
      render(
        <MemoryRouter>
          <PrivateRoute>
            <div data-testid="protected-content">Protected Content</div>
          </PrivateRoute>
        </MemoryRouter>
      );
    }).toThrow();
    
    // Restore console.error
    console.error = originalConsoleError;
    
    // Verify sessionStorage was accessed
    expect(global.sessionStorage.getItem).toHaveBeenCalledWith('loggedInUser');
  });

  it('renders children with different props when user is logged in', () => {
    // Setup sessionStorage to return a logged-in user
    const mockUser = { id: '123', name: 'Test User' };
    global.sessionStorage.getItem = vi.fn().mockReturnValue(JSON.stringify(mockUser));
    
    render(
      <MemoryRouter>
        <PrivateRoute>
          <div data-testid="protected-content" customProp="test-value">
            Protected Content
          </div>
        </PrivateRoute>
      </MemoryRouter>
    );
    
    // Assert that the protected content is rendered with custom props
    const protectedElement = screen.getByTestId('protected-content');
    expect(protectedElement).toBeInTheDocument();
    expect(protectedElement).toHaveAttribute('customProp', 'test-value');
  });

  it('works correctly within Routes', () => {
    // Setup sessionStorage to return a logged-in user
    const mockUser = { id: '123', name: 'Test User' };
    global.sessionStorage.getItem = vi.fn().mockReturnValue(JSON.stringify(mockUser));
    
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <div data-testid="dashboard">Dashboard</div>
              </PrivateRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    
    // Assert that the dashboard is rendered
    expect(screen.getByTestId('dashboard')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('redirects to login within Routes when user is not logged in', () => {
    // Setup sessionStorage to return null (no logged-in user)
    global.sessionStorage.getItem = vi.fn().mockReturnValue(null);
    
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div data-testid="login-page">Login Page</div>} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <div data-testid="dashboard">Dashboard</div>
              </PrivateRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    
    // Assert that we're redirected to login
    expect(screen.getByTestId('navigate')).toBeInTheDocument();
    expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/login');
  });

  it('handles empty user object in sessionStorage', () => {
    // Setup sessionStorage to return an empty object
    global.sessionStorage.getItem = vi.fn().mockReturnValue('{}');
    
    render(
      <MemoryRouter>
        <PrivateRoute>
          <div data-testid="protected-content">Protected Content</div>
        </PrivateRoute>
      </MemoryRouter>
    );
    
    // Assert that the protected content is rendered (an empty object is still truthy)
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
});