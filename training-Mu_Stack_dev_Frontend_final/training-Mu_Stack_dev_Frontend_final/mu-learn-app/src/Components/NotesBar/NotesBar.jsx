import { ChevronRight, ChevronLeft, NotebookPen } from "lucide-react";
import PropTypes from "prop-types";
import React, { useState, useEffect, useRef } from "react";
import {
  FaTrash,
  FaEdit,
  FaEye,
  FaTimes,
  MdEdit,
} from "../../assets/AssetsImport";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  AddNotes,
  FilterNotesByCourse,
  FilterNotesByTopic,
} from "../../Components";
import { useSelector, useDispatch } from "react-redux";
import {
  fetchNotesByCourse,
  deleteNote,
  updateNote,
} from "../../redux/NotesSlice";
import { fetchTopicsByCourse } from "../../redux/TopicsSlice";
import { validateForumText } from "../../inputvalidation";

// Extract UI components to reduce complexity
const NoteEditModal = ({ editingNote, onCancel, onUpdate, loadingNotes, titleError, contentError, handleTitleChange, handleContentChange, hasChanges }) => (
  <div className="fixed inset-0 flex items-center justify-center backdrop-blur-md bg-opacity-50 z-50 p-4">
    <div className="bg-gray-700 rounded-lg shadow-xl w-[50rem] h-[37rem] flex flex-col">
      <div className="p-4 border-b border-gray-600 shrink-0 flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-white">Edit Note</h2>
        <button
          onClick={onCancel}
          className="bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded-lg text-sm transition-colors cursor-pointer"
          disabled={loadingNotes}
          aria-label="Close edit modal"
        >
          <FaTimes className="inline" size={14} />
        </button>
      </div>

      <div className="flex-1 p-4 overflow-hidden">
        <div className="bg-gray-800 p-4 rounded-lg text-gray-300 h-full flex flex-col">
          <div className="mb-3 shrink-0">
            <span className="text-base text-purple-300">Course:</span>
            <span className="ml-2 text-white text-lg font-medium break-words block">
              {editingNote.courseName}
            </span>
          </div>
          <div className="mb-3 shrink-0">
            <span className="text-base text-purple-300">Topic:</span>
            <span className="ml-2 text-white text-lg font-medium break-words block">
              {editingNote.topicName}
            </span>
          </div>
          <div className="mb-3 shrink-0">
            <span className="text-base text-purple-300">Title:</span>
            <input
              type="text"
              value={editingNote.title}
              onChange={handleTitleChange}
              className={`w-full mt-1 p-2 bg-gray-900 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 break-words ${
                titleError ? "border border-red-500" : ""
              }`}
              disabled={loadingNotes}
              aria-label="Note title"
            />
            {titleError && (
              <p className="text-red-500 text-xs mt-1">{titleError}</p>
            )}
          </div>
          <div className="mb-2 shrink-0">
            <span className="text-base text-purple-300">
              Description:
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            <textarea
              value={editingNote.content}
              onChange={handleContentChange}
              className={`w-full h-[85%] p-2 bg-gray-900 rounded-lg text-gray-300 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 break-words resize-none ${
                contentError ? "border border-red-500" : ""
              }`}
              disabled={loadingNotes}
              aria-label="Note content"
            />
            {contentError && (
              <p className="text-red-500 text-xs mt-1">
                {contentError}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-gray-600 shrink-0 flex justify-end">
        <button
          onClick={() => onUpdate(editingNote)}
          className={`${
            hasChanges && !titleError && !contentError && !loadingNotes
              ? "bg-blue-600 hover:bg-blue-700 text-white"
              : "bg-gray-600 text-gray-400 cursor-not-allowed"
          } px-2 py-1 rounded-lg text-sm transition-colors`}
          disabled={
            !hasChanges || titleError || contentError || loadingNotes
          }
          aria-label="Save changes"
        >
          {loadingNotes ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  </div>
);

const NoteViewModal = ({ viewingNote, onClose, onEdit, onDelete, isEnrolled, loadingNotes }) => (
  <div className="fixed inset-0 flex items-center justify-center backdrop-blur-md bg-opacity-50 z-50 p-4">
    <div className="bg-gray-700 rounded-lg shadow-xl w-[50rem] h-[37rem] flex flex-col">
      <div className="p-4 border-b border-gray-600 shrink-0 flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-white truncate">
          View Note
        </h2>
        <button
          onClick={onClose}
          className="bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded-lg text-sm transition-colors cursor-pointer"
          disabled={loadingNotes}
          aria-label="Close view modal"
        >
          <FaTimes className="inline" size={14} />
        </button>
      </div>

      <div className="flex-1 p-4 overflow-hidden">
        <div className="bg-gray-800 p-4 rounded-lg text-gray-300 h-full flex flex-col">
          <div className="mb-3 shrink-0">
            <span className="text-base text-purple-300">Course:</span>
            <span className="ml-2 text-white text-lg font-medium break-words block">
              {viewingNote.courseName}
            </span>
          </div>
          <div className="mb-3 shrink-0">
            <span className="text-base text-purple-300">Topic:</span>
            <span className="ml-2 text-white text-lg font-medium break-words block">
              {viewingNote.topicName}
            </span>
          </div>
          <div className="mb-3 shrink-0">
            <span className="text-base text-purple-300">Title:</span>
            <span className="ml-2 text-white text-xl font-medium break-words block">
              {viewingNote.title}
            </span>
          </div>
          <div className="mb-2 shrink-0">
            <span className="text-base text-purple-300">
              Description:
            </span>
          </div>
          <div className="flex-1 overflow-y-auto text-gray-300 text-lg break-words">
            {viewingNote.content}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-gray-600 shrink-0 flex justify-end gap-2">
        <button
          onClick={() => {
            if (isEnrolled) onEdit(viewingNote);
          }}
          className={`${
            isEnrolled
              ? "bg-green-600 hover:bg-green-700 text-white"
              : "bg-gray-600 text-gray-400 cursor-not-allowed"
          } px-2 py-1 rounded-lg text-sm transition-colors cursor-pointer`}
          disabled={!isEnrolled || loadingNotes}
          aria-label="Edit note"
        >
          <MdEdit className="inline mr-1" size={14} /> Edit
        </button>
        <button
          onClick={() => {
            if (isEnrolled) onDelete(viewingNote.noteId);
          }}
          className={`${
            isEnrolled
              ? "bg-red-600 hover:bg-red-700 text-white"
              : "bg-gray-600 text-gray-400 cursor-not-allowed"
          } px-2 py-1 rounded-lg text-sm transition-colors cursor-pointer`}
          disabled={!isEnrolled || loadingNotes}
          aria-label="Delete note"
        >
          <FaTrash className="inline mr-1" size={14} /> Delete
        </button>
      </div>
    </div>
  </div>
);

const DeleteConfirmModal = ({ onCancel, onConfirm, loadingNotes }) => (
  <div className="fixed inset-0 flex items-center justify-center backdrop-blur-md bg-opacity-50 z-50 p-4">
    <div className="bg-gray-700 rounded-lg shadow-xl w-96 p-6">
      <h3 className="text-lg font-semibold text-white mb-4">
        Confirm Delete
      </h3>
      <p className="text-gray-300 mb-6">
        Are you sure you want to delete this note? This action cannot be
        undone.
      </p>
      <div className="flex justify-end gap-4">
        <button
          onClick={onCancel}
          className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg transition-colors"
          disabled={loadingNotes}
          aria-label="Cancel delete"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
          disabled={loadingNotes}
          aria-label="Confirm delete"
        >
          {loadingNotes ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  </div>
);

const NoteList = ({ notes, onView, onEdit, onDelete, isEnrolled, loadingNotes, UpdateNotes, DeleteNotes }) => (
  <div className="mt-4 space-y-3">
    {notes.map((note) => (
      <div
        key={note.noteId}
        className="bg-gray-600 p-3 rounded-lg shadow-md flex justify-between items-center hover:bg-gray-550 transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-xs bg-purple-500 px-2 py-1 rounded-4xl text-gray-100 truncate">
              {note.courseName}
            </p>
            <p className="text-xs bg-yellow-500 px-2 py-1 rounded-4xl text-gray-100 truncate">
              {note.topicName}
            </p>
          </div>
          <h4 className="font-medium text-gray-300 truncate mt-1">
            {note.title}
          </h4>
          <p className="text-sm text-gray-400 truncate mt-1">
            {note.content}
          </p>
        </div>
        <div className="flex gap-2 ml-2">
          <button
            onClick={() => onView(note)}
            className="text-blue-400 hover:text-blue-300 p-1.5 rounded-full hover:bg-gray-700 transition-colors cursor-pointer"
            disabled={loadingNotes}
            title="View Note"
            aria-label={`View note ${note.title}`}
          >
            <FaEye size={16} />
          </button>
          {UpdateNotes && (
            <button
              onClick={() => onEdit(note)}
              className={`${
                isEnrolled
                  ? "text-green-500 hover:text-green-400"
                  : "text-gray-500"
              } p-1.5 rounded-full hover:bg-gray-700 transition-colors cursor-pointer`}
              disabled={loadingNotes || !isEnrolled}
              title="Edit Note"
              aria-label={`Edit note ${note.title}`}
            >
              <FaEdit size={16} />
            </button>
          )}
          {DeleteNotes && (
            <button
              onClick={() => onDelete(note.noteId)}
              className={`${
                isEnrolled
                  ? "text-red-500 hover:text-red-400"
                  : "text-gray-500"
              } p-1.5 rounded-full hover:bg-gray-700 transition-colors cursor-pointer`}
              disabled={loadingNotes || !isEnrolled}
              title="Delete Note"
              aria-label={`Delete note ${note.title}`}
            >
              <FaTrash size={16} />
            </button>
          )}
        </div>
      </div>
    ))}
  </div>
);

const EmptyNotesList = ({ selectedCourseId, selectedTopic, notesMessage }) => {
  const getEmptyMessage = () => {
    if (!selectedCourseId) {
      return "No notes created yet. Add one to get started!";
    } 
    if (selectedTopic) {
      return `No notes found for topic "${selectedTopic.topicName}" in the selected course.`;
    }
    return notesMessage || "No notes found for this course.";
  };

  return (
    <div className="text-center text-gray-400 mt-10 p-6 bg-gray-700 rounded-lg">
      <NotebookPen className="mx-auto text-gray-500 mb-3" size={32} />
      <p>{getEmptyMessage()}</p>
    </div>
  );
};

const NotesBar = ({ isOpen, setIsOpen }) => {
  const dispatch = useDispatch();
  const isEnrolled = useSelector((state) => state.courses.isEnrolled);
  const sessionID = useSelector((state) => state.auth.user?.sessionID);
  const notesByCourse = useSelector((state) => state.notes.notesByCourse);
  const topicsByCourse = useSelector((state) => state.topics.topicsByCourse);
  const selectedCourse = useSelector((state) => state.courses.selectedCourse);
  const loadingNotes = useSelector((state) => state.notes.loading);
  const loadingTopics = useSelector((state) => state.topics.loading);
  const errorNotes = useSelector((state) => state.notes.error);
  const errorTopics = useSelector((state) => state.topics.error);
  const notesMessage = useSelector((state) => state.notes.message);

  const [notes, setNotes] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [viewingNote, setViewingNote] = useState(null);
  const [editingNote, setEditingNote] = useState(null);
  const [initialNoteState, setInitialNoteState] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [titleError, setTitleError] = useState("");
  const [contentError, setContentError] = useState("");
  const toastShownRef = useRef({});

  // Fetch lock to prevent duplicate API calls
  const fetchLockRef = useRef({});

  const user = useSelector((state) => state.auth.user);
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const NotesAccess = userFunctionIDs.includes(54); // zastView Notes
  const UpdateNotes = userFunctionIDs.includes(55); // Update Notes
  const DeleteNotes = userFunctionIDs.includes(56); // Delete Notes

  // Extract data fetching logic to reduce main component complexity
  const fetchNotesAndTopics = (courseId) => {
    if (!courseId || !sessionID || !isEnrolled || fetchLockRef.current[courseId]) return;

    // Set fetch lock
    fetchLockRef.current[courseId] = true;

    // Fetch notes if not cached
    if (notesByCourse[courseId] === undefined) {
      dispatch(fetchNotesByCourse({ courseId, sessionID }));
    }

    // Fetch topics if not cached
    if (!topicsByCourse[courseId]) {
      dispatch(fetchTopicsByCourse({ courseId, sessionID }))
        .finally(() => {
          // Clear fetch lock after completion
          delete fetchLockRef.current[courseId];
        });
    } else {
      // Clear fetch lock if no fetch is needed
      delete fetchLockRef.current[courseId];
    }
  };

  // Sync selectedCourseId with Redux selectedCourse
  useEffect(() => {
    if (isOpen && selectedCourse?.courseID) {
      setSelectedCourseId(selectedCourse.courseID);
    } else if (!selectedCourse) {
      setSelectedCourseId(null);
    }
  }, [isOpen, selectedCourse]);

  // Fetch notes and topics when selectedCourseId changes
  useEffect(() => {
    if (!isOpen || !selectedCourseId) return;

    // Debounce fetch to prevent rapid triggers
    const debounceFetch = setTimeout(() => {
      fetchNotesAndTopics(selectedCourseId);
    }, 100); // 100ms debounce

    return () => {
      clearTimeout(debounceFetch);
    };
  }, [isOpen, selectedCourseId, sessionID, isEnrolled, notesByCourse, topicsByCourse, dispatch]);

  // Filter notes by course and topic
  useEffect(() => {
    if (selectedCourseId && notesByCourse[selectedCourseId] !== undefined) {
      let filteredNotes = notesByCourse[selectedCourseId];
      
      // Filter by active topics
      if (topicsByCourse[selectedCourseId]) {
        const activeTopicIds = topicsByCourse[selectedCourseId]
          .filter((topic) => topic.isActive)
          .map((topic) => topic.topicId);
        filteredNotes = filteredNotes.filter((note) =>
          activeTopicIds.includes(note.topicID)
        );
      }
      
      // Filter by selected topic
      if (selectedTopic) {
        filteredNotes = filteredNotes.filter(
          (note) => note.topicID === selectedTopic.topicId
        );
      }
      
      setNotes(filteredNotes);
      
      // Show toast only once per course
      if (filteredNotes.length === 0 && !toastShownRef.current[selectedCourseId]) {
        toastShownRef.current[selectedCourseId] = true;
      }
    } else {
      setNotes([]);
    }
    
    return () => {
      if (selectedCourseId) {
        toastShownRef.current[selectedCourseId] = false;
      }
    };
  }, [selectedCourseId, selectedTopic, notesByCourse, topicsByCourse, notesMessage]);

  // Display errors
  useEffect(() => {
    if (errorNotes) {
      toast.error(`Failed to load notes: ${errorNotes}`);
    }
    if (errorTopics) {
      toast.error(`Failed to load topics: ${errorTopics}`);
    }
  }, [errorNotes, errorTopics]);

  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    setEditingNote((prev) => ({
      ...prev,
      title: newTitle,
    }));
    
    const titleValidation = validateForumText(newTitle);
    setTitleError(titleValidation.valid ? "" : titleValidation.message);
    
    checkForChanges(newTitle, editingNote.content);
  };

  const handleContentChange = (e) => {
    const newContent = e.target.value;
    setEditingNote((prev) => ({
      ...prev,
      content: newContent,
    }));
    
    const contentValidation = validateForumText(newContent);
    setContentError(contentValidation.valid ? "" : contentValidation.message);
    
    checkForChanges(editingNote.title, newContent);
  };

  // Extracted to reduce complexity
  const checkForChanges = (title, content) => {
    if (!initialNoteState) return;
    
    const trimmedNewTitle = title.trim();
    const trimmedInitialTitle = initialNoteState.title.trim();
    const trimmedNewContent = content.trim();
    const trimmedInitialContent = initialNoteState.content.trim();
    
    setHasChanges(
      trimmedNewTitle !== trimmedInitialTitle ||
      trimmedNewContent !== trimmedInitialContent
    );
  };

  const validateNoteFields = () => {
    setTitleError("");
    setContentError("");

    const titleValidation = validateForumText(editingNote.title);
    if (!titleValidation.valid) {
      setTitleError(titleValidation.message);
      return null;
    }

    const contentValidation = validateForumText(editingNote.content);
    if (!contentValidation.valid) {
      setContentError(contentValidation.message);
      return null;
    }

    return {
      normalizedTitle: titleValidation.normalizedText,
      normalizedContent: contentValidation.normalizedText,
    };
  };

  const handleCourseSelect = (courseID) => {
    setSelectedCourseId(courseID);
    setSelectedTopic(null);
  };

  const handleTopicSelect = (topic) => {
    setSelectedTopic(topic);
  };

  const handleClearTopic = () => {
    setSelectedTopic(null);
  };

  const handleDeleteNote = (noteId) => {
    if (!isEnrolled) return;
    setShowDeleteConfirm(noteId);
  };

  const confirmDelete = async () => {
    try {
      await dispatch(deleteNote({ noteId: showDeleteConfirm, sessionID })).unwrap();
      if (viewingNote?.noteId === showDeleteConfirm) setViewingNote(null);
      toast.success("Note deleted successfully");
    } catch (error) {
      console.error("Error deleting note:", error);
      toast.error("Failed to delete note");
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  const handleUpdateNote = async (updatedNote) => {
    if (!isEnrolled || !hasChanges) return;

    const validation = validateNoteFields();
    if (!validation) return;

    try {
      const noteToUpdate = {
        ...updatedNote,
        noteTitle: validation.normalizedTitle,
        note_text: validation.normalizedText,
      };
      await dispatch(
        updateNote({ updatedNote: noteToUpdate, sessionID })
      ).unwrap();
      setEditingNote(null);
      setHasChanges(false);
      toast.success("Note updated successfully");
    } catch (error) {
      console.error("Error updating note:", error);
      toast.error("Failed to update note");
    }
  };

  const handleEditNote = (note) => {
    if (!isEnrolled) return;
    setTitleError("");
    setContentError("");
    setEditingNote(note);
    setInitialNoteState({ title: note.title, content: note.content });
    setHasChanges(false);
    setViewingNote(null);
  };

  // Extracted ternary operation into independent statements
  let notesContent;
  if (loadingNotes) {
    notesContent = (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  } else if (notes.length > 0) {
    notesContent = (
      <NoteList 
        notes={notes}
        onView={setViewingNote}
        onEdit={handleEditNote}
        onDelete={handleDeleteNote}
        isEnrolled={isEnrolled}
        loadingNotes={loadingNotes}
        UpdateNotes={UpdateNotes}
        DeleteNotes={DeleteNotes}
      />
    );
  } else {
    notesContent = (
      <EmptyNotesList 
        selectedCourseId={selectedCourseId}
        selectedTopic={selectedTopic}
        notesMessage={notesMessage}
      />
    );
  }

  return (
    <aside
      className={`h-screen pt-15 bg-gray-800 text-white transition-all duration-300 relative overflow-hidden ${
        isOpen ? "w-[380px]" : "w-14"
      }`}
    >
      <div className="h-full flex flex-col overflow-y-auto">
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="dark"
        />

        {NotesAccess && (
          <>
            <div className="flex items-center p-4 shrink-0">
              {isOpen ? (
                <h1 className="text-gray-400 text-2xl">
                  Personal <span className="text-purple-500">Notes</span>
                </h1>
              ) : (
                <NotebookPen
                  className="text-gray-400 text-3xl cursor-pointer"
                  onClick={() => setIsOpen(!isOpen)}
                />
              )}
            </div>
            <hr className="border-gray-600" />

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="absolute cursor-pointer border-r-1 border-gray-50 top-1/2 w-5.5 h-20 bg-gray-700 rounded-r-md z-10"
              aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
            >
              {isOpen ? <ChevronRight /> : <ChevronLeft />}
            </button>

            {!isOpen && (
              <div className="flex items-center justify-end mb-16 h-full">
                <p
                  className="text-gray-400 text-2xl font-semibold tracking-wide"
                  style={{
                    writingMode: "vertical-rl",
                    transform: "rotate(180deg)",
                    whiteSpace: "nowrap",
                  }}
                >
                  Personal <span className="text-purple-500">Notes</span>
                </p>
              </div>
            )}
          </>
        )}

        {isOpen && (
          <div className="flex flex-col px-4 pb-4">
            <div className="shrink-0 flex flex-col items-center justify-center">
              <h1 className="text-gray79-400 text-lg text-center mt-2">
                Filter<span className="text-purple-500 ml-1">Notes</span>
              </h1>

              <div className="flex text-center justify-center p-2 w-full">
                <FilterNotesByCourse onCourseSelect={handleCourseSelect} />
              </div>

              {selectedCourseId && (
                <div className="flex text-center justify-center p-2 w-full">
                  {loadingTopics ? (
                    <p className="text-gray-400">Loading topics...</p>
                  ) : (
                    <FilterNotesByTopic
                      courseId={selectedCourseId}
                      onTopicSelect={handleTopicSelect}
                      onClearTopic={handleClearTopic}
                      selectedTopic={selectedTopic}
                    />
                  )}
                </div>
              )}
              <hr className="border-gray-600 w-full my-2" />

              <div className="flex text-center justify-center w-full">
                <AddNotes />
              </div>

              {notes.length > 0 && (
                <h2 className="text-xl font-semibold mt-5 text-white">
                  Your Notes
                </h2>
              )}
            </div>

            <div className="pb-4">
              {notesContent}
            </div>
          </div>
        )}

        {viewingNote && (
          <NoteViewModal 
            viewingNote={viewingNote}
            onClose={() => setViewingNote(null)}
            onEdit={handleEditNote}
            onDelete={handleDeleteNote}
            isEnrolled={isEnrolled}
            loadingNotes={loadingNotes}
          />
        )}

        {editingNote && (
          <NoteEditModal 
            editingNote={editingNote}
            onCancel={() => {
              setEditingNote(null);
              setHasChanges(false);
            }}
            onUpdate={handleUpdateNote}
            loadingNotes={loadingNotes}
            titleError={titleError}
            contentError={contentError}
            handleTitleChange={handleTitleChange}
            handleContentChange={handleContentChange}
            hasChanges={hasChanges}
          />
        )}

        {showDeleteConfirm && (
          <DeleteConfirmModal 
            onCancel={() => setShowDeleteConfirm(null)}
            onConfirm={confirmDelete}
            loadingNotes={loadingNotes}
          />
        )}
      </div>
    </aside>
  );
};

// Main component
NotesBar.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  setIsOpen: PropTypes.func.isRequired,
};

// Note Edit Modal
NoteEditModal.propTypes = {
  editingNote: PropTypes.object.isRequired,
  onCancel: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  loadingNotes: PropTypes.bool.isRequired,
  titleError: PropTypes.string.isRequired,
  contentError: PropTypes.string.isRequired,
  handleTitleChange: PropTypes.func.isRequired,
  handleContentChange: PropTypes.func.isRequired,
  hasChanges: PropTypes.bool.isRequired
};

// Note View Modal
NoteViewModal.propTypes = {
  viewingNote: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  isEnrolled: PropTypes.bool.isRequired,
  loadingNotes: PropTypes.bool.isRequired
};

// Delete Confirm Modal
DeleteConfirmModal.propTypes = {
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  loadingNotes: PropTypes.bool.isRequired
};

// Note List
NoteList.propTypes = {
  notes: PropTypes.array.isRequired,
  onView: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  isEnrolled: PropTypes.bool.isRequired,
  loadingNotes: PropTypes.bool.isRequired,
  UpdateNotes: PropTypes.bool,
  DeleteNotes: PropTypes.bool
};

// Empty Notes List
EmptyNotesList.propTypes = {
  selectedCourseId: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number,
    PropTypes.null
  ]),
  selectedTopic: PropTypes.object,
  notesMessage: PropTypes.string
};

export default NotesBar;