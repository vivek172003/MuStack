import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AddMaterialModal from './AddMaterialModal';
import { fetchCourses } from '../../../redux/courseSlice';
import { toast } from 'react-toastify';

// Mock inputvalidation
vi.mock('../../../inputvalidation', () => ({
  validateForumText: vi.fn((text) => ({
    valid: text !== 'invalid',
    message: text === 'invalid' ? 'Invalid text' : '',
  })),
}));

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    warning: vi.fn(),
  },
}));

// Mock courseSlice
vi.mock('../../../redux/courseSlice', () => ({
  fetchCourses: vi.fn(() => ({ type: 'courses/fetchCourses' })),
}));

const mockCourses = [
  { courseID: 1, courseName: 'Test Course' },
];

const initialState = {
  auth: {
    user: { sessionID: '123' },
  },
  courses: {
    courses: mockCourses,
    loading: false,
    error: null,
  },
};

const createTestStore = (preloadedState = initialState) =>
  configureStore({
    reducer: {
      auth: (state = preloadedState.auth) => state,
      courses: (state = preloadedState.courses) => state,
    },
    preloadedState,
  });

describe('AddMaterialModal', () => {
  let store;
  const defaultProps = {
    newMaterial: {
      materialTitle: '',
      materialDescription: '',
      courseID: '',
      referenceMaterialPath: '',
      comments: '',
    },
    setNewMaterial: vi.fn(),
    handleAddMaterial: vi.fn(),
    setShowModal: vi.fn(),
    courses: mockCourses,
  };

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    expect(screen.getByText('Add Reference Material')).toBeInTheDocument();
  });

  it('displays course dropdown with options', () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Select Course'));
    expect(screen.getByText('Test Course')).toBeInTheDocument();
  });

  it('updates material fields on input change', () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: 'Test Title' },
    });
    expect(defaultProps.setNewMaterial).toHaveBeenCalledWith({
      ...defaultProps.newMaterial,
      materialTitle: 'Test Title',
    });
  });

  it('shows validation errors for empty required fields', async () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add'));
    await waitFor(() => {
      expect(screen.getByText('This field is required')).toBeInTheDocument();
      expect(toast.warning).toHaveBeenCalledWith('Please select a course', expect.any(Object));
    });
  });

  it('shows validation errors for invalid forum text', async () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: 'invalid' },
    });
    fireEvent.click(screen.getByText('Add'));
    await waitFor(() => {
      expect(screen.getByText('Invalid text')).toBeInTheDocument();
    });
  });

  it('calls handleAddMaterial when form is valid', async () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: 'Test Title' },
    });
    fireEvent.change(screen.getByPlaceholderText('Description'), {
      target: { value: 'Test Description' },
    });
    fireEvent.change(screen.getByPlaceholderText('Material Link'), {
      target: { value: 'http://example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Comments'), {
      target: { value: 'Test Comment' },
    });
    fireEvent.click(screen.getByText('Select Course'));
    fireEvent.click(screen.getByText('Test Course'));
    fireEvent.click(screen.getByText('Add'));
    await waitFor(() => {
      expect(defaultProps.handleAddMaterial).toHaveBeenCalled();
    });
  });

  it('closes modal when cancel is clicked', () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(defaultProps.setShowModal).toHaveBeenCalledWith(false);
  });

  it('fetches courses if none are available', () => {
    store = createTestStore({
      ...initialState,
      courses: { courses: [], loading: false, error: null },
    });
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} courses={[]} />
      </Provider>
    );
    expect(fetchCourses).toHaveBeenCalledWith('123');
  });

  it('auto-resizes textarea fields', () => {
    render(
      <Provider store={store}>
        <AddMaterialModal {...defaultProps} />
      </Provider>
    );
    const textarea = screen.getByPlaceholderText('Description');
    fireEvent.change(textarea, { target: { value: 'Test Description' } });
    expect(textarea.style.height).not.toBe('auto');
  });
});