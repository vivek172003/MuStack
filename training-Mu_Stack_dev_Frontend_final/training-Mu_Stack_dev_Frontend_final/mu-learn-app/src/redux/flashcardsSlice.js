import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Async thunk for fetching flashcards
export const fetchFlashcards = createAsyncThunk(
  "flashcards/fetchFlashcards",
  async ({ courseID, topicID, sessionID }, { rejectWithValue, getState }) => {
    // Validate required parameters
    if (!courseID || !sessionID || !topicID) {
      return rejectWithValue("Missing required parameters");
    }
    console.log("Fetching flashcards for:", courseID, topicID, sessionID);

    try {
      // Check if we already have cards for this course and topic
      const state = getState();
      if (state.flashcards.cardsByCourseAndTopic[courseID]?.[topicID]?.length > 0) {
        console.log("Using cached flashcards for this topic");
        return {
          cards: state.flashcards.cardsByCourseAndTopic[courseID][topicID],
          courseID,
          topicID,
          fromCache: true
        };
      }

      const response = await axios.get(
        `${import.meta.env.VITE_API_FLASH_CARD}?topicID=${topicID}&courseID=${courseID}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      const data = response.data;
      console.log("API Response:", data);

      if (response.status === 200 && Array.isArray(data.responseBody)) {
        // Transform the API response
        return {
          cards: data.responseBody.map((card) => ({
            id: card.questionID.toString(),
            question: card.questionText,
            answer: card.answerText,
            status: card.flashcardStatus || false,
          })),
          courseID,
          topicID,
          fromCache: false
        };
      } else {
        return rejectWithValue("Failed to fetch flashcards");
      }
    } catch (err) {
      console.error("Error fetching flashcards:", err);
      return rejectWithValue(`Error fetching flashcards: ${err.message}`);
    }
  }
);

// Async thunk for marking a flashcard as important
export const markFlashcardImportant = createAsyncThunk(
  "flashcards/markFlashcardImportant",
  async ({ questionID, flashcardStatus, sessionID }, { rejectWithValue, getState }) => {
    // Validate required parameters
    if (!questionID || sessionID === undefined) {
      return rejectWithValue("Missing required parameters");
    }

    try {
      const response = await axios.patch(
        `${import.meta.env.VITE_API_FLASH_CARD}`,
        {
          questionID,
          flashcardStatus,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      const data = response.data;
      console.log("API Response for marking important:", data);

      if (response.status === 200) {
        const state = getState();
        const { currentCourseID, currentTopicID } = state.flashcards;
        
        return {
          id: questionID.toString(),
          status: flashcardStatus,
          courseID: currentCourseID,
          topicID: currentTopicID,
        };
      } else {
        return rejectWithValue("Failed to update flashcard status");
      }
    } catch (err) {
      console.error("Error updating flashcard status:", err);
      return rejectWithValue(`Error updating flashcard status: ${err.message}`);
    }
  }
);

// Initial state for flashcards
const initialState = {
  currentIndex: 0,
  importantCards: [],
  sessionCards: [],
  flipped: false,
  starred: {},
  trackingEnabled: false,
  cardProgress: {},
  showProgressSummary: false,
  cards: [],
  isLoading: false,
  error: null,
  markingImportant: false,
  markImportantError: null,
  currentCourseID: null,
  currentTopicID: null,
  cardsByCourseAndTopic: {}, // Structure to store cards by course and topic
};

// Flashcards slice
const flashcardsSlice = createSlice({
  name: "flashcards",
  initialState,
  reducers: {
    initializeComponent: (state) => {
      // Reset state properties for clean initialization
      state.currentIndex = 0;
      state.flipped = false;
      state.showProgressSummary = false;

      // Load important cards from session storage
      try {
        const storedImportant = JSON.parse(sessionStorage.getItem("importantCards")) || [];
        state.importantCards = storedImportant;

        // Set starred state based on important cards
        state.starred = storedImportant.reduce((acc, card) => {
          acc[card.id] = true;
          return acc;
        }, { ...state.starred });
      } catch (error) {
        console.error("Error loading important cards:", error);
        state.importantCards = [];
      }

      // Load progress data from session storage
      try {
        const storedProgress = JSON.parse(sessionStorage.getItem("cardProgress")) || {};
        state.cardProgress = storedProgress;
      } catch (error) {
        console.error("Error loading card progress:", error);
        state.cardProgress = {};
      }
    },
    
    loadCardsForTopic: (state, action) => {
      const { courseID, topicID } = action.payload;

      // Check if we have cards for this course and topic
      if (state.cardsByCourseAndTopic[courseID]?.[topicID]) {
        state.cards = state.cardsByCourseAndTopic[courseID][topicID];
        state.currentCourseID = courseID;
        state.currentTopicID = topicID;

        // Transform cards to flashcard format for the session
        const formattedCards = state.cards.map((card) => ({
          id: card.id,
          question: card.question,
          answer: card.answer,
          status: card.status || false,
        }));

        // Update starred state for these cards
        formattedCards.forEach((card) => {
          if (state.starred[card.id] === undefined) {
            state.starred[card.id] = card.status || false;
          }
        });

        state.sessionCards = formattedCards;
        state.currentIndex = 0;
        state.flipped = false;
        state.showProgressSummary = false;
      }
    },
    
    updateTopicCards: (state) => {
      // Handle case where there are no cards
      if (!state.cards || state.cards.length === 0) {
        state.sessionCards = [];
        state.currentIndex = 0;
        state.flipped = false;
        state.showProgressSummary = false;
        return;
      }

      // Transform cards to flashcard format
      const formattedCards = state.cards.map((card) => ({
        id: card.id,
        question: card.question,
        answer: card.answer,
        status: card.status || false,
      }));

      // Identify starred/important cards for this topic
      const importantCardsForTopic = formattedCards.filter(
        (card) => state.starred[card.id]
      );
      
      // Remaining cards (not starred)
      const remainingCards = formattedCards.filter(
        (card) => !state.starred[card.id]
      );

      // Show important cards first, then the rest
      state.sessionCards = [...importantCardsForTopic, ...remainingCards];
      state.currentIndex = 0;
      state.flipped = false;
      state.showProgressSummary = false;
    },
    
    nextCard: (state) => {
      if (state.currentIndex === state.sessionCards.length - 1) {
        if (state.trackingEnabled) {
          state.showProgressSummary = true;
        } else {
          state.currentIndex = 0;
        }
      } else {
        state.currentIndex += 1;
      }
      state.flipped = false;
    },
    
    prevCard: (state) => {
      if (state.showProgressSummary) {
        state.showProgressSummary = false;
        state.currentIndex = state.sessionCards.length - 1;
        return;
      }

      state.flipped = false;
      state.currentIndex =
        (state.currentIndex - 1 + state.sessionCards.length) %
        state.sessionCards.length;
    },
    
    setCurrentIndex: (state, action) => {
      state.currentIndex = action.payload;
    },
    
    flipCard: (state) => {
      state.flipped = !state.flipped;
    },
    
    toggleStar: (state) => {
      if (state.showProgressSummary || state.sessionCards.length === 0) return;

      const card = state.sessionCards[state.currentIndex];
      const cardId = card.id;
      const newStarredStatus = !state.starred[cardId];
      
      // Update starred status
      state.starred[cardId] = newStarredStatus;
      
      // Update important cards list
      if (newStarredStatus) {
        if (!state.importantCards.some(item => item.id === cardId)) {
          state.importantCards.push(card);
        }
      } else {
        state.importantCards = state.importantCards.filter(item => item.id !== cardId);
      }
      
      // Update card status in current cards array
      const currentCardIndex = state.cards.findIndex(c => c.id === cardId);
      if (currentCardIndex !== -1) {
        state.cards[currentCardIndex].status = newStarredStatus;
      }
      
      // Update card status in session cards
      const sessionCardIndex = state.sessionCards.findIndex(c => c.id === cardId);
      if (sessionCardIndex !== -1) {
        state.sessionCards[sessionCardIndex].status = newStarredStatus;
      }
      
      // Update card status in cardsByCourseAndTopic
      if (state.currentCourseID && state.currentTopicID) {
        if (state.cardsByCourseAndTopic[state.currentCourseID]?.[state.currentTopicID]) {
          const storedCardIndex = state.cardsByCourseAndTopic[state.currentCourseID][state.currentTopicID]
            .findIndex(c => c.id === cardId);
          
          if (storedCardIndex !== -1) {
            state.cardsByCourseAndTopic[state.currentCourseID][state.currentTopicID][storedCardIndex].status = newStarredStatus;
          }
        }
      }
      
      // Update session storage
      try {
        sessionStorage.setItem("importantCards", JSON.stringify(state.importantCards));
      } catch (error) {
        console.error("Error saving important cards to session storage:", error);
      }
    },
    
    toggleTracking: (state) => {
      state.trackingEnabled = !state.trackingEnabled;
    },
    
    markCard: (state, action) => {
      if (state.showProgressSummary || state.sessionCards.length === 0) return;

      const card = state.sessionCards[state.currentIndex];
      state.cardProgress[card.id] = action.payload;
      
      // Update session storage
      try {
        sessionStorage.setItem("cardProgress", JSON.stringify(state.cardProgress));
      } catch (error) {
        console.error("Error saving card progress to session storage:", error);
      }

      // Move to next card
      state.currentIndex = (state.currentIndex + 1) % state.sessionCards.length;
      if (state.currentIndex === 0 && state.trackingEnabled) {
        state.showProgressSummary = true;
      }
    },
    
    resetProgress: (state) => {
      const topicCardIds = state.sessionCards.map((card) => card.id);
      topicCardIds.forEach((id) => {
        delete state.cardProgress[id];
      });

      try {
        sessionStorage.setItem("cardProgress", JSON.stringify(state.cardProgress));
      } catch (error) {
        console.error("Error saving card progress to session storage:", error);
      }
      
      state.showProgressSummary = false;
      state.currentIndex = 0;
    },
    
    toggleProgressSummary: (state) => {
      state.showProgressSummary = !state.showProgressSummary;
    },
    
    sortCardsByLearningStatus: (state) => {
      const sortedCards = [...state.sessionCards].sort((a, b) => {
        const statusA = state.cardProgress[a.id] || "notMarked";
        const statusB = state.cardProgress[b.id] || "notMarked";

        const priority = {
          yetToLearn: 0,
          notMarked: 1,
          known: 2,
        };

        return priority[statusA] - priority[statusB];
      });

      state.sessionCards = sortedCards;
      state.showProgressSummary = false;
      state.currentIndex = 0;
      state.flipped = false;
    },
    
    clearFlashcards: (state) => {
      state.cards = [];
      state.sessionCards = [];
      state.isLoading = false;
      state.error = null;
      state.currentIndex = 0;
      state.flipped = false;
    },
    
    clearCourseFlashcards: (state, action) => {
      const { courseID } = action.payload;
      
      // Remove flashcards for the specified course
      if (state.cardsByCourseAndTopic[courseID]) {
        delete state.cardsByCourseAndTopic[courseID];
      }

      // If the current course is being cleared, reset current state
      if (state.currentCourseID === courseID) {
        state.cards = [];
        state.sessionCards = [];
        state.currentIndex = 0;
        state.flipped = false;
        state.showProgressSummary = false;
        state.currentCourseID = null;
        state.currentTopicID = null;
      }
    },
    
    clearAllFlashcards: (state) => {
      // Reset everything except user preferences
      const { trackingEnabled } = state;
      Object.assign(state, {
        ...initialState,
        trackingEnabled,
      });
    }
  },
  
  extraReducers: (builder) => {
    builder
      // Handle fetchFlashcards cases
      .addCase(fetchFlashcards.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchFlashcards.fulfilled, (state, action) => {
        const { cards, courseID, topicID, fromCache } = action.payload;
        state.isLoading = false;
        state.error = null;
        state.currentCourseID = courseID;
        state.currentTopicID = topicID;

        // If data came from cache, we just need to update the current cards
        if (fromCache) {
          state.cards = cards;
          
          // Format cards for session display
          const formattedCards = cards.map(card => ({
            id: card.id,
            question: card.question,
            answer: card.answer,
            status: card.status || false
          }));
          
          // Update starred state for these cards
          formattedCards.forEach(card => {
            if (state.starred[card.id] === undefined) {
              state.starred[card.id] = card.status || false;
            }
          });
          
          state.sessionCards = formattedCards;
          state.currentIndex = 0;
          state.flipped = false;
          state.showProgressSummary = false;
          return;
        }
        
        // If this is new data from API, store it in nested structure
        if (!state.cardsByCourseAndTopic[courseID]) {
          state.cardsByCourseAndTopic[courseID] = {};
        }
        state.cardsByCourseAndTopic[courseID][topicID] = cards;

        // Update current cards
        state.cards = cards;

        // Initialize the starred state based on the flashcardStatus from API
        cards.forEach((card) => {
          if (state.starred[card.id] === undefined) {
            state.starred[card.id] = card.status || false;
          }
        });

        // Format cards for session display
        const formattedCards = cards.map(card => ({
          id: card.id,
          question: card.question,
          answer: card.answer,
          status: card.status || false
        }));
        
        // Sort cards - important ones first
        const importantCards = formattedCards.filter(card => state.starred[card.id]);
        const regularCards = formattedCards.filter(card => !state.starred[card.id]);
        
        state.sessionCards = [...importantCards, ...regularCards];
        state.currentIndex = 0;
        state.flipped = false;
        state.showProgressSummary = false;
      })
      .addCase(fetchFlashcards.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to fetch flashcards";
        console.error("Flashcards fetch error:", action.payload);
      })
      
      // Handle markFlashcardImportant cases
      .addCase(markFlashcardImportant.pending, (state) => {
        state.markingImportant = true;
        state.markImportantError = null;
      })

      
      .addCase(markFlashcardImportant.fulfilled, (state, action) => {
        state.markingImportant = false;
        const { id, status, courseID, topicID } = action.payload;
        
        // Update starred state
        state.starred[id] = status;
        
        // Update importantCards list
        if (status) {
          const card = state.sessionCards.find(c => c.id === id);
          if (card && !state.importantCards.some(c => c.id === id)) {
            state.importantCards.push(card);
          }
        }else {
          state.importantCards = state.importantCards.filter(c => c.id !== id);
        }
        
        // Update card in cardsByCourseAndTopic
        if (state.cardsByCourseAndTopic[courseID]?.[topicID]) {
          const cardIndex = state.cardsByCourseAndTopic[courseID][topicID]
            .findIndex(c => c.id === id);
            
           if (cardIndex !== -1) {
            state.cardsByCourseAndTopic[courseID][topicID][cardIndex].status = status;
          }
        }
        
        // Update current cards if this is for the current topic
        if (courseID === state.currentCourseID && topicID === state.currentTopicID) {
          const cardIndex = state.cards.findIndex(c => c.id === id);
          if (cardIndex !== -1) {
            state.cards[cardIndex].status = status;
          }
          
          // Update in session cards too
          const sessionCardIndex = state.sessionCards.findIndex(c => c.id === id);
          if (sessionCardIndex !== -1) {
            state.sessionCards[sessionCardIndex].status = status;
          }
        }
        
        // Update session storage
        try {
          sessionStorage.setItem("importantCards", JSON.stringify(state.importantCards));
        } catch (error) {
          console.error("Error saving important cards to session storage:", error);
        }
      })
      .addCase(markFlashcardImportant.rejected, (state, action) => {
        state.markingImportant = false;
        state.markImportantError = action.payload || "Failed to mark flashcard as important";
        console.error("Mark important error:", action.payload);
      });
  },
});

export const {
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
} = flashcardsSlice.actions;

export default flashcardsSlice.reducer;