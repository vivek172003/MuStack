import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import App from './App';
import { Navbar } from './Components';
import { Home, Forum, Auth, TrackProgress, Course, CoursePage, Admin } from './Pages';
import authReducer from './redux/authSlice';

// Mock react-router-dom to replace BrowserRouter
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    BrowserRouter: ({ children }) => <>{children}</>, // No-op BrowserRouter
  };
});

// Create a real store for testing
const createTestStore = () => configureStore({
  reducer: {
    auth: authReducer,
  },
});

// Mock components to simplify testing
vi.mock('./Components', () => ({
  Navbar: vi.fn(() => <div data-testid="navbar">Navbar</div>),
}));

vi.mock('./Pages', () => ({
  Home: vi.fn(() => <div data-testid="home">Home</div>),
  Forum: vi.fn(() => <div data-testid="forum">Forum</div>),
  Auth: vi.fn(() => <div data-testid="auth">Auth</div>),
  TrackProgress: vi.fn(() => <div data-testid="track-progress">TrackProgress</div>),
  Course: vi.fn(() => <div data-testid="course">Course</div>),
  CoursePage: vi.fn(() => <div data-testid="course-page">CoursePage</div>),
  Admin: vi.fn(() => <div data-testid="admin">Admin</div>),
}));

// Mock ToastContainer
vi.mock('react-toastify', () => ({
  ToastContainer: vi.fn(() => <div data-testid="toast-container">Toast</div>),
}));

// Mock ScrollTop
vi.mock('./ScrollTop', () => ({
  default: vi.fn(() => <div data-testid="scroll-top">ScrollTop</div>),
}));

describe('App Component', () => {
  let store;

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders App with initial route', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
      expect(screen.getByTestId('toast-container')).toBeInTheDocument();
      expect(screen.getByTestId('scroll-top')).toBeInTheDocument();
      expect(screen.getByTestId('home')).toBeInTheDocument();
    });
  });

  it('dispatches checkAuthStatus on mount', async () => {
    const spy = vi.spyOn(store, 'dispatch');

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'auth/checkAuthStatus' })
      );
    });
  });

  it('renders Home route when authenticated', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('home')).toBeInTheDocument();
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
    });
  });

  it('redirects to login when not authenticated on private route', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: false, user: null },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth')).toBeInTheDocument();
      expect(screen.queryByTestId('home')).not.toBeInTheDocument();
    });
  });

  it('does not render Navbar on login route', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: false, user: null },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/login']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('navbar')).not.toBeInTheDocument();
      expect(screen.getByTestId('auth')).toBeInTheDocument();
    });
  });

  it('renders Course route when authenticated', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/course/coursepage']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('course')).toBeInTheDocument();
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
    });
  });

  it('renders CoursePage route when authenticated', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/Course']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('course-page')).toBeInTheDocument();
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
    });
  });

  it('renders Forum route when authenticated', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/forum']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('forum')).toBeInTheDocument();
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
    });
  });

  it('renders TrackProgress route when authenticated', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/profile/trackprogress']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('track-progress')).toBeInTheDocument();
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
    });
  });

  it('renders Admin route when authenticated', async () => {
    store.dispatch({
      type: 'auth/checkAuthStatus/fulfilled',
      payload: { isAuthenticated: true, user: { id: 1 } },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/profile/controlpanel']}>
          <App />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin')).toBeInTheDocument();
      expect(screen.getByTestId('navbar')).toBeInTheDocument();
    });
  });
});