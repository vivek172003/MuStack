import React, { useEffect, useState } from "react";
import Loader from "../../../Components/Loader/Loader";
import { FiPlusSquare } from "react-icons/fi";
import AddQuestionTemplate from "./AddQuestionTemplate/AddQuestionTemplate";
import QuestionFilters from "./QuestionFilters/QuestionFilters";
import QuestionsTable from "./QuestionsTable";
import ViewQuestionModal from "./ViewQuestionModal";
import { useSelector, useDispatch } from "react-redux";
import EditQuestionTemplate from "./EditQuestionTemplate";
import StatusConfirmationModal from "./StatusConfirmationModal";
import {
  fetchCoursesAndTopics,
  fetchQuestionsByCourse,
  addQuestions,
  updateQuestion,
  toggleQuestionStatus as toggleQuestionStatusAction,
  selectQuestionsByCourse,
  selectFilteredQuestions,
  selectMetadataLoaded,
  selectCourseQuestionsLoaded,
  setCurrentCourse,
} from "../../../redux/questionsSlice";
import { toast } from "react-toastify";

const QuestionBank = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  // Redux state
  const courses = useSelector((state) => state.questions.courses);
  const topics = useSelector((state) => state.questions.topics);
  const questionTypes = useSelector((state) => state.questions.questionTypes);
  const loading = useSelector((state) => state.questions.loading);
  const error = useSelector((state) => state.questions.error);
  const metadataLoaded = useSelector(selectMetadataLoaded);

  // Local state
  const [activeView, setActiveView] = useState("active");
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editQuestion, setEditQuestion] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(false);

  // Filter state
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [selectedQuestionType, setSelectedQuestionType] = useState("");
  const [searchText, setSearchText] = useState("");

  // Get questions using selectors
  const allQuestions = useSelector((state) =>
    selectQuestionsByCourse(state, selectedCourse)
  );

  const filteredQuestions = useSelector((state) =>
    selectFilteredQuestions(state, {
      courseID: selectedCourse,
      topicID: selectedTopic,
      questionTypeID: selectedQuestionType,
      activeView,
      searchText,
    })
  );

  // Check if selected course's questions are loaded
  const courseQuestionsLoaded = useSelector((state) =>
    selectCourseQuestionsLoaded(state, selectedCourse)
  );

  // Fetch courses and question types on component mount - only if not already loaded
  useEffect(() => {
    if (user?.sessionID && !metadataLoaded) {
      dispatch(fetchCoursesAndTopics())
        .unwrap()
        .catch((err) => {
          console.error(
            "Failed to load initial data. Please refresh the page.",
            err
          );
        });
    }
  }, [dispatch, user?.sessionID, metadataLoaded]);

  // Fetch questions when selected course changes - only if not already loaded
  useEffect(() => {
    if (!selectedCourse || !user?.sessionID) {
      return;
    }

    // Update current course in Redux
    dispatch(setCurrentCourse(selectedCourse));

    // Only fetch questions if they haven't been loaded for this course yet
    if (!courseQuestionsLoaded) {
      dispatch(fetchQuestionsByCourse(selectedCourse))
        .unwrap()
        .catch((err) => {
          console.error(
            "Failed to load questions data. Please try again.",
            err
          );
        });
    }
  }, [dispatch, selectedCourse, user?.sessionID, courseQuestionsLoaded]);

  // Helper functions
  const getCorrectAnswer = (questionID) => {
    const question = allQuestions.find((q) => q.questionID === questionID);

    if (question?.options?.length > 0) {
      const correctOption = question.options.find(
        (option) => option.isCorrect === true
      );
      return correctOption
        ? correctOption.optionContent
        : "No correct answer found";
    }

    return "No options available";
  };

  const getCourseName = (courseID) => {
    if (!courseID) return "No course assigned";

    const course = courses.find((c) => String(c.courseID) === String(courseID));
    return course?.courseName || `Course (ID: ${courseID})`;
  };

  const getTopicName = (topicID, questionData = null) => {
    // If we have questionData and it has topicName, use that directly
    if (questionData?.topicName) {
      return questionData.topicName;
    }

    // Fallback to looking up in the topics array
    if (!topicID) {
      console.warn("getTopicName: No topicID provided");
      return "No topic assigned";
    }

    const topic = topics.find((t) => String(t.topicID) === String(topicID));
    if (!topic) {
      console.warn(`getTopicName: Topic with ID ${topicID} not found`);
      return `Topic (ID: ${topicID})`;
    }

    return topic.topicName;
  };

  const getQuestionTypeName = (questionID) => {
    const question = allQuestions.find(
      (q) => String(q.questionID) === String(questionID)
    );

    if (!question) {
      console.warn(
        `getQuestionTypeName: Question with ID ${questionID} not found`
      );
      return "No question type";
    }

    if (question.questionTypeDescription) {
      return question.questionTypeDescription;
    }

    const questionType = questionTypes.find(
      (qt) => String(qt.questionTypeID) === String(question.questionTypeID)
    );
    if (!questionType) {
      console.warn(
        `getQuestionTypeName: Question type with ID ${question.questionTypeID} not found`
      );
      return `Type (ID: ${question.questionTypeID})`;
    }

    return questionType.questionTypeDescription;
  };

  const getQuestionTypeDescription = (typeId) => {
    if (!typeId) {
      console.warn("getQuestionTypeDescription: No typeId provided");
      return "No question type";
    }

    const type = questionTypes.find(
      (t) => String(t.questionTypeID) === String(typeId)
    );
    if (!type) {
      console.warn(
        `getQuestionTypeDescription: Question type with ID ${typeId} not found`
      );
      return `Type (ID: ${typeId})`;
    }

    return type.questionTypeDescription;
  };

  const handleSearchChange = (value) => {
    setSearchText(value);
  };

  const handleSubmitQuestions = async (questions) => {
    if (questions.length === 0) {
      console.error("No questions to submit");
      return false;
    }

    try {
      await dispatch(addQuestions(questions)).unwrap();
      toast.success(`${questions.length} questions added successfully!`);
      return true;
    } catch (error) {
      console.error(error || "An error occurred while creating questions");
      throw error;
    }
  };

  const handleEdit = (questionID) => {
    const questionToEdit = allQuestions.find(
      (q) => q.questionID === questionID
    );
    if (questionToEdit) {
      setEditQuestion(questionToEdit);
      setIsEditModalOpen(true);
    } else {
      console.error("Question not found");
    }
  };

  const handleEditSubmit = async (updatedQuestionData) => {
    try {
      console.info("Updating question...");

      // Update the question
      const result = await dispatch(
        updateQuestion(updatedQuestionData)
      ).unwrap();

      // If course changed and the user is viewing the old course, switch to the new course
      if (
        result.courseChanged &&
        selectedCourse === String(result.oldCourseID)
      ) {
        setSelectedCourse(String(result.newCourseID));
      }

      toast.success("Question updated successfully!");
      return true;
    } catch (error) {
      console.error("Failed to update question:", error);
      toast.error(error.message || "Failed to update question");
      throw error;
    }
  };

  const openStatusConfirmationModal = (questionId, currentStatus) => {
    setSelectedQuestionId(questionId);
    setCurrentStatus(currentStatus);
    setShowStatusModal(true);
  };

  const closeStatusModal = () => {
    setShowStatusModal(false);
    setSelectedQuestionId(null);
  };

  const handleStatusConfirm = async (comment) => {
    if (!selectedQuestionId) {
      console.error("No question selected for status update.");
      return;
    }

    await toggleQuestionStatus(selectedQuestionId, currentStatus, comment);
    closeStatusModal();
  };

  const handleView = (question) => {
    if (question?.questionID) {
      setCurrentQuestion(question);
      setShowViewModal(true);
    } else {
      console.error("Cannot view question: Invalid data");
    }
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setCurrentQuestion(null);
  };

  const toggleQuestionStatus = async (questionID, currentStatus, comment) => {
    try {
      await dispatch(
        toggleQuestionStatusAction({
          questionID,
          currentStatus,
          courseID: selectedCourse,
          comment, // Include comment in the payload
        })
      ).unwrap();
      toast.success(
        `Question ${!currentStatus ? "activated" : "deactivated"} successfully`
      );
    } catch (error) {
      console.error(`Error updating question status: ${error}`);
      toast.error(error.message || "Failed to update question status");
    }
  };

  const resetFilters = () => {
    setSelectedCourse("");
    setSelectedTopic("");
    setSelectedQuestionType("");
    setSearchText("");
  };

  const handleCourseChange = (e) => {
    const courseId = e.target.value;
    setSelectedCourse(courseId);
    setSelectedTopic(""); // Reset topic when course changes
    setSelectedQuestionType(""); // Also reset question type filter
  };

  const handleTopicChange = (e) => {
    setSelectedTopic(e.target.value);
  };

  const handleQuestionTypeChange = (e) => {
    setSelectedQuestionType(e.target.value);
  };

  // Gets topics for the currently selected course
  const getCourseTopics = () => {
    if (!selectedCourse) return [];
    return topics.filter(
      (topic) => String(topic.courseID) === String(selectedCourse)
    );
  };

  return (
    <div className="px-2 py-2">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-white">
          Question <span className="ml-0 font- bold text-purple-400">Bank</span>
        </h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-green-500 p-2 rounded-md text-white flex items-center hover:cursor-pointer gap-2 cursor-pointer"
        >
          <FiPlusSquare size={30} />
          <span>Add Question</span>
        </button>
      </div>

      <QuestionFilters
        courses={courses}
        topics={getCourseTopics()}
        questionTypes={questionTypes}
        selectedCourse={selectedCourse}
        selectedTopic={selectedTopic}
        selectedQuestionType={selectedQuestionType}
        questionTypeLoading={loading}
        activeView={activeView}
        handleCourseChange={handleCourseChange}
        handleTopicChange={handleTopicChange}
        handleQuestionTypeChange={handleQuestionTypeChange}
        resetFilters={resetFilters}
        setActiveView={setActiveView}
        searchText={searchText}
        handleSearchChange={handleSearchChange}
      />

      <div className="mb-4">
        {!selectedCourse ? (
          <div className="text-center text-gray-400 my-8"></div>
        ) : (
          <div className="text-sm text-gray-400">
            Showing {filteredQuestions.length} questions
            {[
              selectedCourse &&
                ` for course "${getCourseName(selectedCourse)}"`,
              selectedTopic && ` and topic "${getTopicName(selectedTopic)}"`,
              selectedQuestionType &&
                ` of type "${getQuestionTypeDescription(
                  selectedQuestionType
                )}"`,
            ]
              .filter(Boolean)
              .join("")}
          </div>
        )}
      </div>
      {loading ? (
        <Loader />
      ) : error ? (
        <p className="text-lg text-red-600">{error}</p>
      ) : !selectedCourse ? (
        <div className="text-center text-gray-400 my-8">
          Please select a course to load questions
        </div>
      ) : allQuestions.length === 0 ? (
        <div className="text-center text-gray-400 my-8">
          No questions available for this course
        </div>
      ) : (
        <QuestionsTable
          activeView={activeView}
          getCourseName={getCourseName}
          getTopicName={getTopicName}
          getQuestionTypeName={getQuestionTypeName}
          filteredQuestions={filteredQuestions}
          getCorrectAnswer={getCorrectAnswer}
          toggleQuestionStatus={toggleQuestionStatus}
          handleView={handleView}
          handleEdit={handleEdit}
          openStatusConfirmationModal={openStatusConfirmationModal}
          selectedCourse={selectedCourse}
          selectedTopic={selectedTopic}
          selectedQuestionType={selectedQuestionType}
          questionTypeLoading={loading}
        />
      )}

      <StatusConfirmationModal
        showStatusModal={showStatusModal}
        closeStatusModal={closeStatusModal}
        handleStatusConfirm={handleStatusConfirm}
        currentStatus={currentStatus}
      />

      <ViewQuestionModal
        showViewModal={showViewModal}
        currentQuestion={currentQuestion}
        closeViewModal={closeViewModal}
        getQuestionTypeName={getQuestionTypeName}
        getTopicName={getTopicName}
        getCourseName={getCourseName}
        toggleQuestionStatus={toggleQuestionStatus}
        openStatusConfirmationModal={openStatusConfirmationModal}
      />

      <AddQuestionTemplate
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
        }}
        submitQuestions={handleSubmitQuestions}
        coursesData={courses}
        topicsData={topics}
        questionTypesData={questionTypes}
      />

      <EditQuestionTemplate
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditQuestion(null);
        }}
        questionToEdit={editQuestion}
        courses={courses}
        topics={topics}
        questionTypes={questionTypes}
        onSubmitEdit={handleEditSubmit}
      />
    </div>
  );
};

export default QuestionBank;
