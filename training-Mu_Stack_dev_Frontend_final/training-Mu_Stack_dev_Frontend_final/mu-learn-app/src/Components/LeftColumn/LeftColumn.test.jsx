import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import LeftColumn from './LeftColumn';
import { toast } from 'react-toastify';
import * as courseSlice from '../../redux/courseSlice';
import * as validationModule from '../../inputvalidation';

// Mock dependencies
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  }
}));

vi.mock('../../redux/courseSlice', () => ({
  fetchCourses: vi.fn(),
}));

vi.mock('../../inputvalidation', () => ({
  validateForumText1: vi.fn(),
  validateForumTextDescription: vi.fn(),
}));

vi.mock('../../assets/AssetsImport', () => ({
  FaPaperPlane: () => <span data-testid="paper-plane-icon">📤</span>,
  FaChevronDown: () => <span data-testid="chevron-down-icon">▼</span>,
}));

// Create mock store
const mockStore = configureStore()

describe('LeftColumn Component', () => {
  let store;
  const onAddQuery = vi.fn();
  
  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    
    // Setup validation mocks with default valid responses
    validationModule.validateForumText1.mockReturnValue({ valid: true, normalizedText: 'Normalized Title' });
    validationModule.validateForumTextDescription.mockReturnValue({ valid: true, normalizedText: 'Normalized Description' });
    
    // Mock successful course fetching
    courseSlice.fetchCourses.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue([
        { courseID: 1, courseName: 'Course 1' },
        { courseID: 2, courseName: 'Course 2' }
      ])
    });
    
    // Setup store with initial state
    store = mockStore({
      auth: {
        user: {
          id: 123,
          sessionID: 'test-session-id',
          functions: [{ functionID: 22 }] // Has AddForumQuestion permission
        }
      }
    });
    
    // Mock onAddQuery to return success by default
    onAddQuery.mockResolvedValue(true);
  });
  
  afterEach(() => {
    vi.resetAllMocks();
  });

  // Helper function to render component with store
  const renderComponent = (customStore = store) => {
    return render(
      <Provider store={customStore}>
        <LeftColumn onAddQuery={onAddQuery} />
      </Provider>
    );
  };

  describe('Rendering', () => {
    it('renders the component with proper title', () => {
        renderComponent();
        expect(screen.getByText(/Ask a Question/i)).toBeInTheDocument();
      });

    it('does not render the form when user lacks permission', () => {
      const noPermissionStore = mockStore({
        auth: {
          user: {
            id: 123,
            functions: [] // No permissions
          }
        }
      });
      
      renderComponent(noPermissionStore);
      expect(screen.getByText(/You are not authorized to post a question/i)).toBeInTheDocument();
      expect(screen.queryByText('Title')).not.toBeInTheDocument();
    });

    it('renders form fields when user has permission', () => {
      renderComponent();
      expect(screen.getByText('Title')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByText('Course')).toBeInTheDocument();
    });
  });

  describe('Course dropdown', () => {
    it('fetches courses on initial render', async () => {
      renderComponent();
      
      await waitFor(() => {
        expect(courseSlice.fetchCourses).toHaveBeenCalledWith('test-session-id');
      });
    });
    
    it('opens dropdown when clicked', async () => {
      renderComponent();
      
      // Wait for courses to load
      await waitFor(() => {
        expect(courseSlice.fetchCourses).toHaveBeenCalled();
      });
      
      // Click dropdown button
      const dropdownButton = screen.getByText('Select a course');
      await act(async () => {
        fireEvent.click(dropdownButton);
      });
      
      // Check if dropdown options appear
      expect(screen.getByText('Course 1')).toBeInTheDocument();
      expect(screen.getByText('Course 2')).toBeInTheDocument();
    });
    
    it('selects a course when option is clicked', async () => {
      renderComponent();
      
      // Wait for courses to load
      await waitFor(() => {
        expect(courseSlice.fetchCourses).toHaveBeenCalled();
      });
      
      // Open dropdown
      const dropdownButton = screen.getByText('Select a course');
      await act(async () => {
        fireEvent.click(dropdownButton);
      });
      
      // Click on a course option
      const courseOption = screen.getByText('Course 1');
      await act(async () => {
        fireEvent.click(courseOption);
      });
      
      // Check if selected course is displayed
      expect(screen.getByText('Course 1')).toBeInTheDocument();
      // Dropdown should close
      expect(screen.queryByText('Course 2')).not.toBeInTheDocument();
    });
    
    it('closes dropdown when clicking outside', async () => {
      renderComponent();
      
      // Wait for courses to load
      await waitFor(() => {
        expect(courseSlice.fetchCourses).toHaveBeenCalled();
      });
      
      // Open dropdown
      const dropdownButton = screen.getByText('Select a course');
      await act(async () => {
        fireEvent.click(dropdownButton);
      });
      
      // Should show options
      expect(screen.getByText('Course 1')).toBeInTheDocument();
      
      // Click outside
      await act(async () => {
        fireEvent.mouseDown(document.body);
      });
      
      // Options should be gone
      expect(screen.queryByText('Course 1')).not.toBeInTheDocument();
    });

    it('handles course fetch error', async () => {
      // Setup error case
      courseSlice.fetchCourses.mockReturnValue({
        unwrap: vi.fn().mockRejectedValue(new Error('Failed to fetch'))
      });
      
      renderComponent();
      
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to load courses');
      });
    });
  });

  describe('Form inputs', () => {
    it('updates title input correctly', async () => {
      renderComponent();
      
      const titleInput = screen.getByPlaceholderText('Enter your question title');
      await userEvent.type(titleInput, 'Test Title');
      
      expect(titleInput.value).toBe('Test Title');
    });
    
    it('updates description input correctly', async () => {
      renderComponent();
      
      const descriptionInput = screen.getByPlaceholderText('Describe your question in detail');
      await userEvent.type(descriptionInput, 'Test Description');
      
      expect(descriptionInput.value).toBe('Test Description');
    });
    
    it('shows character count for title', async () => {
      renderComponent();
      
      const titleInput = screen.getByPlaceholderText('Enter your question title');
      await userEvent.type(titleInput, 'Test Title');
      
      expect(screen.getByText('10/25')).toBeInTheDocument();
    });
    
    it('shows character count for description', async () => {
      renderComponent();
      
      const descriptionInput = screen.getByPlaceholderText('Describe your question in detail');
      await userEvent.type(descriptionInput, 'Test Description');
      
      expect(screen.getByText('15/1000')).toBeInTheDocument();
    });

    it('handles whitespace in text inputs', async () => {
      renderComponent();
      
      const titleInput = screen.getByPlaceholderText('Enter your question title');
      await userEvent.type(titleInput, '  Multiple    Spaces  ');
      
      expect(titleInput.value).toBe('Multiple Spaces ');
    });

    it('changes text color when description length is near limit', async () => {
      renderComponent();
      
      const descriptionInput = screen.getByPlaceholderText('Describe your question in detail');
      await act(async () => {
        const longText = 'a'.repeat(910);
        await userEvent.type(descriptionInput, longText);
      });
      
      const countElement = screen.getByText('910/1000');
      expect(countElement.className).toContain('text-red-400');
    });
  });

  describe('Form submission', () => {
    it('submits form with valid inputs', async () => {
      renderComponent();
      
      // Fill out form
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify onAddQuery was called with correct params
      expect(onAddQuery).toHaveBeenCalledWith(
        'Normalized Title',
        'Normalized Description',
        1,
        expect.objectContaining({
          userId: 123,
          forumTitle: 'Normalized Title',
          forumText: 'Normalized Description',
          courseId: 1,
          createdBy: 123
        })
      );
      
      // Success toast should be shown
      expect(toast.success).toHaveBeenCalled();
    });
    
    it('shows error when title is empty', async () => {
      renderComponent();
      
      // Fill out form partially (no title)
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Title is required');
      expect(onAddQuery).not.toHaveBeenCalled();
    });
    
    it('shows error when description is empty', async () => {
      renderComponent();
      
      // Fill out form partially (no description)
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Description is required');
      expect(onAddQuery).not.toHaveBeenCalled();
    });
    
    it('shows error when course is not selected', async () => {
      renderComponent();
      
      // Fill out form partially (no course)
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Please select a course');
      expect(onAddQuery).not.toHaveBeenCalled();
    });
    
    it('shows error when title validation fails', async () => {
      // Mock validation failure
      validationModule.validateForumText1.mockReturnValue({ 
        valid: false, 
        message: 'Title must be at least 10 characters' 
      });
      
      renderComponent();
      
      // Fill out form
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Short');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Title: Title must be at least 10 characters');
      expect(onAddQuery).not.toHaveBeenCalled();
    });
    
    it('shows error when description validation fails', async () => {
      // Mock validation failure
      validationModule.validateForumTextDescription.mockReturnValue({ 
        valid: false, 
        message: 'Description must be at least 10 characters' 
      });
      
      renderComponent();
      
      // Fill out form
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Valid Title Here');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Short');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Description: Description must be at least 10 characters');
      expect(onAddQuery).not.toHaveBeenCalled();
    });
    
    it('handles API submission error', async () => {
      // Make onAddQuery fail
      onAddQuery.mockResolvedValue(false);
      
      renderComponent();
      
      // Fill out form
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Failed to post question');
    });
    
    it('handles exception during submission', async () => {
      // Make onAddQuery throw exception
      onAddQuery.mockRejectedValue(new Error('Network error'));
      
      renderComponent();
      
      // Fill out form
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Verify error toast
      expect(toast.error).toHaveBeenCalledWith('Error posting question: Network error');
    });

    it('shows button loading state during submission', async () => {
      // Delay the onAddQuery promise resolution
      onAddQuery.mockImplementation(() => {
        return new Promise(resolve => {
          setTimeout(() => resolve(true), 100);
        });
      });
      
      renderComponent();
      
      // Fill out form
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Check for loading state
      expect(screen.getByText('Posting...')).toBeInTheDocument();
      
      // Wait for submission to complete
      await waitFor(() => {
        expect(screen.getByText('Post Question')).toBeInTheDocument();
      });
    });

    it('resets form after successful submission', async () => {
      renderComponent();
      
      // Fill out form
      const titleInput = screen.getByPlaceholderText('Enter your question title');
      const descriptionInput = screen.getByPlaceholderText('Describe your question in detail');
      
      await userEvent.type(titleInput, 'Test Title');
      await userEvent.type(descriptionInput, 'Test Description');
      
      // Open dropdown and select course
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
      });
      await act(async () => {
        fireEvent.click(screen.getByText('Course 1'));
      });
      
      // Submit form
      await act(async () => {
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      // Check that form fields are reset
      expect(titleInput.value).toBe('');
      expect(descriptionInput.value).toBe('');
      expect(screen.getByText('Select a course')).toBeInTheDocument();
    });
  });

  describe('Helper function: extractUserId', () => {
    it('extracts user ID from different user object structures', async () => {
      // Test with id property
      let customStore = mockStore({
        auth: { user: { id: 123, functions: [{ functionID: 22 }] } }
      });
      renderComponent(customStore);
      
      // Fill and submit form to test ID extraction
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
        fireEvent.click(screen.getByText('Course 1'));
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      expect(onAddQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ userId: 123 })
      );
      
      // Reset for next test
      vi.clearAllMocks();
      
      // Test with userID property
      customStore = mockStore({
        auth: { user: { userID: 456, functions: [{ functionID: 22 }] } }
      });
      renderComponent(customStore);
      
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
        fireEvent.click(screen.getByText('Course 1'));
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      expect(onAddQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ userId: 456 })
      );
      
      // Reset for next test
      vi.clearAllMocks();
      
      // Test with nested employee.id property
      customStore = mockStore({
        auth: { user: { employee: { id: 789 }, functions: [{ functionID: 22 }] } }
      });
      renderComponent(customStore);
      
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
        fireEvent.click(screen.getByText('Course 1'));
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      expect(onAddQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ userId: 789 })
      );
      
      // Reset for next test
      vi.clearAllMocks();
      
      // Test with no recognizable ID property but with properties containing 'id'
      customStore = mockStore({
        auth: { user: { someUserId: 999, functions: [{ functionID: 22 }] } }
      });
      renderComponent(customStore);
      
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
        fireEvent.click(screen.getByText('Course 1'));
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      expect(onAddQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ userId: 999 })
      );
    });
    
    it('handles missing user ID gracefully', async () => {
      // Test with no user ID
      const customStore = mockStore({
        auth: { user: { name: 'John Doe', functions: [{ functionID: 22 }] } }
      });
      renderComponent(customStore);
      
      await userEvent.type(screen.getByPlaceholderText('Enter your question title'), 'Test Title');
      await userEvent.type(screen.getByPlaceholderText('Describe your question in detail'), 'Test Description');
      await act(async () => {
        fireEvent.click(screen.getByText('Select a course'));
        fireEvent.click(screen.getByText('Course 1'));
        fireEvent.click(screen.getByText('Post Question'));
      });
      
      expect(toast.error).toHaveBeenCalledWith('User ID not found. Please try logging in again.');
    });
  });
});