import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import FilterNotesByTopic from './FilterNotesByTopic';
import * as reactRedux from 'react-redux';
import { toast } from 'react-toastify';

// Mock react-redux hooks
vi.mock('react-redux', async () => {
  const actual = await vi.importActual('react-redux');
  return {
    ...actual,
    useSelector: vi.fn(),
  };
});

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    info: vi.fn(),
  },
}));

// Mock the assets import
vi.mock('../../assets/AssetsImport', () => ({
  FaAngleDown: () => <div data-testid="angle-down-icon" />,
}));

describe('FilterNotesByTopic Component', () => {
  const mockOnTopicSelect = vi.fn();
  const mockOnClearTopic = vi.fn();
  const mockTopics = [
    { topicId: '1', topicName: 'Introduction', isActive: true },
    { topicId: '2', topicName: 'Components', isActive: true },
    { topicId: '3', topicName: 'Hooks', isActive: false },
  ];

  beforeEach(() => {
    // Default mock state
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        topics: {
          topicsByCourse: { 1: mockTopics },
          loading: false,
          error: null,
        },
      };
      return selector(state);
    });

    // Reset mocks
    mockOnTopicSelect.mockClear();
    mockOnClearTopic.mockClear();
    toast.error.mockClear();
    toast.info.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders with loading state when loading is true', async () => {
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        topics: {
          topicsByCourse: { 1: mockTopics },
          loading: true,
          error: null,
        },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('renders "No topics available" when no topics exist for courseId', async () => {
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        topics: {
          topicsByCourse: { 1: [] },
          loading: false,
          error: null,
        },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    expect(screen.getByText('No topics available')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('renders "All Topics" when no topic is selected', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    expect(screen.getByText('All Topics')).toBeInTheDocument();
    expect(screen.getByRole('button')).not.toBeDisabled();
  });

  it('renders selected topic name when a topic is selected', async () => {
    const selectedTopic = { topicId: '1', topicName: 'Introduction' };
    await act(async () => {
      render(
        <FilterNotesByTopic courseId={1} selectedTopic={selectedTopic} />
      );
    });

    expect(screen.getByText('Introduction')).toBeInTheDocument();
  });

  it('opens dropdown and shows active topics', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    fireEvent.click(screen.getByText('All Topics'));

    expect(screen.getByText('Introduction')).toBeVisible();
    expect(screen.getByText('Components')).toBeVisible();
    expect(screen.queryByText('Hooks')).not.toBeInTheDocument(); // Inactive topic
    expect(screen.getByText('All Topics')).toBeVisible();
  });

  it('selects a topic and calls onTopicSelect', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} onTopicSelect={mockOnTopicSelect} />);
    });

    fireEvent.click(screen.getByText('All Topics'));
    fireEvent.click(screen.getByText('Components'));

    expect(mockOnTopicSelect).toHaveBeenCalledWith({
      topicId: '2',
      topicName: 'Components',
    });
    expect(screen.getByText('Components')).toBeInTheDocument();
  });

  it('selects "All Topics" and calls onTopicSelect with null', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} onTopicSelect={mockOnTopicSelect} />);
    });

    fireEvent.click(screen.getByText('All Topics'));
    fireEvent.click(screen.getByText('All Topics')); // Select "All Topics"

    expect(mockOnTopicSelect).toHaveBeenCalledWith(null);
    expect(screen.getByText('All Topics')).toBeInTheDocument();
  });

//   it('disables button when courseId is not provided', async ) => {
//     await act(async () => {
//       render(<FilterNotesByTopic />);
//     });

//     expect(screen.getByText('No topics available')).toBeInTheDocument();
//     expect(screen.getByRole('button')).toBeDisabled();
//   });

  it('clears topic when courseId changes', async () => {
    const selectedTopic = { topicId: '1', topicName: 'Introduction' };
    const { rerender } = await act(async () => {
      return render(
        <FilterNotesByTopic
          courseId={1}
          selectedTopic={selectedTopic}
          onClearTopic={mockOnClearTopic}
        />
      );
    });

    expect(screen.getByText('Introduction')).toBeInTheDocument();

    await act(async () => {
      rerender(<FilterNotesByTopic courseId={2} onClearTopic={mockOnClearTopic} />);
    });

    expect(screen.getByText('No topics available')).toBeInTheDocument();
    expect(mockOnClearTopic).toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith('Topic filter cleared');
  });

  it('clears topic when selected topic is not in topics list', async () => {
    const selectedTopic = { topicId: '999', topicName: 'Non-existent Topic' };
    await act(async () => {
      render(
        <FilterNotesByTopic
          courseId={1}
          selectedTopic={selectedTopic}
          onClearTopic={mockOnClearTopic}
        />
      );
    });

    await waitFor(() => {
      expect(mockOnClearTopic).toHaveBeenCalled();
      expect(toast.info).toHaveBeenCalledWith('Topic filter cleared');
      expect(screen.getByText('All Topics')).toBeInTheDocument();
    });
  });

  it('shows error toast when error is present', async () => {
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        topics: {
          topicsByCourse: { 1: mockTopics },
          loading: false,
          error: 'Failed to fetch topics',
        },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    expect(toast.error).toHaveBeenCalledWith('Failed to load topics: Failed to fetch topics');
  });

  it('toggles dropdown icon rotation', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    const icon = screen.getByTestId('angle-down-icon');
    expect(icon.parentElement).not.toHaveClass('rotate-180');

    fireEvent.click(screen.getByText('All Topics'));
    expect(icon.parentElement).toHaveClass('rotate-180');

    fireEvent.click(screen.getByText('Introduction'));
    expect(icon.parentElement).not.toHaveClass('rotate-180');
  });

  it('does not render dropdown when no topics are available', async () => {
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        topics: {
          topicsByCourse: { 1: [] },
          loading: false,
          error: null,
        },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    fireEvent.click(screen.getByText('No topics available'));
    expect(screen.queryByText('All Topics')).not.toBeInTheDocument();
  });

  it('respects external selectedTopic prop', async () => {
    const selectedTopic = { topicId: '1', topicName: 'Introduction' };
    await act(async () => {
      render(
        <FilterNotesByTopic
          courseId={1}
          selectedTopic={selectedTopic}
          onTopicSelect={mockOnTopicSelect}
        />
      );
    });

    expect(screen.getByText('Introduction')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Introduction'));
    fireEvent.click(screen.getByText('Components'));

    expect(mockOnTopicSelect).toHaveBeenCalledWith({
      topicId: '2',
      topicName: 'Components',
    });
  });

  it('handles null topicsByCourse', async () => {
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        topics: {
          topicsByCourse: {},
          loading: false,
          error: null,
        },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    expect(screen.getByText('No topics available')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('maintains internal state when no external selectedTopic', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} onTopicSelect={mockOnTopicSelect} />);
    });

    fireEvent.click(screen.getByText('All Topics'));
    fireEvent.click(screen.getByText('Introduction'));

    expect(mockOnTopicSelect).toHaveBeenCalledWith({
      topicId: '1',
      topicName: 'Introduction',
    });
    expect(screen.getByText('Introduction')).toBeInTheDocument();
  });

  it('sets correct accessibility attributes', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-haspopup', 'listbox');

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('filters out inactive topics', async () => {
    await act(async () => {
      render(<FilterNotesByTopic courseId={1} />);
    });

    fireEvent.click(screen.getByText('All Topics'));
    expect(screen.queryByText('Hooks')).not.toBeInTheDocument();
  });

  it('calls onClearTopic when clearing via All Topics', async () => {
    const selectedTopic = { topicId: '1', topicName: 'Introduction' };
    await act(async () => {
      render(
        <FilterNotesByTopic
          courseId={1}
          selectedTopic={selectedTopic}
          onTopicSelect={mockOnTopicSelect}
          onClearTopic={mockOnClearTopic}
        />
      );
    });

    fireEvent.click(screen.getByText('Introduction'));
    fireEvent.click(screen.getByText('All Topics'));

    expect(mockOnTopicSelect).toHaveBeenCalledWith(null);
    expect(mockOnClearTopic).toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith('Topic filter cleared');
  });
});