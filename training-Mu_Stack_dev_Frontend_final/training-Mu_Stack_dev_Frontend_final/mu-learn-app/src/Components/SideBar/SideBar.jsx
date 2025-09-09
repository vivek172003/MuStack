import {
  Bookmark,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  HelpCircle,
  Lock,
  AiOutlineThunderbolt,
  AiTwotoneThunderbolt,
  VscHome,
  FaHtml5,
  FaCss3Alt,
  FaJs,
  FaReact,
  FaPython,
  FaSass,
  FaGitlab,
  SiTypescript,
  SiNestjs,
  SiPostgresql,
  SiJest,
  SiTestinglibrary,
  SiVitest,
  MdCardMembership,
} from "../../assets/AssetsImport";
import PropTypes from "prop-types";
import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { setSelectedSubtopic, setSelectedTopic } from "../../redux/courseSlice";
import FeedbackComponent from "../FeedbackComponent/FeedbackComponent";

// Extracted component for sidebar header to reduce complexity
const SideBarHeader = ({ isOpen, selectedCourse, handleToggleSidebar, getCourseIcon }) => {
  if (isOpen) {
    return (
      <h1 className="text-purple-500 text-2xl font-bold">
        {selectedCourse ? selectedCourse.courseName : "Loading..."}
      </h1>
    );
  }
  
  return (
    <button
      onClick={handleToggleSidebar}
      type="button"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          handleToggleSidebar();
        }
      }}
      className="cursor-pointer"
      aria-label="Toggle sidebar"
    >
      {getCourseIcon(selectedCourse ? selectedCourse.courseName : " ")}
    </button>
  );
};

SideBarHeader.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  selectedCourse: PropTypes.shape({
    courseName: PropTypes.string,
    courseID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }),
  handleToggleSidebar: PropTypes.func.isRequired,
  getCourseIcon: PropTypes.func.isRequired
};

// Extracted component for subtopic list to reduce complexity
const SubtopicsList = ({ topic, isOpen, selectedSubtopic, handleSubtopicClick, isSubtopicCompleted }) => {
  if (!topic.subtopics || topic.subtopics.length === 0) {
    return <div className="text-gray-400 py-1 text-sm">No subtopics available</div>;
  }
  
  return topic.subtopics.map((subtopic) => {
    const completed = isSubtopicCompleted(subtopic.subtopicID);
    return (
      <div
        key={subtopic.subtopicID}
        className="relative cursor-pointer text-md flex items-center justify-between"
      >
        <NavItem
          icon={completed ? AiTwotoneThunderbolt : AiOutlineThunderbolt}
          text={subtopic.subtopicName}
          isOpen={isOpen}
          isSelected={selectedSubtopic?.subtopicID === subtopic.subtopicID}
          onClick={() => handleSubtopicClick(subtopic)}
          className={completed ? "text-green-400" : ""}
        />
      </div>
    );
  });
};

SubtopicsList.propTypes = {
  topic: PropTypes.shape({
    topicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    topicName: PropTypes.string,
    subtopics: PropTypes.arrayOf(
      PropTypes.shape({
        subtopicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        subtopicName: PropTypes.string
      })
    )
  }).isRequired,
  isOpen: PropTypes.bool.isRequired,
  selectedSubtopic: PropTypes.shape({
    subtopicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }),
  handleSubtopicClick: PropTypes.func.isRequired,
  isSubtopicCompleted: PropTypes.func.isRequired
};

// Extracted component for learning tools (flashcard and knowledge test)
const LearningTools = ({ 
  openTopicId, topic, isOpen, isEnrolled, FlashcardView, KnowledgeTestView,
  activeComponent, activeTopicIdForComponent, handleClick, handleClickKnowledge
}) => {
  return (
    <div className="flex text-md flex-col pl-5 gap-3">
      {openTopicId === topic.topicID && FlashcardView && (
        <NavItem
          icon={!isEnrolled ? Lock : MdCardMembership}
          text="Flash Card"
          isOpen={isOpen}
          onClick={() => handleClick(topic.topicID)}
          isSelected={
            activeComponent === "flashcard" &&
            activeTopicIdForComponent === topic.topicID
          }
          disabled={!isEnrolled} 
          className={!isEnrolled ? "text-gray-500" : ""}
          cursorNotAllowed={!isEnrolled && isOpen}
        />
      )}
      
      {openTopicId === topic.topicID && KnowledgeTestView && (
        <NavItem
          icon={!isEnrolled ? Lock : SiVitest}
          text="Knowledge Test"
          isOpen={isOpen}
          onClick={() => handleClickKnowledge(topic.topicID)}
          isSelected={
            activeComponent === "knowledgetest" &&
            activeTopicIdForComponent === topic.topicID
          }
          disabled={!isEnrolled}
          className={!isEnrolled ? "text-gray-500" : ""}
          cursorNotAllowed={!isEnrolled && isOpen}
        />
      )}
    </div>
  );
};
LearningTools.propTypes = {
  openTopicId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  topic: PropTypes.shape({
    topicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    topicName: PropTypes.string
  }).isRequired,
  isOpen: PropTypes.bool.isRequired,
  isEnrolled: PropTypes.bool,
  FlashcardView: PropTypes.bool,
  KnowledgeTestView: PropTypes.bool,
  activeComponent: PropTypes.string,
  activeTopicIdForComponent: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  handleClick: PropTypes.func.isRequired,
  handleClickKnowledge: PropTypes.func.isRequired
};

const SideBar = ({
  isOpen,
  setIsOpen,
  activeComponent,
  setActiveComponent,
}) => {
  const [openTopicId, setOpenTopicId] = useState(null);
  const dispatch = useDispatch();
  const [activeTopicIdForComponent, setActiveTopicIdForComponent] =
    useState(null);
  const user = useSelector((state) => state.auth.user);
  const {
    selectedCourse,
    selectedSubtopic,
    selectedTopic,
    userCompletions,
    currentUserID,
    isEnrolled,
  } = useSelector((state) => state.courses);

  // Check if there are any topics or subtopics in the course
  const hasTopicsOrSubtopics = selectedCourse?.topics && 
    selectedCourse.topics.length > 0 && 
    selectedCourse.topics.some(topic => topic.subtopics && topic.subtopics.length > 0);

  const isSubtopicCompleted = (subtopicId) => {
    if (!currentUserID || !userCompletions[currentUserID]) return false;
    const subtopicIdStr = subtopicId.toString();
    const isCompleted = userCompletions[currentUserID].some(
      (id) => id.toString() === subtopicIdStr
    );
    return isCompleted;
  };

  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const ReferenceMaterialView = userFunctionIDs.includes(27);
  const FinalAssessmentView = userFunctionIDs.includes(26);
  const FlashcardView = userFunctionIDs.includes(29);
  const KnowledgeTestView = userFunctionIDs.includes(30);

  const handleToggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  const toggleTopic = (topicId) => {
    // If the clicked topic is already open, close it
    if (openTopicId === topicId) {
      setOpenTopicId(null);
      dispatch(setSelectedSubtopic(null));
      return;
    }
    
    // Find the topic object by topicId
    const topic = selectedCourse?.topics.find((t) => t.topicID === topicId);
    
    // Set the selected topic
    dispatch(setSelectedTopic({ topicID: topicId }));
    setOpenTopicId(topicId);
    
    handleAutoSelectFirstSubtopic(topic);
    console.log("Toggling topic:", topicId);
  };
  
  // Extracted to reduce complexity
  const handleAutoSelectFirstSubtopic = (topic) => {
    // Auto-select the first subtopic if available
    if (topic?.subtopics?.length > 0) {
      const firstSubtopic = topic.subtopics[0];
      console.log(`Auto-selecting first subtopic: ${firstSubtopic.subtopicName}`);
      dispatch(setSelectedSubtopic(firstSubtopic));
      setActiveComponent(null); // Reset to content view
    } else {
      dispatch(setSelectedSubtopic(null));
    }
  };

  const handleSubtopicClick = (subtopic) => {
    const isCompleted = isSubtopicCompleted(subtopic.subtopicID);
    console.log(
      `Subtopic ${subtopic.subtopicID} (${subtopic.subtopicName}) completion status:`,
      isCompleted ? "Completed" : "Not completed"
    );
    dispatch(setSelectedSubtopic(subtopic));
    setActiveComponent(null);
  };

  const handleClick = (topicID) => {
    if (!isEnrolled) {
      showEnrollmentPrompt();
      return;
    }
    dispatch(setSelectedSubtopic(null));
    setActiveTopicIdForComponent(topicID);
    setActiveComponent("flashcard");
  };

  const handleClickKnowledge = (topicID) => {
    if (!isEnrolled) {
      showEnrollmentPrompt();
      return;
    }
    if (!selectedTopic) {
      console.error("No topic selected!");
      return;
    }
    const userID = user?.userID;
    if (!userID) {
      console.error("User ID not found! Ensure profile API is called.");
      return;
    }
    const knowledgeTestData = {
      userID,
      courseID: selectedCourse?.courseID,
      topicID: selectedTopic?.topicID,
    };
    console.log("Storing Knowledge Test Data:", knowledgeTestData);
    dispatch(setSelectedSubtopic(null));
    setActiveTopicIdForComponent(topicID);
    setActiveComponent("knowledgetest");
  };

  const handleClickfinalquiz = () => {
    if (!isEnrolled || !hasTopicsOrSubtopics) {
      showEnrollmentPrompt();
      return;
    }
    dispatch(setSelectedSubtopic(null));
    setActiveComponent("finalquiz");
  };

  const showEnrollmentPrompt = () => {
    setActiveComponent(null);
    console.log(
      "Feature locked: Please enroll in the course to access this feature"
    );
  };

  const handleReferenceClick = () => {
    if (!isEnrolled) {
      showEnrollmentPrompt();
      return;
    }
    dispatch(setSelectedSubtopic(null));
    setActiveComponent("referenceMaterial");
  };

  // Extracted getCourseIcon function, no changes
  const getCourseIcon = (courseName) => {
    switch (courseName) {
      case "HTML":
        return <FaHtml5 className="text-gray-400 text-3xl" />;
      case "Css":
        return <FaCss3Alt className="text-gray-400 text-3xl" />;
      case "JavaScript":
        return <FaJs className="text-gray-400 text-3xl" />;
      case "React Js":
        return <FaReact className="text-gray-400 text-3xl" />;
      case "Python":
        return <FaPython className="text-gray-500 text-3xl" />;
      case "Sass":
        return <FaSass className="text-gray-500 text-3xl" />;
      case "TypeScript":
        return <SiTypescript className="text-gray-500 text-3xl" />;
      case "Nest Js":
        return <SiNestjs className="text-gray-500 text-3xl" />;
      case "Git":
        return <FaGitlab className="text-gray-500 text-3xl" />;
      case "PostgresSQL":
        return <SiPostgresql className="text-gray-500 text-3xl" />;
      case "Jest":
        return <SiJest className="text-gray-500 text-3xl" />;
      case "Testing Library":
        return <SiTestinglibrary className="text-gray-500 text-3xl" />;
      default:
        return <FaHtml5 className="text-gray-400 text-3xl" />;
    }
  };

  // Extracted rendering functions to reduce complexity
  const renderFinalQuizAndReference = () => (
    <div className="relative pl-2 space-y-3">
      {FinalAssessmentView && (
        <>
          <div className="flex items-center p-2">
            {isOpen && (
              <h2 className="text-gray-400 text-lg font-medium">
                Try Quiz
              </h2>
            )}{" "}
          </div>
          <NavItem
            icon={!isEnrolled || !hasTopicsOrSubtopics ? Lock : HelpCircle}
            text={hasTopicsOrSubtopics ? "Final Assessment" : "Final Assessment (No Content)"}
            isOpen={isOpen}
            onClick={() => {
              if (!isEnrolled || !hasTopicsOrSubtopics) {
                showEnrollmentPrompt();
                return;
              }
              dispatch(setSelectedSubtopic("final_quiz"));
              handleClickfinalquiz();
              // Close any open topic when going to the quiz
              setOpenTopicId(null);
              console.log("Final Quiz button clicked, state updated");
            }}
            isSelected={activeComponent === "finalquiz"}
            disabled={!isEnrolled || !hasTopicsOrSubtopics}
            className={!isEnrolled || !hasTopicsOrSubtopics ? "text-gray-500" : ""}
            cursorNotAllowed={(!isEnrolled || !hasTopicsOrSubtopics) && isOpen}
          />
        </>
      )}
      
      {ReferenceMaterialView && (
        <>
          <div className="flex items-center p-2">
            {isOpen && (
              <h2 className="text-gray-400 text-lg font-medium">
                Use Reference
              </h2>
            )}{" "}
          </div>
          <NavItem
            icon={!isEnrolled ? Lock : Bookmark}
            text="Reference Material"
            isOpen={isOpen}
            onClick={() => {
              handleReferenceClick();
              // Close any open topic when going to reference material
              setOpenTopicId(null);
            }}
            isSelected={activeComponent === "referenceMaterial"}
            disabled={!isEnrolled}
            className={!isEnrolled ? "text-gray-500" : ""}
            cursorNotAllowed={!isEnrolled && isOpen}
          />
        </>
      )}
    </div>
  );

  const renderFeedback = () => (
    <div className="mt-auto p-4">
      {isOpen && (
        isEnrolled ? (
          <FeedbackComponent
            courseId={selectedCourse?.course_id}
            subtopicId={selectedSubtopic?.subtopic_id}
          />
        ) : (
          <div className="text-center text-gray-500 text-sm border border-gray-700 p-2 rounded">
            <Lock className="inline-block mr-1 w-4 h-4" />
            Feedback locked. Please enroll to provide feedback.
          </div>
        )
      )}
    </div>
  );
  
  return (
    <div
      className={`h-screen bg-gray-800 pt-15 text-white transition-all duration-300 relative ${
        isOpen ? "w-64" : "w-14"
      }`}
    >
      <div className="flex flex-col h-full overflow-y-auto">
        {/* Logo & Toggle */}
        <div className="flex items-center p-4">
          <SideBarHeader 
            isOpen={isOpen}
            selectedCourse={selectedCourse}
            handleToggleSidebar={handleToggleSidebar}
            getCourseIcon={getCourseIcon}
          />
        </div>
        
        <hr className="border-gray-600" />
        
        <button
          onClick={handleToggleSidebar}
          className="absolute cursor-pointer top-[56%] border-l-1 border-gray-50 right-0 z-10 w-5.5 h-20 transform -translate-y-1/2 bg-gray-600 rounded-l-md"
        >
          {isOpen ? <ChevronLeft /> : <ChevronRight />}
        </button>
        
        {!isOpen && (
          <div className="flex items-center justify-start mb-16 h-full">
            <p
              className="text-gray-400 text-2xl font-semibold tracking-wide"
              style={{
                writingMode: "vertical-rl",
                transform: "rotate(180deg)",
                whiteSpace: "nowrap",
              }}
            >
              Course <span className="text-purple-500">Contents</span>
            </p>
          </div>
        )}
        
        {/* Hide menu when not open */}
        {isOpen && (
          <>
            {/* Enrollment Status Banner - only show when not enrolled */}
            {!isEnrolled && isOpen && (
              <div className="bg-yellow-600 text-white text-center py-2 mb-2 text-sm">
                <Lock className="inline-block mr-1 w-4 h-4" />
                Please enroll in this course to unlock all features
              </div>
            )}
            
            {/* No Content Message - show when there are no topics */}
            {(!selectedCourse?.topics || selectedCourse.topics.length === 0) && isOpen && (
              <div className="bg-gray-700 text-white text-center py-3 my-4 rounded mx-2">
                <p>No content available for this course yet.</p>
              </div>
            )}
            
            {/* Navigation Menu */}
            <nav className="space-y-3">
              <NavItem
                icon={VscHome}
                text="Introduction"
                isOpen={isOpen}
                onClick={() => {
                  dispatch(setSelectedSubtopic(null)); // Clear subtopic
                  setActiveComponent(null); // Reset back to the Intro page
                  setOpenTopicId(null); // Close any open topic
                }}
                className="text-2xl font-medium"
              />
              
              {/* Ensure selectedCourse is not null before rendering topics */}
              {selectedCourse?.topics ? (
                selectedCourse.topics.map((topic) => (
                  <div key={topic.topicID}>
                    <button
                      className={`flex cursor-pointer items-center text-lg w-full px-4 py-2 text-left focus:outline-none
                        ${
                          selectedCourse?.topicID === topic.topicID
                            ? "bg-purple-600 text-white"
                            : ""
                        }`}
                      onClick={() => toggleTopic(topic.topicID)}
                    >
                      {isOpen && topic.topicName}
                      {isOpen && (
                        <ChevronDown
                          className={`ml-auto transform ${
                            openTopicId === topic.topicID
                              ? "rotate-180"
                              : "rotate-0"
                          }`}
                        />
                      )}
                    </button>
                    
                    {openTopicId === topic.topicID && (
                      <div className="pl-5 py-3 space-y-2">
                        <SubtopicsList
                          topic={topic}
                          isOpen={isOpen}
                          selectedSubtopic={selectedSubtopic}
                          handleSubtopicClick={handleSubtopicClick}
                          isSubtopicCompleted={isSubtopicCompleted}
                        />
                      </div>
                    )}
                    
                    <LearningTools 
                      openTopicId={openTopicId}
                      topic={topic}
                      isOpen={isOpen}
                      isEnrolled={isEnrolled}
                      FlashcardView={FlashcardView}
                      KnowledgeTestView={KnowledgeTestView}
                      activeComponent={activeComponent}
                      activeTopicIdForComponent={activeTopicIdForComponent}
                      handleClick={handleClick}
                      handleClickKnowledge={handleClickKnowledge}
                    />
                  </div>
                ))
              ) : (
                <p className="text-gray-400 px-4 py-2">Loading topics...</p>
              )}
              
              {/* Final Quiz and Reference Material sections */}
              {renderFinalQuizAndReference()}
            </nav>
            
            {/* Feedback Component */}
            {renderFeedback()}
          </>
        )}
      </div>
    </div>
  );
};

SideBar.propTypes = {
  isOpen: PropTypes.bool,
  activeComponent: PropTypes.any, // Changed from bool to any since it holds strings
  setIsOpen: PropTypes.func,
  setActiveComponent: PropTypes.func.isRequired,
};

const NavItem = ({
  icon: Icon,
  text,
  isOpen,
  onClick,
  isSelected,
  disabled,
  className,
  cursorNotAllowed,
}) => {
  // Extract nested ternary into variable
  let cursorClass = "cursor-pointer";
  if (cursorNotAllowed || disabled) {
    cursorClass = "cursor-not-allowed";
  }

  return (
    <div className="relative w-full">
      {/* Top Decorations (Only Show When Selected) */}
      {isSelected && (
        <>
          <div className="absolute w-4 rounded-tl-full h-4 bg-purple-600 right-0 -top-4"></div>
          <div className="absolute w-4 rounded-br-full h-4 bg-gray-800 right-0 -top-4"></div>
        </>
      )}

      {/* Main Nav Item - Fixed to use button instead of div */}
      <button
        type="button"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) onClick();
          }
        }}
        onClick={disabled ? undefined : onClick}
        className={`group flex items-center px-4 py-1 rounded-l-3xl w-full text-left
          ${isSelected ? "bg-purple-600 text-white" : ""}
          ${disabled ? "opacity-60" : ""}
          ${cursorClass}
          ${className || ""} // Added to support custom classes
        `}
        disabled={disabled}
      >
        {/* Icon with hover effect only when not selected */}
        <div
          className={`p-1 rounded-md transition
            ${!isSelected && !disabled ? "group-hover:bg-gray-700" : ""}
          `}
        >
          <Icon className="w-5 h-5" />
        </div>
        
        {/* Text (No hover effect on itself, but triggers the icon hover effect) */}
        {isOpen && <span className="ml-3">{text}</span>}
      </button>

      {/* Bottom Decorations (Only Show When Selected...) */}
      {isSelected && (
        <>
          <div className="absolute w-4 rounded-bl-full h-4 bg-purple-600 right-0 -bottom-4"></div>
          <div className="absolute w-4 rounded-tr-full h-4 bg-gray-800 right-0 -bottom-4"></div>
        </>
      )}
    </div>
  );
};

NavItem.propTypes = {
  icon: PropTypes.elementType,
  text: PropTypes.string,
  isOpen: PropTypes.bool,
  onClick: PropTypes.func,
  isSelected: PropTypes.bool,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  cursorNotAllowed: PropTypes.bool,
};

export default SideBar;