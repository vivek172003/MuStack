import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Admin from './Admin'; // Adjust the path as needed

// Mock the components being rendered
vi.mock('../../Components', () => ({
  AdminIntro: () => <div data-testid="admin-intro">Admin Intro Component</div>,
  AdminSideBar: () => <div data-testid="admin-sidebar">Admin Sidebar Component</div>,
  AddCourse: () => <div data-testid="add-course">Add Course Component</div>,
  ViewUserRequest: () => <div data-testid="view-user-request">View User Request Component</div>,
  AllEmployee: () => <div data-testid="all-employee">All Employee Component</div>,
  ReferenceMaterials: () => <div data-testid="reference-materials">Reference Materials Component</div>,
  QuestionBank: () => <div data-testid="question-bank">Question Bank Component</div>,
  AddCourseByExcel: () => <div data-testid="add-course-by-excel">Add Course By Excel Component</div>,
  AddRole: () => <div data-testid="add-role">Add Role Component</div>,
}));

// Mock Redux
const createMockStore = (selectedComponent) => {
  return configureStore({
    reducer: {
      adminSidebar: (state = { selectedComponent }, action) => {
        switch (action.type) {
          case 'adminSidebar/setSelectedComponent':
            return { ...state, selectedComponent: action.payload };
          default:
            return state;
        }
      },
    },
  });
};

describe('Admin Component', () => {
  // Spy on console.log
  const consoleSpy = vi.spyOn(console, 'log');
  
  beforeEach(() => {
    consoleSpy.mockClear();
  });
  
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should render the component with AdminSideBar', () => {
    const store = createMockStore('AdminIntro');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('admin-sidebar')).toBeDefined();
  });

  it('should render AdminIntro by default', () => {
    const store = createMockStore('AdminIntro');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('admin-intro')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'AdminIntro');
  });

  it('should render AddCourse when selected', () => {
    const store = createMockStore('AddCourse');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('add-course')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'AddCourse');
  });

  it('should render ViewUserRequest when selected', () => {
    const store = createMockStore('ViewUserRequest');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('view-user-request')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'ViewUserRequest');
  });

  it('should render AllEmployee when selected', () => {
    const store = createMockStore('ViewAllEmployee');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('all-employee')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'ViewAllEmployee');
  });

  it('should render QuestionBank when selected', () => {
    const store = createMockStore('QuestionBank');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('question-bank')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'QuestionBank');
  });

  it('should render ReferenceMaterials when selected', () => {
    const store = createMockStore('ReferenceMaterials');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('reference-materials')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'ReferenceMaterials');
  });

  it('should render AddCourseByExcel when selected', () => {
    const store = createMockStore('AddCourseByExcel');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('add-course-by-excel')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'AddCourseByExcel');
  });

  it('should render AddRole when selected', () => {
    const store = createMockStore('AddRole');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('add-role')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'AddRole');
  });

  it('should render AdminIntro when selectedComponent is not recognized', () => {
    const store = createMockStore('UnknownComponent');
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('admin-intro')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', 'UnknownComponent');
  });

  it('should render AdminIntro when selectedComponent is undefined', () => {
    const store = createMockStore(undefined);
    const { getByTestId } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    expect(getByTestId('admin-intro')).toBeDefined();
    expect(consoleSpy).toHaveBeenCalledWith('Selected Component:', undefined);
  });
  
  it('should render the component with correct layout classes', () => {
    const store = createMockStore('AdminIntro');
    const { container } = render(
      <Provider store={store}>
        <Admin />
      </Provider>
    );
    
    const mainContainer = container.firstChild;
    expect(mainContainer.classList.contains('flex')).toBe(true);
    expect(mainContainer.classList.contains('min-h-screen')).toBe(true);
    
    const contentContainer = mainContainer.lastChild;
    expect(contentContainer.classList.contains('pt-20')).toBe(true);
    expect(contentContainer.classList.contains('h-screen')).toBe(true);
    expect(contentContainer.classList.contains('w-screen')).toBe(true);
    expect(contentContainer.classList.contains('overflow-y-auto')).toBe(true);
    expect(contentContainer.classList.contains('p-3')).toBe(true);
  });
});