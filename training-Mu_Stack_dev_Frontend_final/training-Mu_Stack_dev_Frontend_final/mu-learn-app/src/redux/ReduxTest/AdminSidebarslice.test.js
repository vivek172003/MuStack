import {  describe, it, expect } from 'vitest';
import adminSidebarReducer, { setSelectedComponent } from '../AdminSidebarslice';
import store from '../store'; // Import the real store

describe('adminSidebarSlice', () => {
  // Define initial state for testing
  const initialState = {
    selectedComponent: "AdminIntro",
  };

  // Test the reducer directly
  describe('reducer', () => {
    it('should return the initial state when no action is provided', () => {
      expect(adminSidebarReducer(undefined, { type: undefined })).toEqual(initialState);
    });

    it('should handle setSelectedComponent action', () => {
      const newComponent = "AdminCourses";
      const newState = adminSidebarReducer(initialState, setSelectedComponent(newComponent));
      
      expect(newState.selectedComponent).toBe(newComponent);
    });

    it('should override previous selection when setting a new component', () => {
      // First set to one component
      const firstComponent = "AdminUsers";
      let state = adminSidebarReducer(initialState, setSelectedComponent(firstComponent));
      
      // Then change to another component
      const secondComponent = "AdminSettings";
      state = adminSidebarReducer(state, setSelectedComponent(secondComponent));
      
      expect(state.selectedComponent).toBe(secondComponent);
    });

    it('should handle setting the same component value', () => {
      const component = "AdminIntro";
      const newState = adminSidebarReducer(initialState, setSelectedComponent(component));
      
      // Should still work even if it's the same value
      expect(newState.selectedComponent).toBe(component);
    });

    it('should handle setting component to empty string', () => {
      const component = "";
      const newState = adminSidebarReducer(initialState, setSelectedComponent(component));
      
      expect(newState.selectedComponent).toBe(component);
    });

    it('should ignore unknown actions', () => {
      const state = adminSidebarReducer(initialState, { type: 'unknown/action' });
      
      expect(state).toEqual(initialState);
    });
  });

  // Test with the real Redux store
  describe('with Redux store', () => {
    it('should have the correct initial state in the store', () => {
      const storeState = store.getState();
      
      expect(storeState.adminSidebar).toEqual(initialState);
    });

    it('should update the store state when dispatching setSelectedComponent', () => {
      const testComponent = "AdminDashboard";
      
      // Dispatch the action
      store.dispatch(setSelectedComponent(testComponent));
      
      // Get the updated state
      const storeState = store.getState();
      
      // Check if state was updated correctly
      expect(storeState.adminSidebar.selectedComponent).toBe(testComponent);
    });

    it('should handle multiple dispatches correctly', () => {
      // First dispatch
      store.dispatch(setSelectedComponent("AdminCourses"));
      
      // Second dispatch
      store.dispatch(setSelectedComponent("AdminUsers"));
      
      // Third dispatch
      store.dispatch(setSelectedComponent("AdminSettings"));
      
      // Get the updated state
      const storeState = store.getState();
      
      // Should have the last value
      expect(storeState.adminSidebar.selectedComponent).toBe("AdminSettings");
    });
  });

  // Edge cases
  describe('edge cases', () => {
    it('should handle null value', () => {
      const newState = adminSidebarReducer(initialState, setSelectedComponent(null));
      
      expect(newState.selectedComponent).toBe(null);
    });

    it('should handle undefined value', () => {
      const newState = adminSidebarReducer(initialState, setSelectedComponent(undefined));
      
      expect(newState.selectedComponent).toBe(undefined);
    });

    it('should handle non-string values', () => {
      const numValue = 123;
      const objectValue = { id: 1, name: "Test" };
      const arrayValue = ["Admin", "User"];
      
      // Test number
      let newState = adminSidebarReducer(initialState, setSelectedComponent(numValue));
      expect(newState.selectedComponent).toBe(numValue);
      
      // Test object
      newState = adminSidebarReducer(initialState, setSelectedComponent(objectValue));
      expect(newState.selectedComponent).toEqual(objectValue);
      
      // Test array
      newState = adminSidebarReducer(initialState, setSelectedComponent(arrayValue));
      expect(newState.selectedComponent).toEqual(arrayValue);
    });
  });
});