/* eslint-disable react/react-in-jsx-scope */
/* eslint-disable no-undef */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { useState } from 'react';
import AddCourse from './CourseTemplate';
import BreadcrumbPath from './BreadcrumbPath';
import AllCourses from './AllCoursesTemplate';
import EditCoursePanel from './EditCourseTemplate';

// Mock child components
vi.mock('./BreadcrumbPath', () => ({
  default: vi.fn(({ currentPanel, goBack }) => (
    <div data-testid="breadcrumb-path">
      <button
        data-testid="go-back-button"
        onClick={() => goBack('all-courses')}
      >
        Go Back
      </button>
      <span>{currentPanel}</span>
    </div>
  )),
}));

vi.mock('./AllCoursesTemplate', () => ({
  default: vi.fn(({ setOpenPanel, setSelectedCourse }) => (
    <div data-testid="all-courses">
      <button
        data-testid="select-course-button"
        onClick={() => {
          setSelectedCourse('Course1');
          setOpenPanel('edit-course');
        }}
      >
        Select Course
      </button>
    </div>
  )),
}));

vi.mock('./EditCourseTemplate', () => ({
  default: vi.fn(({ setOpenPanel, setSelectedCourse, selectedCourse }) => (
    <div data-testid="edit-course">
      <button
        data-testid="back-to-all-courses-button"
        onClick={() => {
          setOpenPanel('all-courses');
          setSelectedCourse('');
        }}
      >
        Back to All Courses
      </button>
      <span>{selectedCourse}</span>
    </div>
  )),
}));

describe('AddCourse Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders AddCourse component with BreadcrumbPath and AllCourses by default', () => {
    render(<AddCourse />);

    expect(screen.getByTestId('breadcrumb-path')).toBeInTheDocument();
    expect(screen.getByTestId('all-courses')).toBeInTheDocument();
    expect(screen.queryByTestId('edit-course')).not.toBeInTheDocument();

    expect(BreadcrumbPath).toHaveBeenCalledWith(
      expect.objectContaining({
        currentPanel: 'all-courses',
        goBack: expect.any(Function),
      }),
      undefined
    );

    expect(AllCourses).toHaveBeenCalledWith(
      expect.objectContaining({
        openPanel: 'all-courses',
        setOpenPanel: expect.any(Function),
        setSelectedCourse: expect.any(Function),
      }),
      undefined
    );
  });

  test('renders EditCoursePanel when openPanel is set to edit-course', async () => {
    // Mock the AddCourse component to use controlled props
    const TestWrapper = () => {
      const [openPanel, setOpenPanel] = useState('edit-course');
      const [selectedCourse, setSelectedCourse] = useState('Course1');
      return (
        <AddCourse
          openPanel={openPanel}
          setOpenPanel={setOpenPanel}
          selectedCourse={selectedCourse}
          setSelectedCourse={setSelectedCourse}
        />
      );
    };

    render(<TestWrapper />);

    await waitFor(() => {
      expect(screen.getByTestId('edit-course')).toBeInTheDocument();
      expect(screen.queryByTestId('all-courses')).not.toBeInTheDocument();
      expect(BreadcrumbPath).toHaveBeenCalledWith(
        expect.objectContaining({
          currentPanel: 'edit-course',
          goBack: expect.any(Function),
        }),
        undefined
      );
      expect(EditCoursePanel).toHaveBeenCalledWith(
        expect.objectContaining({
          openPanel: 'edit-course',
          selectedCourse: 'Course1',
          setOpenPanel: expect.any(Function),
          setSelectedCourse: expect.any(Function),
        }),
        undefined
      );
    });
  });

  test('navigates from all-courses to edit-course when selecting a course', async () => {
    render(<AddCourse />);

    fireEvent.click(screen.getByTestId('select-course-button'));

    await waitFor(() => {
      expect(screen.getByTestId('edit-course')).toBeInTheDocument();
      expect(screen.queryByTestId('all-courses')).not.toBeInTheDocument();
      expect(EditCoursePanel).toHaveBeenCalledWith(
        expect.objectContaining({
          selectedCourse: 'Course1',
          openPanel: 'edit-course',
        }),
        undefined
      );
    });
  });

  test('navigates back from edit-course to all-courses and clears selectedCourse', async () => {
    render(<AddCourse />);

    fireEvent.click(screen.getByTestId('select-course-button'));

    await waitFor(() => {
      expect(screen.getByTestId('edit-course')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('back-to-all-courses-button'));

    await waitFor(() => {
      expect(screen.getByTestId('all-courses')).toBeInTheDocument();
      expect(screen.queryByTestId('edit-course')).not.toBeInTheDocument();
      expect(EditCoursePanel).toHaveBeenLastCalledWith(
        expect.objectContaining({
          selectedCourse: '',
        }),
        undefined
      );
    });
  });

  test('handles goBack navigation via BreadcrumbPath', async () => {
    render(<AddCourse />);

    fireEvent.click(screen.getByTestId('select-course-button'));

    await waitFor(() => {
      expect(screen.getByTestId('edit-course')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('go-back-button'));

    await waitFor(() => {
      expect(screen.getByTestId('all-courses')).toBeInTheDocument();
      expect(screen.queryByTestId('edit-course')).not.toBeInTheDocument();
      expect(BreadcrumbPath).toHaveBeenLastCalledWith(
        expect.objectContaining({
          currentPanel: 'all-courses',
        }),
        undefined
      );
    });
  });

  test('ensures correct className is applied to the main container', () => {
    render(<AddCourse />);

    const mainDiv = screen.getByTestId('breadcrumb-path').parentElement;
    expect(mainDiv).toHaveClass('flex flex-col items-center w-full space-y-4 pl-6');
  });

  test('verifies child components receive correct props', async () => {
    render(<AddCourse />);

    expect(AllCourses).toHaveBeenCalledWith(
      expect.objectContaining({
        openPanel: 'all-courses',
        setOpenPanel: expect.any(Function),
        setSelectedCourse: expect.any(Function),
      }),
      undefined
    );

    fireEvent.click(screen.getByTestId('select-course-button'));

    await waitFor(() => {
      expect(EditCoursePanel).toHaveBeenCalledWith(
        expect.objectContaining({
          openPanel: 'edit-course',
          setOpenPanel: expect.any(Function),
          setSelectedCourse: expect.any(Function),
          selectedCourse: 'Course1',
        }),
        undefined
      );
    });
  });

  test('handles invalid openPanel value gracefully', () => {
    const TestWrapper = () => {
      const [openPanel, setOpenPanel] = useState('invalid-panel');
      const [selectedCourse, setSelectedCourse] = useState('');
      return (
        <AddCourse
          openPanel={openPanel}
          setOpenPanel={setOpenPanel}
          selectedCourse={selectedCourse}
          setSelectedCourse={setSelectedCourse}
        />
      );
    };

    render(<TestWrapper />);

    expect(screen.getByTestId('breadcrumb-path')).toBeInTheDocument();
    expect(screen.queryByTestId('all-courses')).not.toBeInTheDocument();
    expect(screen.queryByTestId('edit-course')).not.toBeInTheDocument();
    expect(BreadcrumbPath).toHaveBeenCalledWith(
      expect.objectContaining({
        currentPanel: 'invalid-panel',
        goBack: expect.any(Function),
      }),
      undefined
    );
  });
});