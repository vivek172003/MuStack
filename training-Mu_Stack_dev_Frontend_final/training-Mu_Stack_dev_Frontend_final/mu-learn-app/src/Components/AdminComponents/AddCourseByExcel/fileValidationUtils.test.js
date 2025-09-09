// Import the functions to test
import { vi, describe, test, expect, beforeEach } from 'vitest';
import {
  checkForSqlInjection,
  sanitizeSql,
  validateExcelContent,
  validateExcelFiles
} from './fileValidationUtils'; // Replace with your actual module path
import * as XLSX from 'xlsx';

// Mock XLSX library
vi.mock('xlsx', () => {
  return {
    read: vi.fn(),
    utils: {
      sheet_to_json: vi.fn()
    }
  };
});

// Mock FileReader
global.FileReader = class {
  constructor() {
    this.onload = null;
    this.onerror = null;
  }
  
  readAsArrayBuffer() {
    // Mock implementation
    setTimeout(() => {
      if (this.onload) {
        this.onload({ target: { result: new ArrayBuffer(10) } });
      }
    }, 0);
  }
};

describe('SQL injection detection', () => {
  test('should detect SQL injection patterns', () => {
    // Test with common SQL injection patterns
    expect(checkForSqlInjection("SELECT * FROM users")).toBe(true);
    expect(checkForSqlInjection("1; DROP TABLE users")).toBe(true);
    expect(checkForSqlInjection("' OR '1'='1")).toBe(true);
    expect(checkForSqlInjection("'; DELETE FROM users--")).toBe(true);
    expect(checkForSqlInjection("UNION SELECT username, password FROM users")).toBe(true);
    expect(checkForSqlInjection("/* Comment */ SELECT * FROM users")).toBe(true);
    expect(checkForSqlInjection("1=1; INSERT INTO logs VALUES('hacked')")).toBe(true);
    expect(checkForSqlInjection("DECLARE @var NVARCHAR(100)")).toBe(true);
    expect(checkForSqlInjection("WAITFOR DELAY '0:0:10'")).toBe(true);
    expect(checkForSqlInjection("EXEC xp_cmdshell 'dir'")).toBe(true);
    expect(checkForSqlInjection("CASE WHEN 1=1 THEN 1 ELSE 0 END")).toBe(true);
    expect(checkForSqlInjection("CONVERT(INT, '1')")).toBe(true);
    expect(checkForSqlInjection("CAST('1' AS INT)")).toBe(true);
  });

  test('should not flag normal text as SQL injection', () => {
    expect(checkForSqlInjection("Hello world")).toBe(false);
    expect(checkForSqlInjection("John Smith")).toBe(false);
    expect(checkForSqlInjection("12345")).toBe(false);
    expect(checkForSqlInjection("")).toBe(false);
    expect(checkForSqlInjection(null)).toBe(false);
    expect(checkForSqlInjection(undefined)).toBe(false);
  });

  test('should handle complex cases', () => {
    expect(checkForSqlInjection("This is a normal sentence with the word 'select' in it")).toBe(true);
    expect(checkForSqlInjection("I want to update my profile")).toBe(true);
    expect(checkForSqlInjection("Product description: This item is from vendor XYZ")).toBe(false);
  });
});

describe('SQL sanitization', () => {
  test('should sanitize SQL injection attempts', () => {
    expect(sanitizeSql("'OR''='")).toBe("''OR''''=''");
    expect(sanitizeSql("'; DROP TABLE users;--")).toBe("''DROP TABLE users");
    expect(sanitizeSql("/* malicious comment */")).toBe(" malicious comment ");
    expect(sanitizeSql("SELECT * FROM users;")).toBe("SELECT * FROM users");
  });

  test('should handle edge cases', () => {
    expect(sanitizeSql("")).toBe("");
    expect(sanitizeSql(null)).toBe("");
    expect(sanitizeSql(undefined)).toBe("");
  });
});

describe('Excel content validation', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test('should validate clean Excel content', async () => {
    // Setup mocks
    XLSX.read.mockReturnValue({
      SheetNames: ['Sheet1'],
      Sheets: {
        'Sheet1': {}
      }
    });
    
    XLSX.utils.sheet_to_json.mockReturnValue([
      { name: 'John', email: 'john@example.com' },
      { name: 'Jane', email: 'jane@example.com' }
    ]);

    const file = new File(['dummy content'], 'test.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    const result = await validateExcelContent(file);
    expect(result).toBe(true);
  });

  test('should reject Excel with SQL injection', async () => {
    // Setup mocks
    XLSX.read.mockReturnValue({
      SheetNames: ['Sheet1'],
      Sheets: {
        'Sheet1': {}
      }
    });
    
    XLSX.utils.sheet_to_json.mockReturnValue([
      { name: 'John', email: 'john@example.com' },
      { name: 'Hacker', email: "'; DROP TABLE users;--" }
    ]);

    const file = new File(['dummy content'], 'test.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    await expect(validateExcelContent(file)).rejects.toEqual({
      fileName: 'test.xlsx',
      issues: [
        {
          row: 3,
          column: 'email',
          value: "'; DROP TABLE users;--",
          message: 'Potential SQL injection detected',
          recommendedFix: "''; DROP TABLE users"
        }
      ]
    });
  });

  test('should handle XLSX parsing errors', async () => {
    // Setup mocks
    XLSX.read.mockImplementation(() => {
      throw new Error('Invalid Excel file');
    });

    const file = new File(['corrupted content'], 'corrupted.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    await expect(validateExcelContent(file)).rejects.toEqual({
      fileName: 'corrupted.xlsx',
      issues: [
        {
          message: 'Error parsing Excel file: Invalid Excel file'
        }
      ]
    });
  });

  test('should handle FileReader errors', async () => {
    const originalFileReader = global.FileReader;
    
    // Mock FileReader with error
    global.FileReader = class {
      constructor() {
        this.onload = null;
        this.onerror = null;
      }
      
      readAsArrayBuffer() {
        setTimeout(() => {
          if (this.onerror) {
            this.onerror(new Error('File read error'));
          }
        }, 0);
      }
    };

    const file = new File(['content'], 'error.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    await expect(validateExcelContent(file)).rejects.toEqual({
      fileName: 'error.xlsx',
      issues: [
        {
          message: 'Error reading file'
        }
      ]
    });
    
    // Restore original FileReader
    global.FileReader = originalFileReader;
  });
});

describe('validateExcelFiles function', () => {
  test('should process multiple files', async () => {
    // Mock implementation of validateExcelContent
    const originalValidateExcelContent = validateExcelContent;
    global.validateExcelContent = vi.fn();
    
    // First file passes validation
    global.validateExcelContent.mockResolvedValueOnce(true);
    
    // Second file fails validation
    global.validateExcelContent.mockRejectedValueOnce({
      fileName: 'bad.xlsx',
      issues: [{ message: 'SQL injection detected' }]
    });

    const files = [
      new File(['content1'], 'good.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      new File(['content2'], 'bad.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    ];

    try {
      await validateExcelFiles(files);
    } catch (error) {
      expect(error).toBeDefined();
      expect(global.validateExcelContent).toHaveBeenCalledTimes(2);
    }
    
    // Restore original function
    global.validateExcelContent = originalValidateExcelContent;
  });
});

// Additional tests for edge cases and maximum coverage

describe('findSecurityIssues function', () => {
  test('should correctly identify security issues in data', async () => {
    // Setup mocks to expose the findSecurityIssues function's behavior
    XLSX.read.mockReturnValue({
      SheetNames: ['Sheet1'],
      Sheets: {
        'Sheet1': {}
      }
    });
    
    // Test with multiple issues in the same dataset
    XLSX.utils.sheet_to_json.mockReturnValue([
      { name: 'Normal', value: 'Safe text' },
      { name: 'SQL Injection', value: 'SELECT * FROM users' },
      { name: 'Another Normal', value: '12345' },
      { name: 'Another Injection', value: "'; DROP TABLE users;--" }
    ]);

    const file = new File(['dummy content'], 'multiple-issues.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    await expect(validateExcelContent(file)).rejects.toMatchObject({
      fileName: 'multiple-issues.xlsx',
      issues: expect.arrayContaining([
        expect.objectContaining({
          row: 3,
          column: 'value',
          value: 'SELECT * FROM users'
        }),
        expect.objectContaining({
          row: 5,
          column: 'value',
          value: "'; DROP TABLE users;--"
        })
      ])
    });
  });
});

describe('Empty and edge cases', () => {
  test('should handle empty Excel files', async () => {
    // Setup mocks
    XLSX.read.mockReturnValue({
      SheetNames: ['Sheet1'],
      Sheets: {
        'Sheet1': {}
      }
    });
    
    XLSX.utils.sheet_to_json.mockReturnValue([]);

    const file = new File(['empty content'], 'empty.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    const result = await validateExcelContent(file);
    expect(result).toBe(true);
  });
  
  test('should handle non-string values in Excel', async () => {
    // Setup mocks
    XLSX.read.mockReturnValue({
      SheetNames: ['Sheet1'],
      Sheets: {
        'Sheet1': {}
      }
    });
    
    XLSX.utils.sheet_to_json.mockReturnValue([
      { numberCol: 12345, boolCol: true, nullCol: null, objCol: {test: 'value'} }
    ]);

    const file = new File(['content with different types'], 'types.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    const result = await validateExcelContent(file);
    expect(result).toBe(true);
  });
});

// Test for the entire validation process with real-like data
describe('Integration-like tests', () => {
  test('should process Excel file with mixed content correctly', async () => {
    // Setup mocks
    XLSX.read.mockReturnValue({
      SheetNames: ['Employees'],
      Sheets: {
        'Employees': {}
      }
    });
    
    XLSX.utils.sheet_to_json.mockReturnValue([
      { id: 1, name: 'John Doe', email: 'john@example.com', notes: 'Regular employee' },
      { id: 2, name: 'Jane Smith', email: 'jane@example.com', notes: 'SELECT * FROM employees' },
      { id: 3, name: 'Bob Johnson', email: 'bob@example.com', notes: 'Department lead' },
      { id: 4, name: 'Alice Brown', email: "alice@example.com'; DROP TABLE employees;--", notes: 'New hire' }
    ]);

    const file = new File(['realistic content'], 'employees.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    await expect(validateExcelContent(file)).rejects.toMatchObject({
      fileName: 'employees.xlsx',
      issues: expect.arrayContaining([
        expect.objectContaining({
          row: 3,
          column: 'notes',
          value: 'SELECT * FROM employees'
        }),
        expect.objectContaining({
          row: 5,
          column: 'email',
          value: "alice@example.com'; DROP TABLE employees;--"
        })
      ])
    });
  });
});