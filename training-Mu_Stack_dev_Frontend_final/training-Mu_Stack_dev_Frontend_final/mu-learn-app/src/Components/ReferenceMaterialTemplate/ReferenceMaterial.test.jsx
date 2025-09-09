import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ReferenceMaterialPage from './ReferenceMaterialTemplate';
import referenceMaterialReducer, { 
  fetchReferenceMaterialsByCourse 
} from '../../redux/ReferenceMaterialSlice';
import authReducer from '../../redux/AuthSlice';
import '@testing-library/jest-dom';

// Mock the Redux store
const createMockStore = (preloadedState = {}) => {
  return configureStore({
    reducer: {
      referenceMaterial: referenceMaterialReducer,
      auth: authReducer,
    },
    preloadedState,
  });
};

// Mock the async thunk
vi.mock('../../redux/ReferenceMaterialSlice', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchReferenceMaterialsByCourse: vi.fn(),
  };
});

// Sample materials for testing
const sampleMaterials = [
  {
    referenceMaterialID: 1,
    materialTitle: 'Introduction to React',
    materialDescription: 'A comprehensive guide to React basics',
    materialPath: 'https://example.com/react-intro',
    materialDate: '2023-05-15T00:00:00',
  },
  {
    referenceMaterialID: 2,
    materialTitle: 'Advanced Redux Patterns',
    materialDescription: 'Learn advanced state management with Redux',
    materialPath: 'https://example.com/redux-advanced',
    materialDate: '2023-06-20T00:00:00',
  },
  {
    referenceMaterialID: 3,
    materialTitle: 'React Hooks in Depth',
    materialDescription: 'Everything about React hooks',
    materialPath: 'https://example.com/react-hooks',
    materialDate: '2023-07-10T00:00:00',
  },
];

const renderWithRouter = (ui, { route = '/?Course_id=123', preloadedState = {} } = {}) => {
  const store = createMockStore(preloadedState);
  
  return {
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/" element={ui} />
          </Routes>
        </MemoryRouter>
      </Provider>
    ),
    store,
  };
};

describe('ReferenceMaterialPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchReferenceMaterialsByCourse.mockReset();
  });

  test('renders loading state initially', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: {},
        loading: true,
        error: null,
        fetchedCourses: {},
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    expect(screen.getByText(/Loading materials/i)).toBeInTheDocument();
  });

  test('renders error message when there is an error', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: {},
        loading: false,
        error: 'Failed to load materials',
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    expect(screen.getByText(/Error: Failed to load materials/i)).toBeInTheDocument();
  });

  test('renders empty state when no materials are available', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: { 123: [] },
        loading: false,
        error: null,
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    expect(screen.getByText(/No active reference materials available for this course/i)).toBeInTheDocument();
  });

  test('renders materials when available', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: { 123: sampleMaterials },
        loading: false,
        error: null,
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });

    // Check if all material titles are rendered in <h2> elements
    const titleElements = screen.getAllByRole('heading', { level: 2 });
    expect(titleElements).toHaveLength(3);
    expect(titleElements[0]).toHaveTextContent('Introduction to React');
    expect(titleElements[1]).toHaveTextContent('Advanced Redux Patterns');
    expect(titleElements[2]).toHaveTextContent('React Hooks in Depth');

    // Check if descriptions are rendered in <p> elements
    const descriptionElements = screen.getAllByText((content, element) => {
      return (
        element.tagName.toLowerCase() === 'p' &&
        element.classList.contains('text-gray-600') &&
        ['A comprehensive guide to React basics', 
         'Learn advanced state management with Redux', 
         'Everything about React hooks'].includes(content)
      );
    });
    expect(descriptionElements).toHaveLength(3);
    expect(descriptionElements[0]).toHaveTextContent('A comprehensive guide to React basics');
    expect(descriptionElements[1]).toHaveTextContent('Learn advanced state management with Redux');
    expect(descriptionElements[2]).toHaveTextContent('Everything about React hooks');

    // Check for link elements
    const links = screen.getAllByText('View Material →');
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute('href', 'https://example.com/react-intro');
  });

  test('fetches materials on on component mount if not already fetched', () => {
    fetchReferenceMaterialsByCourse.mockReturnValue({ type: 'mock/action' });

    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: {},
        loading: false,
        error: null,
        fetchedCourses: {},
      },
    };

    const { store } = renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    
    expect(fetchReferenceMaterialsByCourse).toHaveBeenCalledWith({
      courseID: 123,
      sessionID: 'test-session-id',
    });
  });

  test('does not fetch materials if already fetched for the course', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: { 123: sampleMaterials },
        loading: false,
        error: null,
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    
    expect(fetchReferenceMaterialsByCourse).not.toHaveBeenCalled();
  });

  test('filters materials based on search input', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: { 123: sampleMaterials },
        loading: false,
        error: null,
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    
    // Check all materials are initially visible
    expect(screen.getAllByText(/View Material →/i)).toHaveLength(3);
    
    // Enter search term
    const searchInput = screen.getByPlaceholderText('Search by title...');
    fireEvent.change(searchInput, { target: { value: 'redux' } });
    
    // Check only matching material is visible
    expect(screen.getAllByText(/View Material →/i)).toHaveLength(1);
    const titleElements = screen.getAllByRole('heading', { level: 2 });
    expect(titleElements).toHaveLength(1);
    expect(titleElements[0]).toHaveTextContent('Advanced Redux Patterns');
    expect(screen.queryByText('Introduction to React')).not.toBeInTheDocument();
  });

  test('displays message when search returns no results', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: { 123: sampleMaterials },
        loading: false,
        error: null,
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    
    // Enter search term that won't match anything
    const searchInput = screen.getByPlaceholderText('Search by title...');
    fireEvent.change(searchInput, { target: { value: 'nonexistent' } });
    
    // Check no materials are visible and no results message is shown
    expect(screen.queryByText(/View Material →/i)).not.toBeInTheDocument();
    expect(screen.getByText(/No materials match your search criteria/i)).toBeInTheDocument();
  });

  test('handles empty sessionID gracefully', () => {
    const preloadedState = {
      auth: { user: null }, // No user logged in
      referenceMaterial: {
        materials: {},
        loading: false,
        error: null,
        fetchedCourses: {},
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    
    // Should not crash, and should not call fetch
    expect(fetchReferenceMaterialsByCourse).not.toHaveBeenCalled();
  });

  test('formats dates correctly', () => {
    const preloadedState = {
      auth: { user: { sessionID: 'test-session-id' } },
      referenceMaterial: {
        materials: { 123: sampleMaterials },
        loading: false,
        error: null,
        fetchedCourses: { 123: true },
      },
    };

    renderWithRouter(<ReferenceMaterialPage />, { preloadedState });
    
    // Check date formatting (this will depend on the browser's locale)
    const dateRegex = /Added on: \d{1,2}\/\d{1,2}\/\d{4}/;
    const dateElements = screen.getAllByText(dateRegex);
    expect(dateElements.length).toBe(3);
  });
});