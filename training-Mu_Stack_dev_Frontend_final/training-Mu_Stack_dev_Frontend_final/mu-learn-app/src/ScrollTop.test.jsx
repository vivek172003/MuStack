import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import ScrollToTop from './ScrollTop';

// Mock react-router-dom's useLocation hook
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useLocation: vi.fn()
  };
});

describe('ScrollToTop', () => {
  const scrollToMock = vi.fn();
  
  beforeEach(() => {
    // Mock window.scrollTo
    window.scrollTo = scrollToMock;
    
    // Default mock implementation for useLocation
    useLocation.mockReturnValue({ pathname: '/initial' });
  });
  
  afterEach(() => {
    vi.clearAllMocks();
  });
  
  it('should call window.scrollTo(0, 0) on initial render', () => {
    render(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    );
    
    expect(scrollToMock).toHaveBeenCalledTimes(1);
    expect(scrollToMock).toHaveBeenCalledWith(0, 0);
  });
  
  it('should call window.scrollTo(0, 0) when pathname changes', () => {
    // First render with initial path
    const { rerender } = render(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    );
    
    // Reset the mock to clear the initial call
    scrollToMock.mockReset();
    
    // Change the mock return value of useLocation
    useLocation.mockReturnValue({ pathname: '/new-page' });
    
    // Rerender the component
    rerender(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    );
    
    // Verify scrollTo was called again
    expect(scrollToMock).toHaveBeenCalledTimes(1);
    expect(scrollToMock).toHaveBeenCalledWith(0, 0);
  });
  
  it('should not call window.scrollTo when pathname remains the same', () => {
    // First render
    const { rerender } = render(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    );
    
    // Reset the mock to clear the initial call
    scrollToMock.mockReset();
    
    // Rerender with the same pathname
    rerender(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    );
    
    // Verify scrollTo was not called again
    expect(scrollToMock).not.toHaveBeenCalled();
  });
  
  it('should return null (render nothing)', () => {
    const { container } = render(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    );
    
    expect(container.firstChild).toBeNull();
  });
});