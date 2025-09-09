import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import UpdateMaterialModal from './UpdateMaterialModal';
import { fetchCourses } from '../../../redux/courseSlice';

// Mock inputvalidation
vi.mock('../../../inputvalidation', () => ({
  validateForumText: vi.fn((text) => ({
    valid: text !== 'invalid',
    message: text === 'invalid' ? 'Invalid text' : '',
  })),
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

describe('UpdateMaterialModal', () => {
  let store;
  const defaultProps = {
    material: {
      referenceMaterialID: 1,
      materialTitle: 'Test Material',
      materialDescription: 'Test Description',
      courseID: 1,
      materialPath: 'http://example.com',
      comments: 'Test Comment',
    },
    setMaterial: vi.fn(),
    handleUpdateMaterial: vi.fn(),
    setShowUpdateModal: vi.fn(),
    courses: mockCourses,
  };

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
    // Mock window.alert to prevent actual alerts in tests
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
    window.alert.mockRestore();
  });

  it('renders without crashing', () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    expect(screen.getByText('Update Reference Material')).toBeInTheDocument();
  });

  it('displays course dropdown with options', () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Test Course'));
    expect(screen.getByText('Test Course')).toBeInTheDocument();
  });

  it('updates material fields on input change', () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: 'Updated Title' },
    });
    expect(defaultProps.setMaterial).toHaveBeenCalledWith({
      ...defaultProps.material,
      materialTitle: 'Updated Title',
    });
  });

  it('shows validation errors for empty required fields', async () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByText('Update'));
    await waitFor(() => {
      expect(screen.getByText('This field is required')).toBeInTheDocument();
    });
  });

  it('shows validation errors for invalid forum text', async () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: 'invalid' },
    });
    fireEvent.click(screen.getByText('Update'));
    await waitFor(() => {
      expect(screen.getByText('Invalid text')).toBeInTheDocument();
    });
  });

  it('alerts when no course is selected', async () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} material={{ ...defaultProps.material, courseID: null }} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Update'));
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Please select a course');
    });
  });

  it('calls handleUpdateMaterial when form is valid', async () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.change(screen.getByPlaceholderText('Title'), {
      target: { value: 'Updated Title' },
    });
    fireEvent.click(screen.getByText('Update'));
    await waitFor(() => {
      expect(defaultProps.handleUpdateMaterial).toHaveBeenCalled();
    });
  });

  it('disables update button when no changes are made', () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    const updateButton = screen.getByText('Update');
    expect(updateButton).toBeDisabled();
  });

  it('closes modal when cancel is clicked', () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(defaultProps.setShowUpdateModal).toHaveBeenCalledWith(false);
  });

  it('fetches courses if none are available', () => {
    store = createTestStore({
      ...initialState,
      courses: { courses: [], loading: false, error: null },
    });
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} courses={[]} />
      </Provider>
    );
    expect(fetchCourses).toHaveBeenCalledWith('123');
  });

  it('auto-resizes textarea fields', () => {
    render(
      <Provider store={store}>
        <UpdateMaterialModal {...defaultProps} />
      </Provider>
    );
    const textarea = screen.getByPlaceholderText('Description');
    fireEvent.change(textarea, { target: { value: 'Updated Description' } });
    expect(textarea.style.height).not.toBe('auto');
  });
});