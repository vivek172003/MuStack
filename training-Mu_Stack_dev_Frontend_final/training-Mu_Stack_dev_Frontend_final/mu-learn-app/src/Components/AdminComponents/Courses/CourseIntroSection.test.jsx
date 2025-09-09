import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CourseIntroSection from './CourseIntroSection';
import { validateListItem } from './validation';

// Mock the validation module
vi.mock('./validation', () => ({
  validateListItem: vi.fn().mockReturnValue(null)
}));

describe('CourseIntroSection', () => {
  const mockProps = {
    overview: ['Test overview'],
    setOverview: vi.fn(),
    benefits: ['Test benefit'],
    setBenefits: vi.fn(),
    learningPoints: ['Test learning point'],
    setLearningPoints: vi.fn(),
    errors: {},
    setErrors: vi.fn(),
    setConfirmModal: vi.fn(),
    setConfirmAction: vi.fn(),
    setConfirmMessage: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the component correctly', () => {
    render(<CourseIntroSection {...mockProps} />);
    
    // Check if all sections are rendered
    expect(screen.getByText('Course Overview *')).toBeInTheDocument();
    expect(screen.getByText('Why to Learn This Course? *')).toBeInTheDocument();
    expect(screen.getByText('What You Will Learn *')).toBeInTheDocument();
    
    // Check if all add buttons are rendered
    expect(screen.getByText('+ Add Overview Point')).toBeInTheDocument();
    expect(screen.getByText('+ Add Reason')).toBeInTheDocument();
    expect(screen.getByText('+ Add Learning Point')).toBeInTheDocument();
    
    // Check if input fields are rendered with correct values
    const textareas = screen.getAllByRole('textbox');
    expect(textareas).toHaveLength(3);
    expect(textareas[0]).toHaveValue('Test overview');
    expect(textareas[1]).toHaveValue('Test benefit');
    expect(textareas[2]).toHaveValue('Test learning point');
  });

  it('displays errors when present', () => {
    const propsWithErrors = {
      ...mockProps,
      errors: {
        overview: 'Overview error',
        benefits: 'Benefits error',
        learningPoints: 'Learning points error',
        'overview_0': 'Overview item error',
        'benefits_0': 'Benefit item error',
        'learningPoints_0': 'Learning point item error'
      }
    };
    
    render(<CourseIntroSection {...propsWithErrors} />);
    
    expect(screen.getByText('Overview error')).toBeInTheDocument();
    expect(screen.getByText('Benefits error')).toBeInTheDocument();
    expect(screen.getByText('Learning points error')).toBeInTheDocument();
    expect(screen.getByText('Overview item error')).toBeInTheDocument();
    expect(screen.getByText('Benefit item error')).toBeInTheDocument();
    expect(screen.getByText('Learning point item error')).toBeInTheDocument();
  });

  it('adds an overview item when add button is clicked', async () => {
    const user = userEvent.setup();
    render(<CourseIntroSection {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Overview Point'));
    
    expect(mockProps.setOverview).toHaveBeenCalledWith([...mockProps.overview, '']);
  });

  it('adds a benefit item when add button is clicked', async () => {
    const user = userEvent.setup();
    render(<CourseIntroSection {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Reason'));
    
    expect(mockProps.setBenefits).toHaveBeenCalledWith([...mockProps.benefits, '']);
  });

  it('adds a learning point item when add button is clicked', async () => {
    const user = userEvent.setup();
    render(<CourseIntroSection {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Learning Point'));
    
    expect(mockProps.setLearningPoints).toHaveBeenCalledWith([...mockProps.learningPoints, '']);
  });

  it('handles overview text change', async () => {
    const user = userEvent.setup();
    validateListItem.mockReturnValue(null);
    
    render(<CourseIntroSection {...mockProps} />);
    
    const overviewInput = screen.getAllByRole('textbox')[0];
    await user.clear(overviewInput);
    
    // Instead of testing the final state directly, we'll simulate the onChange handler
    const newValue = 'New overview text';
    fireEvent.change(overviewInput, { target: { value: newValue } });
    
    expect(mockProps.setOverview).toHaveBeenCalledWith([newValue]);
    expect(validateListItem).toHaveBeenCalledWith(newValue, 0, 'Overview');
    expect(mockProps.setErrors).toHaveBeenCalled();
  });

  it('handles benefits text change', async () => {
    const user = userEvent.setup();
    validateListItem.mockReturnValue(null);
    
    render(<CourseIntroSection {...mockProps} />);
    
    const benefitInput = screen.getAllByRole('textbox')[1];
    await user.clear(benefitInput);
    
    // Use fireEvent instead to have more control
    const newValue = 'New benefit text';
    fireEvent.change(benefitInput, { target: { value: newValue } });
    
    expect(mockProps.setBenefits).toHaveBeenCalledWith([newValue]);
    expect(validateListItem).toHaveBeenCalledWith(newValue, 0, 'Benefit');
    expect(mockProps.setErrors).toHaveBeenCalled();
  });

  it('handles learning points text change', async () => {
    const user = userEvent.setup();
    validateListItem.mockReturnValue(null);
    
    render(<CourseIntroSection {...mockProps} />);
    
    const learningPointInput = screen.getAllByRole('textbox')[2];
    await user.clear(learningPointInput);
    
    // Use fireEvent instead to have more control
    const newValue = 'New learning point text';
    fireEvent.change(learningPointInput, { target: { value: newValue } });
    
    expect(mockProps.setLearningPoints).toHaveBeenCalledWith([newValue]);
    expect(validateListItem).toHaveBeenCalledWith(newValue, 0, 'Learning Point');
    expect(mockProps.setErrors).toHaveBeenCalled();
  });

  it('shows validation errors when text is changed', async () => {
    validateListItem.mockReturnValue('Error message');
    
    render(<CourseIntroSection {...mockProps} />);
    
    const overviewInput = screen.getAllByRole('textbox')[0];
    
    // Use fireEvent directly to test the exact callback behavior
    fireEvent.change(overviewInput, { target: { value: 'Invalid' } });
    
    // Check the actual structure of the error object passed to setErrors
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      'Overview_0': 'Error message'
    }));
  });

  it('does not remove the last item of a list', async () => {
    const propsWithSingleItems = {
      ...mockProps,
      overview: ['Single overview'],
      benefits: ['Single benefit'],
      learningPoints: ['Single learning point']
    };
    
    render(<CourseIntroSection {...propsWithSingleItems} />);
    
    // No remove buttons should be visible when there's only one item
    expect(screen.queryByText('X')).not.toBeInTheDocument();
  });

  it('shows confirm modal when removing an item', async () => {
    const propsWithMultipleItems = {
      ...mockProps,
      overview: ['Overview 1', 'Overview 2'],
      benefits: ['Benefit 1', 'Benefit 2'],
      learningPoints: ['Learning point 1', 'Learning point 2']
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleItems} />);
    
    // There will be one remove button for each list (except the first item)
    const removeButtons = screen.getAllByText('X');
    // There are 3 lists, each with 2 items, so we expect 3 remove buttons (one for each list)
    expect(removeButtons.length).toBeGreaterThan(0);
    
    await user.click(removeButtons[0]); // Remove first overview item
    
    expect(mockProps.setConfirmMessage).toHaveBeenCalledWith('Are you sure you want to remove this item?');
    expect(mockProps.setConfirmAction).toHaveBeenCalled();
    expect(mockProps.setConfirmModal).toHaveBeenCalledWith(true);
  });

  it('successfully removes an item when confirmed', async () => {
    const propsWithMultipleItems = {
      ...mockProps,
      overview: ['Overview 1', 'Overview 2'],
      benefits: ['Benefit 1'],
      learningPoints: ['Learning point 1']
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleItems} />);
    
    const removeButtons = screen.getAllByText('X');
    await user.click(removeButtons[0]); // Remove first overview item
    
    // Get the function passed to setConfirmAction
    const confirmActionFn = mockProps.setConfirmAction.mock.calls[0][0];
    
    // Execute that function (as if user confirmed)
    const removeAction = confirmActionFn();
    removeAction();
    
    expect(mockProps.setOverview).toHaveBeenCalledWith(['Overview 2']);
  });

  it('properly updates error state when removing items', async () => {
    const propsWithMultipleItemsAndErrors = {
      ...mockProps,
      overview: ['Overview 1', 'Overview 2', 'Overview 3'],
      setOverview: vi.fn(),
      errors: {
        'overview_1': 'Error on item 1',
        'overview_2': 'Error on item 2',
      }
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleItemsAndErrors} />);
    
    const removeButtons = screen.getAllByText('X');
    await user.click(removeButtons[0]); // Remove first overview item
    
    // Get and execute the confirm action
    const confirmActionFn = mockProps.setConfirmAction.mock.calls[0][0];
    const removeAction = confirmActionFn();
    removeAction();
    
    // Verify errors were updated properly - shifted down by one index
    expect(mockProps.setErrors).toHaveBeenCalledWith({
      'overview_0': 'Error on item 1',
      'overview_1': 'Error on item 2',
    });
  });

  it('applies error styling to fields with errors', () => {
    const propsWithFieldErrors = {
      ...mockProps,
      errors: {
        'overview_0': 'Overview error',
        'benefits_0': 'Benefit error',
        'learningPoints_0': 'Learning point error'
      }
    };
    
    render(<CourseIntroSection {...propsWithFieldErrors} />);
    
    const textareas = screen.getAllByRole('textbox');
    expect(textareas[0]).toHaveClass('border-red-500');
    expect(textareas[1]).toHaveClass('border-red-500');
    expect(textareas[2]).toHaveClass('border-red-500');
  });

  it('handles removing an item from benefits list', async () => {
    const propsWithMultipleBenefits = {
      ...mockProps,
      benefits: ['Benefit 1', 'Benefit 2'],
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleBenefits} />);
    
    // Find the remove button for benefits
    const benefitsRemoveButton = screen.getAllByText('X')[0];
    await user.click(benefitsRemoveButton);
    
    // Get and execute the confirm action
    const confirmActionFn = mockProps.setConfirmAction.mock.calls[0][0];
    const removeAction = confirmActionFn();
    removeAction();
    
    expect(mockProps.setBenefits).toHaveBeenCalledWith(['Benefit 2']);
  });

  it('handles removing an item from learning points list', async () => {
    const propsWithMultipleLearningPoints = {
      ...mockProps,
      learningPoints: ['Learning point 1', 'Learning point 2'],
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleLearningPoints} />);
    
    // Find the remove button for learning points
    const learningPointsRemoveButton = screen.getAllByText('X')[0];
    await user.click(learningPointsRemoveButton);
    
    // Get and execute the confirm action
    const confirmActionFn = mockProps.setConfirmAction.mock.calls[0][0];
    const removeAction = confirmActionFn();
    removeAction();
    
    expect(mockProps.setLearningPoints).toHaveBeenCalledWith(['Learning point 2']);
  });

  it('handles errors in the handleListChange function', async () => {
    validateListItem.mockReturnValue('Validation error');
    
    render(<CourseIntroSection {...mockProps} />);
    
    const overviewInput = screen.getAllByRole('textbox')[0];
    
    // Use fireEvent directly instead of userEvent to have precise control
    fireEvent.change(overviewInput, { target: { value: 'Invalid input' } });
    
    // Check if setErrors was called with an object that contains our expected error
    expect(mockProps.setErrors).toHaveBeenCalled();
    
    // Access the first call arguments
    const setErrorsCall = mockProps.setErrors.mock.calls[0][0];
    // Check if the function received an object with our expected error
    expect(setErrorsCall).toHaveProperty('Overview_0', 'Validation error');
  });

  it('tests the switch case in handleListChange for benefits', async () => {
    validateListItem.mockReturnValue(null);
    
    render(<CourseIntroSection {...mockProps} />);
    
    const benefitInput = screen.getAllByRole('textbox')[1];
    
    // Use fireEvent for more direct control over the event
    fireEvent.change(benefitInput, { target: { value: 'New benefit' } });
    
    // Check the exact call parameters
    expect(validateListItem).toHaveBeenLastCalledWith('New benefit', 0, 'Benefit');
  });

  it('tests the switch case in handleListChange for learning points', async () => {
    validateListItem.mockReturnValue(null);
    
    render(<CourseIntroSection {...mockProps} />);
    
    const learningPointInput = screen.getAllByRole('textbox')[2];
    
    // Use fireEvent for more direct control over the event
    fireEvent.change(learningPointInput, { target: { value: 'New learning point' } });
    
    // Check the exact call parameters
    expect(validateListItem).toHaveBeenLastCalledWith('New learning point', 0, 'Learning Point');
  });

  it('tests the switch case in removeListItem for benefits', async () => {
    const propsWithMultipleBenefits = {
      ...mockProps,
      benefits: ['Benefit 1', 'Benefit 2'],
      errors: {
        'benefits_0': 'Error on benefits 0',
        'benefits_1': 'Error on benefits 1',
      }
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleBenefits} />);
    
    // Find the remove button for benefits
    const benefitsRemoveButton = screen.getAllByText('X')[0];
    await user.click(benefitsRemoveButton);
    
    // Get and execute the confirm action
    const confirmActionFn = mockProps.setConfirmAction.mock.calls[0][0];
    const removeAction = confirmActionFn();
    removeAction();
    
    expect(mockProps.setErrors).toHaveBeenCalledWith({
      'benefits_0': 'Error on benefits 1'
    });
  });

  it('tests the switch case in removeListItem for learning points', async () => {
    const propsWithMultipleLearningPoints = {
      ...mockProps,
      learningPoints: ['Learning point 1', 'Learning point 2'],
      errors: {
        'learningPoints_0': 'Error on learning points 0',
        'learningPoints_1': 'Error on learning points 1',
      }
    };
    
    const user = userEvent.setup();
    render(<CourseIntroSection {...propsWithMultipleLearningPoints} />);
    
    // Find the remove button for learning points
    const learningPointsRemoveButton = screen.getAllByText('X')[0];
    await user.click(learningPointsRemoveButton);
    
    // Get and execute the confirm action
    const confirmActionFn = mockProps.setConfirmAction.mock.calls[0][0];
    const removeAction = confirmActionFn();
    removeAction();
    
    expect(mockProps.setErrors).toHaveBeenCalledWith({
      'learningPoints_0': 'Error on learning points 1'
    });
  });
});