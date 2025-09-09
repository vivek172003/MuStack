import React, { useState, useEffect } from "react";
import {
  FaTimes,
  FaLock,
  FaRegSquarePlus,
  FaAngleDown,
  CheckCircle,
} from "../../assets/AssetsImport";
import { useSelector, useDispatch } from "react-redux";
import PropTypes from "prop-types";
import { createNote } from "../../redux/NotesSlice";
import {
  validateForumText1,
  validateForumTextDescription,
} from "../../inputvalidation";
import { toast } from "react-toastify";

const AddNotes = ({ onNoteAdded }) => {
  const dispatch = useDispatch();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [titleError, setTitleError] = useState("");
  const [contentError, setContentError] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [isTopicOpen, setIsTopicOpen] = useState(false);

  const isEnrolled = useSelector((state) => state.courses.isEnrolled);
  const selectedCourseFromStore = useSelector(
    (state) => state.courses.selectedCourse
  );
  const selectedTopicFromStore = useSelector(
    (state) => state.courses.selectedTopic
  );
  const sessionID = useSelector((state) => state.auth.user?.sessionID);
  const topicsByCourse = useSelector((state) => state.topics.topicsByCourse);
  const loading = useSelector(
    (state) => state.topics.loading || state.notes.loading
  );
  const topicsError = useSelector((state) => state.topics.error);
  const notesError = useSelector((state) => state.notes.error);

  const user = useSelector((state) => state.auth.user);
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const AddNewNotes = userFunctionIDs.includes(25); // Add Notes

  // Automatically set selected course from Redux
  useEffect(() => {
    const courseID = selectedCourseFromStore?.courseID;
    if (courseID) {
      setSelectedCourse(courseID.toString());
    } else {
      setSelectedCourse("");
    }
  }, [selectedCourseFromStore]);

  // Sync selected topic with store
  useEffect(() => {
    const topicID = selectedTopicFromStore?.topicID;
    if (
      selectedCourse &&
      topicID &&
      topicsByCourse[selectedCourse]?.length > 0
    ) {
      const topicExists = topicsByCourse[selectedCourse].some(
        (topic) => topic.topicId === topicID
      );
      if (topicExists) {
        setSelectedTopic(topicID.toString());
      } else {
        setSelectedTopic("");
      }
    }
  }, [selectedCourseFromStore, selectedTopicFromStore, selectedCourse, topicsByCourse]);

  // Log errors
  useEffect(() => {
    if (topicsError) {
      console.error(`Failed to load topics: ${topicsError}`);
    }
    if (notesError) {
      console.error(`Note operation failed: ${notesError}`);
    }
  }, [topicsError, notesError]);

  const handleTitleChange = (e) => {
    let newTitle = e.target.value;
    newTitle = newTitle.replace(/^\s+/, ""); // Remove leading whitespace
    newTitle = newTitle.replace(/\s{2,}/g, " "); // Replace multiple spaces with single
    setTitle(newTitle);
    if (titleError) setTitleError("");
  };

  const handleContentChange = (e) => {
    let newContent = e.target.value;
    newContent = newContent.replace(/^\s+/, ""); // Remove leading whitespace
    newContent = newContent.replace(/\s{2,}/g, " "); // Replace multiple spaces with single
    setContent(newContent);
    if (contentError) setContentError("");
  };

  const validateFields = () => {
    setTitleError("");
    setContentError("");

    const titleValidation = validateForumText1(title, 5, 50);
    if (!titleValidation.valid) {
      setTitleError(titleValidation.message);
      toast.error(titleValidation.message, {
        position: "top-right",
        autoClose: 3000,
      });
      return { valid: false };
    }

    const contentValidation = validateForumTextDescription(content, 10, 200);
    if (!contentValidation.valid) {
      setContentError(contentValidation.message);
      toast.error(contentValidation.message, {
        position: "top-right",
        autoClose: 3000,
      });
      return { valid: false };
    }

    return {
      valid: true,
      normalizedTitle: titleValidation.normalizedText,
      normalizedContent: contentValidation.normalizedText,
    };
  };

  const handleSave = async () => {
    if (!isEnrolled) {
      toast.warning("Please enroll in a course to add notes.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    if (!sessionID) {
      toast.error("Session expired. Please log in again.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    if (!selectedCourse) {
      toast.warning("No enrolled course found. Please enroll in a course.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    if (!selectedTopic) {
      toast.warning("Please select a topic for your note.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const validation = validateFields();
    if (!validation) return;

    try {
      const selectedTopicData = topicsByCourse[selectedCourse]?.find(
        (t) => t.topicId === parseInt(selectedTopic)
      );
      if (!selectedTopicData) {
        toast.error("Selected topic not found", {
          position: "top-right",
          autoClose: 3000,
        });
        throw new Error("Selected topic not found");
      }

      const noteData = {
        courseId: parseInt(selectedCourse),
        topicId: parseInt(selectedTopic),
        noteTitle: validation.normalizedTitle,
        noteText: validation.normalizedContent,
      };

      const responseData = await dispatch(
        createNote({ noteData, sessionID })
      ).unwrap();

      const newNote = {
        noteId:
          responseData.responseBody.noteId ||
          responseData.responseBody.topics?.noteDetails?.noteId ||
          Date.now(),
        title: validation.normalizedTitle,
        content: validation.normalizedContent,
        topic: selectedTopicData.topicName,
        course: selectedCourseFromStore?.courseName || "Unknown Course",
        topicID: selectedTopicData.topicId,
        courseId: parseInt(selectedCourse),
        createdAt: new Date().toISOString(),
      };

      toast.success("Note created successfully!", {
        position: "top-right",
        autoClose: 3000,
      });

      if (onNoteAdded) {
        onNoteAdded(newNote);
      }

      resetForm();
    } catch (error) {
      console.error("Error creating note:", error);
      toast.error("Failed to create note", {
        position: "top-right",
        autoClose: 3000,
      });
    }
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setTitleError("");
    setContentError("");
    setSelectedTopic("");
    setIsEditing(false);
    setIsTopicOpen(false);
  };

  const handleTopicSelect = (topicId) => {
    setSelectedTopic(topicId);
    setIsTopicOpen(false);
  };

  const handleAddNote = () => {
    if (isEnrolled) {
      setTitle("");
      setContent("");
      setTitleError("");
      setContentError("");
      setSelectedTopic("");
      setIsEditing(true);
    } else {
      toast.warning("Please enroll in a course to add notes", {
        position: "top-right",
        autoClose: 3000,
      });
    }
  };

  const getSelectedTopicName = () => {
    if (!selectedTopic) return "Select Topic";
    const topic = topicsByCourse[selectedCourse]?.find(
      (t) => t.topicId === parseInt(selectedTopic)
    );
    return topic ? topic.topicName : "Select Topic";
  };

  return (
    <div className="w-full max-w-lg mt-2 mx-auto">
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <>
          {!isEnrolled && (
            <div className="mb-4 p-4 bg-gray-700 rounded-lg text-center">
              <FaLock className="mx-auto text-yellow-500 text-xl mb-2" />
              <p className="text-sm text-gray-300">
                Please enroll in a course to add personal notes
              </p>
            </div>
          )}

          <div className="flex justify-center mb-2">
            {AddNewNotes && (
              <button
                onClick={handleAddNote}
                className={`flex items-center gap-2 ${
                  isEnrolled
                    ? "bg-gray-900 text-white cursor-pointer"
                    : "bg-gray-600 text-gray-400 cursor-not-allowed"
                } px-4 py-2 rounded-lg transition-colors`}
              >
                <FaRegSquarePlus /> Add Note
              </button>
            )}
          </div>

          {isEditing && isEnrolled && (
            <div className="bg-gray-600 p-4 rounded-lg shadow-md relative">
              <button
                onClick={resetForm}
                className="absolute top-1 right-1 text-sm bg-red-500 p-1 rounded-full text-white hover:text-gray-300"
              >
                <FaTimes />
              </button>
              <div className="mb-4">
                <div className="relative w-full">
                  <button
                    onClick={() => setIsTopicOpen(!isTopicOpen)}
                    className={`text-white bg-gray-900 gap-2 font-medium rounded-lg text-sm px-4 py-2 text-center flex items-center w-full justify-between transition-all duration-200 ${
                      !selectedCourse || !topicsByCourse[selectedCourse]?.length
                        ? "opacity-50 cursor-not-allowed"
                        : ""
                    }`}
                    disabled={
                      !selectedCourse || !topicsByCourse[selectedCourse]?.length
                    }
                  >
                    {getSelectedTopicName()}
                    <FaAngleDown
                      className={`transition-transform ${
                        isTopicOpen ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </button>

                  {isTopicOpen &&
                    topicsByCourse[selectedCourse]?.length > 0 && (
                      <div className="absolute left-0 mt-2 z-10 divide-y divide-gray-100 rounded-lg shadow-lg w-full bg-gray-700">
                        <ul className="py-1 text-sm text-gray-200 max-h-40 overflow-y-auto">
                          {topicsByCourse[selectedCourse]
                            .filter((topic) => topic.isActive)
                            .map((topic) => (
                              <li key={topic.topicId}>
                                <button
                                  onClick={() =>
                                    handleTopicSelect(topic.topicId.toString())
                                  }
                                  className="block px-4 py-2 hover:bg-gray-600 hover:text-white w-full text-left"
                                >
                                  {topic.topicName}
                                </button>
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                </div>
              </div>

              <div className="mb-4">
                <input
                  type="text"
                  placeholder="Note Title"
                  className={`w-full p-3 border rounded-lg bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    titleError ? "border-red-500" : "border-gray-500"
                  }`}
                  value={title}
                  onChange={handleTitleChange}
                />
                {titleError && (
                  <p className="text-red-400 text-xs mt-1">{titleError}</p>
                )}
              </div>

              <div className="mb-4">
                <textarea
                  placeholder="Write your note..."
                  className={`resize-none w-full h-40 p-3 border rounded-lg bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    contentError ? "border-red-500" : "border-gray-500"
                  }`}
                  value={content}
                  onChange={handleContentChange}
                />
                {contentError && (
                  <p className="text-red-400 text-xs mt-1">{contentError}</p>
                )}
              </div>

              <button
                onClick={handleSave}
                disabled={!selectedTopic || !title || !content || loading}
                className={`absolute bottom-3 right-3 text-white rounded-full p-2 ${
                  !selectedTopic || !title || !content || loading
                    ? "bg-gray-500 cursor-not-allowed"
                    : "bg-green-500 hover:bg-green-600"
                } transition-colors`}
              >
                <CheckCircle className="w-5 h-5" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

AddNotes.propTypes = {
  onNoteAdded: PropTypes.func,
};

export default AddNotes;