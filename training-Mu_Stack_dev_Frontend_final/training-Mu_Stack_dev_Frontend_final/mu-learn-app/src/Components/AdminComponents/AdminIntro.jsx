import React from "react";
import PropTypes from "prop-types";

const InstructionCard = ({ title, instructions }) => (
  <>
    <h2 className="text-xl font-semibold text-purple-700 mb-2">{title}</h2>
    <ul className="list-disc list-inside mb-4 text-gray-100">
      {instructions.map((instruction, index) => (
        <li
          key={`${title
            .toLowerCase()
            .replace(/\s+/g, "-")}-instruction-${index}`}
        >
          {instruction.label && (
            <span className="font-semibold">{instruction.label}</span>
          )}{" "}
          {instruction.text}
        </li>
      ))}
    </ul>
  </>
);

const AdminIntro = () => {
  // Data for course instructions
  const courseInstructions = [
    {
      label: "Define Course Details:",
      text: "Set the course title, provide a concise description, and choose whether to activate the course.",
    },
    {
      label: "Structure the Course Introduction:",
      text: "Add multiple sections to explain different aspects of the course.",
    },
    {
      label: "Organize Section Headings:",
      text: "Include key sections such as Course Overview, Why Learn This Course?, and What You Will Gain.",
    },
    {
      label: "Create Content for Each Section:",
      text: "Provide clear and structured explanations under each section.",
    },
    {
      label: "Ensure Quality & Uniqueness:",
      text: "Avoid duplicate content and keep descriptions precise and engaging.",
    },
    {
      label: "List Prerequisites:",
      text: "Mention any required knowledge or technologies learners should be familiar with before starting the course.",
    },
  ];

  // Data for topic instructions
  const topicInstructions = [
    {
      label: "Select Topic:",
      text: "Create new Title Name or select from predefined topics",
    },
  ];

  return (
    <div className="pl-6">
      <div className="p-4 border border-gray-300 rounded-lg shadow-md">
        <InstructionCard
          title="Instructions to Add Course"
          instructions={courseInstructions}
        />

        <InstructionCard
          title="Instructions to Add Topic"
          instructions={topicInstructions}
        />

        {/* Removed duplicate "Instructions to Add Topic" section */}
      </div>

      {/* Empty container - consider removing if not needed */}
      <div className="p-4 border border-gray-300 rounded-lg shadow-md mt-6"></div>
    </div>
  );
};

// PropTypes for InstructionCard component
InstructionCard.propTypes = {
  title: PropTypes.string.isRequired,
  instructions: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string,
      text: PropTypes.string.isRequired,
    })
  ).isRequired,
};

// PropTypes for AdminIntro component
InstructionCard.propTypes = {
  title: PropTypes.string.isRequired,
  instructions: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string,
      text: PropTypes.string.isRequired,
    })
  ).isRequired,
};
export default AdminIntro;
