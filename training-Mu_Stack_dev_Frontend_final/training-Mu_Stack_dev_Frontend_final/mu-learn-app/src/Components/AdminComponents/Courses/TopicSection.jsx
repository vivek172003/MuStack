import React, { useState } from "react";
import { useDispatch } from "react-redux";
import PropTypes from "prop-types";
import CustomDropdown from "./CustomDropDown";
import TopicItem from "./TopicItem";
import { fetchTopicDetails } from "../../../redux/courseSlice";

const TopicSection = ({
  topics,
  setTopics,
  allTopics,
  errors,
  setErrors,
  touched,
  setTouched,
  setConfirmModal,
  setConfirmAction,
  setConfirmMessage,
}) => {
  const dispatch = useDispatch();
  const [selectedTopic, setSelectedTopic] = useState("");

  const topicOptions = allTopics.map((topic) => ({
    value: topic.topicID,
    label: topic.topicName,
  }));

  const addTopic = () => {
    setTopics([
      ...topics,
      {
        topicName: "",
        comments: "",
        isActive: true,
        isOpen: true,
        subtopics: [],
      },
    ]);
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.topics;
      return newErrors;
    });
  };

  const handleChangeTopicInDropdown = async (e) => {
    setSelectedTopic(e.target.value);
    if (e.target.value) {
      let topicToAdd = allTopics.find(
        (topic) => topic.topicID === e.target.value
      );
      try {
        const topicIdInt = parseInt(e.target.value, 10);
        let response = await dispatch(
          fetchTopicDetails({ topicId: topicIdInt })
        ).unwrap();
        if ("cacheKey" in response) {
          response = response.data;
        }
        if (topicToAdd) {
          setTopics([
            ...topics,
            {
              topicID: topicToAdd.topicID,
              topicName: topicToAdd.topicName,
              comments: response.comments,
              isActive: response.isActive,
              isOpen: false,
              subtopics: response.subtopics.map((item) => ({
                subtopicID: item.subtopicID,
                subtopicName: item.subtopicName,
                isActive: item.isActive,
                comments: item.comments,
                subtopicContent: item.subtopicContent.map((item2) => ({
                  heading: item2.heading,
                  codeSnippets: item2.codeSnippet,
                  language: item2.language,
                  contentPoints: item2.content,
                })),
              })),
            },
          ]);
          setSelectedTopic("");
          setErrors((prev) => {
            const newErrors = { ...prev };
            delete newErrors.topics;
            return newErrors;
          });
        }
      } catch (error) {
        throw new Error(error);
      }
    }
  };

  return (
    <>
      <div className="flex gap-[20px] items-center">
        <button
          type="button"
          onClick={addTopic}
          className="bg-purple-600 px-4 py-2 rounded-lg text-white cursor-pointer"
        >
          + Add Topic
        </button>
        <h2>OR</h2>
        <CustomDropdown
          options={topicOptions}
          value={selectedTopic}
          onChange={handleChangeTopicInDropdown}
          placeholder="Select a Topic"
          className="w-64"
          error={errors.topics && topics.length === 0 ? errors.topics : null}
        />
      </div>
      {errors.subtopics && (
        <p className="text-red-500 text-sm mt-2 p-2 bg-red-900 bg-opacity-30 rounded-lg">
          {errors.subtopics}
        </p>
      )}
      <div className="mt-6">
        <label className="block text-gray-300 font-semibold mb-2">Topics *</label>
        {errors.topics && (
          <p className="text-red-500 text-sm mb-2">{errors.topics}</p>
        )}
        {topics.map((topic, index) => (
          <TopicItem
            key={index}
            topic={topic}
            index={index}
            topics={topics}
            setTopics={setTopics}
            errors={errors}
            setErrors={setErrors}
            touched={touched}
            setTouched={setTouched}
            setConfirmModal={setConfirmModal}
            setConfirmAction={setConfirmAction}
            setConfirmMessage={setConfirmMessage}
          />
        ))}
      </div>
    </>
  );
};

TopicSection.propTypes = {
  topics: PropTypes.array.isRequired,
  setTopics: PropTypes.func.isRequired,
  allTopics: PropTypes.array.isRequired,
  errors: PropTypes.object.isRequired,
  setErrors: PropTypes.func.isRequired,
  touched: PropTypes.object.isRequired,
  setTouched: PropTypes.func.isRequired,
  setConfirmModal: PropTypes.func.isRequired,
  setConfirmAction: PropTypes.func.isRequired,
  setConfirmMessage: PropTypes.func.isRequired,
};

export default TopicSection;