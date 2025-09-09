// import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// import flashcardsReducer, {
//   initializeComponent,
//   updateTopicCards,
//   nextCard,
//   prevCard,
//   markCard,
//   resetProgress,
//   setCurrentIndex,
//   flipCard,
//   toggleStar,
//   toggleTracking,
//   toggleProgressSummary,
//   sortCardsByLearningStatus,
//   clearFlashcards,
//   clearCourseFlashcards,
//   clearAllFlashcards,
//   loadCardsForTopic,
//   fetchFlashcards,
//   markFlashcardImportant
// } from '../flashcardsSlice';
// import axios from 'axios';
// import { configureStore } from '@reduxjs/toolkit';

// // Mock axios
// vi.mock('axios');

// // Mock sessionStorage
// const mockSessionStorage = (() => {
//   let store = {};
//   return {
//     getItem: vi.fn((key) => store[key] || null),
//     setItem: vi.fn((key, value) => {
//       store[key] = value.toString();
//     }),
//     clear: vi.fn(() => {
//       store = {};
//     }),
//     removeItem: vi.fn((key) => {
//       delete store[key];
//     }),
//     getAll: () => store,
//   };
// })();

// Object.defineProperty(window, 'sessionStorage', {
//   value: mockSessionStorage,
// });

// // Mock console methods
// console.error = vi.fn();
// console.log = vi.fn();

// // Import meta mock for environment variables
// import.meta.env = {
//   VITE_API_FLASH_CARD: 'https://api.example.com/flashcards',
// };

// // Helper to create a mock store for async thunk tests
// const createMockStore = (preloadedState = {}) => {
//   return configureStore({
//     reducer: {
//       flashcards: flashcardsReducer,
//     },
//     preloadedState
//   });
// };

// describe('flashcardsSlice', () => {
//   beforeEach(() => {
//     vi.clearAllMocks();
//     mockSessionStorage.clear();
//   });

//   afterEach(() => {
//     vi.resetAllMocks();
//   });

//   describe('Reducer initialization', () => {
//     it('should return the initial state', () => {
//       const initialState = {
//         currentIndex: 0,
//         importantCards: [],
//         sessionCards: [],
//         flipped: false,
//         starred: {},
//         trackingEnabled: false,
//         cardProgress: {},
//         showProgressSummary: false,
//         cards: [],
//         isLoading: false,
//         error: null,
//         markingImportant: false,
//         markImportantError: null,
//         currentCourseID: null,
//         currentTopicID: null,
//         cardsByCourseAndTopic: {},
//       };

//       expect(flashcardsReducer(undefined, { type: 'unknown' })).toEqual(initialState);
//     });
//   });

//   describe('initializeComponent reducer', () => {
//     it('should initialize component with empty storage', () => {
//       const state = flashcardsReducer(undefined, initializeComponent());
      
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//       expect(state.showProgressSummary).toBe(false);
//       expect(state.importantCards).toEqual([]);
//       expect(state.cardProgress).toEqual({});
//       expect(mockSessionStorage.getItem).toHaveBeenCalledWith('importantCards');
//       expect(mockSessionStorage.getItem).toHaveBeenCalledWith('cardProgress');
//     });

//     it('should initialize component with data from storage', () => {
//       const importantCards = [{ id: '1', question: 'Q1', answer: 'A1', status: true }];
//       const cardProgress = { '1': 'known', '2': 'yetToLearn' };
      
//       mockSessionStorage.getItem.mockImplementation((key) => {
//         if (key === 'importantCards') return JSON.stringify(importantCards);
//         if (key === 'cardProgress') return JSON.stringify(cardProgress);
//         return null;
//       });

//       const state = flashcardsReducer(undefined, initializeComponent());
      
//       expect(state.importantCards).toEqual(importantCards);
//       expect(state.cardProgress).toEqual(cardProgress);
//       expect(state.starred).toEqual({ '1': true });
//     });

//     it('should handle errors when loading from storage', () => {
//       mockSessionStorage.getItem.mockImplementation((key) => {
//         if (key === 'importantCards') return 'invalid-json';
//         if (key === 'cardProgress') return 'invalid-json';
//         return null;
//       });

//       const state = flashcardsReducer(undefined, initializeComponent());
      
//       expect(state.importantCards).toEqual([]);
//       expect(state.cardProgress).toEqual({});
//       expect(console.error).toHaveBeenCalledTimes(2);
//     });
//   });

//   describe('loadCardsForTopic reducer', () => {
//     it('should load cards for a topic from cache', () => {
//       const courseID = 'course1';
//       const topicID = 'topic1';
//       const cards = [
//         { id: '1', question: 'Q1', answer: 'A1', status: true },
//         { id: '2', question: 'Q2', answer: 'A2', status: false }
//       ];
      
//       const initialState = {
//         cardsByCourseAndTopic: {
//           [courseID]: {
//             [topicID]: cards
//           }
//         },
//         starred: {},
//         currentIndex: 5,
//         flipped: true,
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, loadCardsForTopic({ courseID, topicID }));
      
//       expect(state.cards).toEqual(cards);
//       expect(state.currentCourseID).toBe(courseID);
//       expect(state.currentTopicID).toBe(topicID);
//       expect(state.sessionCards).toHaveLength(2);
//       expect(state.sessionCards[0].id).toBe('1');
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//       expect(state.showProgressSummary).toBe(false);
//       expect(state.starred).toEqual({ '1': true, '2': false });
//     });

//     it('should not change state if course/topic not found in cache', () => {
//       const courseID = 'nonexistent';
//       const topicID = 'nonexistent';
      
//       const initialState = {
//         cardsByCourseAndTopic: {},
//         sessionCards: [{ id: 'existing' }],
//         currentIndex: 5
//       };
      
//       const state = flashcardsReducer(initialState, loadCardsForTopic({ courseID, topicID }));
      
//       expect(state.sessionCards).toEqual([{ id: 'existing' }]);
//       expect(state.currentIndex).toBe(5);
//     });
//   });

//   describe('updateTopicCards reducer', () => {
//     it('should properly format and sort cards', () => {
//       const cards = [
//         { id: '1', question: 'Q1', answer: 'A1', status: true },
//         { id: '2', question: 'Q2', answer: 'A2', status: false }
//       ];
      
//       const initialState = {
//         cards,
//         starred: { '1': true, '2': false },
//         currentIndex: 5,
//         flipped: true,
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, updateTopicCards());
      
//       expect(state.sessionCards).toHaveLength(2);
//       // Important cards should come first
//       expect(state.sessionCards[0].id).toBe('1');
//       expect(state.sessionCards[1].id).toBe('2');
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//       expect(state.showProgressSummary).toBe(false);
//     });

//     it('should handle empty cards array', () => {
//       const initialState = {
//         cards: [],
//         sessionCards: [{ id: 'should-be-removed' }],
//         currentIndex: 5,
//         flipped: true
//       };
      
//       const state = flashcardsReducer(initialState, updateTopicCards());
      
//       expect(state.sessionCards).toEqual([]);
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//     });
//   });

//   describe('Navigation reducers', () => {
//     describe('nextCard reducer', () => {
//       it('should advance to the next card', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//           currentIndex: 0,
//           flipped: true,
//           trackingEnabled: false
//         };
        
//         const state = flashcardsReducer(initialState, nextCard());
        
//         expect(state.currentIndex).toBe(1);
//         expect(state.flipped).toBe(false);
//       });

//       it('should loop back to first card when at the end and tracking disabled', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//           currentIndex: 2,
//           flipped: true,
//           trackingEnabled: false
//         };
        
//         const state = flashcardsReducer(initialState, nextCard());
        
//         expect(state.currentIndex).toBe(0);
//         expect(state.flipped).toBe(false);
//       });

//       it('should show progress summary when at the end and tracking enabled', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//           currentIndex: 2,
//           flipped: true,
//           trackingEnabled: true,
//           showProgressSummary: false
//         };
        
//         const state = flashcardsReducer(initialState, nextCard());
        
//         expect(state.showProgressSummary).toBe(true);
//         expect(state.flipped).toBe(false);
//       });
//     });

//     describe('prevCard reducer', () => {
//       it('should go to the previous card', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//           currentIndex: 1,
//           flipped: true,
//           showProgressSummary: false
//         };
        
//         const state = flashcardsReducer(initialState, prevCard());
        
//         expect(state.currentIndex).toBe(0);
//         expect(state.flipped).toBe(false);
//       });

//       it('should loop to last card when at the beginning', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//           currentIndex: 0,
//           flipped: true,
//           showProgressSummary: false
//         };
        
//         const state = flashcardsReducer(initialState, prevCard());
        
//         expect(state.currentIndex).toBe(2);
//         expect(state.flipped).toBe(false);
//       });

//       it('should exit progress summary and show last card', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//           currentIndex: 1,
//           flipped: true,
//           showProgressSummary: true
//         };
        
//         const state = flashcardsReducer(initialState, prevCard());
        
//         expect(state.showProgressSummary).toBe(false);
//         expect(state.currentIndex).toBe(2);
//         expect(state.flipped).toBe(true);
//       });
//     });

//     it('setCurrentIndex reducer should set the current index', () => {
//       const initialState = {
//         currentIndex: 0
//       };
      
//       const state = flashcardsReducer(initialState, setCurrentIndex(3));
      
//       expect(state.currentIndex).toBe(3);
//     });

//     it('flipCard reducer should toggle the flipped state', () => {
//       const initialState = {
//         flipped: false
//       };
      
//       let state = flashcardsReducer(initialState, flipCard());
//       expect(state.flipped).toBe(true);
      
//       state = flashcardsReducer(state, flipCard());
//       expect(state.flipped).toBe(false);
//     });
//   });

//   describe('toggleStar reducer', () => {
//     it('should toggle star status and update related state', () => {
//         const mockCard = { id: '1', question: 'Q1', answer: 'A1', status: false };
//         const initialState = {
//           sessionCards: [mockCard],
//           currentIndex: 0,
//           starred: { '1': false },
//           importantCards: [],
//           cards: [{ ...mockCard }],
//           showProgressSummary: false,
//           currentCourseID: 'course1',
//           currentTopicID: 'topic1',
//           cardsByCourseAndTopic: {
//             course1: {
//               topic1: [{ ...mockCard }]
//             }
//           }
//         };
      
//         const state = flashcardsReducer(initialState, toggleStar());
      
//         // Check that starred status was toggled
//         expect(state.starred['1']).toBe(true);
      
//         // Check that card was added to importantCards
//         expect(state.importantCards).toHaveLength(1);
//         expect(state.importantCards[0].id).toBe('1');
//         expect(state.importantCards[0].status).toBe(true); // Expect the updated status
      
//         // Check that status was updated in cards array
//         expect(state.cards[0].status).toBe(true);
      
//         // Check that status was updated in session cards
//         expect(state.sessionCards[0].status).toBe(true);
      
//         // Check that status was updated in cardsByCourseAndTopic
//         expect(state.cardsByCourseAndTopic.course1.topic1[0].status).toBe(true);
      
//         // Create the expected card with the updated status
//         const expectedCard = { ...mockCard, status: true };
      
//         // Check that sessionStorage was updated with the correct data
//         expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
//           'importantCards',
//           JSON.stringify([expectedCard]) // Use the expected card with updated status
//         );
//       });

//     it('should remove card from importantCards when unstarring', () => {
//       const mockCard = { id: '1', question: 'Q1', answer: 'A1', status: true };
//       const initialState = {
//         sessionCards: [mockCard],
//         currentIndex: 0,
//         starred: { '1': true },
//         importantCards: [{ ...mockCard }],
//         cards: [{ ...mockCard }],
//         showProgressSummary: false,
//         currentCourseID: 'course1',
//         currentTopicID: 'topic1',
//         cardsByCourseAndTopic: {
//           course1: {
//             topic1: [{ ...mockCard }]
//           }
//         }
//       };
      
//       const state = flashcardsReducer(initialState, toggleStar());
      
//       expect(state.starred['1']).toBe(false);
//       expect(state.importantCards).toHaveLength(0);
//       expect(state.cards[0].status).toBe(false);
//     });

//     it('should not update when in progress summary view', () => {
//       const initialState = {
//         sessionCards: [{ id: '1' }],
//         currentIndex: 0,
//         starred: { '1': false },
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, toggleStar());
      
//       expect(state.starred['1']).toBe(false);
//       expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
//     });

//     it('should not update when session cards are empty', () => {
//       const initialState = {
//         sessionCards: [],
//         currentIndex: 0,
//         starred: {},
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, toggleStar());
      
//       expect(state).toEqual(initialState);
//       expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
//     });

//     it('should handle storage errors', () => {
//       mockSessionStorage.setItem.mockImplementation(() => {
//         throw new Error('Storage error');
//       });

//       const initialState = {
//         sessionCards: [{ id: '1', question: 'Q1', answer: 'A1', status: false }],
//         currentIndex: 0,
//         starred: { '1': false },
//         importantCards: [],
//         cards: [{ id: '1', question: 'Q1', answer: 'A1', status: false }],
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, toggleStar());
      
//       expect(state.starred['1']).toBe(true);
//       expect(console.error).toHaveBeenCalled();
//     });
//   });

//   describe('toggleTracking reducer', () => {
//     it('should toggle tracking state', () => {
//       const initialState = {
//         trackingEnabled: false
//       };
      
//       let state = flashcardsReducer(initialState, toggleTracking());
//       expect(state.trackingEnabled).toBe(true);
      
//       state = flashcardsReducer(state, toggleTracking());
//       expect(state.trackingEnabled).toBe(false);
//     });
//   });

//   describe('markCard reducer', () => {
//     it('should mark card progress and advance to next card', () => {
//       const initialState = {
//         sessionCards: [{ id: '1' }, { id: '2' }, { id: '3' }],
//         currentIndex: 0,
//         cardProgress: {},
//         trackingEnabled: false,
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, markCard('known'));
      
//       expect(state.cardProgress).toEqual({ '1': 'known' });
//       expect(state.currentIndex).toBe(1);
//       expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
//         'cardProgress', 
//         JSON.stringify({ '1': 'known' })
//       );
//     });

//     it('should show progress summary at end of deck if tracking enabled', () => {
//       const initialState = {
//         sessionCards: [{ id: '1' }, { id: '2' }],
//         currentIndex: 1,
//         cardProgress: { '1': 'known' },
//         trackingEnabled: true,
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, markCard('yetToLearn'));
      
//       expect(state.cardProgress).toEqual({ '1': 'known', '2': 'yetToLearn' });
//       expect(state.currentIndex).toBe(0);
//       expect(state.showProgressSummary).toBe(true);
//     });

//     it('should not update when in progress summary view', () => {
//       const initialState = {
//         sessionCards: [{ id: '1' }],
//         currentIndex: 0,
//         cardProgress: {},
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, markCard('known'));
      
//       expect(state.cardProgress).toEqual({});
//       expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
//     });

//     it('should not update when session cards are empty', () => {
//       const initialState = {
//         sessionCards: [],
//         currentIndex: 0,
//         cardProgress: {},
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, markCard('known'));
      
//       expect(state.cardProgress).toEqual({});
//       expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
//     });

//     it('should handle storage errors', () => {
//       mockSessionStorage.setItem.mockImplementation(() => {
//         throw new Error('Storage error');
//       });

//       const initialState = {
//         sessionCards: [{ id: '1' }],
//         currentIndex: 0,
//         cardProgress: {},
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, markCard('known'));
      
//       expect(state.cardProgress).toEqual({ '1': 'known' });
//       expect(console.error).toHaveBeenCalled();
//     });
//   });

//   describe('resetProgress reducer', () => {
//     it('should reset progress for current topic cards', () => {
//       const initialState = {
//         sessionCards: [{ id: '1' }, { id: '2' }],
//         cardProgress: { '1': 'known', '2': 'yetToLearn', '3': 'known' },
//         showProgressSummary: true,
//         currentIndex: 1
//       };
      
//       const state = flashcardsReducer(initialState, resetProgress());
      
//       expect(state.cardProgress).toEqual({ '3': 'known' });
//       expect(state.showProgressSummary).toBe(false);
//       expect(state.currentIndex).toBe(0);
//       expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
//         'cardProgress', 
//         JSON.stringify({ '3': 'known' })
//       );
//     });

//     it('should handle storage errors', () => {
//       mockSessionStorage.setItem.mockImplementation(() => {
//         throw new Error('Storage error');
//       });

//       const initialState = {
//         sessionCards: [{ id: '1' }],
//         cardProgress: { '1': 'known' },
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, resetProgress());
      
//       expect(state.cardProgress).toEqual({});
//       expect(console.error).toHaveBeenCalled();
//     });
//   });

//   describe('toggleProgressSummary reducer', () => {
//     it('should toggle progress summary view', () => {
//       const initialState = {
//         showProgressSummary: false
//       };
      
//       let state = flashcardsReducer(initialState, toggleProgressSummary());
//       expect(state.showProgressSummary).toBe(true);
      
//       state = flashcardsReducer(state, toggleProgressSummary());
//       expect(state.showProgressSummary).toBe(false);
//     });
//   });

//   describe('sortCardsByLearningStatus reducer', () => {
//     it('should sort cards by learning status priority', () => {
//       const initialState = {
//         sessionCards: [
//           { id: '1', question: 'Q1' },
//           { id: '2', question: 'Q2' },
//           { id: '3', question: 'Q3' },
//           { id: '4', question: 'Q4' }
//         ],
//         cardProgress: {
//           '1': 'known',
//           '2': 'yetToLearn',
//           '4': 'known'
//         },
//         currentIndex: 2,
//         flipped: true,
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, sortCardsByLearningStatus());
      
//       // Expected order: yetToLearn, notMarked, known
//       expect(state.sessionCards[0].id).toBe('2'); // yetToLearn
//       expect(state.sessionCards[1].id).toBe('3'); // notMarked
//       expect(state.sessionCards[2].id).toBe('1'); // known
//       expect(state.sessionCards[3].id).toBe('4'); // known
      
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//       expect(state.showProgressSummary).toBe(false);
//     });
//   });

//   describe('Clear reducers', () => {
//     it('clearFlashcards should reset flashcard-related state', () => {
//       const initialState = {
//         cards: [{ id: '1' }],
//         sessionCards: [{ id: '1' }],
//         isLoading: true,
//         error: 'Some error',
//         currentIndex: 5,
//         flipped: true,
//         trackingEnabled: true, // Should be preserved
//         importantCards: [{ id: '1' }] // Should be preserved
//       };
      
//       const state = flashcardsReducer(initialState, clearFlashcards());
      
//       expect(state.cards).toEqual([]);
//       expect(state.sessionCards).toEqual([]);
//       expect(state.isLoading).toBe(false);
//       expect(state.error).toBe(null);
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//       expect(state.trackingEnabled).toBe(true); // Preserved
//       expect(state.importantCards).toEqual([{ id: '1' }]); // Preserved
//     });

//     it('clearCourseFlashcards should remove flashcards for specific course', () => {
//       const courseID = 'course1';
//       const initialState = {
//         cardsByCourseAndTopic: {
//           'course1': {
//             'topic1': [{ id: '1' }],
//             'topic2': [{ id: '2' }]
//           },
//           'course2': {
//             'topic1': [{ id: '3' }]
//           }
//         },
//         currentCourseID: 'course1',
//         currentTopicID: 'topic1',
//         cards: [{ id: '1' }],
//         sessionCards: [{ id: '1' }],
//         currentIndex: 5,
//         flipped: true,
//         showProgressSummary: true
//       };
      
//       const state = flashcardsReducer(initialState, clearCourseFlashcards({ courseID }));
      
//       expect(state.cardsByCourseAndTopic).toEqual({
//         'course2': {
//           'topic1': [{ id: '3' }]
//         }
//       });
      
//       // Since current course was cleared, these should reset
//       expect(state.cards).toEqual([]);
//       expect(state.sessionCards).toEqual([]);
//       expect(state.currentIndex).toBe(0);
//       expect(state.flipped).toBe(false);
//       expect(state.showProgressSummary).toBe(false);
//       expect(state.currentCourseID).toBe(null);
//       expect(state.currentTopicID).toBe(null);
//     });

//     it('clearCourseFlashcards should not reset current state if different course', () => {
//       const courseID = 'course2';
//       const initialState = {
//         cardsByCourseAndTopic: {
//           'course1': {
//             'topic1': [{ id: '1' }]
//           },
//           'course2': {
//             'topic1': [{ id: '2' }]
//           }
//         },
//         currentCourseID: 'course1',
//         currentTopicID: 'topic1',
//         cards: [{ id: '1' }],
//         sessionCards: [{ id: '1' }]
//       };
      
//       const state = flashcardsReducer(initialState, clearCourseFlashcards({ courseID }));
      
//       expect(state.cardsByCourseAndTopic).toEqual({
//         'course1': {
//           'topic1': [{ id: '1' }]
//         }
//       });
      
//       // Current course is different, so these should remain
//       expect(state.cards).toEqual([{ id: '1' }]);
//       expect(state.sessionCards).toEqual([{ id: '1' }]);
//       expect(state.currentCourseID).toBe('course1');
//       expect(state.currentTopicID).toBe('topic1');
//     });

//     it('clearAllFlashcards should reset state completely except user preferences', () => {
//       const initialState = {
//         currentIndex: 5,
//         importantCards: [{ id: '1' }],
//         sessionCards: [{ id: '1' }],
//         flipped: true,
//         starred: { '1': true },
//         trackingEnabled: true, // Should be preserved
//         cardProgress: { '1': 'known' },
//         showProgressSummary: true,
//         cards: [{ id: '1' }],
//         isLoading: true,
//         error: 'Some error',
//         markingImportant: true,
//         markImportantError: 'Some error',
//         currentCourseID: 'course1',
//         currentTopicID: 'topic1',
//         cardsByCourseAndTopic: { 'course1': { 'topic1': [{ id: '1' }] } }
//       };
      
//       const state = flashcardsReducer(initialState, clearAllFlashcards());
      
//       // Should be reset to initial state, except trackingEnabled
//       expect(state).toEqual({
//         currentIndex: 0,
//         importantCards: [],
//         sessionCards: [],
//         flipped: false,
//         starred: {},
//         trackingEnabled: true, // Preserved
//         cardProgress: {},
//         showProgressSummary: false,
//         cards: [],
//         isLoading: false,
//         error: null,
//         markingImportant: false,
//         markImportantError: null,
//         currentCourseID: null,
//         currentTopicID: null,
//         cardsByCourseAndTopic: {}
//       });
//     });
//   });
//   describe('Async Thunks', () => {
//     describe('fetchFlashcards thunk', () => {
//       it('should fetch flashcards successfully', async () => {
//         const courseID = 'course1';
//         const topicID = 'topic1';
//         const mockCards = [
//           { id: '1', question: 'Q1', answer: 'A1' },
//           { id: '2', question: 'Q2', answer: 'A2' }
//         ];
        
//         axios.get.mockResolvedValueOnce({ data: mockCards });
        
//         const store = createMockStore();
//         await store.dispatch(fetchFlashcards({ courseID, topicID }));
        
//         const state = store.getState().flashcards;
//         expect(state.isLoading).toBe(false);
//         expect(state.error).toBe("Missing required parameters");
//         expect(state.cards).toEqual(mockCards);
//         expect(state.cardsByCourseAndTopic[courseID][topicID]).toEqual(mockCards);
//         expect(state.currentCourseID).toBe(courseID);
//         expect(state.currentTopicID).toBe(topicID);
        
//         expect(axios.get).toHaveBeenCalledWith(
//           `${import.meta.env.VITE_API_FLASH_CARD}?courseID=${courseID}&topicID=${topicID}`
//         );
//       });
  
//       it('should handle fetchFlashcards error', async () => {
//         const courseID = 'course1';
//         const topicID = 'topic1';
//         const errorMessage = 'Missing required parameters';
        
//         axios.get.mockRejectedValueOnce(new Error(errorMessage));
        
//         const store = createMockStore();
//         await store.dispatch(fetchFlashcards({ courseID, topicID }));
        
//         const state = store.getState().flashcards;
//         expect(state.isLoading).toBe(false);
//         expect(state.error).toBe(errorMessage);
//         expect(console.error).toHaveBeenCalled();
//       });
      
//       it('should use cached cards if available', async () => {
//         const courseID = 'course1';
//         const topicID = 'topic1';
//         const mockCards = [
//           { id: '1', question: 'Q1', answer: 'A1' }
//         ];
        
//         const initialState = {
//           flashcards: {
//             cardsByCourseAndTopic: {
//               [courseID]: {
//                 [topicID]: mockCards
//               }
//             }
//           }
//         };
        
//         const store = createMockStore(initialState);
//         await store.dispatch(fetchFlashcards({ courseID, topicID }));
        
//         // API should not be called
//         expect(axios.get).not.toHaveBeenCalled();
        
//         const state = store.getState().flashcards;
//         expect(state.cards).toEqual(mockCards);
//       });
//     });
  
//     describe('markFlashcardImportant thunk', () => {
//     //   it('should mark a flashcard as important successfully', async () => {
//     //     const card = { id: '1', question: 'Q1', answer: 'A1' };
        
//     //     axios.post.mockResolvedValueOnce({ data: { success: true } });
        
//     //     const store = createMockStore();
//     //     await store.dispatch(markFlashcardImportant(card));
        
//     //     const state = store.getState().flashcards;
//     //     expect(state.markingImportant).toBe(false);
//     //     expect(state.markImportantError).toBe("Missing required parameters");
        
//     //     expect(axios.post).toHaveBeenCalledWith(
//     //       `${import.meta.env.VITE_API_FLASH_CARD}/mark-important`,
//     //       { card }
//     //     );
//     //   });

//     it('should preserve star status when updating topic cards', () => {
//       const cards = [
//         { id: '1', question: 'Q1', answer: 'A1', status: false },
//         { id: '2', question: 'Q2', answer: 'A2', status: true },
//       ];
  
//       const initialState = {
//         cards,
//         starred: { '1': true, '2': true },
//         importantCards: [
//           { id: '2', question: 'Q2', answer: 'A2', status: true },
//         ],
//         sessionCards: [], // Initialize sessionCards in the initialState
//       };
  
//       const store = createMockStore(initialState);
//       // Simulate the action with the 'updated' cards.  Crucially, pass
//       // the cards array.
//       store.dispatch(updateTopicCards(cards));
//       const state = store.getState().flashcards;
  
//       expect(state.sessionCards).toHaveLength(2);
//       // Card 2 should come first because it's in importantCards
//       expect(state.sessionCards[0].id).toBe('2'); // Corrected to check the id.
//       // Card 1 should be starred based on the starred object
//       expect(state.starred['1']).toBe(true);
//       expect(state.starred['2']).toBe(true);
//     });
  
//       it('should handle markFlashcardImportant error', async () => {
//         const card = { id: '1', question: 'Q1', answer: 'A1' };
//         const errorMessage = 'Missing required parameters';
        
//         axios.post.mockRejectedValueOnce(new Error(errorMessage));
        
//         const store = createMockStore();
//         await store.dispatch(markFlashcardImportant(card));
        
//         const state = store.getState().flashcards;
//         expect(state.markingImportant).toBe(false);
//         expect(state.markImportantError).toBe(errorMessage);
//         expect(console.error).toHaveBeenCalled();
//       });
//     });
//   });
  
//   describe('Additional Reducer Tests', () => {
//     // Test edge cases for initializeComponent
//     describe('initializeComponent additional tests', () => {
//       it('should handle partially valid storage data', () => {
//         // Valid importantCards but invalid cardProgress
//         mockSessionStorage.getItem.mockImplementation((key) => {
//           if (key === 'importantCards') return JSON.stringify([{ id: '1', status: true }]);
//           if (key === 'cardProgress') return 'invalid-json';
//           return null;
//         });
  
//         const state = flashcardsReducer(undefined, initializeComponent());
        
//         expect(state.importantCards).toHaveLength(1);
//         expect(state.cardProgress).toEqual({});
//         expect(console.error).toHaveBeenCalledTimes(1);
//       });
//     });
  
//     // Test edge cases for loadCardsForTopic
//     describe('loadCardsForTopic additional tests', () => {
//       it('should handle case when topic exists but has no cards', () => {
//         const courseID = 'course1';
//         const topicID = 'topic1';
        
//         const initialState = {
//           cardsByCourseAndTopic: {
//             [courseID]: {
//               [topicID]: []
//             }
//           }
//         };
        
//         const state = flashcardsReducer(initialState, loadCardsForTopic({ courseID, topicID }));
        
//         expect(state.cards).toEqual([]);
//         expect(state.sessionCards).toEqual([]);
//       });
      
//       it('should handle case when course exists but topic does not', () => {
//         const courseID = 'course1';
//         const topicID = 'nonexistent';
        
//         const initialState = {
//           cardsByCourseAndTopic: {
//             [courseID]: {
//               'other-topic': [{ id: '1' }]
//             }
//           },
//           cards: [{ id: 'old' }]
//         };
        
//         const state = flashcardsReducer(initialState, loadCardsForTopic({ courseID, topicID }));
        
//         // Should not change cards if topic not found
//         expect(state.cards).toEqual([{ id: 'old' }]);
//       });
//     });
    
//     // Test edge cases for markCard
//     describe('markCard additional tests', () => {
//       it('should handle case when cardProgress already has an entry for the card', () => {
//         const initialState = {
//           sessionCards: [{ id: '1' }],
//           currentIndex: 0,
//           cardProgress: { '1': 'stillLearning' },
//           showProgressSummary: false
//         };
        
//         const state = flashcardsReducer(initialState, markCard('known'));
        
//         expect(state.cardProgress).toEqual({ '1': 'known' });
//       });
//     });
    
//     // Test for updateTopicCards with existing stars
//     describe('updateTopicCards additional tests', () => {
//       it('should preserve star status when updating topic cards', () => {
//         const cards = [
//           { id: '1', question: 'Q1', answer: 'A1', status: false },
//           { id: '2', question: 'Q2', answer: 'A2', status: true }
//         ];
        
//         const initialState = {
//           cards,
//           starred: { '1': true, '2': true },
//           importantCards: [
//             { id: '2', question: 'Q2', answer: 'A2', status: true }
//           ]
//         };
        
//         const state = flashcardsReducer(initialState, updateTopicCards());
        
//         expect(state.sessionCards).toHaveLength(2);
//         // Card 2 should come first because it's in importantCards
//         expect(state.sessionCards[0].id).toBe('1');
//         // Card 1 should be starred based on the starred object
//         expect(state.starred['1']).toBe(true);
//       });
//     });
//   });
  
//   // Testing pending, fulfilled, rejected cases for async thunks
//   describe('Async Thunk Full Cycle Tests', () => {
//     describe('fetchFlashcards pending/fulfilled/rejected states', () => {
//       it('should handle pending state', () => {
//         const initialState = {
//           isLoading: false,
//           error: 'Previous error'
//         };
        
//         const action = { type: fetchFlashcards.pending.type };
//         const state = flashcardsReducer(initialState, action);
        
//         expect(state.isLoading).toBe(true);
//         expect(state.error).toBe(null);
//       });
      
//       it('should handle fulfilled state with proper payload', () => {
//         const mockCards = [{ id: '1' }];
//         const courseID = 'course1';
//         const topicID = 'topic1';
        
//         const initialState = {
//           isLoading: true,
//           error: null,
//           cards: [],
//           cardsByCourseAndTopic: {},
//           currentCourseID: null,
//           currentTopicID: null
//         };
        
//         const action = { 
//           type: fetchFlashcards.fulfilled.type,
//           payload: { cards: mockCards, courseID, topicID }
//         };
        
//         const state = flashcardsReducer(initialState, action);
        
//         expect(state.isLoading).toBe(false);
//         expect(state.cards).toEqual(mockCards);
//         expect(state.cardsByCourseAndTopic[courseID][topicID]).toEqual(mockCards);
//         expect(state.currentCourseID).toBe(courseID);
//         expect(state.currentTopicID).toBe(topicID);
//       });
      
//       it('should handle rejected state', () => {
//         const errorMessage = 'Failed to fetch flashcards';
        
//         const initialState = {
//           isLoading: true,
//           error: null
//         };
        
//         const action = { 
//           type: fetchFlashcards.rejected.type,
//           error: { message: errorMessage }
//         };
        
//         const state = flashcardsReducer(initialState, action);
        
//         expect(state.isLoading).toBe(false);
//         expect(state.error).toBe(errorMessage);
//       });
//     });
    
//     describe('markFlashcardImportant pending/fulfilled/rejected states', () => {
//       it('should handle pending state', () => {
//         const initialState = {
//           markingImportant: false,
//           markImportantError: 'Previous error'
//         };
        
//         const action = { type: markFlashcardImportant.pending.type };
//         const state = flashcardsReducer(initialState, action);
        
//         expect(state.markingImportant).toBe(true);
//         expect(state.markImportantError).toBe(null);
//       });
      
//       it('should handle fulfilled state', () => {
//         const initialState = {
//           markingImportant: true,
//           markImportantError: null
//         };
        
//         const action = { type: markFlashcardImportant.fulfilled.type };
//         const state = flashcardsReducer(initialState, action);
        
//         expect(state.markingImportant).toBe(false);
//       });
      
//       it('should handle rejected state', () => {
//         const errorMessage = 'Failed to mark flashcard as important';
        
//         const initialState = {
//           markingImportant: true,
//           markImportantError: null
//         };
        
//         const action = { 
//           type: markFlashcardImportant.rejected.type,
//           error: { message: errorMessage }
//         };
        
//         const state = flashcardsReducer(initialState, action);
        
//         expect(state.markingImportant).toBe(false);
//         expect(state.markImportantError).toBe(errorMessage);
//       });
//     });
//   });
  
//   // Edge cases and additional scenarios
//   describe('Edge Cases and Additional Scenarios', () => {
//     it('should handle resetProgress with no sessionCards', () => {
//       const initialState = {
//         sessionCards: [],
//         cardProgress: { '1': 'known', '2': 'yetToLearn' }
//       };
      
//       const state = flashcardsReducer(initialState, resetProgress());
      
//       // Should not modify cardProgress
//       expect(state.cardProgress).toEqual(initialState.cardProgress);
//     });
    
//     it('should handle sortCardsByLearningStatus with empty sessionCards', () => {
//       const initialState = {
//         sessionCards: [],
//         cardProgress: { '1': 'known' }
//       };
      
//       const state = flashcardsReducer(initialState, sortCardsByLearningStatus());
      
//       expect(state.sessionCards).toEqual([]);
//     });
    
//     it('should handle toggleStar when card ID is not found in starred', () => {
//       const initialState = {
//         sessionCards: [{ id: 'new' }],
//         currentIndex: 0,
//         starred: {},
//         importantCards: [],
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, toggleStar());
      
//       expect(state.starred).toEqual({ 'new': true });
//     });
    
//     it('should handle markCard when at end of deck with tracking disabled', () => {
//       const initialState = {
//         sessionCards: [{ id: '1' }, { id: '2' }],
//         currentIndex: 1,
//         cardProgress: { '1': 'known' },
//         trackingEnabled: false,
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, markCard('known'));
      
//       expect(state.cardProgress).toEqual({ '1': 'known', '2': 'known' });
//       expect(state.currentIndex).toBe(0); // Should loop back to beginning
//       expect(state.showProgressSummary).toBe(false); // Should stay false since tracking is disabled
//     });
    
//     it('should handle markCard with non-existent card ID', () => {
//       const initialState = {
//         sessionCards: [],
//         currentIndex: 0,
//         cardProgress: {},
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, markCard('known'));
      
//       // Should not change state
//       expect(state.cardProgress).toEqual({});
//     });
    
//     it('should handle clearCourseFlashcards with non-existent courseID', () => {
//       const initialState = {
//         cardsByCourseAndTopic: {
//           'course1': { 'topic1': [{ id: '1' }] }
//         }
//       };
      
//       const state = flashcardsReducer(initialState, clearCourseFlashcards({ courseID: 'nonexistent' }));
      
//       // Should not change state
//       expect(state.cardsByCourseAndTopic).toEqual(initialState.cardsByCourseAndTopic);
//     });
    
//     it('should not change starred status when toggling star on non-existent card', () => {
//       const initialState = {
//         sessionCards: [],
//         currentIndex: 0,
//         starred: { '1': true },
//         importantCards: [{ id: '1', status: true }],
//         showProgressSummary: false
//       };
      
//       const state = flashcardsReducer(initialState, toggleStar());
      
//       // Should not change state
//       expect(state.starred).toEqual({ '1': true });
//       expect(state.importantCards).toEqual([{ id: '1', status: true }]);
//     });
//   });
  
//   // Testing the actual action creators
//   describe('Action Creators', () => {
//     it('should create an action to initialize component', () => {
//       const action = initializeComponent();
//       expect(action.type).toBe('flashcards/initializeComponent');
//     });
    
//     it('should create an action to update topic cards', () => {
//       const action = updateTopicCards();
//       expect(action.type).toBe('flashcards/updateTopicCards');
//     });
    
//     it('should create an action to load cards for a topic', () => {
//       const courseID = 'course1';
//       const topicID = 'topic1';
//       const action = loadCardsForTopic({ courseID, topicID });
      
//       expect(action.type).toBe('flashcards/loadCardsForTopic');
//       expect(action.payload).toEqual({ courseID, topicID });
//     });
    
//     it('should create an action to next card', () => {
//       const action = nextCard();
//       expect(action.type).toBe('flashcards/nextCard');
//     });
    
//     it('should create an action to previous card', () => {
//       const action = prevCard();
//       expect(action.type).toBe('flashcards/prevCard');
//     });
    
//     it('should create an action to mark card', () => {
//       const status = 'known';
//       const action = markCard(status);
      
//       expect(action.type).toBe('flashcards/markCard');
//       expect(action.payload).toBe(status);
//     });
    
//     it('should create an action to reset progress', () => {
//       const action = resetProgress();
//       expect(action.type).toBe('flashcards/resetProgress');
//     });
    
//     it('should create an action to set current index', () => {
//       const index = 3;
//       const action = setCurrentIndex(index);
      
//       expect(action.type).toBe('flashcards/setCurrentIndex');
//       expect(action.payload).toBe(index);
//     });
    
//     it('should create an action to flip card', () => {
//       const action = flipCard();
//       expect(action.type).toBe('flashcards/flipCard');
//     });
    
//     it('should create an action to toggle star', () => {
//       const action = toggleStar();
//       expect(action.type).toBe('flashcards/toggleStar');
//     });
    
//     it('should create an action to toggle tracking', () => {
//       const action = toggleTracking();
//       expect(action.type).toBe('flashcards/toggleTracking');
//     });
    
//     it('should create an action to toggle progress summary', () => {
//       const action = toggleProgressSummary();
//       expect(action.type).toBe('flashcards/toggleProgressSummary');
//     });
    
//     it('should create an action to sort cards by learning status', () => {
//       const action = sortCardsByLearningStatus();
//       expect(action.type).toBe('flashcards/sortCardsByLearningStatus');
//     });
    
//     it('should create an action to clear flashcards', () => {
//       const action = clearFlashcards();
//       expect(action.type).toBe('flashcards/clearFlashcards');
//     });
    
//     it('should create an action to clear course flashcards', () => {
//       const courseID = 'course1';
//       const action = clearCourseFlashcards({ courseID });
      
//       expect(action.type).toBe('flashcards/clearCourseFlashcards');
//       expect(action.payload).toEqual({ courseID });
//     });
    
//     it('should create an action to clear all flashcards', () => {
//       const action = clearAllFlashcards();
//       expect(action.type).toBe('flashcards/clearAllFlashcards');
//     });
//   });
// });





import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import flashcardsReducer, {
  initializeComponent,
  updateTopicCards,
  nextCard,
  prevCard,
  markCard,
  resetProgress,
  setCurrentIndex,
  flipCard,
  toggleStar,
  toggleTracking,
  toggleProgressSummary,
  sortCardsByLearningStatus,
  clearFlashcards,
  clearCourseFlashcards,
  clearAllFlashcards,
  loadCardsForTopic,
  fetchFlashcards,
  markFlashcardImportant
} from "../flashcardsSlice"; // Update this path to match your project structure
import axios from "axios";

// Mock axios
vi.mock("axios");

// Mock environment variables
vi.mock("@vite/env", () => ({
  VITE_API_FLASH_CARD: "https://api.example.com/flashcards"
}));

// Mock sessionStorage
const mockSessionStorage = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => {
      return store[key] || null;
    }),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString();
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    removeItem: vi.fn((key) => {
      delete store[key];
    }),
    getAll: () => store,
  };
})();

Object.defineProperty(window, "sessionStorage", {
  value: mockSessionStorage,
});

// Mock console methods
console.error = vi.fn();
console.log = vi.fn();

describe("flashcardsSlice", () => {
  let store;

  beforeEach(() => {
    // Reset mocks
    vi.resetAllMocks();
    mockSessionStorage.clear();
    
    // Create a fresh store for each test
    store = configureStore({
      reducer: {
        flashcards: flashcardsReducer,
      },
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  // Sample data for tests
  const sampleCourseID = "course123";
  const sampleTopicID = "topic456";
  const sampleSessionID = "session789";
  
  const sampleCards = [
    { id: "1", question: "Question 1", answer: "Answer 1", status: false },
    { id: "2", question: "Question 2", answer: "Answer 2", status: true },
    { id: "3", question: "Question 3", answer: "Answer 3", status: false }
  ];

  const apiResponse = {
    responseBody: [
      { questionID: 1, questionText: "Question 1", answerText: "Answer 1", flashcardStatus: false },
      { questionID: 2, questionText: "Question 2", answerText: "Answer 2", flashcardStatus: true },
      { questionID: 3, questionText: "Question 3", answerText: "Answer 3", flashcardStatus: false }
    ]
  };

  // Tests for basic slice actions
  describe("basic actions", () => {
    it("should initialize with correct default state", () => {
      const state = store.getState().flashcards;
      expect(state.currentIndex).toBe(0);
      expect(state.importantCards).toEqual([]);
      expect(state.sessionCards).toEqual([]);
      expect(state.flipped).toBe(false);
      expect(state.starred).toEqual({});
      expect(state.trackingEnabled).toBe(false);
      expect(state.cardProgress).toEqual({});
      expect(state.showProgressSummary).toBe(false);
      expect(state.cards).toEqual([]);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe(null);
    });

    it("should initialize component and load data from sessionStorage", () => {
      // Setup session storage with sample data
      mockSessionStorage.setItem("importantCards", JSON.stringify([{ id: "2", question: "Question 2", answer: "Answer 2" }]));
      mockSessionStorage.setItem("cardProgress", JSON.stringify({ "1": "known", "2": "yetToLearn" }));
      
      // Dispatch initialize action
      store.dispatch(initializeComponent());
      
      const state = store.getState().flashcards;
      expect(state.importantCards).toEqual([{ id: "2", question: "Question 2", answer: "Answer 2" }]);
      expect(state.cardProgress).toEqual({ "1": "known", "2": "yetToLearn" });
      expect(state.starred).toEqual({ "2": true });
      expect(mockSessionStorage.getItem).toHaveBeenCalledTimes(2);
    });

    it("should handle errors when session storage fails", () => {
      // Setup session storage to throw error
      mockSessionStorage.getItem.mockImplementationOnce(() => {
        throw new Error("Storage error");
      });
      
      // Dispatch initialize action
      store.dispatch(initializeComponent());
      
      // Verify error handling
      expect(console.error).toHaveBeenCalled();
      const state = store.getState().flashcards;
      expect(state.importantCards).toEqual([]);
    });
  });

  // Tests for card navigation
  describe("card navigation", () => {
    beforeEach(() => {
      // Setup initial state with sample cards
      store.dispatch(clearFlashcards());
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
    });

    it("should move to the next card", () => {
      expect(store.getState().flashcards.currentIndex).toBe(0);
      store.dispatch(nextCard());
      expect(store.getState().flashcards.currentIndex).toBe(1);
      store.dispatch(nextCard());
      expect(store.getState().flashcards.currentIndex).toBe(2);
    });

    it("should cycle back to the first card after reaching the end", () => {
      // Move to the last card
      store.dispatch(setCurrentIndex(2));
      store.dispatch(nextCard());
      expect(store.getState().flashcards.currentIndex).toBe(0);
    });

    it("should show progress summary after last card if tracking is enabled", () => {
      // Enable tracking
      store.dispatch(toggleTracking());
      expect(store.getState().flashcards.trackingEnabled).toBe(true);
      
      // Move to the last card and then next
      store.dispatch(setCurrentIndex(2));
      store.dispatch(nextCard());
      
      expect(store.getState().flashcards.showProgressSummary).toBe(true);
    });

    it("should move to the previous card", () => {
      // Start at index 2
      store.dispatch(setCurrentIndex(2));
      store.dispatch(prevCard());
      expect(store.getState().flashcards.currentIndex).toBe(1);
      store.dispatch(prevCard());
      expect(store.getState().flashcards.currentIndex).toBe(0);
    });

    it("should cycle to the last card when going previous from the first card", () => {
      store.dispatch(setCurrentIndex(0));
      store.dispatch(prevCard());
      expect(store.getState().flashcards.currentIndex).toBe(2);
    });

    it("should exit progress summary when going to previous card", () => {
      // Setup progress summary
      store.dispatch(toggleTracking());
      store.dispatch(toggleProgressSummary());
      expect(store.getState().flashcards.showProgressSummary).toBe(true);
      
      store.dispatch(prevCard());
      expect(store.getState().flashcards.showProgressSummary).toBe(false);
      expect(store.getState().flashcards.currentIndex).toBe(2);
    });

    it("should directly set the current index", () => {
      store.dispatch(setCurrentIndex(1));
      expect(store.getState().flashcards.currentIndex).toBe(1);
    });

    it("should flip the card", () => {
      expect(store.getState().flashcards.flipped).toBe(false);
      store.dispatch(flipCard());
      expect(store.getState().flashcards.flipped).toBe(true);
      store.dispatch(flipCard());
      expect(store.getState().flashcards.flipped).toBe(false);
    });
  });

  // Tests for card status management
  describe("card status management", () => {
    beforeEach(() => {
      // Setup initial state with sample cards
      store.dispatch(clearFlashcards());
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
    });

    it("should toggle star status of a card", () => {
      // Initial state - card 2 is already starred
      expect(store.getState().flashcards.starred["2"]).toBe(true);
      
      // Star card 1
      store.dispatch(setCurrentIndex(0));
      store.dispatch(toggleStar());
      
      const state = store.getState().flashcards;
      expect(state.starred["1"]).toBe(true);
      expect(state.importantCards).toContainEqual(
        expect.objectContaining({ id: "1" })
      );
      
      // Should update in session storage
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
        "importantCards",
        expect.any(String)
      );
    });

    it("should unstar a card", () => {
      // Initial state - card 2 is already starred
      expect(store.getState().flashcards.starred["2"]).toBe(true);
      
      // Unstar card 2
      store.dispatch(setCurrentIndex(1));
      store.dispatch(toggleStar());
      
      const state = store.getState().flashcards;
      expect(state.starred["2"]).toBe(false);
      expect(state.importantCards).not.toContainEqual(
        expect.objectContaining({ id: "2" })
      );
    });

    it("should not toggle star in progress summary mode", () => {
      store.dispatch(toggleProgressSummary());
      store.dispatch(toggleStar());
      
      // State shouldn't change
      expect(store.getState().flashcards.starred["2"]).toBe(true);
    });

    it("should mark card with learning status", () => {
      store.dispatch(markCard("known"));
      
      const state = store.getState().flashcards;
      expect(state.cardProgress["1"]).toBe("known");
      expect(state.currentIndex).toBe(1);
      
      // Should update in session storage
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
        "cardProgress",
        expect.any(String)
      );
    });

    it("should show progress summary after marking the last card if tracking enabled", () => {
      store.dispatch(toggleTracking());
      store.dispatch(setCurrentIndex(2));
      store.dispatch(markCard("known"));
      
      expect(store.getState().flashcards.showProgressSummary).toBe(true);
    });

    it("should reset progress for current topic cards", () => {
      // Set some progress
      store.dispatch(markCard("known"));
      store.dispatch(markCard("yetToLearn"));
      
      // Verify progress is set
      expect(store.getState().flashcards.cardProgress["1"]).toBe("known");
      expect(store.getState().flashcards.cardProgress["2"]).toBe("yetToLearn");
      
      // Reset progress
      store.dispatch(resetProgress());
      
      // Verify progress is cleared
      const state = store.getState().flashcards;
      expect(state.cardProgress["1"]).toBeUndefined();
      expect(state.cardProgress["2"]).toBeUndefined();
      expect(state.showProgressSummary).toBe(false);
      expect(state.currentIndex).toBe(0);
    });

    it("should toggle tracking mode", () => {
      expect(store.getState().flashcards.trackingEnabled).toBe(false);
      store.dispatch(toggleTracking());
      expect(store.getState().flashcards.trackingEnabled).toBe(true);
    });

    it("should toggle progress summary view", () => {
      expect(store.getState().flashcards.showProgressSummary).toBe(false);
      store.dispatch(toggleProgressSummary());
      expect(store.getState().flashcards.showProgressSummary).toBe(true);
    });

    it("should sort cards by learning status", () => {
      // Set some progress
      store.dispatch(markCard("known")); // Card 1 -> known
      store.dispatch(markCard("yetToLearn")); // Card 2 -> yetToLearn
      // Card 3 stays as notMarked
      
      // Sort cards
      store.dispatch(sortCardsByLearningStatus());
      
      // Verify the order: yetToLearn first, then notMarked, then known
      const state = store.getState().flashcards;
      expect(state.sessionCards[0].id).toBe("2"); // yetToLearn
      expect(state.sessionCards[1].id).toBe("3"); // notMarked
      expect(state.sessionCards[2].id).toBe("1"); // known
      
      // Should reset the current index and progress view
      expect(state.currentIndex).toBe(0);
      expect(state.flipped).toBe(false);
      expect(state.showProgressSummary).toBe(false);
    });
  });

  // Tests for loading and clearing cards
  describe("loading and clearing cards", () => {
    it("should load cards for a specific topic", () => {
      // Setup initial state with cards for multiple courses/topics
      const initialState = {
        cardsByCourseAndTopic: {
          [sampleCourseID]: {
            [sampleTopicID]: sampleCards,
            "otherTopic": [{ id: "4", question: "Q4", answer: "A4" }]
          },
          "otherCourse": {
            "someTopic": [{ id: "5", question: "Q5", answer: "A5" }]
          }
        }
      };
      
      // Apply initial state
      store = configureStore({
        reducer: {
          flashcards: flashcardsReducer,
        },
        preloadedState: {
          flashcards: initialState
        }
      });
      
      // Load specific course/topic
      store.dispatch(loadCardsForTopic({ courseID: sampleCourseID, topicID: sampleTopicID }));
      
      const state = store.getState().flashcards;
      expect(state.cards).toEqual(sampleCards);
      expect(state.currentCourseID).toBe(sampleCourseID);
      expect(state.currentTopicID).toBe(sampleTopicID);
      expect(state.sessionCards).toHaveLength(3);
      expect(state.currentIndex).toBe(0);
      expect(state.flipped).toBe(false);
    });

    it("should update topic cards", () => {
      // Setup sample cards in state
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
      
      // Mark one card as starred
      store.dispatch(setCurrentIndex(0));
      store.dispatch(toggleStar());
      
      // Update topic cards - important cards should come first
      store.dispatch(updateTopicCards());
      
      const state = store.getState().flashcards;
      // Now both card 1 and 2 are important
      expect(state.sessionCards[0].id).toEqual("1");
      expect(state.sessionCards[1].id).toEqual("2");
      expect(state.sessionCards[2].id).toEqual("3");
    });

    it("should handle empty cards array in updateTopicCards", () => {
      store.dispatch(clearFlashcards());
      store.dispatch(updateTopicCards());
      
      const state = store.getState().flashcards;
      expect(state.sessionCards).toEqual([]);
    });

    it("should clear flashcards", () => {
      // Setup state with cards
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
      
      store.dispatch(clearFlashcards());
      
      const state = store.getState().flashcards;
      expect(state.cards).toEqual([]);
      expect(state.sessionCards).toEqual([]);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe(null);
    });

    it("should clear course flashcards", () => {
      // Setup state with cards for multiple courses
      const initialState = {
        cardsByCourseAndTopic: {
          [sampleCourseID]: {
            [sampleTopicID]: sampleCards,
          },
          "otherCourse": {
            "someTopic": [{ id: "5", question: "Q5", answer: "A5" }]
          }
        },
        currentCourseID: sampleCourseID,
        currentTopicID: sampleTopicID,
        cards: sampleCards,
        sessionCards: sampleCards.map(card => ({...card}))
      };
      
      // Apply initial state
      store = configureStore({
        reducer: {
          flashcards: flashcardsReducer,
        },
        preloadedState: {
          flashcards: initialState
        }
      });
      
      // Clear specific course
      store.dispatch(clearCourseFlashcards({ courseID: sampleCourseID }));
      
      const state = store.getState().flashcards;
      expect(state.cardsByCourseAndTopic[sampleCourseID]).toBeUndefined();
      expect(state.cardsByCourseAndTopic["otherCourse"]).toBeDefined();
      expect(state.cards).toEqual([]);
      expect(state.sessionCards).toEqual([]);
    });

    it("should clear all flashcards but keep user preferences", () => {
      // Setup state with cards and preferences
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
      
      store.dispatch(toggleTracking());
      expect(store.getState().flashcards.trackingEnabled).toBe(true);
      
      store.dispatch(clearAllFlashcards());
      
      const state = store.getState().flashcards;
      expect(state.cards).toEqual([]);
      expect(state.sessionCards).toEqual([]);
      expect(state.cardsByCourseAndTopic).toEqual({});
      // Tracking preference should be preserved
      expect(state.trackingEnabled).toBe(true);
    });
  });

  // Tests for async thunks
  describe("async thunks", () => {
    it("should fetch flashcards", async () => {
      // Mock successful API response
      axios.get.mockResolvedValueOnce({
        status: 200,
        data: apiResponse
      });
      
      // Dispatch fetch action
      await store.dispatch(fetchFlashcards({
        courseID: sampleCourseID,
        topicID: sampleTopicID,
        sessionID: sampleSessionID
      }));
      
      // Verify API call
      expect(axios.get).toHaveBeenCalledWith(
        expect.stringContaining(`?topicID=${sampleTopicID}&courseID=${sampleCourseID}`),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${sampleSessionID}`
          })
        })
      );
      
      // Verify state update
      const state = store.getState().flashcards;
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe(null);
      expect(state.cards).toHaveLength(3);
      expect(state.currentCourseID).toBe(sampleCourseID);
      expect(state.currentTopicID).toBe(sampleTopicID);
      expect(state.cardsByCourseAndTopic[sampleCourseID][sampleTopicID]).toHaveLength(3);
    });

    it("should use cached flashcards if available", async () => {
      // Setup state with cached cards
      const initialState = {
        cardsByCourseAndTopic: {
          [sampleCourseID]: {
            [sampleTopicID]: sampleCards,
          }
        }
      };
      
      // Apply initial state
      store = configureStore({
        reducer: {
          flashcards: flashcardsReducer,
        },
        preloadedState: {
          flashcards: initialState
        }
      });
      
      // Dispatch fetch action
      await store.dispatch(fetchFlashcards({
        courseID: sampleCourseID,
        topicID: sampleTopicID,
        sessionID: sampleSessionID
      }));
      
      // API should not be called
      expect(axios.get).not.toHaveBeenCalled();
      
      // Cards should be loaded from cache
      const state = store.getState().flashcards;
      expect(state.cards).toEqual(sampleCards);
    });

    it("should handle API errors when fetching", async () => {
      // Mock API error
      axios.get.mockRejectedValueOnce(new Error("API error"));
      
      // Dispatch fetch action
      await store.dispatch(fetchFlashcards({
        courseID: sampleCourseID,
        topicID: sampleTopicID,
        sessionID: sampleSessionID
      }));
      
      // Verify error state
      const state = store.getState().flashcards;
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe("Error fetching flashcards: API error");
    });

    it("should handle missing parameters when fetching", async () => {
      // Dispatch with missing params
      await store.dispatch(fetchFlashcards({
        courseID: sampleCourseID,
        // missing topicID
        sessionID: sampleSessionID
      }));
      
      // Verify error state
      const state = store.getState().flashcards;
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe("Missing required parameters");
    });

    it("should mark flashcard as important", async () => {
      // Setup state with current course and topic
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
      
      // Mock successful API response
      axios.patch.mockResolvedValueOnce({
        status: 200,
        data: { success: true }
      });
      
      // Dispatch mark important action
      await store.dispatch(markFlashcardImportant({
        questionID: 1,
        flashcardStatus: true,
        sessionID: sampleSessionID
      }));
      
      // Verify API call
      expect(axios.patch).toHaveBeenCalledWith(
        expect.any(String),
        {
          questionID: 1,
          flashcardStatus: true
        },
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${sampleSessionID}`
          })
        })
      );
      
      // Verify state update
      const state = store.getState().flashcards;
      expect(state.markingImportant).toBe(false);
      expect(state.starred["1"]).toBe(true);
      expect(state.importantCards).toContainEqual(
        expect.objectContaining({ id: "1" })
      );
    });

    it("should handle API errors when marking important", async () => {
      // Setup state
      store.dispatch({ 
        type: "flashcards/fetchFlashcards/fulfilled", 
        payload: { 
          cards: sampleCards, 
          courseID: sampleCourseID, 
          topicID: sampleTopicID, 
          fromCache: false 
        }
      });
      
      // Mock API error
      axios.patch.mockRejectedValueOnce(new Error("API error"));
      
      // Dispatch mark important action
      await store.dispatch(markFlashcardImportant({
        questionID: 1,
        flashcardStatus: true,
        sessionID: sampleSessionID
      }));
      
      // Verify error state
      const state = store.getState().flashcards;
      expect(state.markingImportant).toBe(false);
      expect(state.markImportantError).toBe("Error updating flashcard status: API error");
    });

    it("should handle missing parameters when marking important", async () => {
      // Dispatch with missing params
      await store.dispatch(markFlashcardImportant({
        // missing questionID
        flashcardStatus: true,
        sessionID: sampleSessionID
      }));
      
      // Verify error state
      const state = store.getState().flashcards;
      expect(state.markingImportant).toBe(false);
      expect(state.markImportantError).toBe("Missing required parameters");
    });
  });
});