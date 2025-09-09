import { renderHook, act } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { useEmployees, useRoles, useEmployeeFilters } from './employee-hooks'
import employeeService from './ViewAllEmployeeAPIcalls'
import { useSelector, useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { vi } from 'vitest'
import { fetchRoles, selectHasRolesLoaded } from '../../../redux/employeeSlice'

// Mock dependencies
vi.mock('react-redux')
vi.mock('react-toastify')
vi.mock('./ViewAllEmployeeAPIcalls')

// Mock redux employeeSlice
vi.mock('../../../redux/employeeSlice', () => ({
    fetchRoles: vi.fn(),
    selectHasRolesLoaded: vi.fn()
}))

describe('employee-hooks', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })
    
    afterEach(() => {
        // Clean up any fake timers after each test
        if (vi.isFakeTimers()) {
            vi.useRealTimers()
        }
    })

    describe('useEmployees hook - additional tests', () => {
        const mockSessionID = 'test-session-123'
        const mockEmployees = [
            { id: 1, name: 'John Doe' },
            { id: 2, name: 'Jane Smith' }
        ]

        beforeEach(() => {
            useSelector.mockImplementation((selector) => 
                selector({ auth: { user: { sessionID: mockSessionID } } })
            )
            console.error = vi.fn() // Mock console.error to avoid test output pollution
        })

        it('should manually refresh when fetchEmployees is called directly', async () => {
            employeeService.getEmployees.mockResolvedValue({ employees: mockEmployees })

            const { result } = renderHook(() => useEmployees())
            
            await vi.waitFor(() => expect(result.current.loading).toBe(false))
            
            // Clear previous calls
            employeeService.getEmployees.mockClear()
            
            // Call fetchEmployees manually
            act(() => {
                result.current.fetchEmployees()
            })
            
            // Should be loading again
            expect(result.current.loading).toBe(true)
            
            await vi.waitFor(() => expect(result.current.loading).toBe(false))
            
            expect(employeeService.getEmployees).toHaveBeenCalledTimes(1)
        })

        it('should handle error without message property', async () => {
            const errorWithoutMessage = new Error()
            delete errorWithoutMessage.message // Ensure no message property
            
            employeeService.getEmployees.mockRejectedValue(errorWithoutMessage)

            const { result } = renderHook(() => useEmployees())
            
            await vi.waitFor(() => expect(result.current.loading).toBe(false))
            
            expect(result.current.error).toBe('Failed to fetch employees')
            expect(toast.error).toHaveBeenCalledWith('Error fetching employees: Failed to fetch employees')
        })

        it('should handle null user in state', async () => {
            useSelector.mockImplementation((selector) => 
                selector({ auth: { user: null } })
            )
            
            employeeService.getEmployees.mockResolvedValue({ employees: [] })
            
            renderHook(() => useEmployees())
            
            // Verify it called with undefined sessionID
            expect(employeeService.getEmployees).toHaveBeenCalledWith(1, 10, undefined)
        })

        it('should handle empty employees array response', async () => {
            employeeService.getEmployees.mockResolvedValue({ employees: [] })
            
            const { result } = renderHook(() => useEmployees())
            
            await vi.waitFor(() => expect(result.current.loading).toBe(false))
            
            expect(result.current.employees).toEqual([])
        })
    })

    describe('useRoles hook - additional tests', () => {
        beforeEach(() => {
            useDispatch.mockReturnValue(vi.fn())
        })

        it('should handle null roles from state', () => {
            useSelector
                .mockReturnValueOnce(null)  // roles is null
                .mockReturnValueOnce(false) // not loaded
                
            const { result } = renderHook(() => useRoles())
            
            expect(result.current.roles).toBeNull()
        })

        it('should handle undefined roles from state', () => {
            useSelector
                .mockReturnValueOnce(undefined)  // roles is undefined
                .mockReturnValueOnce(false)      // not loaded
                
            const { result } = renderHook(() => useRoles())
            
            expect(result.current.roles).toBeUndefined()
        })

        it('should handle changing rolesLoaded state', () => {
            // Initially roles are not loaded
            let mockRolesLoaded = false
            
            useSelector.mockImplementation((selector) => {
                if (selector === selectHasRolesLoaded) {
                    return mockRolesLoaded
                }
                return []  // Empty roles array
            })
            
            const mockDispatch = vi.fn()
            useDispatch.mockReturnValue(mockDispatch)
            
            const { rerender } = renderHook(() => useRoles())
            
            // Should have dispatched fetchRoles
            expect(mockDispatch).toHaveBeenCalledWith(fetchRoles())
            
            mockDispatch.mockClear()
            
            // Now roles are loaded
            mockRolesLoaded = true
            
            // Rerender to simulate state update
            rerender()
            
            // Should not dispatch again
            expect(mockDispatch).not.toHaveBeenCalled()
        })
    })

    describe('useEmployeeFilters hook - additional tests', () => {
        const mockEmployees = [
            { id: 1, roleName: 'Admin', isActive: true },
            { id: 2, roleName: 'User', isActive: false },
            { id: 3, roleName: 'Admin', isActive: true }
        ]

        it('should handle undefined employees parameter', () => {
            const { result } = renderHook(() => useEmployeeFilters(undefined))
            
            // Should not crash and have reasonable defaults
            expect(result.current.filteredEmployees).toEqual([])
            expect(result.current.uniqueRoles).toEqual(['all'])
        })
        
        it('should update filters when employees prop changes', () => {
            const { result, rerender } = renderHook(
                ({ emps }) => useEmployeeFilters(emps), 
                { initialProps: { emps: mockEmployees } }
            )
            
            // Initial render should have all employees
            expect(result.current.filteredEmployees).toEqual(mockEmployees)
            
            // Apply filter
            act(() => {
                result.current.setRoleFilter('Admin')
            })
            
            // Should filter to just Admin roles
            expect(result.current.filteredEmployees).toHaveLength(2)
            
            // Change employees prop
            const newEmployees = [
                { id: 4, roleName: 'Developer', isActive: true },
                { id: 5, roleName: 'Admin', isActive: false }
            ]
            
            rerender({ emps: newEmployees })
            
            // Should maintain Admin filter but with new data
            expect(result.current.roleFilter).toBe('Admin')
            expect(result.current.filteredEmployees).toHaveLength(1)
            expect(result.current.filteredEmployees[0].id).toBe(5)
        })
        
        it('should reset filters back to all employees', () => {
            const { result } = renderHook(() => useEmployeeFilters(mockEmployees))
            
            // Apply filters
            act(() => {
                result.current.setRoleFilter('Admin')
                result.current.setStatusFilter('active')
            })
            
            expect(result.current.filteredEmployees).toHaveLength(2)
            
            // Reset filters
            act(() => {
                result.current.setRoleFilter('all')
                result.current.setStatusFilter('all')
            })
            
            expect(result.current.filteredEmployees).toEqual(mockEmployees)
        })
        
        it('should handle non-existent role filter', () => {
            const { result } = renderHook(() => useEmployeeFilters(mockEmployees))
            
            act(() => {
                result.current.setRoleFilter('NonExistentRole')
            })
            
            // Should be empty since no employee matches this role
            expect(result.current.filteredEmployees).toHaveLength(0)
        })
        
        it('should handle filtering by inactive status', () => {
            const { result } = renderHook(() => useEmployeeFilters(mockEmployees))
            
            act(() => {
                result.current.setStatusFilter('inactive')
            })
            
            expect(result.current.filteredEmployees).toHaveLength(1)
            expect(result.current.filteredEmployees[0].isActive).toBe(false)
        })
        
        it('should handle employees with various data types for isActive', () => {
            const employeesWithMixedActiveTypes = [
                { id: 1, roleName: 'Admin', isActive: 1 }, // Truthy
                { id: 2, roleName: 'User', isActive: 0 }, // Falsy
                { id: 3, roleName: 'Developer', isActive: true },
                { id: 4, roleName: 'Manager', isActive: false }
            ]
            
            const { result } = renderHook(() => useEmployeeFilters(employeesWithMixedActiveTypes))
            
            act(() => {
                result.current.setStatusFilter('active')
            })
            
            // Should match employees with truthy isActive values (1 and true)
            expect(result.current.filteredEmployees.map(emp => emp.id)).toEqual(expect.arrayContaining([1, 3]))
        })
        
        it('should handle safe filtering when employee objects are malformed', () => {
            const malformedEmployees = [
                { id: 1 }, // Missing roleName and isActive
                { id: 2, roleName: 'Admin' }, // Missing isActive
                { id: 3, isActive: true }, // Missing roleName
                { id: 4, roleName: 'User', isActive: false } // Complete
            ]
            
            const { result } = renderHook(() => useEmployeeFilters(malformedEmployees))
            
            // Should not crash
            expect(result.current.filteredEmployees).toHaveLength(4)
            
            // Filter by role
            act(() => {
                result.current.setRoleFilter('Admin')
            })
            
            expect(result.current.filteredEmployees).toHaveLength(1)
            expect(result.current.filteredEmployees[0].id).toBe(2)
        })
    })
})