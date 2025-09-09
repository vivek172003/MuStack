import { describe, it, expect } from 'vitest';
import { getQuestionButtonClass } from './quizHelpers'; // Update this import path

describe('getQuestionButtonClass', () => {
  // Define the base class that's always included
  const baseClass = "w-10 h-10 flex items-center justify-center rounded-md ";
  
  // Test case 1: Current question
  it('should return purple background for current question', () => {
    const index = 2;
    const currentIndex = 2;
    const selectedAnswers = [null, null, null];
    const visitedQuestions = [0, 1];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-purple-500");
  });
  
  // Test case 2: Question with selected answer
  it('should return green background for questions with selected answers', () => {
    const index = 1;
    const currentIndex = 2;
    const selectedAnswers = [null, "answer", null];
    const visitedQuestions = [0, 1];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-green-500");
  });
  
  // Test case 3: Visited question without answer
  it('should return yellow background for visited questions without answers', () => {
    const index = 0;
    const currentIndex = 2;
    const selectedAnswers = [null, null, null];
    const visitedQuestions = [0, 1];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-yellow-500");
  });
  
  // Test case 4: Unvisited question
  it('should return gray background for unvisited questions', () => {
    const index = 3;
    const currentIndex = 2;
    const selectedAnswers = [null, null, null, null];
    const visitedQuestions = [0, 1, 2];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-gray-700");
  });
  
  // Test case 5: Priority test - current index takes precedence over selected answer
  it('should prioritize current index over selected answer', () => {
    const index = 2;
    const currentIndex = 2;
    const selectedAnswers = [null, null, "answer"];
    const visitedQuestions = [0, 1, 2];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-purple-500");
  });
  
  // Test case 6: Priority test - selected answer takes precedence over visited
  it('should prioritize selected answer over visited status', () => {
    const index = 1;
    const currentIndex = 2;
    const selectedAnswers = [null, "answer", null];
    const visitedQuestions = [0, 1];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-green-500");
  });
  
  // Test case 7: Edge case - empty arrays
  it('should handle empty arrays correctly', () => {
    const index = 0;
    const currentIndex = 0;
    const selectedAnswers = [];
    const visitedQuestions = [];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-purple-500");
  });
  
  // Test case 8: Edge case - non-numeric values
  it('should work with non-numeric indices as well', () => {
    const index = '2';
    const currentIndex = 2;
    const selectedAnswers = [null, null, null];
    const visitedQuestions = [0, 1];
  
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
  
    expect(result).toBe(baseClass + "bg-purple-500");
  });  
  
  // Test case 9: Priority test - all conditions present
  it('should correctly prioritize when all conditions could apply', () => {
    const index = 3;
    const currentIndex = 3;
    const selectedAnswers = [null, null, null, "answer"];
    const visitedQuestions = [0, 1, 2, 3];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-purple-500");
  });
  
  // Test case 10: Different values for selectedAnswers
  it('should treat any non-null value in selectedAnswers as selected', () => {
    const index = 1;
    const currentIndex = 2;
    const selectedAnswers = [null, false, null];
    const visitedQuestions = [0, 1];
    
    const result = getQuestionButtonClass(index, currentIndex, selectedAnswers, visitedQuestions);
    
    expect(result).toBe(baseClass + "bg-green-500");
  });
});