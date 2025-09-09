import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import * as Components from './index'; // Update with your actual path

// Mock all components to ensure we're just testing the exports
vi.mock('./Navbar/Navbar.jsx', () => ({ default: () => <div data-testid="navbar">Navbar</div> }));
vi.mock('./SideBar/SideBar.jsx', () => ({ default: () => <div data-testid="sidebar">Sidebar</div> }));
vi.mock('./Logo/Logo.jsx', () => ({ default: () => <div data-testid="logo">Logo</div> }));
vi.mock('./Profile/Profile.jsx', () => ({ default: () => <div data-testid="profile">Profile</div> }));
vi.mock('./OptedCourseCard/OptedCourseCard.jsx', () => ({ default: () => <div data-testid="opted-course-card">OptedCourseCard</div> }));
vi.mock('./Hero/Hero.jsx', () => ({ default: () => <div data-testid="hero">Hero</div> }));
vi.mock('./TopRatedCourses/TopRatedCourses.jsx', () => ({ default: () => <div data-testid="top-rated-courses">TopRatedCourses</div> }));
vi.mock('./NotesBar/NotesBar.jsx', () => ({ default: () => <div data-testid="notes-bar">NotesBar</div> }));
vi.mock('./FilterNotesByCourse/FilterNotesByCourse.jsx', () => ({ default: () => <div data-testid="filter-notes-by-course">FilterNotesByCourse</div> }));
vi.mock('./FilterNotesByTopic/FilterNotesByTopic.jsx', () => ({ default: () => <div data-testid="filter-notes-by-topic">FilterNotesByTopic</div> }));
vi.mock('./KnowledgeTestTemplate/KnowledgeTestTemplate.jsx', () => ({ default: () => <div data-testid="knowledge-test-template">KnowledgeTestTemplate</div> }));
vi.mock('./FlashcardsComponent/FlashcardsComponent.jsx', () => ({ default: () => <div data-testid="flashcards-component">FlashcardsComponent</div> }));
vi.mock('./AddNotes/AddNotes.jsx', () => ({ default: () => <div data-testid="add-notes">AddNotes</div> }));
vi.mock('./NotificationBell/NotificationBell.jsx', () => ({ default: () => <div data-testid="notification-bell">NotificationBell</div> }));
vi.mock('./IntroTemplate/IntroTemplate.jsx', () => ({ default: () => <div data-testid="intro-template">IntroTemplate</div> }));
vi.mock('./LeftColumn/LeftColumn.jsx', () => ({ default: () => <div data-testid="left-column">LeftColumn</div> }));
vi.mock('./RightColumn/RightColumn.jsx', () => ({ default: () => <div data-testid="right-column">RightColumn</div> }));
vi.mock('./RightColumn/ReplyPopUp/ReplyPopUp.jsx', () => ({ default: () => <div data-testid="reply-popup">ReplyPopup</div> }));
vi.mock('./SubTopicTemplate/SubTopicTemplate.jsx', () => ({ default: () => <div data-testid="sub-topic-template">SubTopicTemplate</div> }));
vi.mock('./AdminComponents/ViewAllEmployee/ViewAllEmployee.jsx', () => ({ default: () => <div data-testid="all-employee">AllEmployee</div> }));
vi.mock('./QuizTemplete/QuizTemplete.jsx', () => ({ default: () => <div data-testid="quiz-templete">QuizTemplete</div> }));
vi.mock('./AdminComponents/AdminSideBar.jsx', () => ({ default: () => <div data-testid="admin-sidebar">AdminSideBar</div> }));
vi.mock('./AdminComponents/AdminIntro.jsx', () => ({ default: () => <div data-testid="admin-intro">AdminIntro</div> }));
vi.mock('./AdminComponents/AddCourseByExcel/AddCourseByExcel.jsx', () => ({ default: () => <div data-testid="add-course-by-excel">AddCourseByExcel</div> }));
vi.mock('./AdminComponents/Courses/CourseTemplate.jsx', () => ({ default: () => <div data-testid="add-course">AddCourse</div> }));
vi.mock('./AdminComponents/ReferenceMaterial/ReferenceMaterials.jsx', () => ({ default: () => <div data-testid="reference-materials">ReferenceMaterials</div> }));
vi.mock('./AdminComponents/ViewUserRequest/ViewUserRequest.jsx', () => ({ default: () => <div data-testid="view-user-request">ViewUserRequest</div> }));
vi.mock('./Loader/Loader.jsx', () => ({ default: () => <div data-testid="loader">Loader</div> }));
vi.mock('./AdminComponents/QuestionBank/QuestionBank.jsx', () => ({ default: () => <div data-testid="question-bank">QuestionBank</div> }));
vi.mock('./RightColumn/QueryReply/QueryReply.jsx', () => ({ default: () => <div data-testid="query-reply">QueryReply</div> }));
vi.mock('./RightColumn/like/Like.jsx', () => ({ default: () => <div data-testid="like-button">LikeButton</div> }));
vi.mock('../Components/AdminComponents/AddRole/AddRole.jsx', () => ({ default: () => <div data-testid="add-role">AddRole</div> }));
vi.mock('../Components/AuthComponents/ChangePassword.jsx', () => ({ default: () => <div data-testid="change-password">ChangePassword</div> }));
vi.mock('../Components/AuthComponents/Login.jsx', () => ({ default: () => <div data-testid="login">Login</div> }));
vi.mock('../Components/AuthComponents/RequestAccess.jsx', () => ({ default: () => <div data-testid="request-access">RequestAccess</div> }));

describe('Component exports', () => {
  beforeEach(() => {
    // Clean up after each test
    cleanup();
  });
  
  afterEach(() => {
    // Reset all mocks
    vi.resetAllMocks();
  });

  // Test that all components are exported
  it('should export all components correctly', () => {
    // Check each component exists in the exports
    expect(Components.Navbar).toBeDefined();
    expect(Components.Sidebar).toBeDefined();
    expect(Components.Logo).toBeDefined();
    expect(Components.Profile).toBeDefined();
    expect(Components.OptedCourseCard).toBeDefined();
    expect(Components.Hero).toBeDefined();
    expect(Components.TopRatedCourses).toBeDefined();
    expect(Components.NotesBar).toBeDefined();
    expect(Components.FilterNotesByCourse).toBeDefined();
    expect(Components.FilterNotesByTopic).toBeDefined();
    expect(Components.KnowledgeTestTemplate).toBeDefined();
    expect(Components.FlashcardsComponent).toBeDefined();
    expect(Components.AddNotes).toBeDefined();
    expect(Components.NotificationBell).toBeDefined();
    expect(Components.IntroTemplate).toBeDefined();
    expect(Components.LeftColumn).toBeDefined();
    expect(Components.RightColumn).toBeDefined();
    expect(Components.ReplyPopup).toBeDefined();
    expect(Components.SubTopicTemplate).toBeDefined();
    expect(Components.AllEmployee).toBeDefined();
    expect(Components.QuizTemplete).toBeDefined();
    expect(Components.AdminSideBar).toBeDefined();
    expect(Components.AdminIntro).toBeDefined();
    expect(Components.AddCourseByExcel).toBeDefined();
    expect(Components.AddCourse).toBeDefined();
    expect(Components.ReferenceMaterials).toBeDefined();
    expect(Components.ViewUserRequest).toBeDefined();
    expect(Components.Loader).toBeDefined();
    expect(Components.QuestionBank).toBeDefined();
    expect(Components.QueryReply).toBeDefined();
    expect(Components.LikeButton).toBeDefined();
    expect(Components.AddRole).toBeDefined();
    expect(Components.ChangePassword).toBeDefined();
    expect(Components.Login).toBeDefined();
    expect(Components.RequestAccess).toBeDefined();
  });

  // Test rendering of each component
  it('should render Navbar component correctly', () => {
    render(<Components.Navbar />);
    expect(screen.getByTestId('navbar')).toBeInTheDocument();
  });

  it('should render Sidebar component correctly', () => {
    render(<Components.Sidebar />);
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('should render Logo component correctly', () => {
    render(<Components.Logo />);
    expect(screen.getByTestId('logo')).toBeInTheDocument();
  });

  it('should render Profile component correctly', () => {
    render(<Components.Profile />);
    expect(screen.getByTestId('profile')).toBeInTheDocument();
  });

  it('should render OptedCourseCard component correctly', () => {
    render(<Components.OptedCourseCard />);
    expect(screen.getByTestId('opted-course-card')).toBeInTheDocument();
  });

  it('should render Hero component correctly', () => {
    render(<Components.Hero />);
    expect(screen.getByTestId('hero')).toBeInTheDocument();
  });

  it('should render TopRatedCourses component correctly', () => {
    render(<Components.TopRatedCourses />);
    expect(screen.getByTestId('top-rated-courses')).toBeInTheDocument();
  });

  it('should render NotesBar component correctly', () => {
    render(<Components.NotesBar />);
    expect(screen.getByTestId('notes-bar')).toBeInTheDocument();
  });

  it('should render FilterNotesByCourse component correctly', () => {
    render(<Components.FilterNotesByCourse />);
    expect(screen.getByTestId('filter-notes-by-course')).toBeInTheDocument();
  });

  it('should render FilterNotesByTopic component correctly', () => {
    render(<Components.FilterNotesByTopic />);
    expect(screen.getByTestId('filter-notes-by-topic')).toBeInTheDocument();
  });

  it('should render KnowledgeTestTemplate component correctly', () => {
    render(<Components.KnowledgeTestTemplate />);
    expect(screen.getByTestId('knowledge-test-template')).toBeInTheDocument();
  });

  it('should render FlashcardsComponent component correctly', () => {
    render(<Components.FlashcardsComponent />);
    expect(screen.getByTestId('flashcards-component')).toBeInTheDocument();
  });

  it('should render AddNotes component correctly', () => {
    render(<Components.AddNotes />);
    expect(screen.getByTestId('add-notes')).toBeInTheDocument();
  });

  it('should render NotificationBell component correctly', () => {
    render(<Components.NotificationBell />);
    expect(screen.getByTestId('notification-bell')).toBeInTheDocument();
  });

  it('should render IntroTemplate component correctly', () => {
    render(<Components.IntroTemplate />);
    expect(screen.getByTestId('intro-template')).toBeInTheDocument();
  });

  it('should render LeftColumn component correctly', () => {
    render(<Components.LeftColumn />);
    expect(screen.getByTestId('left-column')).toBeInTheDocument();
  });

  it('should render RightColumn component correctly', () => {
    render(<Components.RightColumn />);
    expect(screen.getByTestId('right-column')).toBeInTheDocument();
  });

  it('should render ReplyPopup component correctly', () => {
    render(<Components.ReplyPopup />);
    expect(screen.getByTestId('reply-popup')).toBeInTheDocument();
  });

  it('should render SubTopicTemplate component correctly', () => {
    render(<Components.SubTopicTemplate />);
    expect(screen.getByTestId('sub-topic-template')).toBeInTheDocument();
  });

  it('should render AllEmployee component correctly', () => {
    render(<Components.AllEmployee />);
    expect(screen.getByTestId('all-employee')).toBeInTheDocument();
  });

  it('should render QuizTemplete component correctly', () => {
    render(<Components.QuizTemplete />);
    expect(screen.getByTestId('quiz-templete')).toBeInTheDocument();
  });

  it('should render AdminSideBar component correctly', () => {
    render(<Components.AdminSideBar />);
    expect(screen.getByTestId('admin-sidebar')).toBeInTheDocument();
  });

  it('should render AdminIntro component correctly', () => {
    render(<Components.AdminIntro />);
    expect(screen.getByTestId('admin-intro')).toBeInTheDocument();
  });

  it('should render AddCourseByExcel component correctly', () => {
    render(<Components.AddCourseByExcel />);
    expect(screen.getByTestId('add-course-by-excel')).toBeInTheDocument();
  });

  it('should render AddCourse component correctly', () => {
    render(<Components.AddCourse />);
    expect(screen.getByTestId('add-course')).toBeInTheDocument();
  });

  it('should render ReferenceMaterials component correctly', () => {
    render(<Components.ReferenceMaterials />);
    expect(screen.getByTestId('reference-materials')).toBeInTheDocument();
  });

  it('should render ViewUserRequest component correctly', () => {
    render(<Components.ViewUserRequest />);
    expect(screen.getByTestId('view-user-request')).toBeInTheDocument();
  });

  it('should render Loader component correctly', () => {
    render(<Components.Loader />);
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('should render QuestionBank component correctly', () => {
    render(<Components.QuestionBank />);
    expect(screen.getByTestId('question-bank')).toBeInTheDocument();
  });

  it('should render QueryReply component correctly', () => {
    render(<Components.QueryReply />);
    expect(screen.getByTestId('query-reply')).toBeInTheDocument();
  });

  it('should render LikeButton component correctly', () => {
    render(<Components.LikeButton />);
    expect(screen.getByTestId('like-button')).toBeInTheDocument();
  });

  it('should render AddRole component correctly', () => {
    render(<Components.AddRole />);
    expect(screen.getByTestId('add-role')).toBeInTheDocument();
  });

  it('should render ChangePassword component correctly', () => {
    render(<Components.ChangePassword />);
    expect(screen.getByTestId('change-password')).toBeInTheDocument();
  });

  it('should render Login component correctly', () => {
    render(<Components.Login />);
    expect(screen.getByTestId('login')).toBeInTheDocument();
  });

  it('should render RequestAccess component correctly', () => {
    render(<Components.RequestAccess />);
    expect(screen.getByTestId('request-access')).toBeInTheDocument();
  });

  // Test component structure and nesting
  describe('Component structure', () => {
    it('should have the correct total number of exports', () => {
      const exportCount = Object.keys(Components).length;
      expect(exportCount).toEqual(35); // Update this with the exact number of exports
    });
  });

  // Additional test for type checking (optional if using TypeScript)
  describe('Component types', () => {
    it('should export components as functions', () => {
      // Check a sample of components
      expect(typeof Components.Navbar).toBe('function');
      expect(typeof Components.Sidebar).toBe('function');
      expect(typeof Components.Logo).toBe('function');
      // Add more if needed
    });
  });

  // Edge case: Test with props
  describe('Component props handling', () => {
    // Mock components that accept props for these tests
    beforeEach(() => {
      vi.mock('./OptedCourseCard/OptedCourseCard.jsx', () => ({
        default: (props) => <div data-testid="opted-course-card">{props.title || 'DefaultTitle'}</div>
      }));
    });

    it('should pass props correctly to components', () => {
      render(<Components.OptedCourseCard title="Test Course" />);
      expect(screen.getByTestId('opted-course-card')).toHaveTextContent('Test Course');
    });
  });
});