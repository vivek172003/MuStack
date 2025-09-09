import { describe, it, expect } from 'vitest';
import { programmingLanguages } from './constants'; // Adjust the import path as needed

describe('programmingLanguages', () => {
  it('should be an array', () => {
    expect(Array.isArray(programmingLanguages)).toBe(true);
  });

  it('should contain at least one programming language', () => {
    expect(programmingLanguages.length).toBeGreaterThan(0);
  });

  it('should have objects with "value" and "label" properties', () => {
    programmingLanguages.forEach(language => {
      expect(language).toHaveProperty('value');
      expect(language).toHaveProperty('label');
    });
  });

  it('should have "value" properties that are strings', () => {
    programmingLanguages.forEach(language => {
      expect(typeof language.value).toBe('string');
    });
  });

  it('should have "label" properties that are strings', () => {
    programmingLanguages.forEach(language => {
      expect(typeof language.label).toBe('string');
    });
  });

  it('should have unique "value" properties', () => {
    const values = programmingLanguages.map(language => language.value);
    const uniqueValues = [...new Set(values)];
    expect(values.length).toBe(uniqueValues.length);
  });

  it('should have unique "label" properties', () => {
    const labels = programmingLanguages.map(language => language.label);
    const uniqueLabels = [...new Set(labels)];
    expect(labels.length).toBe(uniqueLabels.length);
  });

  it('should have "value" and "label" properties that are not empty strings', () => {
    programmingLanguages.forEach(language => {
      expect(language.value.trim().length).toBeGreaterThan(0);
      expect(language.label.trim().length).toBeGreaterThan(0);
    });
  });

  it('should contain specific programming languages', () => {
    expect(programmingLanguages.some(lang => lang.value === 'javascript')).toBe(true);
    expect(programmingLanguages.some(lang => lang.label === 'Python')).toBe(true);
    expect(programmingLanguages.some(lang => lang.value === 'rust')).toBe(true);
  });

  it('should have a consistent structure for all language objects', () => {
    const expectedKeys = ['value', 'label'];
    programmingLanguages.forEach(language => {
      expect(Object.keys(language)).toEqual(expect.arrayContaining(expectedKeys));
      expect(Object.keys(language).length).toBe(expectedKeys.length);
    });
  });

  // Optional: Add more specific tests based on potential use cases
  it('should have a reasonable number of programming languages', () => {
    expect(programmingLanguages.length).toBeGreaterThanOrEqual(15); // Adjust the number as needed
  });
});