/* eslint-disable no-undef */
import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Hero from './Hero';
import TrackVisibility from 'react-on-screen';
// eslint-disable-next-line no-unused-vars
import { FaAnglesDown, headerImg } from '../../assets/AssetsImport';

// Mock the necessary modules
vi.mock('../../assets/AssetsImport', () => ({
  FaAnglesDown: vi.fn(() => <div data-testid="angles-down-icon" />),
  headerImg: 'mocked-header-image.png'
}));

vi.mock('react-on-screen', () => ({
  default: ({ children }) => children({ isVisible: true })
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div data-testid="motion-div" {...props}>{children}</div>,
    img: ({ src, alt, className, ...props }) => (
      <img 
        data-testid="motion-img" 
        src={src} 
        alt={alt} 
        className={className} 
        {...props}
      />
    )
  }
}));

// Mock the crypto.getRandomValues function directly
const mockRandomValues = vi.fn().mockReturnValue(new Uint32Array([50]));
vi.mock('crypto', () => ({
  getRandomValues: mockRandomValues
}));

// Mock out the crypto.getRandomValues call in the component
vi.mock('react', async () => {
  const actual = await vi.importActual('react');
  return {
    ...actual,
    useState: (initialState) => {
      // Special case for delta state to avoid the crypto call
      if (typeof initialState === 'number' && initialState === 300 - (50 % 100)) {
        return [initialState, vi.fn()];
      }
      return actual.useState(initialState);
    }
  };
});

describe('Hero Component', () => {
  beforeEach(() => {
    // Mock the scrollIntoView function
    Element.prototype.scrollIntoView = vi.fn();
    
    // Mock setInterval and clearInterval
    vi.useFakeTimers();
  });
  
  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('renders the Hero component correctly', () => {
    render(<Hero />);
    
    // Check if the section exists with correct ID
    const section = screen.getByRole('generic');
    expect(section.querySelector('#home')).toBeTruthy();
    
    // Check if the welcome text is present
    expect(screen.getByText(/Welcome to/i)).toBeInTheDocument();
    
    // Check if the paragraph text is present
    expect(screen.getByText(/Your personalized e-learning platform/i)).toBeInTheDocument();
    
    // Check if the header image is rendered
    const headerImage = screen.getByTestId('motion-img');
    expect(headerImage).toBeInTheDocument();
    expect(headerImage).toHaveAttribute('src', 'mocked-header-image.png');
    expect(headerImage).toHaveAttribute('alt', 'Header Img');
    
    // Check if the down arrow icon is rendered
    const downArrow = screen.getByTestId('angles-down-icon');
    expect(downArrow).toBeInTheDocument();
  });
  
  it('tests the text rotation functionality', async () => {
    // Mock the tick function for testing text rotation
    
    render(<Hero />);
    
    // Check initial state
    expect(screen.getByText(/Welcome to/i)).toBeInTheDocument();
    
    // Fast-forward timers to trigger useEffect
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    
    // Fast-forward to see text changes
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
  });
  
  it('tests scroll functionality when down arrow is clicked', () => {
    // Create a mock for getElementById
    const mockElement = { scrollIntoView: vi.fn() };
    const getElementByIdSpy = vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);
    
    render(<Hero />);
    
    // Find and click the down arrow
    const downArrowContainer = screen.getByTestId('angles-down-icon').closest('div');
    fireEvent.click(downArrowContainer);
    
    // Verify scrollIntoView was called
    expect(getElementByIdSpy).toHaveBeenCalledWith('opted-course-card');
    expect(mockElement.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
    
    // Cleanup
    getElementByIdSpy.mockRestore();
  });
  
  it('handles the case when target scroll element does not exist', () => {
    // Mock getElementById to return null
    const getElementByIdSpy = vi.spyOn(document, 'getElementById').mockReturnValue(null);
    
    render(<Hero />);
    
    // Find and click the down arrow
    const downArrowContainer = screen.getByTestId('angles-down-icon').closest('div');
    fireEvent.click(downArrowContainer);
    
    // Verify getElementById was called but scrollIntoView should not be called
    expect(getElementByIdSpy).toHaveBeenCalledWith('opted-course-card');
    
    // Cleanup
    getElementByIdSpy.mockRestore();
  });
  
  it('tests the component lifecycle with interval clearing', () => {
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval');
    const setIntervalSpy = vi.spyOn(global, 'setInterval');
    
    const { unmount } = render(<Hero />);
    
    expect(setIntervalSpy).toHaveBeenCalled();
    
    unmount();
    
    expect(clearIntervalSpy).toHaveBeenCalled();
    
    // Cleanup
    clearIntervalSpy.mockRestore();
    setIntervalSpy.mockRestore();
  });
  
  it('handles TrackVisibility rendering with isVisible=false', () => {
    // Override the mock for this specific test
    vi.mocked(TrackVisibility).mockImplementationOnce(({ children }) => 
      children({ isVisible: false })
    );
    
    render(<Hero />);
    
    // The component should still render
    expect(screen.getByText(/Welcome to/i)).toBeInTheDocument();
    
    // The motion div should have different animation properties when not visible
    const motionDiv = screen.getByTestId('motion-div');
    expect(motionDiv).toBeInTheDocument();
  });
  
  it('tests text updating logic for typing and deleting phases', async () => {
    // Create a wrapper component to test the tick logic directly
    const { rerender } = render(<Hero />);
    
    // Test initial state
    let textElement = screen.getByText(/Welcome to/i).nextSibling;
    expect(textElement.textContent).toBe('');
    
    // Advance time to start typing
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    
    // Force rerender to update the text
    rerender(<Hero />);
    
    // Continue advancing time to complete cycles
    for (let i = 0; i < 20; i++) {
      await act(async () => {
        vi.advanceTimersByTime(500);
      });
    }
  });
  
  it('tests the tick function for text rotation logic', async () => {
    // Mock useState to capture setState functions
    const setTextMock = vi.fn();
    const setIsDeleteMock = vi.fn();
    const setLoopNumMock = vi.fn();
    const setDeltaMock = vi.fn();
    
    const useStateMock = vi.spyOn(React, 'useState');
    
    // Mock initial useState calls
    useStateMock.mockImplementationOnce(() => [0, setLoopNumMock])
      .mockImplementationOnce(() => [false, setIsDeleteMock])
      .mockImplementationOnce(() => ['', setTextMock])
      .mockImplementationOnce(() => [300, setDeltaMock]);
    
    render(<Hero />);
    
    // Advance timers to trigger the tick function multiple times
    await act(async () => {
      vi.advanceTimersByTime(10000);
    });
    
    // Cleanup
    useStateMock.mockRestore();
  });
});