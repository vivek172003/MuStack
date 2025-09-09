import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as actions from './employeeActions';
import * as api from './ViewUserRequestAPIcalls';

// Mock dependencies
vi.mock('./ViewUserRequestAPIcalls');
vi.mock('../../../redux/requestEmpSlice');

describe('Employee Actions', () => {
    const dispatch = vi.fn();
    const getState = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
    });

    describe('isCacheValid', () => {
        it('should return false when lastUpdated is null', () => {
            expect(actions.isCacheValid(null)).toBe(false);
        });

        it('should return true when cache is valid', () => {
            const now = Date.now();
            const lastUpdated = now - (4 * 60 * 1000); // 4 minutes ago
            expect(actions.isCacheValid(lastUpdated)).toBe(true);
        });

        it('should return false when cache is expired', () => {
            const now = Date.now();
            const lastUpdated = now - (6 * 60 * 1000); // 6 minutes ago
            expect(actions.isCacheValid(lastUpdated)).toBe(false);
        });
    });

    describe('searchRequestsAction', () => {
        const mockState = {
            request: {
                pagination: {
                    pending: { currentPage: 1, itemsPerPage: 10 },
                    declined: { currentPage: 1, itemsPerPage: 10 }
                },
                pendingRequests: [],
                declinedRequests: []
            }
        };

        beforeEach(() => {
            getState.mockReturnValue(mockState);
            api.searchRequests.mockResolvedValue({ items: [], meta: {} });
        });

        it('should throw error for empty search term', async () => {
            const action = actions.searchRequestsAction('', ['employeeName'], 'pending');
            const result = await action(dispatch, getState);
            expect(result.success).toBe(false);
            expect(result.error.message).toBe('Search term is required');
        });

        it('should use default search field if none provided', async () => {
            const action = actions.searchRequestsAction('test', [], 'pending');
            await action(dispatch, getState);
            expect(api.searchRequests).toHaveBeenCalledWith('test', ['employeeName'], false, 1, 10);
        });

        it('should handle API errors gracefully', async () => {
            api.searchRequests.mockRejectedValue(new Error('API Error'));
            const action = actions.searchRequestsAction('test', ['employeeName'], 'pending');
            const result = await action(dispatch, getState);
            expect(result.success).toBe(false);
        });
    });

    describe('getRoles', () => {
        const mockState = {
            request: {
                roles: ['role1', 'role2'],
                lastUpdated: { roles: Date.now() }
            }
        };

        beforeEach(() => {
            getState.mockReturnValue(mockState);
        });

        it('should use cached roles when valid', async () => {
            const action = actions.getRoles('session123');
            const result = await action(dispatch, getState);
            expect(result).toEqual(['role1', 'role2']);
            expect(api.fetchRoles).not.toHaveBeenCalled();
        });

        it('should fetch new roles when cache invalid', async () => {
            const oldState = {
                request: {
                    roles: [],
                    lastUpdated: { roles: Date.now() - (6 * 60 * 1000) }
                }
            };
            getState.mockReturnValue(oldState);
            api.fetchRoles.mockResolvedValue(['newRole1', 'newRole2']);

            const action = actions.getRoles('session123');
            await action(dispatch, getState);
            expect(api.fetchRoles).toHaveBeenCalledWith('session123');
        });
    });

    describe('approveRequest', () => {
        const mockApprovalData = {
            userRequestID: '123',
            roleName: 'admin',
            actionTakerID: 'user1'
        };

        it('should successfully approve request', async () => {
            api.processUserRequest.mockResolvedValue({ success: true });
            const action = actions.approveRequest(mockApprovalData);
            const result = await action(dispatch);
            expect(result).toEqual({ success: true });
            expect(dispatch).toHaveBeenCalledWith(expect.any(Function));
        });

        it('should handle approval errors', async () => {
            api.processUserRequest.mockRejectedValue(new Error('Approval failed'));
            const action = actions.approveRequest(mockApprovalData);
            await expect(action(dispatch)).rejects.toThrow('Approval failed');
        });
    });

    describe('declineRequest', () => {
        const mockDeclineData = {
            userRequestID: '123',
            requestStatusComment: 'Declined'
        };

        const mockState = {
            request: {
                pendingRequests: [
                    { userRequestID: '123', name: 'Test Request' }
                ]
            }
        };

        beforeEach(() => {
            getState.mockReturnValue(mockState);
        });

        it('should successfully decline request', async () => {
            api.processUserRequest.mockResolvedValue({ success: true });
            const action = actions.declineRequest(mockDeclineData);
            const result = await action(dispatch, getState);
            expect(result).toEqual({ success: true });
        });

        it('should add declined request to declined list', async () => {
            api.processUserRequest.mockResolvedValue({ success: true });
            const action = actions.declineRequest(mockDeclineData);
            await action(dispatch, getState);
            expect(dispatch).toHaveBeenCalledWith(expect.any(Function));
        });
    });

    describe('loadInitialData', () => {
        const mockState = {
            auth: { user: { sessionID: 'session123' } },
            request: {
                lastUpdated: {
                    roles: null,
                    pendingRequests: null,
                    declinedRequests: null
                }
            }
        };

        beforeEach(() => {
            getState.mockReturnValue(mockState);
        });

        it('should load all required data for pending view', async () => {
            const action = actions.loadInitialData('session123', 'pending');
            const result = await action(dispatch, getState);
            expect(result).toBe(true);
        });

        it('should load declined requests for declined view', async () => {
            const action = actions.loadInitialData('session123', 'declined');
            await action(dispatch, getState);
            expect(api.fetchDeclinedRequests).toHaveBeenCalled();
        });
    });

    describe('refreshData', () => {
        const mockState = {
            auth: { user: { sessionID: 'session123' } }
        };

        beforeEach(() => {
            getState.mockReturnValue(mockState);
        });

        it('should refresh all data types when type is "all"', async () => {
            const action = actions.refreshData('all');
            await action(dispatch, getState);
            expect(api.fetchRoles).toHaveBeenCalled();
            expect(api.fetchPendingRequests).toHaveBeenCalled();
            expect(api.fetchDeclinedRequests).toHaveBeenCalled();
        });

        it('should refresh only specified data type', async () => {
            const action = actions.refreshData('roles');
            await action(dispatch, getState);
            expect(api.fetchRoles).toHaveBeenCalled();
            expect(api.fetchPendingRequests).not.toHaveBeenCalled();
        });
    });
});