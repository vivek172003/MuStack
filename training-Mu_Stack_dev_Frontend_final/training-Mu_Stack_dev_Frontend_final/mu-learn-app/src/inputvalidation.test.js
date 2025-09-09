import { describe, it, expect } from 'vitest';
import {
  validateForumText,
  validateForumText1,
  validateForumTextDescription,
  validateEmployeeId,
  validateFullName,
  validateEmail,
  validateFeedback
} from './inputvalidation'; // Adjust import path as needed

describe('Validation Utilities', () => {
  describe('validateForumText', () => {
    it('should reject empty text', () => {
      const result = validateForumText('');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Text cannot be empty');
    });

    it('should reject text starting with a space', () => {
      const result = validateForumText(' Hello');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('You have added a space at the start of the input');
    });

    it('should reject text starting with a period', () => {
      const result = validateForumText('.Hello');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Text cannot start with a period');
    });

    it('should reject text starting with a number', () => {
      const result = validateForumText('123 Hello');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('text cannot start with a number or special character');
    });

    it('should validate email format', () => {
      const result = validateForumText('test@example.com');
      expect(result.valid).toBe(true);
    });

    it('should reject text with only special characters', () => {
      const result = validateForumText('!!!');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Text cannot contain only special characters 787888');
    });

    it('should allow text with a mix of alphanumeric characters and spaces', () => {
        const result = validateForumText('Hello World 123');
        expect(result.valid).toBe(true);
      });
  
      it('should allow text with internal periods', () => {
        const result = validateForumText('Hello.World');
        expect(result.valid).toBe(true);
      });
  
      it('should allow text with internal special characters (excluding leading)', () => {
        const result = validateForumText('Hello!World?');
        expect(result.valid).toBe(true);
      });
  
      it('should reject text starting with a special character other than a period', () => {
        const result = validateForumText('!Hello');
        expect(result.valid).toBe(false);
        expect(result.message).toBe('text cannot start with a number or special character');
      });
  
      it('should reject text with only numbers', () => {
        const result = validateForumText('12345');
        expect(result.valid).toBe(false);
        expect(result.message).toBe('Text cannot contain only special characters 787888'); // Consider refining this message
      });
  });

  describe('validateForumText1', () => {
    it('should reject text with more than 10 special characters', () => {
      const result = validateForumText1('Hello!!!!!!!!!!!!');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Text cannot contain more than 10 special characters');
    });

    it('should reject HTML tags', () => {
      const result = validateForumText1('<script>alert("XSS")</script>');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('HTML or script tags are not allowed.');
    });

    it('should validate text within specified length', () => {
      const result = validateForumText1('Hello', 3, 10);
      expect(result.valid).toBe(true);
    });

    it('should reject text shorter than minimum length', () => {
      const result = validateForumText1('Hi', 3, 10);
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Input must be at least 3 characters long');
    });

    it('should allow text with exactly 10 special characters', () => {
        const result = validateForumText1('Hello!!!!!!!!!!');
        expect(result.valid).toBe(true);
      });
  
      it('should handle empty text within the length constraints', () => {
        const result = validateForumText1('', 0, 5);
        expect(result.valid).toBe(true);
      });
  
      it('should handle text equal to the minimum length', () => {
        const result = validateForumText1('abc', 3, 10);
        expect(result.valid).toBe(true);
      });
  
      it('should handle text equal to the maximum length', () => {
        const result = validateForumText1('abcdefghij', 3, 10);
        expect(result.valid).toBe(true);
      });
  
      it('should reject text longer than the maximum length', () => {
        const result = validateForumText1('abcdefghijk', 3, 10);
        expect(result.valid).toBe(false);
        expect(result.message).toContain('Input must be no more than 10 characters long');
      });
  
      it('should handle text with special characters within the length constraints', () => {
        const result = validateForumText1('He!!o', 3, 10);
        expect(result.valid).toBe(true);
      });

  });

  describe('validateForumTextDescription', () => {
    it('should validate description within length constraints', () => {
      const result = validateForumTextDescription('Valid description', 5, 20);
      expect(result.valid).toBe(true);
    });

    it('should reject description outside length constraints', () => {
      const result = validateForumTextDescription('Short', 10, 20);
      expect(result.valid).toBe(false);
    });

    it('should reject description with only special characters', () => {
      const result = validateForumTextDescription('!!!');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Text cannot contain only special characters 67876');
    });
    it('should validate description at the minimum length', () => {
        const result = validateForumTextDescription('Valid', 5, 20);
        expect(result.valid).toBe(true);
      });
  
      it('should validate description at the maximum length', () => {
        const result = validateForumTextDescription('Very long description', 5, 20);
        expect(result.valid).toBe(true);
      });
  
      it('should allow description with alphanumeric and special characters', () => {
        const result = validateForumTextDescription('Description with !@#', 5, 20);
        expect(result.valid).toBe(true);
      });
  
      it('should handle empty description within allowed min length of 0', () => {
        const result = validateForumTextDescription('', 0, 10);
        expect(result.valid).toBe(true);
      });
  });

  describe('validateEmployeeId', () => {
    it('should validate numeric Employee ID', () => {
      const result = validateEmployeeId('12345');
      expect(result.valid).toBe(true);
    });

    it('should validate alphanumeric Employee ID', () => {
      const result = validateEmployeeId('EMP123');
      expect(result.valid).toBe(true);
    });

    it('should reject Employee ID starting with 0', () => {
      const result = validateEmployeeId('01234');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Employee ID cannot start with 0');
    });

    it('should reject invalid Employee ID format', () => {
      const result = validateEmployeeId('AB12');
      expect(result.valid).toBe(false);
    });

    it('should validate Employee ID with mixed case alphanumeric', () => {
        const result = validateEmployeeId('eMp123');
        expect(result.valid).toBe(true);
      });
  
      it('should reject Employee ID with leading and trailing spaces', () => {
        const result = validateEmployeeId(' 123 ');
        expect(result.valid).toBe(false);
      });
  
      it('should reject Employee ID with internal spaces', () => {
        const result = validateEmployeeId('EM P123');
        expect(result.valid).toBe(false);
      });
  
      it('should reject Employee ID with special characters', () => {
        const result = validateEmployeeId('EMP-123');
        expect(result.valid).toBe(false);
      });
  });

  describe('validateFullName', () => {
    it('should validate a valid full name', () => {
      const result = validateFullName('John Doe Smith');
      expect(result.valid).toBe(true);
    });

    it('should reject name with numbers', () => {
      const result = validateFullName('John123 Doe');
      expect(result.valid).toBe(false);
    });

    it('should reject name with special characters', () => {
      const result = validateFullName('John@Doe');
      expect(result.valid).toBe(false);
    });

    it('should reject extremely short names', () => {
      const result = validateFullName('Jo');
      expect(result.valid).toBe(false);
    });

    it('should reject names with more than 3 words', () => {
      const result = validateFullName('John Middle Second Last Name');
      expect(result.valid).toBe(false);
    });
    it('should validate a two-word name', () => {
        const result = validateFullName('John Doe');
        expect(result.valid).toBe(true);
      });
  
      it('should validate a single-word name', () => {
        const result = validateFullName('John');
        expect(result.valid).toBe(true);
      });
  
      it('should allow names with hyphens', () => {
        const result = validateFullName('John-Doe Smith');
        expect(result.valid).toBe(true);
      });
  
      it('should reject names with leading or trailing spaces', () => {
        const result = validateFullName(' John Doe ');
        expect(result.valid).toBe(false);
      });
  
      it('should reject names with multiple spaces between words', () => {
        const result = validateFullName('John  Doe');
        expect(result.valid).toBe(false);
      });
  });

  describe('validateEmail', () => {
    it('should validate correct Mu-Sigma email', () => {
      const result = validateEmail('abc@mu-sigma.com');
      expect(result.valid).toBe(true);
    });

    it('should reject email starting with a space', () => {
      const result = validateEmail(' abc@mu-sigma.com');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Email cannot start with a space');
    });

    it('should reject email with multiple dots', () => {
      const result = validateEmail('ab.c.d@mu-sigma.com');
      expect(result.valid).toBe(false);
    });

    it('should reject email not ending with @mu-sigma.com', () => {
      const result = validateEmail('abc@gmail.com');
      expect(result.valid).toBe(false);
    });
    it('should reject email with no @ symbol', () => {
        const result = validateEmail('abcmusigma.com');
        expect(result.valid).toBe(false);
      });
  
      it('should reject email with @ symbol at the beginning', () => {
        const result = validateEmail('@mu-sigma.com');
        expect(result.valid).toBe(false);
      });
  
      it('should reject email with no domain', () => {
        const result = validateEmail('abc@');
        expect(result.valid).toBe(false);
      });
  
      it('should reject email with a space before @', () => {
        const result = validateEmail('abc @mu-sigma.com');
        expect(result.valid).toBe(false);
        expect(result.message).toBe('Email cannot start with a space'); // Message might need adjustment
      });
  
      it('should reject email with a space after @', () => {
        const result = validateEmail('abc@ mu-sigma.com');
        expect(result.valid).toBe(false);
      });
  });

  describe('validateFeedback', () => {
    it('should reject empty feedback', () => {
      const result = validateFeedback('');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Feedback cannot be empty.');
    });

    it('should reject feedback less than 10 characters', () => {
      const result = validateFeedback('Short');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Characters count can not be less than 10');
    });

    it('should reject feedback more than 1000 characters', () => {
      const result = validateFeedback('a'.repeat(1001));
      expect(result.valid).toBe(false);
      expect(result.message).toBe('Characters count can not be more than 1000');
    });

    it('should reject feedback with HTML tags', () => {
      const result = validateFeedback('<script>alert("XSS")</script>');
      expect(result.valid).toBe(false);
      expect(result.message).toBe('HTML or script tags are not allowed.');
    });
    it('should validate feedback at the minimum length (10 characters)', () => {
        const result = validateFeedback('Ten chars!');
        expect(result.valid).toBe(true);
      });
  
      it('should validate feedback at the maximum length (1000 characters)', () => {
        const result = validateFeedback('a'.repeat(1000));
        expect(result.valid).toBe(true);
      });
  
      it('should allow feedback with alphanumeric characters and spaces', () => {
        const result = validateFeedback('This is valid feedback.');
        expect(result.valid).toBe(true);
      });
  
      it('should allow feedback with common special characters', () => {
        const result = validateFeedback('Feedback with !@#$%^&*()');
        expect(result.valid).toBe(true);
      });
  });
});