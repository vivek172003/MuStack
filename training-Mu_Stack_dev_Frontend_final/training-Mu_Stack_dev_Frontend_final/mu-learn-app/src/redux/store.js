import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage"; // defaults to localStorage
import courseReducer from "./courseSlice";
import authReducer from "./authSlice";
import adminSidebarReducer from "./AdminSidebarslice";
import flashcardsReducer from "./flashcardsSlice";
import knowledgeTestReducer from "./knowledgeTestSlice";
import finalQuizReducer from "./finalQuizSlice";
import attemptSnapshotReducer from "./attemptSnapshotSlice";
import forumReducer from "./forumSlice";
import notificationSliceReducer from "./notificationSlice";
import employeeReducer from "./employeeSlice";
import requestReducer from "./requestEmpSlice";
import { enableMapSet } from "immer";
import notesReducer from "./NotesSlice";
import topicsReducer from "./TopicsSlice";
import optedReducer from "./optedSlice";
import topRatedReducer from "./topRatedSlice";
import roleTasksSlice from "./roleTasksSlice";
import referenceMaterialReducer from "./ReferenceMaterialSlice";
import adminReferenceMaterialReducer from "./AdminReferencematerialslice";
import questionsReducer from "./questionsSlice";

enableMapSet();

// Persist config for notes and topics
const persistConfig = {
  key: "root",
  storage,
  whitelist: ["notes", "topics"], // Only persist notes and topics
};

// Combine reducers
const rootReducer = combineReducers({
  courses: courseReducer,
  auth: authReducer,
  adminSidebar: adminSidebarReducer,
  flashcards: flashcardsReducer,
  knowledgeTest: knowledgeTestReducer,
  finalQuiz: finalQuizReducer,
  quizAttempt: attemptSnapshotReducer,
  notification: notificationSliceReducer,
  optedCourses: optedReducer,
  notes: notesReducer,
  topics: topicsReducer,
  topRatedCourses: topRatedReducer,
  employees: employeeReducer,
  request: requestReducer,
  forum: forumReducer,
  roleTasks: roleTasksSlice,
  referenceMaterial: referenceMaterialReducer,
  referenceMaterials: adminReferenceMaterialReducer,
  questions: questionsReducer,
});

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);
// Create persistor
const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["persist/PERSIST", "persist/REHYDRATE"],
      },
    }),
});

export const persistor = persistStore(store);
export default store;
