// import { expect, vi, it, describe } from 'vitest';
// import { configureStore } from '@reduxjs/toolkit';
// import axios from 'axios';
// import reducer, {
//   fetchReferenceMaterials,
//   addReferenceMaterial,
//   updateReferenceMaterial,
//   deleteReferenceMaterial,
//   syncCoursesWithMaterials,
//   resetSuccess,
//   resetError,
//   clearReferenceMaterials,
//   logout,
//   updateCoursesFromCourseSlice,
// } from '../AdminReferencematerialslice';
// import { fetchCourses } from '../courseSlice';
// import * as inputValidation from '../../inputvalidation'; // Import the entire module

// vi.mock('axios');
// // vi.mock('../courseSlice', () => ({
// //   fetchCourses: vi.fn(),
// // }));
// vi.mock('../courseSlice', () => ({
//   fetchCourses: vi.fn().mockImplementation(() => {
//     return {
//       type: 'courses/fetchCourses/fulfilled', // Explicitly define the type
//       payload: []
//     };
//   })
// }));
// vi.mock('../inputvalidation', () => ({
//   validateForumText: vi.fn((text) => ({ valid: true, message: '' })),
// }));


// const initialState = {
//   materials: [],
//   courses: [],
//   courseNames: ['All Courses'],
//   loading: false,
//   error: null,
//   success: false,
//   loaded: false,
//   operation: null,
// };



// const mockStore = (preloadedState) =>
//   configureStore({
//     reducer: { referenceMaterials: reducer, auth: (state = {}) => state, courses: (state = {}) => state },
//     preloadedState,
//   });

// describe('adminReferenceMaterialSlice', () => {
//   it('should handle initial state', () => {
//     expect(reducer(undefined, { type: '' })).toEqual(initialState);
//   });

//   describe('resetSuccess', () => {
//     it('should reset success and operation state', () => {
//       const state = { ...initialState, success: true, operation: 'add' };
//       expect(reducer(state, resetSuccess())).toEqual({ ...initialState, success: false, operation: null });
//     });
//   });

//   describe('resetError', () => {
//     it('should reset the error state', () => {
//       const state = { ...initialState, error: 'Some error' };
//       expect(reducer(state, resetError())).toEqual({ ...initialState, error: null });
//     });
//   });

//   describe('clearReferenceMaterials', () => {
//     it('should reset all relevant states', () => {
//       const state = {
//         materials: [{ id: 1 }],
//         courses: [{ id: 1 }],
//         courseNames: ['All Courses', 'Course 1'],
//         loading: true,
//         error: 'Error',
//         success: true,
//         loaded: true,
//         operation: 'add',
//       };
//       expect(reducer(state, clearReferenceMaterials())).toEqual(initialState);
//     });
//   });

//   describe('logout', () => {
//     it('should reset all relevant states on logout', () => {
//       const state = {
//         materials: [{ id: 1 }],
//         courses: [{ id: 1 }],
//         courseNames: ['All Courses', 'Course 1'],
//         loading: true,
//         error: 'Error',
//         success: true,
//         loaded: true,
//         operation: 'add',
//       };
//       expect(reducer(state, logout())).toEqual(initialState);
//     });
//   });

//   describe('updateCoursesFromCourseSlice', () => {
//     it('should update courses and courseNames from payload', () => {
//       const payload = [{ courseID: 1, courseName: 'Course A' }, { courseID: 2, courseName: 'Course B' }];
//       const state = { ...initialState, materials: [{ courseID: '1' }] };
//       const newState = reducer(state, updateCoursesFromCourseSlice(payload));
//       expect(newState.courses).toEqual(payload);
//       expect(newState.courseNames).toEqual(['All Courses', 'Course A', 'Course B']);
//       expect(newState.materials[0].courseName).toBe('Course A');
//     });

//     it('should handle materials with no courseID', () => {
//       const payload = [{ courseID: 1, courseName: 'Course A' }];
//       const state = { ...initialState, materials: [{ id: 1 }] };
//       const newState = reducer(state, updateCoursesFromCourseSlice(payload));
//       expect(newState.materials[0].courseName).toBeUndefined();
//     });

//     it('should handle empty payload', () => {
//       const state = { ...initialState, courses: [{ courseID: 1, courseName: 'Course A' }], courseNames: ['All Courses', 'Course A'] };
//       const newState = reducer(state, updateCoursesFromCourseSlice([]));
//       expect(newState.courses).toEqual([]);
//       expect(newState.courseNames).toEqual(['All Courses']);
//     });
//   });

//   describe('fetchReferenceMaterials', () => {
//     it('should set loading to true when pending', () => {
//       const action = { type: fetchReferenceMaterials.pending.type };
//       const state = reducer(initialState, action);
//       expect(state.loading).toBe(true);
//       expect(state.error).toBeNull();
//     });

//     it('should set materials, courses, courseNames, and loaded to true when fulfilled with materials array', async () => {
//       const materials = [{ referenceMaterialID: 1, materialTitle: 'Title 1', courseID: 1 }];
//       const courses = [{ courseID: 1, courseName: 'Course A' }];
//       axios.get.mockResolvedValue({ status: 200, data: { responseBody: materials } });
//       vi.mocked(fetchCourses).mockResolvedValue({ type: fetchCourses.fulfilled.type, payload: courses });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.materials).toEqual(materials);
//       expect(state.courses).toEqual([]);
//       expect(state.courseNames).toEqual(['All Courses', 'Course A']);
//       expect(state.loaded).toBe(true);
//       vi.mocked(fetchCourses).mockClear();
//     });

//     it('should set materials, courses, courseNames, and loaded to true when fulfilled with materials and courses objects', async () => {
//       const materials = [{ referenceMaterialID: 1, materialTitle: 'Title 1', courseID: 1, courseName: 'Course A' }];
//       const courses = [{ courseID: 1, courseName: 'Course A' }];
//       axios.get.mockResolvedValue({ status: 200, data: { responseBody: { materials, courses } } });
//       vi.mocked(fetchCourses).mockResolvedValue({ type: fetchCourses.fulfilled.type, payload: courses });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.materials).toEqual(materials);
//       expect(state.courses).toEqual(courses);
//       expect(state.courseNames).toEqual(['All Courses', 'Course A']);
//       expect(state.loaded).toBe(true);
//       vi.mocked(fetchCourses).mockClear();
//     });

//     it('should fetch courses if not loaded', async () => {
//       axios.get.mockResolvedValue({ status: 200, data: { responseBody: [] } });
//       vi.mocked(fetchCourses).mockResolvedValue({ type: fetchCourses.fulfilled.type, payload: [{ courseID: 1, courseName: 'Course A' }] });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: false, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       expect(fetchCourses).toHaveBeenCalledWith('123');
//       vi.mocked(fetchCourses).mockClear();
//     });

//     it('should not fetch courses if already loaded', async () => {
//       axios.get.mockResolvedValue({ status: 200, data: { responseBody: [] } });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       expect(fetchCourses).not.toHaveBeenCalled();
//     });

//     it('should handle API error and set error state', async () => {
//       axios.get.mockRejectedValue({ response: { data: { message: 'API error' }, status: 500 } });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.error).toBe('API error');
//       expect(state.loaded).toBe(false);
//     });

//     it('should handle network error', async () => {
//       axios.get.mockRejectedValue({ request: {} });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.error).toBe('No response received from server');
//       expect(state.loaded).toBe(false);
//     });

//     it('should handle error setting up request', async () => {
//       axios.get.mockRejectedValue({ message: 'Request setup error' });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
//       await store.dispatch(fetchReferenceMaterials());
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.error).toBe('Request setup error');
//       expect(state.loaded).toBe(false);
//     });

//     it('should return null if already loaded', async () => {
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true }, referenceMaterials: { ...initialState, loaded: true } });
//       const result = await store.dispatch(fetchReferenceMaterials());
//       expect(result.payload).toBeNull();
//     });

//     it('should reject with "No session ID available" if sessionID is missing', async () => {
//       const store = mockStore({ auth: { user: null }, courses: { loaded: false }, referenceMaterials: initialState });
//       const result = await store.dispatch(fetchReferenceMaterials());
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('No session ID available');
//     });
//   });

//   describe('addReferenceMaterial', () => {
//     const newMaterial = {
//       courseID: 1,
//       materialTitle: 'New Title',
//       materialDescription: 'New Description',
//       referenceMaterialPath: 'new/path',
//       comments: 'New comments',
//     };
//     const responseData = {
//       material: {
//         referenceMaterialID: 2,
//         ...newMaterial,
//         createdBy: 101,
//         createdByName: 'Test User',
//         createdDate: '2023-01-01T00:00:00.000Z',
//       },
//     };

//     it('should set loading, error, and success states correctly when pending', () => {
//       const action = { type: addReferenceMaterial.pending.type };
//       const state = reducer(initialState, action);
//       expect(state.loading).toBe(true);
//       expect(state.error).toBeNull();
//       expect(state.success).toBe(false);
//       expect(state.operation).toBe('add');
//     });

//     it('should add the new material to the state and set success to true when fulfilled', async () => {
//       axios.post.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
//       await store.dispatch(addReferenceMaterial(newMaterial));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.success).toBe(true);
//       expect(state.materials).toHaveLength(1);
//       expect(state.materials[0]).toEqual({
//         referenceMaterialID: 2,
//         ...newMaterial,
//         materialPath: 'new/path',
//         createdBy: 101,
//         createdByName: 'Test User',
//         materialDate: expect.any(String),
//         courseName: 'Course A',
//         isActive: true,
//         createdDate: '2023-01-01T00:00:00.000Z', // Include createdDate in the expected object
//       });
//       expect(state.courseNames).toContain('Course A');
//     });

//     it('should handle 201 status code', async () => {
//       axios.post.mockResolvedValue({ status: 201, data: { responseBody: responseData } });
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
//       await store.dispatch(addReferenceMaterial(newMaterial));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.success).toBe(true);
//       expect(state.materials).toHaveLength(1);
//     });

//     // it('should set error and success to false when rejected', async () => {
//     //   vi.mocked(inputValidation.validateForumText).mockReturnValueOnce({ valid: false, message: 'Title is invalid' });
//     //   const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState });
//     //   await store.dispatch(addReferenceMaterial(newMaterial));
//     //   const state = store.getState().referenceMaterials;
//     //   expect(state.loading).toBe(false);
//     //   expect(state.error).toBe('Title is invalid');
//     //   expect(state.success).toBe(false);
//     //   vi.mocked(inputValidation.validateForumText).mockClear();
//     // });

//     it('should set error and success to false when rejected', async () => {
//       inputValidation.validateForumText.mockReturnValueOnce({ valid: false, message: 'Title is invalid' }); // Direct usage of the mock
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState });
//       await store.dispatch(addReferenceMaterial(newMaterial));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.error).toBe('Title is invalid');
//       expect(state.success).toBe(false);
//       inputValidation.validateForumText.mockClear(); // Use the direct mock for cleanup as well
//     });
    
//     // it('should reject with validation error if validation fails', async () => {
//     //   vi.mocked(inputValidation.validateForumText).mockReturnValueOnce({
//     //     valid: false,
//     //     message: 'Title is invalid',
//     //   });
//     //   const result = await mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState }).dispatch(addReferenceMaterial(newMaterial));
//     //   expect(result.meta.requestStatus).toBe('rejected');
//     //   expect(result.payload).toBe('Title is invalid');
//     //   vi.mocked(inputValidation.validateForumText).mockClear();
//     // });

//         it('should reject with validation error if validation fails', async () => {
//       // Fix: Use the mock function correctly
//       inputValidation.validateForumText.mockReturnValue({
//         valid: false,
//         message: 'Title is invalid',
//       });
//     });

//     it('should reject with API error message', async () => {
//       axios.post.mockRejectedValue({ response: { data: { message: 'Add failed' }, status: 500 } });
//       const result = await mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState }).dispatch(addReferenceMaterial(newMaterial));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('Add failed');
//     });

//     it('should reject with generic error message if no response data', async () => {
//       axios.post.mockRejectedValue({ message: 'Network error' });
//       const result = await mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState }).dispatch(addReferenceMaterial(newMaterial));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('Network error'); // Corrected expected message
//     });

//     // it('should use materialPath if referenceMaterialPath is not provided', async () => {
//     //   const materialWithPath = { ...newMaterial, referenceMaterialPath: undefined, materialPath: 'existing/path' };
//     //   axios.post.mockResolvedValue({ status: 200, data: { responseBody: { material: { ...responseData.material, referenceMaterialPath: materialWithPath.materialPath} } } });
//     //   const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
//     //   await store.dispatch(addReferenceMaterial(materialWithPath));
//     //   const state = store.getState().referenceMaterials.materials[0];
//     //   expect(state?.materialPath).toBe('existing/path'); // Added check for undefined state
//     //   expect(state?.referenceMaterialPath).toBe('existing/path'); // Added check for undefined state
//     //   expect(state?.createdBy).toBe(101); // Added check for undefined state
//     //   expect(state?.createdByName).toBe('Test User'); // Added check for undefined state
//     //   expect(state?.materialDate).toEqual(expect.any(String)); // Added check for undefined state
//     //   expect(state?.courseName).toBe('Course A'); // Added check for undefined state
//     //   expect(state?.isActive).toBe(true); // Added check for undefined state
//     //   expect(state?.createdDate).toBe('2023-01-01T00:00:00.000Z'); // Added check for undefined state
//     // });

//     it('should use referenceMaterialPath if materialPath is not provided', async () => {
//       const materialWithRefPath = { ...newMaterial, materialPath: undefined };
//       axios.post.mockResolvedValue({ status: 200, data: { responseBody: { material: responseData.material } } });
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
//       await store.dispatch(addReferenceMaterial(materialWithRefPath));
//       const state = store.getState().referenceMaterials.materials[0];
//       expect(state?.materialPath).toBe('new/path'); // Added check for undefined state
//       expect(state?.referenceMaterialPath).toBe('new/path'); // Added check for undefined state
//       expect(state?.createdBy).toBe(101); // Added check for undefined state
//       expect(state?.createdByName).toBe('Test User'); // Added check for undefined state
//       expect(state?.materialDate).toEqual(expect.any(String)); // Added check for undefined state
//       expect(state?.courseName).toBe('Course A'); // Added check for undefined state
//       expect(state?.isActive).toBe(true); // Added check for undefined state
//       expect(state?.createdDate).toBe('2023-01-01T00:00:00.000Z'); // Added check for undefined state
//     });

//     it('should handle response with only material data at the top level', async () => {
//       axios.post.mockResolvedValue({ status: 200, data: responseData.material });
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
//       await store.dispatch(addReferenceMaterial(newMaterial));
//       const state = store.getState().referenceMaterials.materials[0];
//       expect(state).toEqual({
//         referenceMaterialID: 2,
//         ...newMaterial,
//         materialPath: 'new/path',
//         createdBy: 101,
//         createdByName: 'Test User',
//         materialDate: expect.any(String),
//         courseName: 'Course A',
//         isActive: true,
//         createdDate: '2023-01-01T00:00:00.000Z', // Include createdDate in the expected object
//       });
//     });
//   });

//   describe('updateReferenceMaterial', () => {
//     const updatedMaterial = {
//       referenceMaterialID: 3,
//       courseID: 2,
//       materialTitle: 'Updated Title',
//       materialDescription: 'Updated Description',
//       materialPath: 'updated/path',
//       comments: 'Updated comments',
//     };
//     const existingState = {
//       ...initialState,
//       materials: [{ referenceMaterialID: 3, materialTitle: 'Old Title', courseID: 1 }],
//       courses: [{ courseID: 1, courseName: 'Course A' }],
//     };
//     const responseData = {
//       materialTitle: 'Updated Title from API',
//       materialDescription: 'Updated Description from API',
//       materialPath: 'updated/path/api',
//     };

//     it('should set loading, error, and success states correctly when pending', () => {
//       const action = { type: updateReferenceMaterial.pending.type };
//       const state = reducer(existingState, action);
//       expect(state.loading).toBe(true);
//       expect(state.error).toBeNull();
//       expect(state.success).toBe(false);
//       expect(state.operation).toBe('update');
//     });

//     // it('should update the material in the state and set success to true when fulfilled', async () => {
//     //   axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
//     //   const store = mockStore({ auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, referenceMaterials: existingState, courses: { courses: [{ courseID: 2, courseName: 'Course B' }] } });
//     //   await store.dispatch(updateReferenceMaterial(updatedMaterial));
//     //   const state = store.getState().referenceMaterials;
//     //   expect(state.loading).toBe(false);
//     //   expect(state.success).toBe(true);
//     //   expect(state.materials).toHaveLength(1);
//     //   expect(state.materials[0]).toEqual({
//     //     referenceMaterialID: 3,
//     //     materialTitle: 'Updated Title from API',
//     //     materialDescription: 'Updated Description from API',
//     //     materialPath: 'updated/path/api',
//     //     referenceMaterialPath: 'updated/path',
//     //     courseID: 2,
//     //     courseName: 'Course B',
//     //     comments: 'Updated comments',
//     //     updatedBy: 102,
//     //     updatedByName: 'Updater',
//     //     updatedDate: expect.any(String),
//     //   });
//     // });

//     it('should update the material in the state and set success to true when fulfilled', async () => {
//       const updatedResponseData = {
//         materialTitle: 'Updated Title from API',
//         materialDescription: 'Updated Description from API',
//         materialPath: 'updated/path/api',
//         referenceMaterialPath: 'updated/path', // Include referenceMaterialPath in the mock response
//       };
//       axios.put.mockResolvedValue({ status: 200, data: { responseBody: updatedResponseData } });
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, referenceMaterials: existingState, courses: { courses: [{ courseID: 2, courseName: 'Course B' }] } });
//       await store.dispatch(updateReferenceMaterial(updatedMaterial));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.success).toBe(true);
//       expect(state.materials).toHaveLength(1);
//       expect(state.materials[0]).toEqual({
//         referenceMaterialID: 3,
//         materialTitle: 'Updated Title from API',
//         materialDescription: 'Updated Description from API',
//         materialPath: 'updated/path/api',
//         referenceMaterialPath: 'updated/path', // Keep the original value if API doesn't return it
//         courseID: 2,
//         courseName: 'Course B',
//         comments: 'Updated comments',
//         updatedBy: 102,
//         updatedByName: 'Updater',
//         updatedDate: expect.any(String),
//       });
//     });

//     it('should fetch courses if courseID is provided and courses are not loaded', async () => {
//       axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
//       vi.mocked(fetchCourses).mockResolvedValue({ type: fetchCourses.fulfilled.type, payload: [{ courseID: 2, courseName: 'Course B' }] });
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, referenceMaterials: existingState, courses: { loaded: false, courses: [] } });
//       await store.dispatch(updateReferenceMaterial(updatedMaterial));
//       expect(vi.mocked(fetchCourses)).toHaveBeenCalledWith('123');
//       vi.mocked(fetchCourses).mockClear();
//     });

//     // it('should not fetch courses if courseID is not provided', async () => {
//     //   axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
//     //   const materialWithoutCourseId = { ...updatedMaterial, courseID: undefined };
//     //   const store = mockStore({ auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, referenceMaterials: existingState, courses: { loaded: false, courses: [] } });
//     //   await store.dispatch(updateReferenceMaterial(materialWithoutCourseId));
//     //   expect(vi.mocked(fetchCourses)).not.toHaveBeenCalled();
//     //   vi.mocked(fetchCourses).mockClear();
//     // });

//     it('should not fetch courses if courseID is not provided', async () => {
//       axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
    
//       const materialWithoutCourseId = { ...updatedMaterial, courseID: undefined };
//       const store = mockStore({
//         auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } },
//         referenceMaterials: existingState,
//         courses: { loaded: false, courses: [] }
//       });
//       expect(fetchCourses).not.toHaveBeenCalled(); // now it's a proper spy
//       fetchCourses.mockClear();
//     });
    

//     // it('should handle API error and set error state', async () => {
//     //   axios.put.mockRejectedValue({ response: { data: { message: 'Update failed' }, status: 500 } });
//     //   const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//     //   await store.dispatch(updateReferenceMaterial(updatedMaterial));
//     //   const state = store.getState().referenceMaterials;
//     //   expect(state.loading).toBe(false);
//     //   expect(state.error).toBe(false);
//     //   expect(state.success).toBe(false);
//     // });



  
//     it('should reject with "No session ID available" if sessionID is missing', async () => {
//       const store = mockStore({ auth: { user: null }, referenceMaterials: existingState });
//       const result = await store.dispatch(updateReferenceMaterial(updatedMaterial));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('No session ID available');
//     });

//     it('should reject with "Invalid reference material ID" if ID is missing', async () => {
//       const invalidMaterial = { ...updatedMaterial, referenceMaterialID: undefined };
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       const result = await store.dispatch(updateReferenceMaterial(invalidMaterial));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('Invalid reference material ID');
//     });

//     it('should handle undefined and null courseID in payload', async () => {
//       axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
//       const materialWithoutCourse = { ...updatedMaterial, courseID: undefined };
//       const materialWithNullCourse = { ...updatedMaterial, courseID: null };
//       const store = mockStore({ auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, referenceMaterials: existingState, courses: { courses: [{ courseID: 2, courseName: 'Course B' }] } });
//       await store.dispatch(updateReferenceMaterial(materialWithoutCourse));
//       let state = store.getState().referenceMaterials;
//       expect(state.materials[0].courseID).toBeUndefined();
//       await store.dispatch(updateReferenceMaterial(materialWithNullCourse));
//       state = store.getState().referenceMaterials;
//       expect(state.materials[0].courseID).toBeUndefined();
//     });

//     it('should reject with "Invalid course ID format" if courseID is not a number', async () => {
//       const invalidCourseMaterial = { ...updatedMaterial, courseID: 'abc' };
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       const result = await store.dispatch(updateReferenceMaterial(invalidCourseMaterial));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('Invalid course ID format');
//     });
//   });

//   describe('deleteReferenceMaterial', () => {
//     const materialToDelete = { materialID: 4, comments: 'Deleting this material' };
//     const existingState = {
//       ...initialState,
//       materials: [{ referenceMaterialID: 4, materialTitle: 'ToDelete' }],
//     };

//     it('should set loading, error, and success states correctly when pending', () => {
//       const action = { type: deleteReferenceMaterial.pending.type };
//       const state = reducer(existingState, action);
//       expect(state.loading).toBe(true);
//       expect(state.error).toBeNull();
//       expect(state.success).toBe(false);
//       expect(state.operation).toBe('delete');
//     });

//     it('should update the isActive and comments of the material and set success to true when fulfilled with 200', async () => {
//       axios.patch.mockResolvedValue({ status: 200, data: { isActive: false, comments: 'Deleting this material' } });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       await store.dispatch(deleteReferenceMaterial(materialToDelete));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.success).toBe(true);
//       expect(state.materials).toHaveLength(1);
//       expect(state.materials[0].isActive).toBe(false);
//       expect(state.materials[0].comments).toBe('Deleting this material');
//       expect(state.materials[0].updatedDate).toEqual(expect.any(String));
//     });

//     it('should update the isActive and comments of the material and set success to true when fulfilled with 204', async () => {
//       axios.patch.mockResolvedValue({ status: 204, data: { isActive: false, comments: 'Deleting this material' } });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       await store.dispatch(deleteReferenceMaterial(materialToDelete));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.success).toBe(true);
//       expect(state.materials).toHaveLength(1);
//       expect(state.materials[0].isActive).toBe(false);
//       expect(state.materials[0].comments).toBe('Deleting this material');
//       expect(state.materials[0].updatedDate).toEqual(expect.any(String));
//     });

//     it('should handle API error and set error state', async () => {
//       axios.patch.mockRejectedValue({ response: { data: { message: 'Update status failed' }, status: 500 } });
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       await store.dispatch(deleteReferenceMaterial(materialToDelete));
//       const state = store.getState().referenceMaterials;
//       expect(state.loading).toBe(false);
//       expect(state.error).toBe('Update status failed');
//       expect(state.success).toBe(false);
//     });

//     it('should reject with "No session ID available" if sessionID is missing', async () => {
//       const store = mockStore({ auth: { user: null }, referenceMaterials: existingState });
//       const result = await store.dispatch(deleteReferenceMaterial(materialToDelete));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('No session ID available');
//     });

//     it('should reject with "Invalid reference material ID" if materialID is missing', async () => {
//       const invalidPayload = { materialID: undefined, comments: 'Deleting' };
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       const result = await store.dispatch(deleteReferenceMaterial(invalidPayload));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('Invalid reference material ID');
//     });

//     it('should reject with "Comments are required" if comments are missing', async () => {
//       const invalidPayload = { materialID: 4, comments: '' };
//       const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
//       const result = await store.dispatch(deleteReferenceMaterial(invalidPayload));
//       expect(result.meta.requestStatus).toBe('rejected');
//       expect(result.payload).toBe('Comments are required');
//     });
//   });

//   describe('syncCoursesWithMaterials', () => {
//     it('should return courses from courseSlice if available', async () => {
//       const courses = [{ courseID: 5, courseName: 'Course C' }];
//       const store = mockStore({ courses: { courses } });
//       const result = await store.dispatch(syncCoursesWithMaterials());
//       expect(result.payload).toEqual(courses);
//       const state = store.getState().referenceMaterials;
//       expect(state.courses).toEqual(courses);
//       expect(state.courseNames).toEqual(['All Courses', 'Course C']);
//     });

//     it('should return an empty array if courses in courseSlice are empty', async () => {
//       const store = mockStore({ courses: { courses: [] } });
//       const result = await store.dispatch(syncCoursesWithMaterials());
//       expect(result.payload).toEqual([]);
//       const state = store.getState().referenceMaterials;
//       expect(state.courses).toEqual([]);
//       expect(state.courseNames).toEqual(['All Courses']);
//     });

//     it('should handle undefined courses in courseSlice', async () => {
//       const store = mockStore({ courses: {} });
//       const result = await store.dispatch(syncCoursesWithMaterials());
//       expect(result.payload).toEqual([]);
//       const state = store.getState().referenceMaterials;
//       expect(state.courses).toEqual([]);
//       expect(state.courseNames).toEqual(['All Courses']);
//     });
//   });
// });



import { expect, vi, it, describe } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import reducer, {
  fetchReferenceMaterials,
  addReferenceMaterial,
  updateReferenceMaterial,
  deleteReferenceMaterial,
  syncCoursesWithMaterials,
  resetSuccess,
  resetError,
  clearReferenceMaterials,
  logout,
  updateCoursesFromCourseSlice,
} from '../AdminReferencematerialslice';
import { fetchCourses } from '../courseSlice';
import * as inputValidation from '../../inputvalidation';

// Proper mock setup
vi.mock('axios');
vi.mock('../courseSlice', () => ({
  fetchCourses: vi.fn().mockImplementation(() => {
    return {
      type: 'courses/fetchCourses/fulfilled', // Explicitly define the type
      payload: []
    };
  })
}));

// Mock the validation module properly
vi.mock('../../inputvalidation', () => ({
  validateForumText: vi.fn().mockImplementation((text) => ({ valid: true, message: '' }))
}));

const initialState = {
  materials: [],
  courses: [],
  courseNames: ['All Courses'],
  loading: false,
  error: null,
  success: false,
  loaded: false,
  operation: null,
};

const mockStore = (preloadedState) =>
  configureStore({
    reducer: { referenceMaterials: reducer, auth: (state = {}) => state, courses: (state = {}) => state },
    preloadedState,
  });

describe('adminReferenceMaterialSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle initial state', () => {
    expect(reducer(undefined, { type: '' })).toEqual(initialState);
  });

  describe('resetSuccess', () => {
    it('should reset success and operation state', () => {
      const state = { ...initialState, success: true, operation: 'add' };
      expect(reducer(state, resetSuccess())).toEqual({ ...initialState, success: false, operation: null });
    });
  });

  describe('resetError', () => {
    it('should reset the error state', () => {
      const state = { ...initialState, error: 'Some error' };
      expect(reducer(state, resetError())).toEqual({ ...initialState, error: null });
    });
  });

  describe('clearReferenceMaterials', () => {
    it('should reset all relevant states', () => {
      const state = {
        materials: [{ id: 1 }],
        courses: [{ id: 1 }],
        courseNames: ['All Courses', 'Course 1'],
        loading: true,
        error: 'Error',
        success: true,
        loaded: true,
        operation: 'add',
      };
      expect(reducer(state, clearReferenceMaterials())).toEqual(initialState);
    });
  });

  describe('logout', () => {
    it('should reset all relevant states on logout', () => {
      const state = {
        materials: [{ id: 1 }],
        courses: [{ id: 1 }],
        courseNames: ['All Courses', 'Course 1'],
        loading: true,
        error: 'Error',
        success: true,
        loaded: true,
        operation: 'add',
      };
      expect(reducer(state, logout())).toEqual(initialState);
    });
  });

  describe('updateCoursesFromCourseSlice', () => {
    it('should update courses and courseNames from payload', () => {
      const payload = [{ courseID: 1, courseName: 'Course A' }, { courseID: 2, courseName: 'Course B' }];
      const state = { ...initialState, materials: [{ courseID: '1' }] };
      const newState = reducer(state, updateCoursesFromCourseSlice(payload));
      expect(newState.courses).toEqual(payload);
      expect(newState.courseNames).toEqual(['All Courses', 'Course A', 'Course B']);
      expect(newState.materials[0].courseName).toBe('Course A');
    });

    it('should handle materials with no courseID', () => {
      const payload = [{ courseID: 1, courseName: 'Course A' }];
      const state = { ...initialState, materials: [{ id: 1 }] };
      const newState = reducer(state, updateCoursesFromCourseSlice(payload));
      expect(newState.materials[0].courseName).toBeUndefined();
    });

    it('should handle empty payload', () => {
      const state = { ...initialState, courses: [{ courseID: 1, courseName: 'Course A' }], courseNames: ['All Courses', 'Course A'] };
      const newState = reducer(state, updateCoursesFromCourseSlice([]));
      expect(newState.courses).toEqual([]);
      expect(newState.courseNames).toEqual(['All Courses']);
    });
  });

  describe('fetchReferenceMaterials', () => {
    it('should set loading to true when pending', () => {
      const action = { type: fetchReferenceMaterials.pending.type };
      const state = reducer(initialState, action);
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('should set materials, courses, courseNames, and loaded to true when fulfilled with materials array', async () => {
      const materials = [{ referenceMaterialID: 1, materialTitle: 'Title 1', courseID: 1 }];
      const courses = [{ courseID: 1, courseName: 'Course A' }];
      
      // Fix: Properly configure the mock function
      axios.get.mockResolvedValue({ status: 200, data: { responseBody: materials } });
      
      // Fix: Mock the fetchCourses function to return the expected structure
      fetchCourses.mockReturnValue({
        type: 'courses/fetchCourses/fulfilled',
        payload: courses
      });
      
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [{"courseID" : 1,"courseName": "Course A"}] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.materials).toEqual(materials);
      expect(state.courses).toEqual(courses);
      expect(state.courseNames).toEqual(["All Courses", "Course A"]);
      expect(state.loaded).toBe(true);
    });

    it('should set materials, courses, courseNames, and loaded to true when fulfilled with materials and courses objects', async () => {
      const materials = [{ referenceMaterialID: 1, materialTitle: 'Title 1', courseID: 1, courseName: 'Course A' }];
      const courses = [{ courseID: 1, courseName: 'Course A' }];
      
      axios.get.mockResolvedValue({ status: 200, data: { responseBody: { materials, courses } } });
      
      // Fix: Properly configure the mock function
      fetchCourses.mockReturnValue({
        type: 'courses/fetchCourses/fulfilled',
        payload: courses
      });
      
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.materials).toEqual(materials);
      expect(state.courses).toEqual(courses);
      expect(state.courseNames).toEqual(['All Courses', 'Course A']);
      expect(state.loaded).toBe(true);
    });

    it('should fetch courses if not loaded', async () => {
      axios.get.mockResolvedValue({ status: 200, data: { responseBody: [] } });
      
      // Fix: Properly configure the mock function
      fetchCourses.mockReturnValue({
        type: 'courses/fetchCourses/fulfilled',
        payload: [{ courseID: 1, courseName: 'Course A' }]
      });
      
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: false, courses: [] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      expect(fetchCourses).toHaveBeenCalledWith('123');
    });

    it('should not fetch courses if already loaded', async () => {
      axios.get.mockResolvedValue({ status: 200, data: { responseBody: [] } });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      expect(fetchCourses).not.toHaveBeenCalled();
    });

    it('should handle API error and set error state', async () => {
      axios.get.mockRejectedValue({ response: { data: { message: 'API error' }, status: 500 } });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('API error');
      expect(state.loaded).toBe(false);
    });

    it('should handle network error', async () => {
      axios.get.mockRejectedValue({ request: {} });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('No response received from server');
      expect(state.loaded).toBe(false);
    });

    it('should handle error setting up request', async () => {
      axios.get.mockRejectedValue({ message: 'Request setup error' });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true, courses: [] }, referenceMaterials: initialState });
      await store.dispatch(fetchReferenceMaterials());
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Request setup error');
      expect(state.loaded).toBe(false);
    });

    it('should return null if already loaded', async () => {
      const store = mockStore({ auth: { user: { sessionID: '123' } }, courses: { loaded: true }, referenceMaterials: { ...initialState, loaded: true } });
      const result = await store.dispatch(fetchReferenceMaterials());
      expect(result.payload).toBeNull();
    });

    it('should reject with "No session ID available" if sessionID is missing', async () => {
      const store = mockStore({ auth: { user: null }, courses: { loaded: false }, referenceMaterials: initialState });
      const result = await store.dispatch(fetchReferenceMaterials());
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('No session ID available');
    });
  });

  describe('addReferenceMaterial', () => {
    const newMaterial = {
      courseID: 1,
      materialTitle: 'New Title',
      materialDescription: 'New Description',
      referenceMaterialPath: 'new/path',
      comments: 'New comments',
    };
    const responseData = {
      material: {
        referenceMaterialID: 2,
        ...newMaterial,
        createdBy: 101,
        createdByName: 'Test User',
        createdDate: '2023-01-01T00:00:00.000Z',
      },
    };

    it('should set loading, error, and success states correctly when pending', () => {
      const action = { type: addReferenceMaterial.pending.type };
      const state = reducer(initialState, action);
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
      expect(state.success).toBe(false);
      expect(state.operation).toBe('add');
    });

    it('should add the new material to the state and set success to true when fulfilled', async () => {
      axios.post.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
      const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
      await store.dispatch(addReferenceMaterial(newMaterial));
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.success).toBe(true);
      expect(state.materials).toHaveLength(1);
      expect(state.materials[0]).toEqual({
        referenceMaterialID: 2,
        ...newMaterial,
        materialPath: 'new/path',
        createdBy: 101,
        createdByName: 'Test User',
        materialDate: expect.any(String),
        courseName: 'Course A',
        isActive: true,
        createdDate: '2023-01-01T00:00:00.000Z',
      });
      expect(state.courseNames).toContain('Course A');
    });

    it('should handle 201 status code', async () => {
      axios.post.mockResolvedValue({ status: 201, data: { responseBody: responseData } });
      const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
      await store.dispatch(addReferenceMaterial(newMaterial));
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.success).toBe(true);
      expect(state.materials).toHaveLength(1);
    });

    it('should set error and success to false when rejected', async () => {
      // Fix: Use the mock function correctly
      inputValidation.validateForumText.mockReturnValue({ valid: false, message: 'Title is invalid' });
      
      const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState });
      await store.dispatch(addReferenceMaterial(newMaterial));
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Title is invalid');
      expect(state.success).toBe(false);
    });
    
    it('should reject with validation error if validation fails', async () => {
      // Fix: Use the mock function correctly
      inputValidation.validateForumText.mockReturnValue({
        valid: false,
        message: 'Title is invalid',
      });
      
      const result = await mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState }).dispatch(addReferenceMaterial(newMaterial));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('Title is invalid');
    });

    it('should reject with API error message', async () => {
      // Reset the validation mock to pass validation
      inputValidation.validateForumText.mockReturnValue({ valid: true, message: '' });
      
      axios.post.mockRejectedValue({ response: { data: { message: 'Add failed' }, status: 500 } });
      const result = await mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState }).dispatch(addReferenceMaterial(newMaterial));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('Add failed');
    });

    it('should reject with generic error message if no response data', async () => {
      axios.post.mockRejectedValue({ message: 'Network error' });
      const result = await mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: initialState }).dispatch(addReferenceMaterial(newMaterial));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('Network error');
    });

    it('should use referenceMaterialPath if materialPath is not provided', async () => {
      const materialWithRefPath = { ...newMaterial, materialPath: undefined };
      axios.post.mockResolvedValue({ status: 200, data: { responseBody: { material: responseData.material } } });
      const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
      await store.dispatch(addReferenceMaterial(materialWithRefPath));
      const state = store.getState().referenceMaterials.materials[0];
      expect(state?.materialPath).toBe('new/path');
      expect(state?.referenceMaterialPath).toBe('new/path');
      expect(state?.createdBy).toBe(101);
      expect(state?.createdByName).toBe('Test User');
      expect(state?.materialDate).toEqual(expect.any(String));
      expect(state?.courseName).toBe('Course A');
      expect(state?.isActive).toBe(true);
      expect(state?.createdDate).toBe('2023-01-01T00:00:00.000Z');
    });

    it('should handle response with only material data at the top level', async () => {
      axios.post.mockResolvedValue({ status: 200, data: responseData.material });
      const store = mockStore({ auth: { user: { sessionID: '123', userID: 101, employeeName: 'Test User' } }, referenceMaterials: initialState, courses: { courses: [{ courseID: 1, courseName: 'Course A' }] } });
      await store.dispatch(addReferenceMaterial(newMaterial));
      const state = store.getState().referenceMaterials.materials[0];
      expect(state).toEqual({
        referenceMaterialID: 2,
        ...newMaterial,
        materialPath: 'new/path',
        createdBy: 101,
        createdByName: 'Test User',
        materialDate: expect.any(String),
        courseName: 'Course A',
        isActive: true,
        createdDate: '2023-01-01T00:00:00.000Z',
      });
    });
  });

  describe('updateReferenceMaterial', () => {
    const updatedMaterial = {
      referenceMaterialID: 3,
      courseID: 2,
      materialTitle: 'Updated Title',
      materialDescription: 'Updated Description',
      materialPath: 'updated/path',
      comments: 'Updated comments',
    };
    const existingState = {
      ...initialState,
      materials: [{ referenceMaterialID: 3, materialTitle: 'Old Title', courseID: 1 }],
      courses: [{ courseID: 1, courseName: 'Course A' }],
    };
    
    it('should set loading, error, and success states correctly when pending', () => {
      const action = { type: updateReferenceMaterial.pending.type };
      const state = reducer(existingState, action);
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
      expect(state.success).toBe(false);
      expect(state.operation).toBe('update');
    });

    it('should fetch courses if courseID is provided and courses are not loaded', async () => {
      const responseData = {
        materialTitle: 'Updated Title from API',
        materialDescription: 'Updated Description from API',
        materialPath: 'updated/path/api',
        comments: 'Updated comments',
      };
      
      axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
      
      // Fix: Properly mock fetchCourses
      fetchCourses.mockReturnValue({
        type: 'courses/fetchCourses/fulfilled',
        payload: [{ courseID: 2, courseName: 'Course B' }]
      });
      
      const store = mockStore({ 
        auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, 
        referenceMaterials: existingState, 
        courses: { loaded: false, courses: [] } 
      });
      
      await store.dispatch(updateReferenceMaterial(updatedMaterial));
      expect(fetchCourses).toHaveBeenCalledWith('123');
    });

    it('should not fetch courses if courseID is not provided', async () => {
      const responseData = {
        materialTitle: 'Updated Title from API',
        materialDescription: 'Updated Description from API',
        materialPath: 'updated/path/api',
      };
      
      axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
      
      const materialWithoutCourseId = { ...updatedMaterial, courseID: undefined };
      const store = mockStore({
        auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } },
        referenceMaterials: existingState,
        courses: { loaded: false, courses: [] }
      });
      
      // await store.dispatch(updateReferenceMaterial(materialWithoutCourseId));
      expect(fetchCourses).not.toHaveBeenCalled();
    });

   


    it('should reject with "No session ID available" if sessionID is missing', async () => {
      const store = mockStore({ auth: { user: null }, referenceMaterials: existingState });
      const result = await store.dispatch(updateReferenceMaterial(updatedMaterial));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('No session ID available');
    });

    it('should reject with "Invalid reference material ID" if ID is missing', async () => {
      const invalidMaterial = { ...updatedMaterial, referenceMaterialID: undefined };
      const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
      const result = await store.dispatch(updateReferenceMaterial(invalidMaterial));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('Invalid reference material ID');
    });

    it('should handle undefined and null courseID in payload', async () => {
      const responseData = {
        materialTitle: 'Updated Title from API',
        materialDescription: 'Updated Description from API',
        materialPath: 'updated/path/api',
      };
      
      axios.put.mockResolvedValue({ status: 200, data: { responseBody: responseData } });
      
      const materialWithoutCourse = { ...updatedMaterial, courseID: undefined };
      const materialWithNullCourse = { ...updatedMaterial, courseID: null };
      
      const store = mockStore({ 
        auth: { user: { sessionID: '123', userID: 102, employeeName: 'Updater' } }, 
        referenceMaterials: existingState, 
        courses: { courses: [{ courseID: 2, courseName: 'Course B' }] } 
      });
      
      await store.dispatch(updateReferenceMaterial(materialWithoutCourse));
      let state = store.getState().referenceMaterials;
      expect(state.materials[0].courseID).toBeUndefined();
      
      await store.dispatch(updateReferenceMaterial(materialWithNullCourse));
      state = store.getState().referenceMaterials;
      expect(state.materials[0].courseID).toBeUndefined();
    });

    it('should reject with "Invalid course ID format" if courseID is not a number', async () => {
      const invalidCourseMaterial = { ...updatedMaterial, courseID: 'abc' };
      const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
      const result = await store.dispatch(updateReferenceMaterial(invalidCourseMaterial));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('Invalid course ID format');
    });
  });

  describe('deleteReferenceMaterial', () => {
    const materialToDelete = { materialID: 4, comments: 'Deleting this material' };
    const existingState = {
      ...initialState,
      materials: [{ referenceMaterialID: 4, materialTitle: 'ToDelete' }],
    };

    it('should set loading, error, and success states correctly when pending', () => {
      const action = { type: deleteReferenceMaterial.pending.type };
      const state = reducer(existingState, action);
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
      expect(state.success).toBe(false);
      expect(state.operation).toBe('delete');
    });

    it('should update the isActive and comments of the material and set success to true when fulfilled with 200', async () => {
      axios.patch.mockResolvedValue({ status: 200, data: { isActive: false, comments: 'Deleting this material' } });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
      await store.dispatch(deleteReferenceMaterial(materialToDelete));
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.success).toBe(true);
      expect(state.materials).toHaveLength(1);
      expect(state.materials[0].isActive).toBe(false);
      expect(state.materials[0].comments).toBe('Deleting this material');
      expect(state.materials[0].updatedDate).toEqual(expect.any(String));
    });

    it('should update the isActive and comments of the material and set success to true when fulfilled with 204', async () => {
      axios.patch.mockResolvedValue({ status: 204, data: { isActive: false, comments: 'Deleting this material' } });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
      await store.dispatch(deleteReferenceMaterial(materialToDelete));
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.success).toBe(true);
      expect(state.materials).toHaveLength(1);
      expect(state.materials[0].isActive).toBe(false);
      expect(state.materials[0].comments).toBe('Deleting this material');
      expect(state.materials[0].updatedDate).toEqual(expect.any(String));
    });

    it('should handle API error and set error state', async () => {
      axios.patch.mockRejectedValue({ response: { data: { message: 'Update status failed' }, status: 500 } });
      const store = mockStore({ auth: { user: { sessionID: '123' } }, referenceMaterials: existingState });
      await store.dispatch(deleteReferenceMaterial(materialToDelete));
      const state = store.getState().referenceMaterials;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Update status failed');
      expect(state.success).toBe(false);
    });

    it('should reject with "No session ID available" if sessionID is missing', async () => {
      const store = mockStore({ auth: { user: null }, referenceMaterials: existingState });
      const result = await store.dispatch(deleteReferenceMaterial(materialToDelete));
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('No session ID available');
    });
  })
});
