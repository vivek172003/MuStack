import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { updateEmployeeStatus, updateEmployeeRole, formatDate } from './employee-utils';
import { toast } from 'react-toastify';
import employeeService from './ViewAllEmployeeAPIcalls';

// Mock dependencies
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn()
  }
}));

vi.mock('./ViewAllEmployeeAPIcalls', () => ({
  default: {
    updateEmployeeStatus: vi.fn(),
    updateEmployeeRole: vi.fn()
  }
}));

describe('employee-utils', () => {
  // Setup console spy before tests
  beforeEach(() => {
    // Mock console.error
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  // Cleanup after each test
  afterEach(() => {
    vi.clearAllMocks();
    console.error.mockRestore();
  });

  describe('updateEmployeeStatus', () => {
    it('should successfully update employee status to active', async () => {
      // Arrange
      const employee = { userID: 123, status: true };
      const mockResult = { userID: 123, status: true };
      employeeService.updateEmployeeStatus.mockResolvedValue(mockResult);
      
      // Act
      const result = await updateEmployeeStatus(employee, 456, 'session123');
      
      // Assert
      expect(employeeService.updateEmployeeStatus).toHaveBeenCalledWith(
        { ...employee, updatedBy: 456 },
        'session123'
      );
      expect(toast.success).toHaveBeenCalledWith('Employee activated successfully!');
      expect(result).toEqual(mockResult);
    });
    
    it('should successfully update employee status to inactive', async () => {
      // Arrange
      const employee = { userID: 123, status: false };
      const mockResult = { userID: 123, status: false };
      employeeService.updateEmployeeStatus.mockResolvedValue(mockResult);
      
      // Act
      const result = await updateEmployeeStatus(employee, 456, 'session123');
      
      // Assert
      expect(employeeService.updateEmployeeStatus).toHaveBeenCalledWith(
        { ...employee, updatedBy: 456 },
        'session123'
      );
      expect(toast.success).toHaveBeenCalledWith('Employee deactivated successfully!');
      expect(result).toEqual(mockResult);
    });
    
    it('should use default userID if not provided', async () => {
      // Arrange
      const employee = { userID: 123, status: true };
      const mockResult = { userID: 123, status: true };
      employeeService.updateEmployeeStatus.mockResolvedValue(mockResult);
      
      // Act
      const result = await updateEmployeeStatus(employee, null, 'session123');
      
      // Assert
      expect(employeeService.updateEmployeeStatus).toHaveBeenCalledWith(
        { ...employee, updatedBy: 1 },  // Default userID is 1
        'session123'
      );
      expect(result).toEqual(mockResult);
    });
    
    it('should handle invalid employee data', async () => {
      // Arrange
      const invalidEmployee = { name: 'John' }; // No userID
      
      // Act
      const result = await updateEmployeeStatus(invalidEmployee, 456, 'session123');
      
      // Assert
      expect(toast.error).toHaveBeenCalledWith('Cannot update employee: Invalid employee data');
      expect(employeeService.updateEmployeeStatus).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });
    
    it('should handle null employee data', async () => {
      // Act
      const result = await updateEmployeeStatus(null, 456, 'session123');
      
      // Assert
      expect(toast.error).toHaveBeenCalledWith('Cannot update employee: Invalid employee data');
      expect(employeeService.updateEmployeeStatus).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });
    
    it('should handle API errors', async () => {
      // Arrange
      const employee = { userID: 123, status: true };
      const errorMessage = 'Network error';
      const error = new Error(errorMessage);
      employeeService.updateEmployeeStatus.mockRejectedValue(error);
      
      // Act
      const result = await updateEmployeeStatus(employee, 456, 'session123');
      
      // Assert
      expect(console.error).toHaveBeenCalledWith('Update error:', error);
      expect(toast.error).toHaveBeenCalledWith(`Failed to update employee status: ${errorMessage}`);
      expect(result).toBeNull();
    });
  });
  
  describe('updateEmployeeRole', () => {
    const roles = [
      { roleID: 1, roleName: 'Admin' },
      { roleID: 2, roleName: 'User' },
      { roleID: 3, roleName: 'Manager' }
    ];
    
    it('should successfully update employee role', async () => {
      // Arrange
      const employee = { userID: 123, newRoleID: '2' };
      employeeService.updateEmployeeRole.mockResolvedValue({});
      
      // Act
      const result = await updateEmployeeRole(employee, roles, 456, 'session123');
      
      // Assert
      expect(employeeService.updateEmployeeRole).toHaveBeenCalledWith(
        123, 2, 456, 'session123'
      );
      expect(toast.success).toHaveBeenCalledWith('Employee role updated to User successfully');
      expect(result).toBe(true);
    });
    
    it('should use default userID if not provided', async () => {
      // Arrange
      const employee = { userID: 123, newRoleID: '2' };
      employeeService.updateEmployeeRole.mockResolvedValue({});
      
      // Act
      const result = await updateEmployeeRole(employee, roles, null, 'session123');
      
      // Assert
      expect(employeeService.updateEmployeeRole).toHaveBeenCalledWith(
        123, 2, 1, 'session123' // Default userID is 1
      );
      expect(result).toBe(true);
    });
    
    it('should handle invalid employee data', async () => {
      // Arrange
      const invalidEmployee = { name: 'John', newRoleID: '2' }; // No userID
      
      // Act
      const result = await updateEmployeeRole(invalidEmployee, roles, 456, 'session123');
      
      // Assert
      expect(toast.error).toHaveBeenCalledWith('Cannot update employee role: Invalid employee data');
      expect(employeeService.updateEmployeeRole).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
    
    it('should handle null employee data', async () => {
      // Act
      const result = await updateEmployeeRole(null, roles, 456, 'session123');
      
      // Assert
      expect(toast.error).toHaveBeenCalledWith('Cannot update employee role: Invalid employee data');
      expect(employeeService.updateEmployeeRole).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
    
    it('should handle missing role selection', async () => {
      // Arrange
      const employee = { userID: 123 }; // No newRoleID
      
      // Act
      const result = await updateEmployeeRole(employee, roles, 456, 'session123');
      
      // Assert
      expect(toast.error).toHaveBeenCalledWith('Please select a valid role');
      expect(employeeService.updateEmployeeRole).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
    
    it('should handle non-numeric role selection', async () => {
      // Arrange
      const employee = { userID: 123, newRoleID: 'abc' }; // Non-numeric roleID
      
      // Act
      const result = await updateEmployeeRole(employee, roles, 456, 'session123');
      
      // Assert
      expect(toast.error).toHaveBeenCalledWith('Please select a valid role');
      expect(employeeService.updateEmployeeRole).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
    
    it('should handle invalid role selection (role not found)', async () => {
      // Arrange
      const employee = { userID: 123, newRoleID: '99' }; // Role that doesn't exist
      
      // Act
      const result = await updateEmployeeRole(employee, roles, 456, 'session123');
      
      // Assert
      expect(console.error).toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith('Error updating role: Selected role not found in available roles');
      expect(result).toBe(false);
    });
    
    it('should handle API errors', async () => {
      // Arrange
      const employee = { userID: 123, newRoleID: '2' };
      const errorMessage = 'Server error';
      const error = new Error(errorMessage);
      employeeService.updateEmployeeRole.mockRejectedValue(error);
      
      // Act
      const result = await updateEmployeeRole(employee, roles, 456, 'session123');
      
      // Assert
      expect(console.error).toHaveBeenCalledWith('Role update error:', error);
      expect(toast.error).toHaveBeenCalledWith(`Error updating role: ${errorMessage}`);
      expect(result).toBe(false);
    });
  });
  
  describe('formatDate', () => {
    it('should format a valid date', () => {
      // Arrange
      const date = '2023-05-15T12:00:00Z';
      const expectedOutput = new Date(date).toLocaleDateString();
      
      // Act
      const result = formatDate(date);
      
      // Assert
      expect(result).toBe(expectedOutput);
    });
    
    it('should handle null date', () => {
      // Act
      const result = formatDate(null);
      
      // Assert
      expect(result).toBe('N/A');
    });
    
    it('should handle undefined date', () => {
      // Act
      const result = formatDate(undefined);
      
      // Assert
      expect(result).toBe('N/A');
    });
    
    it('should handle invalid date format', () => {
      // Arrange
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const invalidDate = 'Invalid Date';
      
      // Act
      const result = formatDate(invalidDate);
      
      // Assert
      expect(result).toBe(invalidDate); // Returns original string if formatting fails
      console.error.mockRestore();
    });
  });
});