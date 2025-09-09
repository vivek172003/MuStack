import { Test, TestingModule } from '@nestjs/testing';
import { ValidationService } from './validation.service';

describe('ValidationService', () => {
  let service: ValidationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ValidationService],
    }).compile();

    service = module.get<ValidationService>(ValidationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('should initialize without errors', async () => {
      await expect(service.onModuleInit()).resolves.toBeUndefined();
    });
  });

  describe('validateForumText', () => {
    it('should return invalid for empty text', () => {
      expect(service.validateForumText('')).toEqual({
        valid: false,
        message: 'Input description cannot be empty',
      });
      expect(service.validateForumText('   ')).toEqual({
        valid: false,
        message: 'Input description cannot be empty',
      });
    });

    it('should return invalid for text starting with space', () => {
      expect(service.validateForumText(' Hello')).toEqual({
        valid: false,
        message: 'You have added a space at the start of the input',
      });
    });

    it('should return invalid for text starting with period, number, or special character', () => {
      expect(service.validateForumText('.Hello')).toEqual({
        valid: false,
        message: 'Text cannot start with a period, number, or special character',
      });
      expect(service.validateForumText('1Hello')).toEqual({
        valid: false,
        message: 'Text cannot start with a period, number, or special character',
      });
      expect(service.validateForumText('#Hello')).toEqual({
        valid: false,
        message: 'Text cannot start with a period, number, or special character',
      });
    });

    it('should return invalid for text less than 3 characters or more than 600', () => {
      expect(service.validateForumText('Hi')).toEqual({
        valid: false,
        message: 'Input must be at least 3 characters and less than 600 characters long',
      });
      expect(service.validateForumText('A'.repeat(601))).toEqual({
        valid: false,
        message: 'Input must be at least 3 characters and less than 600 characters long',
      });
    });

    it('should return invalid for text with less than 3 words', () => {
      expect(service.validateForumText('Hi there')).toEqual({
        valid: false,
        message: 'Input description must have at least 3 words.',
      });
    });

    it('should return invalid for text with repeated letters more than twice', () => {
      expect(service.validateForumText('Hello aaa world')).toEqual({
        valid: false,
        message: 'Text cannot have repeated letters more than twice consecutively.',
      });
    });

    it('should return invalid for text with only special characters', () => {
      expect(service.validateForumText('!@#$%')).toEqual({
        valid: false,
        message: 'Text cannot start with a period, number, or special character',
      });
    });

    it('should return invalid for email format due to word count', () => {
      expect(service.validateForumText('test@example.com')).toEqual({
        valid: false,
        message: 'Input description must have at least 3 words.',
      });
    });

    it('should return invalid for URL pattern due to word count', () => {
      expect(service.validateForumText('https://example.com')).toEqual({
        valid: false,
        message: 'Input description must have at least 3 words.',
      });
    });

    it('should return valid with normalized text for valid input', () => {
      expect(service.validateForumText('Hi world test')).toEqual({
        valid: true,
        normalizedText: 'Hi world test',
      });
    });
  });

  describe('isValidURL', () => {
    it('should return true for valid URLs', () => {
      expect(service.isValidURL('https://example.com')).toBe(true);
      expect(service.isValidURL('http://test.org')).toBe(true);
      expect(service.isValidURL('ftp://ftp.example.com')).toBe(true);
    });

    it('should return false for invalid URLs', () => {
      expect(service.isValidURL('htp://example.com')).toBe(false);
      expect(service.isValidURL('https://')).toBe(false);
      expect(service.isValidURL('example.com')).toBe(false);
    });
  });

  describe('validateForumText1', () => {
    it('should return invalid for HTML tags', () => {
      expect(service.validateForumText1('<script>alert("test")</script>')).toEqual({
        valid: false,
        message: 'HTML or script tags are not allowed.',
      });
    });

    it('should return invalid for empty text', () => {
      expect(service.validateForumText1('')).toEqual({
        valid: false,
        message: 'Input cannot be empty',
      });
    });

    it('should return invalid for text starting with number or special character', () => {
      expect(service.validateForumText1('1Test')).toEqual({
        valid: false,
        message: 'Text cannot start with a number or special character',
      });
      expect(service.validateForumText1('#Test')).toEqual({
        valid: false,
        message: 'Text cannot start with a number or special character',
      });
    });

    it('should return invalid for text shorter than minLen', () => {
      expect(service.validateForumText1('Hi')).toEqual({
        valid: false,
        message: 'Input must be at least 5 characters long',
      });
    });

    it('should return invalid for text longer than maxLen', () => {
      expect(service.validateForumText1('A'.repeat(51))).toEqual({
        valid: false,
        message: 'Characters count cannot be more than 50',
      });
    });

    it('should return invalid for text with only special characters', () => {
      expect(service.validateForumText1('!@#$%')).toEqual({
        valid: false,
        message: 'Text cannot start with a number or special character',
      });
    });

    it('should return invalid for more than 10 special characters', () => {
      expect(service.validateForumText1('Test!!!!!!!!!!!!')).toEqual({
        valid: false,
        message: 'Text cannot contain more than 10 special characters (found 12)',
      });
    });

    it('should return valid for email or valid pattern', () => {
      expect(service.validateForumText1('test@example.com')).toEqual({
        valid: true,
        normalizedText: 'test@example.com',
      });
      expect(service.validateForumText1('https://example.com')).toEqual({
        valid: true,
        normalizedText: 'https://example.com',
      });
    });

    it('should return valid for valid input', () => {
      expect(service.validateForumText1('Hello world')).toEqual({
        valid: true,
        normalizedText: 'Hello world',
      });
    });
  });

  describe('validateEmployeeId', () => {
    it('should return invalid for empty ID', () => {
      expect(service.validateEmployeeId('')).toEqual({
        valid: false,
        message: 'Employee ID is required',
        normalizedId: '',
      });
    });

    it('should return invalid for ID starting with space', () => {
      expect(service.validateEmployeeId(' 1234')).toEqual({
        valid: false,
        message: 'Employee ID cannot start with a space',
        normalizedId: '1234',
      });
    });

    it('should return invalid for all zeros', () => {
      expect(service.validateEmployeeId('0000')).toEqual({
        valid: false,
        message: 'Employee ID cannot be all zeros',
        normalizedId: '0000',
      });
    });

    it('should return invalid for ID starting with 0', () => {
      expect(service.validateEmployeeId('01234')).toEqual({
        valid: false,
        message: 'Employee ID cannot start with 0',
        normalizedId: '01234',
      });
    });

    it('should return valid for numeric ID (4-5 digits)', () => {
      expect(service.validateEmployeeId('1234')).toEqual({
        valid: true,
        message: '',
        normalizedId: '1234',
      });
      expect(service.validateEmployeeId('12345')).toEqual({
        valid: true,
        message: '',
        normalizedId: '12345',
      });
    });

    it('should return valid for alphanumeric ID (3 capital letters + 1-5 digits)', () => {
      expect(service.validateEmployeeId('ABC123')).toEqual({
        valid: true,
        message: '',
        normalizedId: 'ABC123',
      });
    });

    it('should return valid for MUS format', () => {
      expect(service.validateEmployeeId('MUS1234')).toEqual({
        valid: true,
        message: '',
        normalizedId: 'MUS1234',
      });
    });

    it('should return invalid for incorrect formats', () => {
      expect(service.validateEmployeeId('123')).toEqual({
        valid: false,
        message: 'Numeric Employee ID must be between 4-5 digits',
        normalizedId: '123',
      });
      expect(service.validateEmployeeId('abc123')).toEqual({
        valid: false,
        message: 'Letters in Employee ID must be uppercase and start with \'MUS\'',
        normalizedId: 'abc123',
      });
      expect(service.validateEmployeeId('XYZ')).toEqual({
        valid: false,
        message: 'Employee ID must start with \'MUS\' followed by 1-4 digits, e.g., MUS1234',
        normalizedId: 'XYZ',
      });
    });
  });

  describe('validateFullName', () => {
    it('should return invalid for empty or non-string name', () => {
      expect(service.validateFullName('')).toEqual({
        valid: false,
        message: 'Please enter your name.',
      });
      expect(service.validateFullName(null as any)).toEqual({
        valid: false,
        message: 'Please enter your name.',
      });
    });

    it('should return invalid for leading/trailing spaces or multiple spaces', () => {
      expect(service.validateFullName(' John')).toEqual({
        valid: false,
        message: 'Please correct the following: leading or trailing spaces.',
      });
      expect(service.validateFullName('John  Doe')).toEqual({
        valid: false,
        message: 'Please correct the following: multiple spaces between words.',
      });
    });

    it('should return invalid for name too short or too long', () => {
      expect(service.validateFullName('Jo')).toEqual({
        valid: false,
        message: 'Please correct the following: name is too short (min 3 characters).',
      });
      expect(service.validateFullName('A'.repeat(26))).toEqual({
        valid: false,
        message: 'Please correct the following: name is too long (max 25 characters).',
      });
    });

    it('should return invalid for invalid characters', () => {
      expect(service.validateFullName('John123')).toEqual({
        valid: false,
        message: 'Invalid characters in name: only alphabets and spaces are allowed, no numbers or email-like patterns allowed.',
      });
      expect(service.validateFullName('John😊')).toEqual({
        valid: false,
        message: 'Invalid characters in name: avoid emojis or foreign characters.',
      });
      expect(service.validateFullName('John<')).toEqual({
        valid: false,
        message: 'Invalid characters in name: no special characters allowed.',
      });
      expect(service.validateFullName('John@123')).toEqual({
        valid: false,
        message: 'Invalid characters in name: no special characters allowed, no numbers or email-like patterns allowed.',
      });
    });

    it('should return invalid for more than 3 words', () => {
      expect(service.validateFullName('John Doe Smith Jane')).toEqual({
        valid: false,
        message: 'You can only use up to 3 words in your name.',
      });
    });

    it('should return invalid for repeated words', () => {
      expect(service.validateFullName('John John Doe')).toEqual({
        valid: false,
        message: 'Try not to repeat the same word in your name.',
      });
    });

    it('should return invalid for more than 2 repeating characters', () => {
      expect(service.validateFullName('Jooohn Doe')).toEqual({
        valid: false,
        message: 'Avoid using more than 2 repeating characters in a row.',
      });
    });

    it('should return invalid for 3-letter name with repeating characters', () => {
      expect(service.validateFullName('Aaa')).toEqual({
        valid: false,
        message: '3-letter names should not have repeating characters.',
      });
    });

    it('should return invalid for words not between 3 and 10 characters', () => {
      expect(service.validateFullName('Jo Doe')).toEqual({
        valid: false,
        message: 'Each word should be between 3 and 10 characters.',
      });
      expect(service.validateFullName('Johnabcdefghij Doe')).toEqual({
        valid: false,
        message: 'Each word should be between 3 and 10 characters.',
      });
    });

    it('should return valid for valid name', () => {
      expect(service.validateFullName('John Doe')).toEqual({
        valid: true,
        message: '',
      });
    });
  });

  describe('validateEmail', () => {
    it('should return invalid for empty or non-string email', () => {
      expect(service.validateEmail('')).toEqual({
        valid: false,
        message: 'Email is required and must be a valid string',
      });
      expect(service.validateEmail(null as any)).toEqual({
        valid: false,
        message: 'Email is required and must be a valid string',
      });
    });

    it('should return invalid for email starting with space', () => {
      expect(service.validateEmail(' abc@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email cannot start with a space',
      });
    });

    it('should return invalid for email starting with number or dot', () => {
      expect(service.validateEmail('1abc@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with a letter',
      });
      expect(service.validateEmail('.abc@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with a letter',
      });
    });

    it('should return invalid for email with spaces', () => {
      expect(service.validateEmail('abc def@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email cannot contain spaces',
      });
    });

    it('should return invalid for incorrect email format', () => {
      expect(service.validateEmail('ab@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com',
      });
      expect(service.validateEmail('abc@@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com',
      });
    });

    it('should return invalid for multiple dots', () => {
      expect(service.validateEmail('abc.de.f@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com',
      });
    });

    it('should return invalid for special characters', () => {
      expect(service.validateEmail('abc#def@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com',
      });
    });

    it('should return invalid for dot at start or end of local part', () => {
      expect(service.validateEmail('.abcdef@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with a letter',
      });
      expect(service.validateEmail('abcdef.@mu-sigma.com')).toEqual({
        valid: false,
        message: 'Email must start with at least 3 letters, contain only alphanumeric characters with at most one dot, and end with @mu-sigma.com',
      });
    });

    it('should return valid for valid email', () => {
      expect(service.validateEmail('abcdef@mu-sigma.com')).toEqual({
        valid: true,
        message: '',
      });
      expect(service.validateEmail('abc.def@mu-sigma.com')).toEqual({
        valid: true,
        message: '',
      });
    });
  });

  describe('validateFeedback', () => {
    it('should return invalid for empty feedback', () => {
      expect(service.validateFeedback('')).toEqual({
        valid: false,
        message: 'Feedback cannot be empty.',
      });
    });

    it('should return invalid for feedback less than 10 characters', () => {
      expect(service.validateFeedback('Short')).toEqual({
        valid: false,
        message: 'Characters count can not be less than 10',
      });
    });

    it('should return invalid for feedback more than 1000 characters', () => {
      expect(service.validateFeedback('A'.repeat(1001))).toEqual({
        valid: false,
        message: 'Characters count can not be more than 1000',
      });
    });

    it('should return invalid for feedback with HTML tags', () => {
      expect(service.validateFeedback('<p>Test</p>')).toEqual({
        valid: false,
        message: 'HTML or script tags are not allowed.',
      });
    });

    it('should return valid for valid feedback', () => {
      expect(service.validateFeedback('This is a valid feedback')).toEqual({
        valid: true,
        message: 'Feedback Submitted!!',
      });
    });
  });

  describe('validatePassword', () => {
    it('should return invalid for empty password', () => {
      expect(service.validatePassword('')).toEqual({
        valid: false,
        message: 'Invalid Password!!',
      });
    });

    it('should return invalid for password with leading/trailing spaces', () => {
      expect(service.validatePassword(' Password1!')).toEqual({
        valid: false,
        message: 'Password cannot start or end with spaces',
      });
      expect(service.validatePassword('Password1! ')).toEqual({
        valid: false,
        message: 'Password cannot start or end with spaces',
      });
    });

    it('should return invalid for password less than 8 characters', () => {
      expect(service.validatePassword('Pass1!')).toEqual({
        valid: false,
        message: 'Password must be at least 8 characters long',
      });
    });

    it('should return invalid for password more than 30 characters', () => {
      expect(service.validatePassword('A1!a' + 'b'.repeat(27))).toEqual({
        valid: false,
        message: 'Password cannot exceed 30 characters',
      });
    });

    it('should return invalid for password without uppercase letter', () => {
      expect(service.validatePassword('password1!')).toEqual({
        valid: false,
        message: 'Password must contain at least one uppercase letter',
      });
    });

    it('should return invalid for password without lowercase letter', () => {
      expect(service.validatePassword('PASSWORD1!')).toEqual({
        valid: false,
        message: 'Password must contain at least one lowercase letter',
      });
    });

    it('should return invalid for password without number', () => {
      expect(service.validatePassword('Password!')).toEqual({
        valid: false,
        message: 'Password must contain at least one number',
      });
    });

    it('should return invalid for password without special character', () => {
      expect(service.validatePassword('Password1')).toEqual({
        valid: false,
        message: 'Password must contain at least one special character',
      });
    });

    it('should return invalid for password with sequential characters', () => {
      expect(service.validatePassword('Passwordabc1!')).toEqual({
        valid: false,
        message: 'Password cannot contain sequential characters',
      });
      expect(service.validatePassword('Password123!')).toEqual({
        valid: false,
        message: 'Password cannot contain sequential characters',
      });
    });

    it('should return valid for valid password', () => {
      expect(service.validatePassword('Password1!')).toEqual({
        valid: true,
        message: '',
      });
    });
  });

  describe('validateLoginEmail', () => {
    it('should return invalid for empty email', () => {
      expect(service.validateLoginEmail('')).toEqual({
        valid: false,
        message: 'Email is required',
      });
    });

    it('should return invalid for email with leading/trailing spaces', () => {
      expect(service.validateLoginEmail(' test@example.com')).toEqual({
        valid: false,
        message: 'Email cannot start or end with spaces',
      });
      expect(service.validateLoginEmail('test@example.com ')).toEqual({
        valid: false,
        message: 'Email cannot start or end with spaces',
      });
    });

    it('should return invalid for invalid email format', () => {
      expect(service.validateLoginEmail('invalid')).toEqual({
        valid: false,
        message: 'Please enter a valid email address',
      });
      expect(service.validateLoginEmail('test@')).toEqual({
        valid: false,
        message: 'Please enter a valid email address',
      });
    });

    it('should return valid for valid email', () => {
      expect(service.validateLoginEmail('test@example.com')).toEqual({
        valid: true,
        message: '',
      });
    });
  });

  describe('validateCourseObject', () => {
    it('should return errors for invalid fields', () => {
      const obj = {
        title: '  Test',
        description: '  ',
        count: 0,
        items: [{ name: '1Item' }, { name: '' }],
        nested: { value: '  Val' },
        content: '  Ignored',
        codeSnippet: '  Ignored',
      };
      expect(service.validateCourseObject(obj)).toEqual([
        'root.title should not start with a space or number',
        'root.title should not contain multiple consecutive spaces',
        'root.description should not start with a space or number',
        'root.description should not contain multiple consecutive spaces',
        'root.description should be at least 2 characters long',
        'root.count should be an integer greater than 0',
        'root.items.[0].name should not start with a space or number',
        'root.items.[1].name should be at least 2 characters long',
        'root.nested.value should not start with a space or number',
        'root.nested.value should not contain multiple consecutive spaces',
      ]);
    });

    it('should return no errors for valid object', () => {
      const obj = {
        title: 'Test',
        description: 'Valid description',
        count: 1,
        items: [{ name: 'Item1' }],
        nested: { value: 'Value' },
        content: '  Ignored',
        codeSnippet: '  Ignored',
      };
      expect(service.validateCourseObject(obj)).toEqual([]);
    });
  });

  describe('errorMessage', () => {
    it('should return error object with message and name', () => {
      const error = new Error('Test error');
      error.name = 'TestError';
      expect(service.errorMessage(error)).toEqual({
        message: 'Test error',
        error: 'TestError',
      });
    });
  });

  describe('Helper Functions', () => {
    it('minLength should check text length', () => {
      expect(service['minLength']('Test', 3)).toBe(true);
      expect(service['minLength']('Te', 3)).toBe(false);
    });

    it('maxLength should check text length', () => {
      expect(service['maxLength']('Test', 5)).toBe(true);
      expect(service['maxLength']('Test', 3)).toBe(false);
    });

    it('containsHTMLTags should detect HTML tags', () => {
      expect(service['containsHTMLTags']('<p>Test</p>')).toBe(true);
      expect(service['containsHTMLTags']('Test')).toBe(false);
    });

    it('isSpecialChar should detect special characters', () => {
      expect(service['isSpecialChar']('!')).toBe(true);
      expect(service['isSpecialChar']('a')).toBe(false);
    });

    it('countSpecialChars should count special characters', () => {
      expect(service['countSpecialChars']('Test!@#')).toBe(3);
      expect(service['countSpecialChars']('Test')).toBe(0);
    });

    it('isOnlySpecialChars should check for only special characters', () => {
      expect(service['isOnlySpecialChars']('!@#')).toBe(true);
      expect(service['isOnlySpecialChars']('Test!')).toBe(false);
      expect(service['isOnlySpecialChars']('   ')).toBe(false);
    });

    it('isEmailFormat should validate email format', () => {
      expect(service['isEmailFormat']('test@example.com')).toBe(true);
      expect(service['isEmailFormat']('test@@example.com')).toBe(false);
      expect(service['isEmailFormat']('test.example.com')).toBe(false);
    });

    it('containsValidPattern should detect email or URL patterns', () => {
      expect(service['containsValidPattern']('test@example.com')).toBe(true);
      expect(service['containsValidPattern']('https://example.com')).toBe(true);
      expect(service['containsValidPattern']('Test')).toBe(false);
    });

    it('normalizeSpaces should normalize spaces', () => {
      expect(service['normalizeSpaces']('  Test   multiple  spaces  ')).toBe('Test multiple spaces');
    });

    it('hasNoRepeatedLetters should check for repeated letters', () => {
      expect(service['hasNoRepeatedLetters']('Hello')).toBe(true);
      expect(service['hasNoRepeatedLetters']('Haaallo')).toBe(false);
    });

    it('hasMinimumWords should check word count', () => {
      expect(service['hasMinimumWords']('Hello world test', 3)).toBe(true);
      expect(service['hasMinimumWords']('Hello world', 3)).toBe(false);
    });
  });
});