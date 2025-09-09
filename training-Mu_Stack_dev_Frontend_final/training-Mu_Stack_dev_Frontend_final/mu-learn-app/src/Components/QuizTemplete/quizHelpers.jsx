export const getQuestionButtonClass = (
  index,
  currentIndex,
  selectedAnswers,
  visitedQuestions
) => {
  const baseClass = "w-10 h-10 flex items-center justify-center rounded-md ";
  
  const numericIndex = Number(index);

  if (currentIndex === numericIndex) {
    return baseClass + "bg-purple-500";
  }
  if (selectedAnswers[numericIndex] !== null) {
    return baseClass + "bg-green-500";
  }
  if (visitedQuestions.includes(numericIndex)) {
    return baseClass + "bg-yellow-500";
  }
  return baseClass + "bg-gray-700";
};
