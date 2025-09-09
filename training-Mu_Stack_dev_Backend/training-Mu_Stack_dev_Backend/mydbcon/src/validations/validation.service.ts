import { Injectable, OnModuleInit } from '@nestjs/common';
import validator from 'validator';
import { JSDOM } from 'jsdom';


@Injectable()
export class ValidationService implements OnModuleInit {
  async onModuleInit() {
    // Initialization if needed
  }

  // Helper functions
  private minLength(text: string, length: number): boolean {
    return text.length >= length;
  }

  private maxLength(text: string, length: number): boolean {
    return text.length <= length;
  }

  private containsHTMLTags(text: string): boolean {
    const dom = new JSDOM(`<body>${text}</body>`);
    const body = dom.window.document.body;
    return Array.from(body.childNodes).some((node: Node) => node.nodeType === 1);
  }
  

  private isSpecialChar(char: string): boolean {
    return /[^\w\s]/.test(char);
  }

  private countSpecialChars(text: string): number {
    let count = 0;
    for (const char of text) {
      if (this.isSpecialChar(char)) {
        count++;
      }
    }
    return count;
  }

  private isOnlySpecialChars(text: string): boolean {
    const textWithoutSpaces = text.replace(/\s/g, '');
    if (textWithoutSpaces.length === 0) return false;
    for (const char of text) {
      if (!this.isSpecialChar(char)) {
        return false;
      }
    }
    return true;
  }

  private isEmailFormat(text: string): boolean {
    const atCount = (text.match(/@/g) || []).length;
    const dotCount = (text.match(/\./g) || []).length;
    const dashCount = (text.match(/-/g) || []).length;

    if (atCount !== 1 || dotCount > 1 || dashCount > 1) return false;
    if (!/[a-zA-Z]/.test(text)) return false;

    const regex = /^[a-zA-Z0-9,]+(?:[-.][a-zA-Z0-9,]+)?@[a-zA-Z0-9,]+\.[a-zA-Z]{2,}$/;
    return regex.test(text);
  }

  private containsValidPattern(text: string): boolean {
    // Using validator library to validate email
    if (validator.isEmail(text)) {
        return true;
    }

    // Using validator library to validate URL
    if (validator.isURL(text)) {
        return true;
    }

    return false;
}

  private normalizeSpaces(text: string): string {
    const trimmedText = text.trim();
    return trimmedText.replace(/\s+/g, ' ');
  }

  // Main validation functions
 // Function to check if there are repeated letters more than twice consecutively
private hasNoRepeatedLetters(text: string): boolean {
    return !/(.)\1{2,}/.test(text); // No same letter repeated more than 2 times consecutively
  }
  
  // Function to check if there are at least 'minWords' words
  private hasMinimumWords(text: string, minWords: number = 2): boolean {
    const wordCount = text.trim().split(/\s+/).length;
    return wordCount >= minWords;
  }

  validateCourseID(courseID: number | string): { valid: boolean; message: string } {
    const id = Number(courseID);
    if (isNaN(id) || !Number.isInteger(id)) {
      return {
        valid: false,
        message: 'Course ID must be a valid integer',
      };
    }
    if (id <= 0) {
      return {
        valid: false,
        message: 'Course ID must be a positive integer',
      };
    }
    return {
      valid: true,
      message: '',
    };
  }
  
  validateForumText(text: string): { valid: boolean; message?: string; normalizedText?: string } {
  
    // Basic check for empty text
    if (!text?.trim()) {
      return {
        valid: false,
        message: "Input description cannot be empty"
      };
    }
  
    // Check if text starts with a space
    if (text.startsWith(' ')) {
      return {
        valid: false,
        message: "You have added a space at the start of the input"
      };
    }
  
    const trimmedText = text.trim();
    
    // Check minimum length (after trimming)
    if (trimmedText.length < 3 || trimmedText.length > 600) {
      return {
        valid: false,
        message: "Input must be at least 3 characters and less than 600 characters long"
      };
    }
  
    // Normalize spaces (trim leading/trailing spaces and excess spaces between words)
    const normalizedText = this.normalizeSpaces(text);
  
    // Check if text contains only special characters
    if (this.isOnlySpecialChars(normalizedText)) {
      return {
        valid: false,
        message: "Text cannot contain only special characters"
      };
    }

    // All checks passed
    return { 
      valid: true,
      normalizedText
    };
  }  

  isValidURL(text: string): boolean {
    const regex = /^(https?|ftp):\/\/[^\s/$.?#].[^\s]*$/i;
    return regex.test(text);
  }

  validateForumText1(
    text: string,
    minLen: number = 5,
    maxLen: number = 50
  ): { valid: boolean; message?: string; normalizedText?: string } {
    
    if (this.containsHTMLTags(text)) {
      return {
        valid: false,
        message: "HTML or script tags are not allowed."
      };
    }
  
    if (!text?.trim()) {
      return {
        valid: false,
        message: "Input cannot be empty"
      };
    }
  
    const trimmedText = text.trim();
  
    if (/^\d/.test(trimmedText) || /^[^a-zA-Z0-9]/.test(trimmedText)) {
      return {
        valid: false,
        message: "Text cannot start with a number or special character"
      };
    }
  
    if (trimmedText.length < minLen) {
      return {
        valid: false,
        message: `Input must be at least ${minLen} characters long`
      };
    }

    if (/^\d/.test(text)) {
        return {
          valid: false,
          message: "text cannot start with a number or special character"
        };
      }
  
    if (!this.maxLength(trimmedText, maxLen)) {
      return {
        valid: false,
        message: `Characters count cannot be more than ${maxLen}`
      };
    }
  
    const normalizedText = this.normalizeSpaces(trimmedText);
  
    // Must check again after normalize
    if (normalizedText.length < minLen) {
      return {
        valid: false,
        message: `Input must be at least ${minLen} characters long after cleaning`
      };
    }
  
    if (this.isOnlySpecialChars(normalizedText)) {
      return {
        valid: false,
        message: "Text cannot contain only special characters"
      };
    }
  
    const specialCharCount = this.countSpecialChars(normalizedText);
  
    if (this.isEmailFormat(normalizedText) || this.containsValidPattern(normalizedText)) {
      return {
        valid: true,
        normalizedText
      };
    }
  
    if (specialCharCount > 10) {
      return {
        valid: false,
        message: `Text cannot contain more than 10 special characters (found ${specialCharCount})`
      };
    }
  
    return {
      valid: true,
      normalizedText
    };
  }
  

  validateEmployeeId(employeeId: string): { valid: boolean; message: string; normalizedId?: string } {
    // Remove any whitespace for validation
    const cleanId = employeeId.trim();

    // Check if the ID starts with space
    if (employeeId.startsWith(' ')) {
      return {
        valid: false,
        message: "Employee ID cannot start with a space",
        normalizedId: cleanId
      };
    }
    
    // Check if ID is all zeros
    if (/^0+$/.test(cleanId)) {
      return {
        valid: false,
        message: "Employee ID cannot be all zeros",
        normalizedId: cleanId
      };
    }
    
    // Check if the ID is empty
    if (!cleanId) {
      return {
        valid: false,
        message: "Employee ID is required",
        normalizedId: cleanId
      };
    }
    
    // Check if ID starts with 0
    if (cleanId.startsWith('0')) {
      return {
        valid: false,
        message: "Employee ID cannot start with 0",
        normalizedId: cleanId
      };
    }
    
    // Check if it's a numeric ID (4-5 digits)
    const numericRegex = /^\d{4,5}$/;
    if (numericRegex.test(cleanId)) {
      return {
        valid: true,
        message: '',
        normalizedId: cleanId
      };
    }
    
    // Check if it's an alphanumeric ID (3 capital letters + 1-5 digits)
    const alphaNumericRegex = /^[A-Z]{3}\d{1,5}$/;

    if (alphaNumericRegex.test(cleanId)) {
      return {
        valid: true,
        message: '',
        normalizedId: cleanId
      };
    }
    
    // Provide specific error message based on the input
    let errorMessage;
    
    if (/^\d+$/.test(cleanId)) {
        // It's all digits but wrong length
        errorMessage = "Numeric Employee ID must be between 4-5 digits";
      } else if (/^MUS\d{1,4}$/.test(cleanId)) {
        // Valid format MUS + 1-4 digits (no error)
        errorMessage = null;
      } else if (/^[A-Z]{3}\d*$/.test(cleanId)) {
        errorMessage = "Employee ID must start with 'MUS' followed by 1-4 digits, e.g., MUS1234";
      } else if (/^[a-z]/.test(cleanId)) {
        errorMessage = "Letters in Employee ID must be uppercase and start with 'MUS'";
      } else {
        errorMessage = "Employee ID must be either 4-8 charcters OR 'MUS' followed by 1-4 digits";
      }      
    
    return {
      valid: false,
      message: errorMessage,
      normalizedId: cleanId
    };
  }
  validateFullName(name: string): { valid: boolean; message: string } {
    if (!this.isValidInput(name)) {
      return { valid: false, message: "Please enter your name." };
    }
  
    const cleanName = name.trim();
    const words = cleanName.split(/\s+/).filter(Boolean);
  
    const structuralIssues = this.getStructuralIssues(name, cleanName);
    const charIssues = this.getCharacterIssues(cleanName);
    const errors: string[] = [];
  
    if (structuralIssues.length) {
      errors.push(`Please correct the following: ${structuralIssues.join(", ")}.`);
    }
  
    if (charIssues.length) {
      errors.push(`Invalid characters in name: ${charIssues.join(", ")}.`);
    }
  
    this.validateWordLevel(words, errors);
  
    if (errors.length) {
      return { valid: false, message: errors[0] };
    }
  
    return { valid: true, message: "" };
  }
  
  private isValidInput(name: string): boolean {
    return !!name && typeof name === "string" && name.trim().length > 0;
  }
  
  private getStructuralIssues(name: string, cleanName: string): string[] {
    const issues: string[] = [];
    if (name.startsWith(' ') || name.endsWith(' ')) issues.push("leading or trailing spaces");
    if (/\s{2,}/.test(name)) issues.push("multiple spaces between words");
    if (cleanName.length < 3) issues.push("name is too short (min 3 characters)");
    if (cleanName.length > 25) issues.push("name is too long (max 25 characters)");
    return issues;
  }
  
  private getCharacterIssues(name: string): string[] {
    const issues: string[] = [];
    if (!/^[a-zA-Z\s]+$/.test(name)) issues.push("only alphabets and spaces are allowed");
    if (/[^ -~]/.test(name)) {
      issues.push("avoid emojis or non-ASCII characters");
    }
    const specialChars = ['<', '>', '\'', '"', '%', ';', '(', ')', '{', '}', '[', ']', '\\'];
    if (specialChars.some(char => name.includes(char))) {
      issues.push("no special characters allowed");
    }
    if (/\d{3,}|@/.test(name)) issues.push("no numbers or email-like patterns allowed");
    return issues;
  }
  
  private validateWordLevel(words: string[], errors: string[]): void {
    if (words.length > 3) {
      errors.push("You can only use up to 3 words in your name.");
    }
  
    const uniqueWords = new Set(words.map(w => w.toLowerCase()));
    if (uniqueWords.size < words.length) {
      errors.push("Try not to repeat the same word in your name.");
    }
  
    if (words.some(word => /(.)\1{2,}/.test(word))) {
      errors.push("Avoid using more than 2 repeating characters in a row.");
    }
  
    if (words.length === 1 && words[0].length === 3) {
      const uniqueChars = new Set(words[0].toLowerCase());
      if (uniqueChars.size < 3) {
        errors.push("3-letter names should not have repeating characters.");
      }
    }
  
    if (words.some(word => word.length < 3 || word.length > 10)) {
      errors.push("Each word should be between 3 and 10 characters.");
    }
  }  

  validateEmail(email: string): { valid: boolean; message: string } {
    if (!email || typeof email !== 'string') {
      return {
        valid: false,
        message: "Email is required and must be a valid string"
      };
    }
    
    // Check if email starts with a space
    if (email.startsWith(' ')) {
      return {
        valid: false,
        message: "Email cannot start with a space"
      };
    }

    // Check if email starts with a number or dot
    if (/^[0-9.]/.test(email)) {
      return {
        valid: false,
        message: "Email must start with a letter"
      };
    }

    // Check for any spaces in the email
    if (email.includes(' ')) {
      return {
        valid: false,
        message: "Email cannot contain spaces"
      };
    }

    // Email format validation for mu-sigma.com
    const emailRegex = /^[a-zA-Z]{3}[a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)?@mu-sigma\.com$/;
    if (!emailRegex.test(email)) {
      return {
        valid: false,
        message: "Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com"
      };
    }

    // Check for multiple dots
    const localPart = email.split('@')[0];
    if ((localPart.match(/\./g) || []).length > 1) {
      return {
        valid: false,
        message: "Email can contain at most one dot before @mu-sigma.com"
      };
    }

    // Check minimum length of local part (3 characters)
    if (localPart.length < 3) {
      return {
        valid: false,
        message: "Email local part must be at least 3 characters long"
      };
    }

    // Check for any special characters other than the single dot
    if (/[^a-zA-Z0-9.]/.test(localPart)) {
      return {
        valid: false,
        message: "Email can only contain alphanumeric characters and at most one dot before @mu-sigma.com"
      };
    }

    // Check if dot is at the start or end of local part (if dot exists)
    if (localPart.includes('.') && (localPart.startsWith('.') || localPart.endsWith('.'))) {
      return {
        valid: false,
        message: "Dot cannot be at the start or end of the email local part"
      };
    }

    return {
      valid: true,
      message: ""
    };
  }

  validateFeedback(feedbackText: string): { valid: boolean; message: string } {
    const trimmedFeedback = feedbackText;

    if (!trimmedFeedback) {
      return {
        valid: false, 
        message: "Feedback cannot be empty."
      };
    }

    if (!this.minLength(trimmedFeedback, 5)) {
      return {
        valid: false,
        message: "Characters count can not be less than 5"
      };
    }

    if (!this.maxLength(trimmedFeedback, 1000)) {
      return {
        valid: false,
        message: "Characters count can not be more than 1000"
      };
    }

    if (this.containsHTMLTags(trimmedFeedback)) {
      return {
        valid: false,
        message: "HTML or script tags are not allowed."
      };
    }

    return {
      valid: true,
      message: "Feedback Submitted!!"
    };
  }

  // New validation methods for login, password, and request access
  validatePassword(password: string): { valid: boolean; message: string } {
    if (!password) {
      return {
        valid: false,
        message: "Invalid Password!!"
      };
    }

    if (password.startsWith(' ') || password.endsWith(' ')) {
      return {
        valid: false,
        message: "Password cannot start or end with spaces"
      };
    }

    if (password.length < 8) {
      return {
        valid: false,
        message: "Password must be at least 8 characters long"
      };
    }

    if (password.length > 30) {
      return {
        valid: false,
        message: "Password cannot exceed 30 characters"
      };
    }

    // Check for at least one uppercase letter
    if (!/[A-Z]/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least one uppercase letter"
      };
    }

    // Check for at least one lowercase letter
    if (!/[a-z]/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least one lowercase letter"
      };
    }

    // Check for at least one number
    if (!/\d/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least one number"
      };
    }

    // Check for at least one special character
    if (!/[!@#$%^&*()_+\-={}[\];':"\\|,.<>/?]/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least one special character"
      };
    }    

    // Check for sequential characters (e.g., "abcdef", "123456")
    const lower = password.toLowerCase();
    const sequences = "abcdefghijklmnopqrstuvwxyz0123456789";

    for (let i = 0; i <= sequences.length - 3; i++) {
      const sub = sequences.slice(i, i + 3);
      if (lower.includes(sub)) {
        return {
          valid: false,
          message: "Password cannot contain sequential characters"
        };
      }
    }


    return {
      valid: true,
      message: ""
    };
  }

  validateLoginEmail(email: string): { valid: boolean; message: string } {
    if (!email) {
      return {
        valid: false,
        message: "Email is required"
      };
    }

    if (email.startsWith(' ') || email.endsWith(' ')) {
      return {
        valid: false,
        message: "Email cannot start or end with spaces"
      };
    }

    // Basic email format validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!emailRegex.test(email)) {
      return {
        valid: false,
        message: "Please enter a valid email address"
      };
    }

    return {
      valid: true,
      message: ""
    };
  }

  validateCourseObject(obj: any): string[] {
    const errors: string[] = [];
  
    function validateField(key: string, value: any, path: string) {
      const fullPath = `${path}.${key}`;
  
      if(key=="content" || key=="codeSnippet" || key=="duration" || key=="durationMetric")
        return;
      
      if (typeof value === 'string') {
        if (/^[\s\d]/.test(value)) {
          errors.push(`${fullPath} should not start with a space or number`);
        }
        if (/\s{2,}/.test(value)) {
          errors.push(`${fullPath} should not contain multiple consecutive spaces`);
        }
        if (value.trim().length < 2) {
          errors.push(`${fullPath} should be at least 2 characters long`);
        }
      } else if (typeof value === 'number') {
        if (!Number.isInteger(value) || value <= 0) {
          errors.push(`${fullPath} should be an integer greater than 0`);
        }
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => {
          validateField(`[${index}]`, item, fullPath);
        });
      } else if (typeof value === 'object' && value !== null) {
        Object.entries(value).forEach(([k, v]) => validateField(k, v, fullPath));
      }
    }
  
    Object.entries(obj).forEach(([key, value]) => {
      validateField(key, value, 'root');
    });
  
    return errors;
  }

  errorMessage(error: Error): Object{
    return {
      "message":error.message,
      "error":error.name
    }
  }
  
  validateCorrectRoleName(roleName: string): { valid: boolean; message: string } {
    if (!roleName || typeof roleName !== "string" || roleName.trim().length === 0) {
      return { valid: false, message: "Please enter the correct role name." };
    }
  
    const cleanName = roleName.trim();
    const words = cleanName.split(/\s+/).filter(Boolean);
    const errors: string[] = [];
  
    this.validateStructure(cleanName, words, errors);
    this.validateCharacters(cleanName, errors);
    this.validateWordRepetition(words, errors);
    this.validateRepeatingCharacters(words, errors);
    this.validateThreeLetterWords(words, errors);
  
    if (errors.length) {
      return { valid: false, message: errors[0] };
    }
  
    return { valid: true, message: "" };
  }
  
  private validateStructure(cleanName: string, words: string[], errors: string[]) {
      const structuralIssues: string[] = [];
      if (cleanName.startsWith(' ') || cleanName.endsWith(' ')) {
        structuralIssues.push("leading or trailing spaces");
      }
      if (/\s{2,}/.test(cleanName)) {
        structuralIssues.push("multiple spaces between words");
      }
      if (cleanName.length < 3) {
        structuralIssues.push("role name is too short (min 3 characters)");
      }
      if (cleanName.length > 25) {
        structuralIssues.push("role name is too long (max 25 characters)");
      }
      if (structuralIssues.length) {
        errors.push(`Please correct the following: ${structuralIssues.join(", ")}.`);
      }
  }
  
  private validateCharacters(cleanName: string, errors: string[]) {
    const charIssues: string[] = [];
    if (!/^[a-zA-Z\s]+$/.test(cleanName)) {
      charIssues.push("only alphabets and spaces are allowed");
    }
    if (/[<>'"%;(){}[\]\\]/.test(cleanName)) {
      charIssues.push("no special characters allowed");
    }
    if (/\d{3,}|@/.test(cleanName)) {
      charIssues.push("no numbers or email-like patterns allowed");
    }
    if (charIssues.length) {
      errors.push(`Invalid characters in role name: ${charIssues.join(", ")}.`);
    }
  }
  
  private validateWordRepetition(words: string[], errors: string[]) {
    const uniqueWords = new Set(words.map(w => w.toLowerCase()));
    if (uniqueWords.size < words.length) {
      errors.push("Try not to repeat the same word in the role name.");
    }
  }
  
  private validateRepeatingCharacters(words: string[], errors: string[]) {
    for (const word of words) {
      if (/(.)\1{2,}/.test(word)) {
        errors.push("Avoid using more than 2 repeating characters in a row in the role name.");
        break;
      }
    }
  }
  
  private validateThreeLetterWords(words: string[], errors: string[]) {
      if (words.length === 1 && words[0].length === 3) {
          const uniqueChars = new Set(words[0].toLowerCase());
          if (uniqueChars.size < 3) {
              errors.push("3-letter role names should not have repeating characters.");
          }
      }
  }
  
}