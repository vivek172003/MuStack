import { Filter } from "bad-words";
/**
 * Forum text validation utility
 * Rules:
 * 1. Text cannot have more than 10 special characters
 * 2. Special characters should be used properly in context (emails, etc.)
 * 3. Text cannot contain only special characters
 * 4. Trim the spaces from the text before validation if greater than 2 between words
 * 5. Text cannot be empty or whitespace-only
 * 6. Trim leading and trailing spaces
 * 7. Text cannot start with a space (specific error message)
 * 8. Text cannot start with a period
 * 9. Text must be at least 3 characters long (after trimming)
 * 10. Text cannot consist only of numbers (e.g., "00000"). After 10 characters, numbers are allowed only if mixed with letters or valid special characters.
 */



// Function to check minimum length
const minLength = (text, length) => {
  if (typeof text !== "string") return false;
  return text.length >= length;
};

// Function to check maximum length
const maxLength = (text, length) => {
  if (typeof text !== "string") return false;
  return text.length <= length;
};

// Function to check if field contains HTML code (safe regex)
const containsHTMLTags = (text) => {
  if (typeof text !== "string") return false;
  const htmlTagRegex = /<[^<>]{1,50}>/g; // safer bounded pattern
  return htmlTagRegex.test(text);
};

// Function to check if a character is a special character
const isSpecialChar = (char) => {
  return typeof char === "string" && /[^\w\s]/.test(char);
};

// Function to count special characters in text
const countSpecialChars = (text) => {
  if (typeof text !== "string") return 0;
  return [...text].filter(isSpecialChar).length;
};

// Check if text consists of only special characters (ignores spaces)
const isOnlySpecialChars = (text) => {
  if (typeof text !== "string") return false;
  const cleaned = text.replace(/\s/g, "");
  return cleaned.length > 0 && [...cleaned].every(isSpecialChar);
};


// Function to check email format (basic validation)
// Function to validate email format
const isEmailFormat = (text) => {
  if (typeof text !== "string") return false;

  const atCount = (text.match(/@/g) || []).length;
  const dotCount = (text.match(/\./g) || []).length;
  const dashCount = (text.match(/-/g) || []).length;

  if (atCount !== 1 || dotCount > 1 || dashCount > 1) return false;
  if (!/[a-zA-Z]/.test(text)) return false;

  // Safer regex for basic email structure
  const regex = /^[a-zA-Z0-9]+([-.][a-zA-Z0-9]+)?@[a-zA-Z0-9]+\.[a-zA-Z]{2,}$/;
  return regex.test(text);
};

// Function to check if text contains a valid email or URL
const containsValidPattern = (text) => {
  if (typeof text !== "string") return false;

  const emailPattern = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/;
  const urlPattern = /\bhttps?:\/\/[^\s]+\b/;

  return emailPattern.test(text) || urlPattern.test(text);
};

// Function to normalize excessive spaces
const normalizeSpaces = (text) => {
  if (typeof text !== "string") return text;
  return text.trim().replace(/\s{2,}/g, " ");
};

// Main validation function
export const validateForumText = (text) => {
  const filter = new Filter();
  if (filter.isProfane(text)) {
    return {
      valid: false,
      message: "Please remove inappropriate language.",
    };
  }
  // Basic check for empty text
  if (!text?.trim()) {
    return {
      valid: false,
      message: "Text cannot be empty",
    };
  }

  // Check if text starts with a space
  if (text.startsWith(" ")) {
    return {
      valid: false,
      message: "You have added a space at the start of the input",
    };
  }

  // Check if text starts with a period
  if (text.startsWith(".")) {
    return {
      valid: false,
      message: "Text cannot start with a period",
    };
  }

  // Check minimum length (after trimming)
  const trimmedText = text.trim();
  if (trimmedText.length < 2 || trimmedText.length > 600) {
    return {
      valid: false,
      message:
        "Input must be at least 2 characters and less then 600 characters long",
    };
  }

  // Normalize spaces (trim leading/trailing spaces and excess spaces between words)
  const normalizedText = normalizeSpaces(text);

  // Check if text contains only special characters
  if (isOnlySpecialChars(text)) {
    return {
      valid: false,
      message: "Text cannot contain only special characters 787888",
    };
  }
  if (isEmailFormat(normalizedText) || containsValidPattern(normalizedText)) {
    return {
      valid: true,
      normalizedText, // Return the normalized text in case the calling code wants to use it
    };
  }
  if (/^\d/.test(text)) {
    return {
      valid: false,
      message: "text cannot start with a number or special character",
    };
  }

  // All checks passed
  return {
    valid: true,
    normalizedText, // Return the normalized text in case the calling code wants to use it
  };
};

export const validateForumText1 = (text, minLen = 0, maxLen = 0) => {
  // Basic check for empty text
  const filter = new Filter();
  if (containsHTMLTags(text)) {
    return {
      valid: false,
      message: "HTML or script tags are not allowed.",
    };
  }

  if (filter.isProfane(text)) {
    return {
      valid: false,
      message: "Please remove inappropriate language.",
    };
  }

  if (!text?.trim()) {
    return {
      valid: false,
      message: "Text cannot be empty",
    };
  }

  if (/^\d/.test(text)) {
    return {
      valid: false,
      message: "text cannot start with a number or special character",
    };
  }

  // Check if text starts with a space
  if (text.startsWith(" ")) {
    return {
      valid: false,
      message: "You have added a space at the start of the input",
    };
  }

  // Check if text starts with a period
  if (text.startsWith(".")) {
    return {
      valid: false,
      message: "Text cannot start with a period",
    };
  }

  // Check minimum length (after trimming)
  const trimmedText = text.trim();
  if (trimmedText.length < minLen) {
    return {
      valid: false,
      message: `Input must be at least ${minLen} characters long`,
    };
  }

  if (!maxLength(trimmedText, maxLen)) {
    return {
      valid: false,
      message: `Characters count can not be more than ${maxLen}`,
    };
  }

  // Normalize spaces (trim leading/trailing spaces and excess spaces between words)
  const normalizedText = normalizeSpaces(text);

  // Check if text contains only special characters
  if (isOnlySpecialChars(text)) {
    return {
      valid: false,
      message: "Text cannot contain only special characters"
    };
  }

  // Check special character count
  const specialCharCount = countSpecialChars(normalizedText);

  // If text appears to be an email or contains valid patterns, skip the special char restrictions
  if (isEmailFormat(normalizedText) || containsValidPattern(normalizedText)) {
    return {
      valid: true,
      normalizedText, // Return the normalized text in case the calling code wants to use it
    };
  }

  // Check special character limit
  if (specialCharCount > 10) {
    return {
      valid: false,
      message: `Text cannot contain more than 10 special characters (found ${specialCharCount})`,
    };
  }

  // All checks passed
  return {
    valid: true,
    normalizedText, // Return the normalized text in case the calling code wants to use it
  };
};

export const validateForumTextDescription = (text, minLen = 0, maxLen = 0) => {
  const filter = new Filter();

  if (filter.isProfane(text)) {
    return {
      valid: false,
      message: "Please remove inappropriate language.",
    };
  }
  // Basic check for empty text
  if (!text?.trim()) {
    return {
      valid: false,
      message: "Text cannot be empty",
    };
  }

  if (isOnlySpecialChars(text)) {
    return {
      valid: false,
      message: "Text cannot contain only special characters"
    };
  }


  // Check if text starts with a space
  if (text.startsWith(" ")) {
    return {
      valid: false,
      message: "You have added a space at the start of the input",
    };
  }

  // Check if text starts with a period
  if (text.startsWith(".")) {
    return {
      valid: false,
      message: "Text cannot start with a period",
    };
  }

  // Check minimum length (after trimming)
  const trimmedText = text.trim();
  if (
    minLen &&
    maxLen &&
    (trimmedText.length < minLen || trimmedText.length > maxLen)
  ) {
    return {
      valid: false,
      message: `Input must be at least ${minLen} and less then ${maxLen} characters long`,
    };
  }

  // Normalize spaces (trim leading/trailing spaces and excess spaces between words)
  const normalizedText = normalizeSpaces(text);
  
  // All checks passed
  return {
    valid: true,
    normalizedText, // Return the normalized text in case the calling code wants to use it
  };
};

/**
 * Employee ID validation function
 * Rules:
 * 1. Employee ID can be one of two formats:
 *    a. All numeric: 5-8 digits (e.g., 12345, 12345678)
 *    b. 3 capital letters followed by 1-5 digits (e.g., EMP123, MSU45678)
 * 2. No special characters allowed
 * 3. Cannot start with 0
 */


// Helper functions to extract validation logic

const checkBasicName = (name) => {
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return "Please enter your name.";
  }
  return null;
};

const validateNameStructure = (name) => {
  const issues = [];
  const cleanName = name.trim();
  
  if (name.startsWith(" ") || name.endsWith(" ")) {
    issues.push("leading or trailing spaces");
  }
  
  if (/\s{2,}/.test(name)) {
    issues.push("multiple spaces between words");
  }
  
  if (cleanName.length < 3) {
    issues.push("name is too short (min 3 characters)");
  }
  
  if (cleanName.length > 25) {
    issues.push("name is too long (max 25 characters)");
  }
  
  return issues.length ? `Please correct the following: ${issues.join(", ")}.` : null;
};

const validateNameCharacters = (cleanName) => {
  const issues = [];
  
  if (!/^[a-zA-Z\s]+$/.test(cleanName)) {
    issues.push("only alphabets and spaces are allowed");
  }
  
// Check for non-ASCII characters using unicode property escapes
if (/\P{ASCII}/.test(cleanName)) {
  issues.push("avoid emojis or foreign characters");
}
  
  if (/[<>'"%;(){}[\]/\\]/.test(cleanName)) {
    issues.push("no special characters allowed");
  }
  
  if (/\d{3,}|@/.test(cleanName)) {
    issues.push("no numbers or email-like patterns allowed");
  }
  
  return issues.length ? `Invalid characters in name: ${issues.join(", ")}.` : null;
};

const validateWordLevelRules = (words) => {
  if (words.length > 3) {
    return "You can only use up to 3 words in your name.";
  }
  
  // Check for repeating characters
  for (const word of words) {
    if (/(.)\1{2,}/.test(word)) {
      return "Avoid using more than 2 repeating characters in a row.";
    }
  }
  
  // Short name check
  if (words.length === 1 && words[0].length === 3) {
    const uniqueChars = new Set(words[0].toLowerCase());
    if (uniqueChars.size < 3) {
      return "3-letter names should not have repeating characters.";
    }
  }
  
  // Word length check
  for (const word of words) {
    if (word.length < 3 || word.length > 10) {
      return "Each word should be between 3 and 10 characters.";
    }
  }
  
  return null;
};

//actal validation functions

const filter = new Filter();

export const validateEmployeeId = (employeeId) => {
  // Remove any whitespace for validation
  const cleanId = employeeId.trim();

  // Check if the ID starts with space
  if (employeeId.startsWith(" ")) {
    return {
      valid: false,
      message: "Employee ID cannot start with a space",
      normalizedId: cleanId,
    };
  }

  // Check if ID is all zeros
  if (/^0+$/.test(cleanId)) {
    return {
      valid: false,
      message: "Employee ID cannot be all zeros",
      normalizedId: cleanId,
    };
  }

  // Check if the ID is empty
  if (!cleanId) {
    return {
      valid: false,
      message: "Employee ID is required",
      normalizedId: cleanId,
    };
  }

  // Check if ID starts with 0
  if (cleanId.startsWith("0")) {
    return {
      valid: false,
      message: "Employee ID cannot start with 0",
      normalizedId: cleanId,
    };
  }

  // Check if it's a numeric ID (4-8 digits)
  const numericRegex = /^\d{4,8}$/;
  if (numericRegex.test(cleanId)) {
    return {
      valid: true,
      message: "",
      normalizedId: cleanId,
    };
  }

  // Check if it's an alphanumeric ID (3 capital letters + 1-5 digits)
  const alphaNumericRegex = /^[A-Z]{3}\d{1,5}$/;
  if (alphaNumericRegex.test(cleanId)) {
    return {
      valid: true,
      message: "",
      normalizedId: cleanId,
    };
  }

  // Provide specific error message based on the input
  let errorMessage;

  if (/^\d+$/.test(cleanId)) {
    // It's all digits but wrong length
    errorMessage = "Numeric Employee ID must be between 4-8 digits";
  } else if (/^[A-Z]{3}/.test(cleanId)) {
    // Starts with 3 capital letters but rest is wrong
    errorMessage = "After 3 capital letters, must have 1-4 digits";
  } else if (/^[A-Z]{1,2}\d*$/.test(cleanId)) {
    errorMessage = "Alphanumeric ID must start with exactly 3 capital letters";
  } else if (/^[a-z]/.test(cleanId)) {
    errorMessage = "Letters in Employee ID must be uppercase";
  } else {
    // Generic error
    errorMessage =
      "Employee ID must be either 4-8 digits OR 3 capital letters followed by 1-4 digits";
  }

  return {
    valid: false,
    message: errorMessage,
    normalizedId: cleanId,
  };
};

// Enhanced full name validation function

// Main validation function with reduced complexity
export const validateFullName = (name) => {
  // Basic check
  const basicError = checkBasicName(name);
  if (basicError) {
    return { valid: false, message: basicError };
  }
  
  const cleanName = name.trim();
  const words = cleanName.split(/\s+/).filter(Boolean);
  
  // Run validations in sequence, return on first failure
  const structuralError = validateNameStructure(name);
  if (structuralError) {
    return { valid: false, message: structuralError };
  }
  
  const charError = validateNameCharacters(cleanName);
  if (charError) {
    return { valid: false, message: charError };
  }
  
  const wordError = validateWordLevelRules(words);
  if (wordError) {
    return { valid: false, message: wordError };
  }
  
  // Profanity check
  if (filter.isProfane(cleanName)) {
    return { valid: false, message: "Please avoid using inappropriate language." };
  }
  
  return { valid: true };
};
export const validateEmail = (email) => {
  // Check if email starts with a space
  if (email.startsWith(" ")) {
    return {
      valid: false,
      message: "Email cannot start with a space",
    };
  }

  // Check if email starts with a number or dot
  if (/^[0-9.]/.test(email)) {
    return {
      valid: false,
      message: "Email must start with a letter",
    };
  }

  // Check for any spaces in the email
  if (email.includes(" ")) {
    return {
      valid: false,
      message: "Email cannot contain spaces",
    };
  }

  // Email format validation:
  // - Starts with at least 3 letters
  // - Followed by optional alphanumeric characters
  // - Optional: one dot followed by at least 1 alphanumeric character
  // - Ends with @mu-sigma.com
  // - Minimum length of local part is 3 characters (3 letters)

  const emailRegex =
    /^[a-zA-Z]{3}[a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)?@mu-sigma\.com$/;
  if (!emailRegex.test(email)) {
    return {
      valid: false,
      message:
        "Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com",
    };
  }

  // Check for multiple dots
  const localPart = email.split("@")[0];
  if ((localPart.match(/\./g) || []).length > 1) {
    return {
      valid: false,
      message: "Email can contain at most one dot before @mu-sigma.com",
    };
  }

  // Check minimum length of local part (3 characters)
  if (localPart.length < 3) {
    return {
      valid: false,
      message: "Email local part must be at least 3 characters long",
    };
  }

  // Check for any special characters other than the single dot
  if (/[^a-zA-Z0-9.]/.test(localPart)) {
    return {
      valid: false,
      message:
        "Email can only contain alphanumeric characters and at most one dot before @mu-sigma.com",
    };
  }

  // Check if dot is at the start or end of local part (if dot exists)
  if (
    localPart.includes(".") &&
    (localPart.startsWith(".") || localPart.endsWith("."))
  ) {
    return {
      valid: false,
      message: "Dot cannot be at the start or end of the email local part",
    };
  }

  return {
    valid: true,
    message: "",
  };
};

//Function to check valid Feedback
// Function to check valid Feedback
export const validateFeedback = (feedbackText) => {
  const trimmedFeedback = feedbackText;
  const filter = new Filter();
  
  if (!trimmedFeedback) {
    return {
      valid: false,
      message: "Feedback cannot be empty."
    };
  }
  
  if (!minLength(trimmedFeedback, 10)) {
    return {
      valid: false,
      message: "Characters count can not be less than 10",
    };
  }
  
  if (!maxLength(trimmedFeedback, 1000)) {
    return {
      valid: false,
      message: "Characters count can not be more than 1000",
    };
  }
  
  if (containsHTMLTags(trimmedFeedback)) {
    return {
      valid: false,
      message: "HTML or script tags are not allowed.",
    };
  }
  
  if (filter.isProfane(trimmedFeedback)) {
    return {
      valid: false,
      message: "Please remove inappropriate language.",
    };
  }
  
  return {
    valid: true,
    message: "Feedback Submitted!!",
  };
};
