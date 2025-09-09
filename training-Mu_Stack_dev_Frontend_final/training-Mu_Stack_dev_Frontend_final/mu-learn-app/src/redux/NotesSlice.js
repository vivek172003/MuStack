import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-toastify";

// Validate note input locally
const validateNoteInput = (value, fieldName) => {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return `${fieldName} is required`;
  }
  if (trimmedValue.length < 3) {
    return `${fieldName} must be at least 3 characters long`;
  }
  return "";
};

// Fetch notes by course ID
export const fetchNotesByCourse = createAsyncThunk(
  "notes/fetchNotesByCourse",
  async ({ courseId, sessionID }, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_ADD_NOTES}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
          params: { courseId },
        }
      );
      console.log("fetchNotesByCourse raw response:", response.data);
      return { courseId, notes: response.data.responseBody || [], message: response.data.message };
    } catch (error) {
      console.error("Error fetching notes by course:", error);
      return rejectWithValue(error.message);
    }
  }
);

// Create a note
export const createNote = createAsyncThunk(
  "notes/createNote",
  async ({ noteData, sessionID }, { rejectWithValue }) => {
    // Local validation
    const titleError = validateNoteInput(noteData.noteTitle, "Note title");
    const textError = validateNoteInput(noteData.noteText, "Note text");
    if (titleError || textError) {
      const errorMessage = titleError || textError;
      toast.error(errorMessage);
      return rejectWithValue(errorMessage);
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_ADD_NOTES}`,
        noteData,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      console.log("createNote response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Error creating note:", error);
      const errorMessage = error.response?.data?.message || error.message;
      toast.error(errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Update a note
export const updateNote = createAsyncThunk(
  "notes/updateNote",
  async ({ updatedNote, sessionID }, { rejectWithValue }) => {
    // Local validation for updated fields
    if (updatedNote.title) {
      const titleError = validateNoteInput(updatedNote.title, "Note title");
      if (titleError) {
        toast.error(titleError);
        return rejectWithValue(titleError);
      }
    }
    if (updatedNote.content) {
      const textError = validateNoteInput(updatedNote.content, "Note text");
      if (textError) {
        toast.error(textError);
        return rejectWithValue(textError);
      }
    }

    try {
      await axios.put(
        `${import.meta.env.VITE_API_ADD_NOTES}`,
        {
          noteId: updatedNote.noteId,
          noteTitle: updatedNote.title,
          noteText: updatedNote.content,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      return updatedNote;
    } catch (error) {
      console.error("Error updating note:", error);
      const errorMessage = error.response?.data?.message || error.message;
      toast.error(errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Delete a note
export const deleteNote = createAsyncThunk(
  "notes/deleteNote",
  async ({ noteId, sessionID }, { rejectWithValue }) => {
    try {
      await axios.delete(`${import.meta.env.VITE_API_ADD_NOTES}`, {
        params: { noteId },
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });
      return noteId;
    } catch (error) {
      console.error("Error deleting note:", error);
      const errorMessage = error.response?.data?.message || error.message;
      toast.error(errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Helper function to normalize a single note
const normalizeNote = (note, topic, course, courseId) => {
  if (!note.noteId) {
    console.warn("fetchNotesByCourse: Missing note.noteId", note);
  }
  return {
    noteId: note.noteId || Date.now(),
    title: note.noteTitle || "",
    content: note.noteText || "",
    courseID: course.courseId || courseId,
    courseName: course.courseName || "Unknown Course",
    topicID: topic.topicId,
    topicName: topic.topicName || "Unknown Topic",
  };
};

// Helper function to process topic note details
const processTopicNotes = (topic, course, courseId) => {
  if (!topic?.noteDetails) {
    console.warn("fetchNotesByCourse: Missing topic.noteDetails", topic);
    return [];
  }
  const noteDetails = Array.isArray(topic.noteDetails) ? topic.noteDetails : [];
  return noteDetails.map((note) => normalizeNote(note, topic, course, courseId));
};

// Helper function to process course topics
const processCourseNotes = (course, courseId) => {
  if (!course?.topics) {
    console.warn("fetchNotesByCourse: Missing course.topics", course);
    return [];
  }
  const topics = Array.isArray(course.topics) ? course.topics : [];
  return topics.flatMap((topic) => processTopicNotes(topic, course, courseId));
};

// Helper function to normalize notes payload
const normalizeNotesArray = (notes) => {
  if (Array.isArray(notes)) {
    return notes;
  }
  if (notes && typeof notes === "object" && notes.course) {
    return [notes];
  }
  if (notes && typeof notes === "object") {
    return Object.values(notes).filter((item) => typeof item === "object");
  }
  console.warn("fetchNotesByCourse: Invalid notes structure, defaulting to []");
  return [];
};

const notesSlice = createSlice({
  name: "notes",
  initialState: {
    notesByCourse: {},
    loading: false,
    error: null,
    message: null,
  },
  reducers: {
    clearNotes: (state) => {
      state.notesByCourse = {};
      state.loading = false;
      state.error = null;
      state.message = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch Notes by Course
    builder
      .addCase(fetchNotesByCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      })
      .addCase(fetchNotesByCourse.fulfilled, (state, action) => {
        const { courseId, notes, message } = action.payload;
        state.message = message;
        console.log("fetchNotesByCourse notes payload:", notes);

        // Normalize the notes payload into an array
        const notesArray = normalizeNotesArray(notes);

        // Process all courses to get a flat array of notes
        state.notesByCourse[courseId] = notesArray.flatMap((course) =>
          processCourseNotes(course, courseId)
        );

        console.log(
          "fetchNotesByCourse updated notesByCourse:",
          state.notesByCourse[courseId]
        );
        state.loading = false;
      })
      .addCase(fetchNotesByCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.message = null;
      });

    // Create Note
    builder
      .addCase(createNote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createNote.fulfilled, (state, action) => {
        const { responseBody } = action.payload;
        const courseId = responseBody.courseId;
        const courseName = responseBody.courseName;
        
        if (!state.notesByCourse[courseId]) {
          state.notesByCourse[courseId] = [];
        }
        
        // Handle the new response structure
        const noteDetails = responseBody.topics?.noteDetails;
        if (noteDetails) {
          const enrichedNote = {
            noteId: noteDetails.noteId,
            title: noteDetails.noteTitle,
            content: noteDetails.noteText,
            courseID: courseId,
            courseName: courseName || "Unknown Course",
            topicID: responseBody.topics.topicId,
            topicName: responseBody.topics.topicName || "Unknown Topic",
          };
          state.notesByCourse[courseId].unshift(enrichedNote);
        }
        
        state.loading = false;
      })
      .addCase(createNote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update Note
    builder
      .addCase(updateNote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateNote.fulfilled, (state, action) => {
        const updatedNote = action.payload;
        const courseId = updatedNote.courseID;
        if (state.notesByCourse[courseId]) {
          state.notesByCourse[courseId] = state.notesByCourse[courseId].map(
            (note) =>
              note.noteId === updatedNote.noteId
                ? {
                    ...note,
                    title: updatedNote.title,
                    content: updatedNote.content,
                  }
                : note
          );
        }
        state.loading = false;
      })
      .addCase(updateNote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Delete Note
    builder
      .addCase(deleteNote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteNote.fulfilled, (state, action) => {
        const noteId = action.payload;
        Object.keys(state.notesByCourse).forEach((courseId) => {
          state.notesByCourse[courseId] = state.notesByCourse[courseId].filter(
            (note) => note.noteId !== noteId
          );
          if (state.notesByCourse[courseId].length === 0) {
            state.notesByCourse[courseId] = []; // Keep empty array instead of deleting
            state.message = `No notes created for course ID ${courseId}`;
          }
        });
        state.loading = false;
      })
      .addCase(deleteNote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearNotes } = notesSlice.actions;
export default notesSlice.reducer;