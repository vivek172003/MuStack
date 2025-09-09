import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useLocation, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import Header from '../Navbar/Navbar';
import { fetchNotifications } from '../../redux/notificationSlice';

// Mock dependencies
vi.mock('react-router-dom', () => ({
  useLocation: vi.fn(),
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}));

vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
  useDispatch: vi.fn(),
}));

vi.mock('../../redux/notificationSlice', () => ({
  fetchNotifications: vi.fn(),
}));

vi.mock('../../assets/AssetsImport', () => ({
  FaBars: () => <span>MenuIcon</span>,
  FaTimes: () => <span>CloseIcon</span>,
  CgProfile: () => <span>ProfileIcon</span>,
  IoMdNotifications: () => <span>NotificationIcon</span>,
}));

vi.mock('../../Components', () => ({
  Logo: () => <div data-testid="logo">Logo</div>,
  Profile: ({ isOpen, setIsOpen }) => (
    <div data-testid="profile-modal" onClick={() => setIsOpen(false)}>
      Profile Modal {isOpen ? 'Open' : 'Closed'}
    </div>
  ),
  NotificationBell: ({ isOpen, setIsOpen, setNotificationCount }) => (
    <div
      data-testid="notification-bell"
      onClick={() => {
        setIsOpen();
        setNotificationCount(0);
      }}
    >
      Notification Modal {isOpen ? 'Open' : 'Closed'}
    </div>
  ),
}));

describe('Header', () => {
  const mockDispatch = vi.fn();
  const mockUser = {
    sessionID: '123',
    functions: [{ functionID: 20 }, { functionID: 21 }, { functionID: 34 }],
  };
  const mockNotifications = [
    { id: 1, isSeenDate: null },
    { id: 2, isSeenDate: null },
    { id: 3, isSeenDate: '2023-01-01' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    useLocation.mockReturnValue({ pathname: '/' });
    useSelector
      .mockReturnValueOnce(mockUser) // First call for user
      .mockReturnValueOnce(mockNotifications); // Second call for notifications
    useDispatch.mockReturnValue(mockDispatch);
    fetchNotifications.mockReturnValue({ type: 'fetchNotifications' });
  });

  it('applies active class to Home link when on root path', () => {
    render(<Header />);

    const homeLink = screen.getByTestId('home-link');
    expect(homeLink).toHaveClass('text-purple-500');
    expect(homeLink).toHaveClass('after:bg-purple-500');
    expect(screen.getByTestId('course-link')).not.toHaveClass('after:bg-purple-500');
    expect(screen.getByTestId('forum-link')).not.toHaveClass('after:bg-purple-500');
  });

  it('disables Forum link when ViewAllForumAccess is false', () => {
    useSelector
      .mockReturnValueOnce({ ...mockUser, functions: [{ functionID: 20 }, { functionID: 34 }] }) // No functionID 21
      .mockReturnValueOnce(mockNotifications);
    render(<Header />);

    const forumLink = screen.getByTestId('forum-link');
    expect(forumLink).toHaveClass('opacity-50 cursor-not-allowed');
    expect(forumLink).toHaveAttribute('aria-disabled', 'true');
    expect(forumLink).toHaveAttribute('href', '#');
  });

  it('disables Course link when shouldShowPanel8 is false', () => {
    useSelector
      .mockReturnValueOnce({ ...mockUser, functions: [{ functionID: 20 }, { functionID: 21 }] }) // No functionID 34
      .mockReturnValueOnce(mockNotifications);
    render(<Header />);

    const courseLink = screen.getByTestId('course-link');
    expect(courseLink).toHaveClass('opacity-50 cursor-not-allowed');
    expect(courseLink).toHaveAttribute('aria-disabled', 'true');
    expect(courseLink).toHaveAttribute('href', '#');
  });

  it('toggles mobile menu when mobile menu button is clicked', () => {
    render(<Header />);

    const menuButton = screen.getByTestId('mobile-menu-button');
    expect(screen.queryByTestId('mobile-menu-dialog')).not.toBeInTheDocument();

    fireEvent.click(menuButton);
    expect(screen.getByTestId('mobile-menu-dialog')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-nav')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-menu-close-button')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('mobile-menu-close-button'));
    expect(screen.queryByTestId('mobile-menu-dialog')).not.toBeInTheDocument();
  });

  it('toggles profile modal when profile button is clicked', () => {
    render(<Header />);

    const profileButton = screen.getByTestId('profile-button');
    expect(screen.queryByTestId('profile-modal')).not.toBeInTheDocument();

    fireEvent.click(profileButton);
    expect(screen.getByTestId('profile-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('profile-modal'));
    expect(screen.queryByTestId('profile-modal')).not.toBeInTheDocument();
  });

  it('hides notification icon when ViewNotificationAccess is false', () => {
    useSelector
      .mockReturnValueOnce({ ...mockUser, functions: [{ functionID: 21 }, { functionID: 34 }] }) // No functionID 20
      .mockReturnValueOnce(mockNotifications);
    render(<Header />);

    expect(screen.queryByTestId('notification-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();
  });
});