import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ReferenceMaterials from './ReferenceMaterials';
import * as reduxHooks from '../../../redux/AdminReferencematerialslice';
import reducer from '../../../redux/AdminReferencematerialslice';
import { ToastContainer, toast } from 'react-toastify';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';

// Mock the imported assets
vi.mock('../../../assets/AssetsImport', () => ({
  FiPlusSquare: () => <div data-testid="plus-icon" />,
  MdDelete: () => <div data-testid="delete-icon" />,
  MdModeEdit: () => <div data-testid="edit-icon" />,
}));

// Mock child components
vi.mock('./MaterialCard', () => ({
  default: ({ material, setConfirmActionMaterial, handleEditMaterial }) => (
    <div data-testid="material-card">
      <span>{material.materialTitle}</span>
      <button onClick={() => handleEditMaterial(material)}>Edit</button>
      <button onClick={() => setConfirmActionMaterial(material)}>Delete</button>
    </div>
  ),
}));

vi.mock('./AddMaterialModal', () => ({
  default: ({ setShowModal, handleAddMaterial, newMaterial, setNewMaterial }) => (
    <div data-testid="add-modal">
      <input
        data-testid="title-input"
        value={newMaterial.materialTitle}
        onChange={(e) =>
          setNewMaterial({ ...newMaterial, materialTitle: e.target.value })
        }
      />
      <input
        data-testid="description-input"
        value={newMaterial.materialDescription}
        onChange={(e) =>
          setNewMaterial({ ...newMaterial, materialDescription: e.target.value })
        }
      />
      <select
        data-testid="course-select"
        value={newMaterial.courseID}
        onChange={(e) =>
          setNewMaterial({ ...newMaterial, courseID: Number(e.target.value) })
        }
      >
        <option value="">Select Course</option>
        <option value="1">Test Course</option>
      </select>
      <input
        data-testid="path-input"
        value={newMaterial.referenceMaterialPath}
        onChange={(e) =>
          setNewMaterial({ ...newMaterial, referenceMaterialPath: e.target.value })
        }
      />
      <input
        data-testid="comments-input"
        value={newMaterial.comments}
        onChange={(e) =>
          setNewMaterial({ ...newMaterial, comments: e.target.value })
        }
      />
      <button
        onClick={() => {
          const materialData = {
            materialTitle: newMaterial.materialTitle,
            materialDescription: newMaterial.materialDescription,
            courseID: newMaterial.courseID,
            referenceMaterialPath: newMaterial.referenceMaterialPath,
            comments: newMaterial.comments,
          };
          handleAddMaterial(materialData);
          setShowModal(false);
        }}
      >
        Add
      </button>
      <button onClick={() => setShowModal(false)}>Close</button>
    </div>
  ),
}));

vi.mock('./UpdateMaterialModal', () => ({
  default: ({ setShowUpdateModal, handleUpdateMaterial }) => (
    <div data-testid="update-modal">
      <button onClick={() => handleUpdateMaterial()}>Update</button>
      <button onClick={() => setShowUpdateModal(false)}>Close</button>
    </div>
  ),
}));

vi.mock('./SearchAndFilter', () => ({
  default: ({ courseNames, setCourseFilter, setSearchQuery, setShowInactive }) => (
    <div data-testid="search-filter">
      <select onChange={(e) => setCourseFilter(e.target.value)}>
        {courseNames.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
      <input onChange={(e) => setSearchQuery(e.target.value)} />
      <input
        type="checkbox"
        onChange={(e) => setShowInactive(e.target.checked)}
      />
    </div>
  ),
}));

vi.mock('./ConfirmDelete', () => ({
  default: ({ handleAction, setConfirmActionMaterial }) => (
    <div data-testid="confirm-delete">
      <button onClick={() => handleAction('Test comment')}>Confirm</button>
      <button onClick={() => setConfirmActionMaterial(null)}>Cancel</button>
    </div>
  ),
}));

// Mock react-toastify
vi.mock('react-toastify', () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(() =>
    JSON.stringify({
      functions: [{ functionID: 33 }],
    })
  ),
};
Object.defineProperty(window, 'sessionStorage', { value: mockSessionStorage });

// Sample data
const mockMaterials = [
  {
    referenceMaterialID: 1,
    materialTitle: 'Test Material',
    materialDescription: 'Description',
    courseName: 'Test Course',
    courseID: 1,
    materialPath: 'http://example.com',
    isActive: true,
  },
];

const mockCourses = [
  { courseID: 1, courseName: 'Test Course' },
];

const initialState = {
  referenceMaterials: {
    materials: mockMaterials,
    courseNames: ['All Courses', 'Test Course'],
    courses: mockCourses,
    loading: false,
    error: null,
    success: false,
    loaded: true,
    operation: null,
  },
  auth: {
    user: { sessionID: '123', userID: 1, employeeName: 'Test User' },
  },
};

// Setup store
const createTestStore = (preloadedState = initialState) =>
  configureStore({
    reducer: {
      referenceMaterials: reducer,
      auth: (state = preloadedState.auth) => state,
    },
    preloadedState,
  });

describe('ReferenceMaterials', () => {
  let store;

  beforeEach(() => {
    store = createTestStore();
    vi.spyOn(reduxHooks, 'fetchReferenceMaterials').mockReturnValue({
      type: 'referenceMaterials/fetchReferenceMaterials',
    });
    vi.spyOn(reduxHooks, 'addReferenceMaterial').mockReturnValue({
      type: 'referenceMaterials/addReferenceMaterial',
    });
    vi.spyOn(reduxHooks, 'updateReferenceMaterial').mockReturnValue({
      type: 'referenceMaterials/updateReferenceMaterial',
    });
    vi.spyOn(reduxHooks, 'deleteReferenceMaterial').mockReturnValue({
      type: 'referenceMaterials/deleteReferenceMaterial',
    });
    vi.spyOn(reduxHooks, 'resetSuccess').mockReturnValue({
      type: 'referenceMaterials/resetSuccess',
    });
    vi.spyOn(reduxHooks, 'resetError').mockReturnValue({
      type: 'referenceMaterials/resetError',
    });
    vi.spyOn(toast, 'success');
    vi.spyOn(toast, 'error');
    mockSessionStorage.getItem.mockImplementation(() =>
      JSON.stringify({
        functions: [{ functionID: 33 }],
      })
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText('Reference Materials')).toBeInTheDocument();
  });

  it('displays loading message when loading and no materials', () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: { ...initialState.referenceMaterials, materials: [], loading: true },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText('Loading reference materials...')).toBeInTheDocument();
  });

  it('displays updating message when loading and materials exist', () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: { ...initialState.referenceMaterials, loading: true },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText('Updating reference materials...')).toBeInTheDocument();
  });

  it('displays error message via toast when error exists', async () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: { ...initialState.referenceMaterials, error: 'Test error' },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Test error', expect.any(Object));
      expect(reduxHooks.resetError).toHaveBeenCalled();
    });
  });

  it('displays no materials message when no filtered materials', () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: { ...initialState.referenceMaterials, materials: [] },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText('No reference materials available.')).toBeInTheDocument();
  });

  it('renders MaterialCard components for each material', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByTestId('material-card')).toBeInTheDocument();
    expect(screen.getByText('Test Material')).toBeInTheDocument();
  });

  it('opens AddMaterialModal when add button is clicked', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByTestId('plus-icon').parentElement);
    expect(screen.getByTestId('add-modal')).toBeInTheDocument();
  });

  it('dispatches addReferenceMaterial when adding material', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    // Open the modal
    fireEvent.click(screen.getByTestId('plus-icon').parentElement);
    // Simulate filling out the form
    fireEvent.change(screen.getByTestId('title-input'), {
      target: { value: 'Test Title' },
    });
    fireEvent.change(screen.getByTestId('description-input'), {
      target: { value: 'Test Description' },
    });
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    fireEvent.change(screen.getByTestId('path-input'), {
      target: { value: 'http://example.com' },
    });
    fireEvent.change(screen.getByTestId('comments-input'), {
      target: { value: 'Test Comment' },
    });
    // Click the Add button
    fireEvent.click(screen.getByText('Add'));
    // Debug dispatch calls
    await waitFor(() => {
      console.log('addReferenceMaterial calls:', reduxHooks.addReferenceMaterial.mock.calls);
      expect(reduxHooks.addReferenceMaterial).toHaveBeenCalledWith({
        materialTitle: 'Test Title',
        materialDescription: 'Test Description',
        courseID: 1,
        referenceMaterialPath: 'http://example.com',
        comments: 'Test Comment',
      });
    }, { timeout: 3000 }); // Increased timeout for async dispatch
  });

  it('opens UpdateMaterialModal when edit button is clicked', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText('Edit'));
    expect(screen.getByTestId('update-modal')).toBeInTheDocument();
  });

  it('dispatches updateReferenceMaterial when updating material', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText('Edit'));
    fireEvent.click(screen.getByText('Update'));
    await waitFor(() => {
      expect(reduxHooks.updateReferenceMaterial).toHaveBeenCalled();
    });
  });

  it('opens ConfirmDelete when delete button is clicked', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText('Delete'));
    expect(screen.getByTestId('confirm-delete')).toBeInTheDocument();
  });

  it('dispatches deleteReferenceMaterial when confirming delete', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText('Delete'));
    fireEvent.click(screen.getByText('Confirm'));
    await waitFor(() => {
      expect(reduxHooks.deleteReferenceMaterial).toHaveBeenCalledWith({
        materialID: 1,
        comments: 'Test comment',
      });
    });
  });

  it('filters materials by course', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('search-filter').querySelector('select'), {
      target: { value: 'Test Course' },
    });
    expect(screen.getByText('Test Material')).toBeInTheDocument();
  });

  it('filters materials by search query', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('search-filter').querySelector('input'), {
      target: { value: 'Test Material' },
    });
    expect(screen.getByText('Test Material')).toBeInTheDocument();
  });

  it('toggles show inactive materials', () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: {
        ...initialState.referenceMaterials,
        materials: [{ ...mockMaterials[0], isActive: false }],
      },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByTestId('search-filter').querySelector('input[type="checkbox"]'));
    expect(screen.getByText('Test Material')).toBeInTheDocument();
  });

  it('shows toast on success', async () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: { ...initialState.referenceMaterials, success: true, operation: 'add' },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(reduxHooks.resetSuccess).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith(
        'Reference material added successfully.',
        expect.any(Object)
      );
    });
  });

  it('shows toast on error', async () => {
    store = createTestStore({
      ...initialState,
      referenceMaterials: { ...(initialState.referenceMaterials), error: 'Test error' },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(reduxHooks.resetError).toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith(
        'Test error',
        expect.any(Object)
      );
    });
  });

  it('does not render add button if user lacks MaterialAccess', () => {
    mockSessionStorage.getItem.mockReturnValue(
      JSON.stringify({ functions: [{ functionID: 99 }] })
    );
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ReferenceMaterials />
          <ToastContainer />
        </MemoryRouter>
      </Provider>
    );
    console.log('sessionStorage.getItem:', mockSessionStorage.getItem());
    expect(screen.queryByTestId('plus-icon')).not.toBeInTheDocument();
  });
});