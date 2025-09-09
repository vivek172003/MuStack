// validateForm.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  validateInput, 
  validateField, 
  validateListItem,
  validateForm
} from '../../AdminComponents/Courses/validation'; // Update with actual path

// Mock the imported validation function
vi.mock("../../../inputvalidation", () => ({
  validateForumText: vi.fn((value) => {
    // Basic mock implementation
    if (!value || value.trim() === '') {
      return { valid: false, message: 'Text cannot be empty' };
    }
    if (value.includes('invalid')) {
      return { valid: false, message: 'Text contains invalid content' };
    }
    return { valid: true, message: '' };
  })
}));

describe('validateInput', () => {
  it('should return valid for valid input', () => {
    const result = validateInput('Valid text', 'field');
    expect(result.isValid).toBe(true);
    expect(result.errorMessage).toBe('');
  });

  it('should return invalid for invalid input', () => {
    const result = validateInput('invalid text', 'field');
    expect(result.isValid).toBe(false);
    expect(result.errorMessage).toBe('Text contains invalid content');
  });

  it('should return invalid for empty input', () => {
    const result = validateInput('', 'field');
    expect(result.isValid).toBe(false);
    expect(result.errorMessage).toBe('Text cannot be empty');
  });
});

describe('validateField', () => {
  describe('courseTitle field', () => {
    it('should validate non-empty course title', () => {
      expect(validateField('courseTitle', 'JavaScript Course')).toBe('');
    });

    it('should return error for empty course title', () => {
      expect(validateField('courseTitle', '')).toBe('Course Title is required');
    });

    it('should return error for invalid course title', () => {
      expect(validateField('courseTitle', 'invalid title')).toBe('Text contains invalid content');
    });
  });

  describe('courseDescription field', () => {
    it('should validate non-empty course description', () => {
      expect(validateField('courseDescription', 'A great course description')).toBe('');
    });

    it('should return error for empty course description', () => {
      expect(validateField('courseDescription', '')).toBe('Course Description is required');
    });

    it('should return error for invalid course description', () => {
      expect(validateField('courseDescription', 'invalid description')).toBe('Text contains invalid content');
    });
  });

  describe('duration field', () => {
    it('should validate valid duration', () => {
      expect(validateField('duration', '30')).toBe('');
    });

    it('should return error for empty duration', () => {
      expect(validateField('duration', '')).toBe('Course duration is required');
    });

    it('should return error for non-numeric duration', () => {
      expect(validateField('duration', 'abc')).toBe('Please enter a valid number');
    });

    it('should return error for duration less than 1', () => {
      expect(validateField('duration', '0')).toBe('Course duration must be at least 1 day');
    });

    it('should return error for duration more than 365', () => {
      expect(validateField('duration', '366')).toBe('Course duration cannot exceed 365 days');
    });

    it('should return error for non-integer duration', () => {
      expect(validateField('duration', '10.5')).toBe('Course duration must be an Integer');
    });
  });

  it('should return empty string for unknown field names', () => {
    expect(validateField('unknownField', 'some value')).toBe('');
  });
});

describe('validateListItem', () => {
  it('should validate non-empty list item', () => {
    expect(validateListItem('Valid point', 0, 'Benefit')).toBe('');
  });

  it('should return error for empty list item', () => {
    expect(validateListItem('', 0, 'Benefit')).toBe('Benefit point is required');
  });

  it('should return error for invalid list item content', () => {
    expect(validateListItem('invalid content', 2, 'Overview')).toBe('Text contains invalid content');
  });
});

describe('validateForm', () => {
  let formData, overview, benefits, learningPoints, topics, setErrors;

  beforeEach(() => {
    formData = {
      courseTitle: 'JavaScript Mastery',
      courseDescription: 'Complete guide to JavaScript',
      duration: '30'
    };
    
    overview = ['Overview point 1', 'Overview point 2'];
    benefits = ['Benefit 1', 'Benefit 2'];
    learningPoints = ['Learning point 1', 'Learning point 2'];
    
    topics = [
      {
        topicName: 'Topic 1',
        subtopics: [
          {
            subtopicName: 'Subtopic 1',
            subtopicContent: [
              {
                heading: 'Content Heading 1',
                contentPoints: ['Point 1', 'Point 2'],
                language: 'JavaScript',
                codeSnippets: ['console.log("Hello");', 'const x = 10;']
              }
            ]
          }
        ]
      }
    ];
    
    setErrors = vi.fn();
  });

  it('should validate a valid form', () => {
    const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
    expect(result).toBe(true);
    expect(setErrors).toHaveBeenCalledWith({});
  });

  describe('form field validations', () => {
    it('should fail validation when courseTitle is empty', () => {
      formData.courseTitle = '';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        courseTitle: 'Course Title is required'
      }));
    });

    it('should fail validation when courseDescription is empty', () => {
      formData.courseDescription = '';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        courseDescription: 'Course Description is required'
      }));
    });

    it('should fail validation when duration is invalid', () => {
      formData.duration = 'abc';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        duration: 'Please enter a valid number'
      }));
    });
  });

  describe('lists validations', () => {
    it('should fail when overview is empty', () => {
      const result = validateForm(formData, [], benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        overview: 'At least one overview is required'
      }));
    });

    it('should fail when benefits is empty', () => {
      const result = validateForm(formData, overview, [], learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        benefits: 'At least one benefit is required'
      }));
    });

    it('should fail when learningPoints is empty', () => {
      const result = validateForm(formData, overview, benefits, [], topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        learningPoints: 'At least one learning point is required'
      }));
    });

    it('should validate individual list items', () => {
      overview[1] = 'invalid content';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'overview_1': 'Text contains invalid content'
      }));
    });
  });

  describe('topics validations', () => {
    it('should fail when no topics are provided', () => {
      const result = validateForm(formData, overview, benefits, learningPoints, [], setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        topics: 'At least one topic is required'
      }));
    });

    it('should fail when topic name is empty', () => {
      topics[0].topicName = '';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'topic_0_name': 'Topic name is required'
      }));
    });
  });

  describe('subtopics validations', () => {
    it('should fail when subtopic name is empty', () => {
      topics[0].subtopics[0].subtopicName = '';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'subtopic_0_0_name': 'Subtopic name is required',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });
  });

  describe('content validations', () => {
    it('should fail when content heading is empty', () => {
      topics[0].subtopics[0].subtopicContent[0].heading = '';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'content_0_0_0_heading': 'Content section heading is required',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });

    it('should fail when content points are empty', () => {
      topics[0].subtopics[0].subtopicContent[0].contentPoints = [];
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'content_0_0_0_points': 'At least one content point is required',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });

    it('should fail when content points contain empty string', () => {
      topics[0].subtopics[0].subtopicContent[0].contentPoints = ['Valid point', ''];
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'content_0_0_0_point_1': 'Content point cannot be empty',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });

    it('should fail when language is empty', () => {
      topics[0].subtopics[0].subtopicContent[0].language = '';
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'content_0_0_0_language': 'Programming language is required',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });

    it('should fail when code snippets are empty', () => {
      topics[0].subtopics[0].subtopicContent[0].codeSnippets = [];
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'content_0_0_0_snippets': 'At least one code snippet is required',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });

    it('should fail when code snippets contain empty string', () => {
      topics[0].subtopics[0].subtopicContent[0].codeSnippets = ['console.log("Hello");', ''];
      const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
      expect(result).toBe(false);
      expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
        'content_0_0_0_snippet_1': 'Code snippet cannot be empty',
        'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
      }));
    });
  });

  it('should handle multiple validation errors', () => {
    formData.courseTitle = '';
    formData.duration = '-1';
    benefits = [];
    topics[0].topicName = '';
    
    const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
    expect(result).toBe(false);
    expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
      courseTitle: 'Course Title is required',
      duration: 'Course duration must be at least 1 day',
      benefits: 'At least one benefit is required',
      'topic_0_name': 'Topic name is required'
    }));
  });

  it('should handle null values in content', () => {
    topics[0].subtopics[0].subtopicContent[0] = {
      heading: null,
      contentPoints: null,
      language: null,
      codeSnippets: null
    };
    
    const result = validateForm(formData, overview, benefits, learningPoints, topics, setErrors);
    expect(result).toBe(false);
    expect(setErrors).toHaveBeenCalledWith(expect.objectContaining({
      'content_0_0_0_heading': 'Content section heading is required',
      'content_0_0_0_points': 'At least one content point is required',
      'content_0_0_0_language': 'Programming language is required', 
      'content_0_0_0_snippets': 'At least one code snippet is required',
      'subtopics': 'Please check your subtopics, content sections, content points, and code snippets for errors'
    }));
  });
});