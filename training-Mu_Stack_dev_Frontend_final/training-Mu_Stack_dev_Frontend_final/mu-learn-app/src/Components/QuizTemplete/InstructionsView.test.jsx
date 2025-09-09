import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import InstructionsView from './InstructionsView';

describe('InstructionsView', () => {
  // Mock props that will be reused across tests
  const mockStartQuiz = vi.fn();
  const mockBackToQuiz = vi.fn();

  it('renders the component with title and instructions', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Check if title is displayed
    expect(screen.getByText('Quiz Instructions')).toBeInTheDocument();
    
    // Check if all instruction list items are displayed
    expect(screen.getByText('This quiz consists of multiple-choice questions.')).toBeInTheDocument();
    expect(screen.getByText('Answer all questions to submit the quiz.')).toBeInTheDocument();
    expect(screen.getByText('You can navigate between questions using the sidebar or the next/previous buttons.')).toBeInTheDocument();
    expect(screen.getByText('Once submitted, you cannot change your answers.')).toBeInTheDocument();
  });

  it('displays Start Quiz button when not in quiz', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Check if Start Quiz button is displayed
    const startButton = screen.getByText('Start Quiz');
    expect(startButton).toBeInTheDocument();
    
    // Check that Back to Quiz button is not displayed
    expect(screen.queryByText('Back to Quiz')).not.toBeInTheDocument();
  });

  it('displays Back to Quiz button when in quiz', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={true}
      />
    );
    
    // Check if Back to Quiz button is displayed
    const backButton = screen.getByText('Back to Quiz');
    expect(backButton).toBeInTheDocument();
    
    // Check that Start Quiz button is not displayed
    expect(screen.queryByText('Start Quiz')).not.toBeInTheDocument();
  });

  it('calls startQuiz when Start Quiz button is clicked', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Find and click the Start Quiz button
    const startButton = screen.getByText('Start Quiz');
    fireEvent.click(startButton);
    
    // Verify that startQuiz was called
    expect(mockStartQuiz).toHaveBeenCalledTimes(1);
    
    // Verify that backToQuiz was not called
    expect(mockBackToQuiz).not.toHaveBeenCalled();
  });

  it('calls backToQuiz when Back to Quiz button is clicked', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={true}
      />
    );
    
    // Find and click the Back to Quiz button
    const backButton = screen.getByText('Back to Quiz');
    fireEvent.click(backButton);
    
    // Verify that backToQuiz was called
    expect(mockBackToQuiz).toHaveBeenCalledTimes(1);
    
    // Verify that startQuiz was not called
    expect(mockStartQuiz).not.toHaveBeenCalled();
  });

  it('has the correct button styling for Start Quiz', () => {
    const { container } = render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Get the Start Quiz button
    const startButton = screen.getByText('Start Quiz');
    
    // Check that the button has the correct styling classes
    expect(startButton).toHaveClass('bg-purple-500');
    expect(startButton).toHaveClass('hover:bg-purple-600');
    expect(startButton).toHaveClass('text-white');
    expect(startButton).toHaveClass('font-bold');
    expect(startButton).toHaveClass('rounded-md');
    expect(startButton).toHaveClass('cursor-pointer');
  });

  it('has the correct button styling for Back to Quiz', () => {
    const { container } = render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={true}
      />
    );
    
    // Get the Back to Quiz button
    const backButton = screen.getByText('Back to Quiz');
    
    // Check that the button has the correct styling classes
    expect(backButton).toHaveClass('bg-blue-500');
    expect(backButton).toHaveClass('hover:bg-blue-600');
    expect(backButton).toHaveClass('text-white');
    expect(backButton).toHaveClass('font-bold');
    expect(backButton).toHaveClass('rounded-md');
    expect(backButton).toHaveClass('cursor-pointer');
  });

  it('has list items with correct styling', () => {
    const { container } = render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Get the list
    const list = container.querySelector('ul');
    
    // Check that the list has the correct styling
    expect(list).toHaveClass('list-disc');
    expect(list).toHaveClass('space-y-2');
    expect(list).toHaveClass('ml-5');
    
    // Check that there are 4 list items
    const listItems = list.querySelectorAll('li');
    expect(listItems.length).toBe(4);
  });

  it('is accessible with keyboard navigation', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Find start button and check it's focusable
    const startButton = screen.getByText('Start Quiz');
    startButton.focus();
    expect(document.activeElement).toBe(startButton);
    
    // Test enter key press triggers startQuiz
    fireEvent.keyDown(startButton, { key: 'Enter', code: 'Enter' });
    expect(mockStartQuiz).toHaveBeenCalledTimes(1);
  });

  it('handles keyboard interaction with Back to Quiz button', () => {
    render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={true}
      />
    );
    
    // Find back button and check it's focusable
    const backButton = screen.getByText('Back to Quiz');
    backButton.focus();
    expect(document.activeElement).toBe(backButton);
    
    // Test enter key press triggers backToQuiz
    fireEvent.keyDown(backButton, { key: 'Enter', code: 'Enter' });
    expect(mockBackToQuiz).toHaveBeenCalledTimes(1);
  });
  
  it('renders correctly with custom test ID', () => {
    const { container } = render(
      <div data-testid="instructions-container">
        <InstructionsView 
          startQuiz={mockStartQuiz} 
          backToQuiz={mockBackToQuiz}
          isInQuiz={false}
        />
      </div>
    );
    
    // Check if the component renders within a custom container
    const customContainer = screen.getByTestId('instructions-container');
    expect(customContainer).toContainElement(container.querySelector('.mt-4'));
  });
  
  it('maintains proper layout structure', () => {
    const { container } = render(
      <InstructionsView 
        startQuiz={mockStartQuiz} 
        backToQuiz={mockBackToQuiz}
        isInQuiz={false}
      />
    );
    
    // Check the main container has the correct class
    const mainDiv = container.firstChild;
    expect(mainDiv).toHaveClass('mt-4');
    
    // Check that the heading comes before the list
    const heading = container.querySelector('h2');
    const list = container.querySelector('ul');
    expect(heading.nextElementSibling).toBe(list);
    
    // Check that the button comes after the list
    const button = container.querySelector('button');
    expect(list.nextElementSibling).toBe(button);
  });
});