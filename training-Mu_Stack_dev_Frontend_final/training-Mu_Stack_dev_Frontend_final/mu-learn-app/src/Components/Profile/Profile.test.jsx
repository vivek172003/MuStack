import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import Profile from './Profile';
import { logoutUser } from '../../redux/authSlice';

// Mock dependencies
vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
  useDispatch: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: vi.fn(),
  Link: vi.fn(({ to, children }) => <a href={to}>{children}</a>),
}));

vi.mock('../../redux/authSlice', () => ({
  logoutUser: vi.fn(),
}));

vi.mock('../../assets/AssetsImport', () => ({
  CgLogOut: () => <span>CgLogOutIcon</span>,
  FaTimes: () => <span>FaTimesIcon</span>,
  FaUser: () => <span>FaUserIcon</span>,
  FaChartLine: () => <span>FaChartLineIcon</span>,
  FaShieldAlt: () => <span>FaShieldAltIcon</span>,
  FaUserCog: () => <span>FaUserCogIcon</span>,
  FaInfoCircle: () => <span>FaInfoCircleIcon</span>,
}));

describe('Profile', () => {
  const mockDispatch = vi.fn();
  const mockNavigate = vi.fn();
  const mockUser = {
    employeeName: 'John Doe',
    roleName: 'Admin',
    email: 'john.doe@example.com',
    department: 'Engineering',
  };
  const mockState = {
    auth: { user: mockUser },
  };
  const mockLoggedInUser = {
    functions: [
      { functionID: 31 }, // Admin Panel
      { functionID: 36 }, // Track Progress
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useSelector.mockImplementation((selector) => selector(mockState));
    useDispatch.mockReturnValue(mockDispatch);
    useNavigate.mockReturnValue(mockNavigate);
    logoutUser.mockReturnValue({
      type: 'auth/logoutUser',
      unwrap: vi.fn().mockResolvedValue({}),
    });
    sessionStorage.clear();
    sessionStorage.setItem('loggedInUser', JSON.stringify(mockLoggedInUser));
  });

  it('does not render when isOpen is false', () => {
    render(<Profile isOpen={false} setIsOpen={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders user information when isOpen is true', () => {
    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
  });

  it('does not render department info when not available', () => {
    const noDepartmentState = {
      auth: {
        user: { ...mockUser, department: undefined },
      },
    };
    useSelector.mockImplementation((selector) => selector(noDepartmentState));

    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.queryByText('Engineering')).not.toBeInTheDocument();
    expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
  });

  it('renders Admin Panel button when functionID 31 is present', () => {
    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    const adminLink = screen.getByText('Admin Panel').closest('a');
    expect(adminLink).toHaveAttribute('href', 'profile/controlpanel');
    expect(screen.getByText('FaShieldAltIcon')).toBeInTheDocument();
  });

  it('renders Supervisor Panel button when functionID 32 is present', () => {
    sessionStorage.setItem(
      'loggedInUser',
      JSON.stringify({ functions: [{ functionID: 32 }] })
    );

    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    const supervisorLink = screen.getByText('Supervisor Panel').closest('a');
    expect(supervisorLink).toHaveAttribute('href', 'profile/controlpanel');
    expect(screen.getByText('FaUserCogIcon')).toBeInTheDocument();
  });

  it('renders Track Progress button when functionID 36 is present', () => {
    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    const trackLink = screen.getByText('Track Progress').closest('a');
    expect(trackLink).toHaveAttribute('href', '/profile/trackprogress');
    expect(screen.getByText('FaChartLineIcon')).toBeInTheDocument();
  });

  it('does not render role-specific buttons when functionIDs are absent', () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [] }));

    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
    expect(screen.queryByText('Supervisor Panel')).not.toBeInTheDocument();
    expect(screen.queryByText('Track Progress')).not.toBeInTheDocument();
  });

  it('handles logout and navigates to login page', async () => {
    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    const logoutButton = screen.getByText('Log Out');
    fireEvent.click(logoutButton);

    await waitFor(
      () => {
        expect(mockDispatch).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'auth/logoutUser' })
        );
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      },
      { timeout: 2000 }
    );
  });

  it('closes modal when clicking close button', () => {
    const setIsOpen = vi.fn();
    render(<Profile isOpen={true} setIsOpen={setIsOpen} />);

    const closeButton = screen.getByLabelText('Close');
    fireEvent.click(closeButton);

    expect(setIsOpen).toHaveBeenCalledWith(false);
  });

  it('closes modal when clicking outside modal', () => {
    const setIsOpen = vi.fn();
    render(<Profile isOpen={true} setIsOpen={setIsOpen} />);

    const backdrop = screen.getByLabelText('Close Modal');
    fireEvent.click(backdrop);

    expect(setIsOpen).toHaveBeenCalledWith(false);
  });

  it('does not close modal when clicking inside modal content', () => {
    const setIsOpen = vi.fn();
    render(<Profile isOpen={true} setIsOpen={setIsOpen} />);

    const modalContent = screen.getByRole('dialog');
    fireEvent.click(modalContent);

    expect(setIsOpen).not.toHaveBeenCalled();
  });

  it('logs error when logout fails', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logoutUser.mockReturnValue({
      type: 'auth/logoutUser',
      unwrap: vi.fn().mockRejectedValue(new Error('Logout failed')),
    });

    render(<Profile isOpen={true} setIsOpen={vi.fn()} />);

    const logoutButton = screen.getByText('Log Out');
    fireEvent.click(logoutButton);

    await waitFor(
      () => {
        expect(consoleErrorSpy).toHaveBeenCalledWith('Logout error:', expect.any(Error));
      },
      { timeout: 2000 }
    );

    consoleErrorSpy.mockRestore();
  });
});