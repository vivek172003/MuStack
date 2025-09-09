import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import _ from "lodash";
import {
  fetchCourseDetails,
  fetchTopicDetails,
  fetchTopics,
  removeFromCachedTopicDetails,
  removeFromCourseDetails,
  setAdminCourses,
  setCourses,
} from "../../../redux/courseSlice";
import { addNotification } from "../../../redux/notificationSlice";
import Loader from "../../Loader/Loader";
import ConfirmationModal from "./ConfirmationModal";
import CourseFormFields from "./CourseFormFields";
import CourseIntroSection from "./CourseIntroSection";
import TopicSection from "./TopicSection";
import { validateForm } from "./validation";


const EditCoursePanel = ({ openPanel, selectedCourse }) => {
  const dispatch = useDispatch();
  let corses = useSelector((state) => state.courses.adminCourses);
  const user = useSelector((state) => state.auth.user);
  const isOpen = openPanel === "edit-course";
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState([""]);
  const [benefits, setBenefits] = useState([""]);
  const [learningPoints, setLearningPoints] = useState([""]);
  const [topics, setTopics] = useState([]);
  const [formData, setFormData] = useState({
    courseTitle: "",
    courseDescription: "",
    courseDuration: {},
    isActive: false,
    courseIntro: [
      { heading: "Course Overview", content: [] },
      { heading: "Why to Learn This Course?", content: [] },
      { heading: "What You Will Learn", content: [] },
    ],
    topics: [],
  });
  const [allTopics, setAllTopics] = useState([]);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmMessage, setConfirmMessage] = useState("");
  const [prevData, setPrevData] = useState({});

  useEffect(() => {
    fetchCourseDetail();
  }, [user, selectedCourse, dispatch]);

  const setUserCourse = (responseStatus, updatedCourses) => {
    if (responseStatus) dispatch(setCourses(updatedCourses));
  };

  const fetchSubtopicContent = (subtopicContent) => {
    return subtopicContent.map((item2) => ({
      heading: item2.heading,
      codeSnippets: item2.codeSnippet,
      language: item2.language,
      contentPoints: item2.content,
    }));
  };

  const fetchSubtopicContent2 = (subtopicContent) => {
    return subtopicContent.map(
      ({ heading, contentPoints, language, codeSnippets }) => ({
        heading,
        content: contentPoints
          ? contentPoints.filter((point) => point.trim())
          : [],
        language,
        codeSnippet: codeSnippets
          ? codeSnippets.filter((snippet) => snippet.trim())
          : [],
      })
    );
  };

  const fetchSubtopics = (subtopics) => {
    return subtopics.map(
      ({ subtopicName, isActive, subtopicContent, subtopicID }) => {
        const subtopicContent1 = fetchSubtopicContent(subtopicContent);
        console.log("subtopicContent1: ", subtopicContent1);
        return {
          subtopicID,
          subtopicName,
          isActive,
          subtopicContent: subtopicContent
            ? fetchSubtopicContent2(subtopicContent)
            : [],
        };
      }
    );
  };

  const fetchTopicData = async (topicID, item) => {
    let response = await dispatch(
      fetchTopicDetails({ topicId: topicID })
    ).unwrap();
    if ("cacheKey" in response) {
      response = response.data;
    }
    return {
      topicID: response.topicID,
      topicName: item.topicName,
      comments: response.comments,
      isActive: response.isActive,
      isOpen: false,
      subtopics: response.subtopics.map((item) => {
        const subtopicContent = fetchSubtopicContent(item.subtopicContent);
        return {
          subtopicID: item.subtopicID,
          subtopicName: item.subtopicName,
          isActive: item.isActive,
          comments: item.comments,
          subtopicContent: subtopicContent,
        };
      }),
    };
  };

  const fetchCourseDetail = async () => {
    setLoading(true);
    try {
      const topicData = await dispatch(fetchTopics(user.sessionID)).unwrap();
      setAllTopics(topicData);
    } catch (error) {
      toast.error("Error loading topics:", error);
    }

    try {
      if (selectedCourse.id) {
        const accessToken = user.sessionID;
        const courseID = selectedCourse.id;
        let fetchedCourseData = await dispatch(
          fetchCourseDetails({ accessToken, courseID })
        ).unwrap();
        setFormData({
          courseID: selectedCourse.id,
          courseTitle: selectedCourse.name,
          courseDescription: selectedCourse.description,
          isActive: fetchedCourseData.isActive,
          duration: parseInt(fetchedCourseData.courseDuration.duration, 10),
          durationMetric: fetchedCourseData.courseDuration.metrics,
          courseIntro: [
            {
              heading: "Course Overview",
              content: fetchedCourseData.courseOverview[0].content,
            },
            {
              heading: "Why to Learn This Course?",
              content: fetchedCourseData.courseOverview[1].content,
            },
            {
              heading: "What You Will Learn",
              content: fetchedCourseData.courseOverview[2].content,
            },
          ],
          topics: fetchedCourseData.topics,
        });
        setOverview(fetchedCourseData.courseOverview[0].content);
        setBenefits(fetchedCourseData.courseOverview[1].content);
        setLearningPoints(fetchedCourseData.courseOverview[2].content);

        const topicDetails = await Promise.all(
          fetchedCourseData.topics.map(async (item) => {
            const topicID = parseInt(item.topicID, 10);
            return await fetchTopicData(topicID, item);
          })
        );

        setTopics(topicDetails);
        setPrevData({
          courseID: selectedCourse.id,
          courseTitle: selectedCourse.name,
          courseDescription: selectedCourse.description,
          isActive: fetchedCourseData.isActive,
          duration: parseInt(fetchedCourseData.courseDuration.duration, 10),
          durationMetric: fetchedCourseData.courseDuration.metrics,
          courseDuration: {
            duration: parseInt(fetchedCourseData.courseDuration.duration, 10),
            metrics: fetchedCourseData.courseDuration.metrics,
          },
          courseIntro: [
            {
              heading: "Course Overview",
              content: fetchedCourseData.courseOverview[0].content,
            },
            {
              heading: "Why to Learn This Course?",
              content: fetchedCourseData.courseOverview[1].content,
            },
            {
              heading: "What You Will Learn",
              content: fetchedCourseData.courseOverview[2].content,
            },
          ],
          topics: topicDetails.map(
            ({ topicName, comments, isActive, subtopics, topicID }) => ({
              topicID,
              topicName,
              comments,
              isActive,
              subtopics: subtopics //fetchSubtopics(subtopics)
                ? fetchSubtopics(subtopics)
                : [],
            })
          ),
        });
      }
    } catch (error) {
      console.error("Error fetching course data:", error);
    } finally {
      setLoading(false);
    }
  };

  const completelyResetForm = () => {
    const form = document.createElement("form");
    document.body.appendChild(form);
    form.reset();
    document.body.removeChild(form);

    setFormData({
      isActive: false,
      courseIntro: [
        { heading: "Course Overview", content: [] },
        { heading: "Why to Learn This Course?", content: [] },
        { heading: "What You Will Learn", content: [] },
      ],
      topics: [],
      courseTitle: "",
      courseDescription: "",
      courseDuration: "",
    });

    document
      .querySelectorAll('input[type="text"], textarea, input[type="number"]')
      .forEach((input) => {
        input.value = "";
      });

    setOverview([""]);
    setBenefits([""]);
    setLearningPoints([""]);
    setTopics([]);
    setErrors({});
    setTouched({});

    setTimeout(() => {
      const panel = document.querySelector(".addCoursePanel");
      if (panel) {
        panel.style.opacity = "0.99";
        setTimeout(() => {
          panel.style.opacity = "1";
        }, 10);
      }
    }, 0);
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();

    setTouched({
      courseTitle: true,
      courseDescription: true,
      duration: true,
      topics: true,
    });

    const isValid = validateForm(
      formData,
      overview,
      benefits,
      learningPoints,
      topics,
      setErrors
    );

    if (!isValid) {
      const firstError = document.querySelector(".text-red-500");
      if (firstError) {
        firstError.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      console.error("Please correct the errors before submitting");
      return;
    }

    const updatedData = {
      ...formData,
      courseDuration: {
        metrics: formData.durationMetric,
        duration: +formData.duration,
      },
      courseIntro: [
        {
          heading: "Course Overview",
          content: [...overview.filter((item) => item.trim())],
        },
        {
          heading: "Why to Learn This Course?",
          content: [...benefits.filter((item) => item.trim())],
        },
        {
          heading: "What You Will Learn",
          content: [...learningPoints.filter((item) => item.trim())],
        },
      ],
      topics: topics.map(
        ({ topicName, comments, isActive, subtopics, topicID }) => ({
          topicID,
          topicName,
          comments,
          isActive,
          subtopics: subtopics
            ? subtopics.map(
                ({ subtopicName, isActive, subtopicContent, subtopicID }) => ({
                  subtopicID,
                  subtopicName,
                  isActive,
                  subtopicContent: subtopicContent
                    ? fetchSubtopicContent2(subtopicContent)
                    : [],
                })
              )
            : [],
        })
      ),
    };

    try {
      if (!_.isEqual(prevData, updatedData)) {
        const response = await fetch(`${import.meta.env.VITE_API_COURSES}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.sessionID}`,
          },
          body: JSON.stringify(updatedData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error("API Error:", errorData);
          console.error(
            "Failed to create course: " + (errorData.message || "Unknown error")
          );
          return;
        }

        const responseData = await response.json();
        console.log("Response",responseData)
        if (selectedCourse.id) {
          const updatedCourses = corses.map((course) =>
            course.courseID == responseData.responseBody.courseID
              ? {
                  ...course,
                  courseName: responseData.responseBody.courseName,
                  courseDescription:
                    responseData.responseBody.courseDescription,
                  courseDuration: responseData.responseBody.courseDuration,
                  isActive: responseData.responseBody.isActive,
                }
              : course
          );
          
          const responseStatus = responseData.responseBody.isActive;
          setUserCourse(responseStatus, updatedCourses);
          dispatch(setAdminCourses(updatedCourses));
          dispatch(
            removeFromCourseDetails(+responseData.responseBody.courseID)
          );
          topics.map((topic) => {
            if (topic.topicID && topic.topicID != "")
              dispatch(removeFromCachedTopicDetails(+topic.topicID));
          });
          toast.success("Course is successfully Updated!", {
            position: "top-right",
            autoClose: 3000,
          });
        } else {
          corses = [
            ...corses,
            {
              courseID: responseData.responseBody.courseID,
              courseName: responseData.responseBody.courseName,
              courseDescription: responseData.responseBody.courseDescription,
              courseDuration: responseData.responseBody.courseDuration,
              isActive: responseData.responseBody.isActive,
              isEnrolled: false,
              createdBy: responseData.responseBody.createdBy,
              createdDate: responseData.responseBody.createdDate,
            },
          ];
          dispatch(setAdminCourses(corses));
          topics.map((topic) => {
            if (topic.topicID && topic.topicID != "")
              dispatch(removeFromCachedTopicDetails(+topic.topicID));
          });
          if (responseData.responseBody.isActive) dispatch(setCourses(corses));
          dispatch(addNotification({
            notificationId: responseData.responseBody.notificationId,
            notificationText: `Hi ${user?.employeeName} you are successfully created the course ${responseData.responseBody.courseName}`,
            redirectedTo: `/course/coursepage?Course_id=${corses.courseID}`,
            createdDate: new Date(),
            isSeenDate: null,
          }))
          toast.success("Course is successfully Created!", {
            position: "top-right",
            autoClose: 3000,
          });

          completelyResetForm();
        }
      } else {
        toast.warning("There is nothing to change!!", {
          position: "top-right",
          autoClose: 1000,
        });
      }
    } catch (error) {
      console.error("Something went wrong:", error);
      console.error("Failed to create course: " + error.message);
    }
  };

  return (
    <>
      {loading ? (
        <Loader />
      ) : (
        <div
          className={`relative h-[480px] bg-gray-800 rounded-3xl transition-all duration-500 p-5 ${
            isOpen ? "w-[850px] overflow-y-auto addCoursePanel" : "hidden"
          }`}
        >
          <ConfirmationModal
            isOpen={showConfirmModal}
            message={confirmMessage}
            onConfirm={() => {
              if (confirmAction) confirmAction();
              setShowConfirmModal(false);
            }}
            onCancel={() => setShowConfirmModal(false)}
          />
          <div>
            <h2 className="text-white font-bold text-xl mb-4">
              {selectedCourse.id ? "Edit Course" : "Add Course"}
            </h2>
            <form
              className="space-y-5 bg-gray-800 p-6 rounded-lg text-white"
              onSubmit={handleCreateCourse}
            >
              <CourseFormFields
                formData={formData}
                setFormData={setFormData}
                errors={errors}
                setErrors={setErrors}
                touched={touched}
                setTouched={setTouched}
              />
              <CourseIntroSection
                overview={overview}
                setOverview={setOverview}
                benefits={benefits}
                setBenefits={setBenefits}
                learningPoints={learningPoints}
                setLearningPoints={setLearningPoints}
                errors={errors}
                setErrors={setErrors}
                setConfirmModal={setShowConfirmModal}
                setConfirmAction={setConfirmAction}
                setConfirmMessage={setConfirmMessage}
              />
              <TopicSection
                topics={topics}
                setTopics={setTopics}
                allTopics={allTopics}
                errors={errors}
                setErrors={setErrors}
                touched={touched}
                setTouched={setTouched}
                setConfirmModal={setShowConfirmModal}
                setConfirmAction={setConfirmAction}
                setConfirmMessage={setConfirmMessage}
              />
              <button
                type="submit"
                className="bg-purple-600 px-4 py-2 rounded-lg text-white w-full cursor-pointer"
              >
                Submit
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

EditCoursePanel.propTypes = {
  openPanel: PropTypes.string.isRequired,
  selectedCourse: PropTypes.shape({
    id: PropTypes.string,
    name: PropTypes.string,
    description: PropTypes.string,
  }).isRequired,
};

export default EditCoursePanel;
