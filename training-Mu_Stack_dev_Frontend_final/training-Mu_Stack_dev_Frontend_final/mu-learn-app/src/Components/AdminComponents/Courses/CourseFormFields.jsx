import React from "react";
import PropTypes from "prop-types";
import { validateField } from "./validation";

const CourseFormFields = ({
  formData,
  setFormData,
  errors,
  setErrors,
  touched,
  setTouched,
}) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleToggle = () => {
    setFormData((prev) => ({ ...prev, isActive: !prev.isActive }));
  };

  return (
    <>
      <div>
        <input
          type="text"
          placeholder="New Course Name *"
          onChange={handleChange}
          onBlur={() => handleBlur("courseTitle")}
          name="courseTitle"
          value={formData.courseTitle}
          className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
            errors.courseTitle && touched.courseTitle
              ? "border border-red-500"
              : ""
          }`}
        />
        {errors.courseTitle && touched.courseTitle && (
          <p className="text-red-500 text-sm mt-1">{errors.courseTitle}</p>
        )}
      </div>
      <div>
        <textarea
          placeholder="Course Description *"
          onChange={handleChange}
          onBlur={() => handleBlur("courseDescription")}
          name="courseDescription"
          value={formData.courseDescription}
          className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
            errors.courseDescription && touched.courseDescription
              ? "border border-red-500"
              : ""
          }`}
        />
        {errors.courseDescription && touched.courseDescription && (
          <p className="text-red-500 text-sm mt-1">{errors.courseDescription}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-gray-300">Active:</span>
        <button
  onClick={handleToggle}
  type="button"
  role="switch"
  aria-checked={formData.isActive}
  className={`w-14 h-8 flex items-center rounded-full p-1 cursor-pointer transition-colors focus:outline-none ${
    formData.isActive ? "bg-green-600" : "bg-red-600"
  }`}
>
  <span
    className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform ${
      formData.isActive ? "translate-x-6" : "translate-x-0"
    }`}
  />
</button>

      </div>
      <div className="flex gap-[50px]">
        <div>
          <label
            htmlFor="duration"
            className="block mb-2 text-sm font-medium text-gray-700"
          >
            Select Duration
          </label>
          <input
            id="duration"
            type="number"
            placeholder="Course Duration *"
            name="duration"
            value={formData.duration}
            onChange={handleChange}
            onBlur={() => handleBlur("duration")}
            className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
              errors.duration && touched.duration ? "border border-red-500" : ""
            }`}
          />
          {errors.duration && touched.duration && (
            <p className="text-red-500 text-sm mt-1">{errors.duration}</p>
          )}
        </div>
        <div>
          <label
            htmlFor="durationMetric"
            className="block mb-2 text-sm font-medium text-gray-700"
          >
            Select Duration Metric
          </label>
          <select
            id="durationMetric"
            name="durationMetric"
            value={formData.durationMetric}
            onChange={handleChange}
            className="border rounded-md p-2 w-full"
          >
            <option className="bg-gray-700" value="">
              None
            </option>
            <option className="bg-gray-700" value="days">
              Days
            </option>
            <option className="bg-gray-700" value="weeks">
              Weeks
            </option>
            <option className="bg-gray-700" value="months">
              Months
            </option>
            <option className="bg-gray-700" value="years">
              Years
            </option>
          </select>
        </div>
      </div>
    </>
  );
};

CourseFormFields.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
  setErrors: PropTypes.func.isRequired,
  touched: PropTypes.object.isRequired,
  setTouched: PropTypes.func.isRequired,
};

export default CourseFormFields;