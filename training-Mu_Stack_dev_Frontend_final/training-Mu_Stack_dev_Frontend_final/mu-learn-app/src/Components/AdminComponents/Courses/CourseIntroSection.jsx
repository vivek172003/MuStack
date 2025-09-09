import React from "react";
import PropTypes from "prop-types";
import { validateListItem } from "./validation";

const CourseIntroSection = ({
  overview,
  setOverview,
  benefits,
  setBenefits,
  learningPoints,
  setLearningPoints,
  errors,
  setErrors,
  setConfirmModal,
  setConfirmAction,
  setConfirmMessage,
}) => {
  const addListItem = (setList, list) => {
    setList([...list, ""]);
  };

  const removeListItem = (index, setList, list) => {
    if (list.length <= 1) return;

    setConfirmMessage("Are you sure you want to remove this item?");
    setConfirmAction(() => () => {
      const newList = [...list];
      newList.splice(index, 1);
      setList(newList);

      const newErrors = { ...errors };
      let prefix;

switch (list) {
  case overview:
    prefix = "overview_";
    break;
  case benefits:
    prefix = "benefits_";
    break;
  default:
    prefix = "learningPoints_";
}

      delete newErrors[`${prefix}${index}`];
      for (let i = index + 1; i < list.length; i++) {
        if (newErrors[`${prefix}${i}`]) {
          newErrors[`${prefix}${i - 1}`] = newErrors[`${prefix}${i}`];
          delete newErrors[`${prefix}${i}`];
        }
      }

      setErrors(newErrors);
    });
    setConfirmModal(true);
  };

  const handleListChange = (index, setList, list, event) => {
    const { value } = event.target;
    const newList = [...list];
    newList[index] = value;
    setList(newList);

    let prefix;

switch (list) {
  case overview:
    prefix = "Overview";
    break;
  case benefits:
    prefix = "Benefit";
    break;
  default:
    prefix = "Learning Point";
}

    const error = validateListItem(
      value,
      index,
      prefix
    );

    setErrors((prev) => ({
      ...prev,
      [`${prefix}_${index}`]: error,
    }));
  };

  return (
    <>
      <div>
        <label className="block text-gray-300 mb-2">Course Overview *</label>
        {errors.overview && (
          <p className="text-red-500 text-sm mb-2">{errors.overview}</p>
        )}
        {overview.map((item, index) => (
          <div key={index} className="flex space-x-2 mt-2">
            <textarea
              type="text"
              placeholder="Overview point *"
              value={item}
              rows={2}
              onChange={(e) => handleListChange(index, setOverview, overview, e)}
              className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
                errors[`overview_${index}`] ? "border border-red-500" : ""
              }`}
            />
            {overview.length > 1 && (
              <button
                type="button"
                onClick={() => removeListItem(index, setOverview, overview)}
                className="bg-red-600 p-2 rounded-lg cursor-pointer"
              >
                X
              </button>
            )}
          </div>
        ))}
        {errors[`overview_${overview.length - 1}`] && (
          <p className="text-red-500 text-sm mt-1">
            {errors[`overview_${overview.length - 1}`]}
          </p>
        )}
        <button
          type="button"
          onClick={() => addListItem(setOverview, overview)}
          className="bg-purple-600 px-4 py-2 rounded-lg text-white mt-2 cursor-pointer"
        >
          + Add Overview Point
        </button>
      </div>
      <div>
        <label className="block text-gray-300 mb-2">
          Why to Learn This Course? *
        </label>
        {errors.benefits && (
          <p className="text-red-500 text-sm mb-2">{errors.benefits}</p>
        )}
        {benefits.map((item, index) => (
          <div key={index} className="flex space-x-2 mt-2">
            <textarea
              type="text"
              placeholder="Reason *"
              rows={2}
              value={item}
              onChange={(e) => handleListChange(index, setBenefits, benefits, e)}
              className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
                errors[`benefits_${index}`] ? "border border-red-500" : ""
              }`}
            />
            {benefits.length > 1 && (
              <button
                type="button"
                onClick={() => removeListItem(index, setBenefits, benefits)}
                className="bg-red-600 p-2 rounded-lg cursor-pointer"
              >
                X
              </button>
            )}
          </div>
        ))}
        {errors[`benefits_${benefits.length - 1}`] && (
          <p className="text-red-500 text-sm mt-1">
            {errors[`benefits_${benefits.length - 1}`]}
          </p>
        )}
        <button
          type="button"
          onClick={() => addListItem(setBenefits, benefits)}
          className="bg-purple-600 px-4 py-2 rounded-lg text-white mt-2 cursor-pointer"
        >
          + Add Reason
        </button>
      </div>
      <div>
        <label className="block text-gray-300 mb-2">
          What You Will Learn *
        </label>
        {errors.learningPoints && (
          <p className="text-red-500 text-sm mb-2">{errors.learningPoints}</p>
        )}
        {learningPoints.map((item, index) => (
          <div key={index} className="flex space-x-2 mt-2">
            <textarea
              type="text"
              rows={2}
              placeholder="Learning Point *"
              value={item}
              onChange={(e) =>
                handleListChange(index, setLearningPoints, learningPoints, e)
              }
              className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
                errors[`learningPoints_${index}`] ? "border border-red-500" : ""
              }`}
            />
            {learningPoints.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  removeListItem(index, setLearningPoints, learningPoints)
                }
                className="bg-red-600 p-2 rounded-lg cursor-pointer"
              >
                X
              </button>
            )}
          </div>
        ))}
        {errors[`learningPoints_${learningPoints.length - 1}`] && (
          <p className="text-red-500 text-sm mt-1">
            {errors[`learningPoints_${learningPoints.length - 1}`]}
          </p>
        )}
        <button
          type="button"
          onClick={() => addListItem(setLearningPoints, learningPoints)}
          className="bg-purple-600 px-4 py-2 rounded-lg text-white mt-2 cursor-pointer"
        >
          + Add Learning Point
        </button>
      </div>
    </>
  );
};

CourseIntroSection.propTypes = {
  overview: PropTypes.arrayOf(PropTypes.string).isRequired,
  setOverview: PropTypes.func.isRequired,
  benefits: PropTypes.arrayOf(PropTypes.string).isRequired,
  setBenefits: PropTypes.func.isRequired,
  learningPoints: PropTypes.arrayOf(PropTypes.string).isRequired,
  setLearningPoints: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
  setErrors: PropTypes.func.isRequired,
  setConfirmModal: PropTypes.func.isRequired,
  setConfirmAction: PropTypes.func.isRequired,
  setConfirmMessage: PropTypes.func.isRequired,
};

export default CourseIntroSection;