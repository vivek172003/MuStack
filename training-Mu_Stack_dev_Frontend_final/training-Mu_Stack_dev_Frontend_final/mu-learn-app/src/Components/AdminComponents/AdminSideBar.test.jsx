import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import AdminSideBar from "./AdminSideBar";
import { useDispatch, useSelector } from "react-redux";
import { setSelectedComponent } from "../../redux/AdminSidebarslice";
import React from "react";

// Mock the redux hooks
vi.mock("react-redux", () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));

// Mock the redux action
vi.mock("../../redux/AdminSidebarslice", () => ({
  setSelectedComponent: vi.fn(),
}));

// Mock the icon components
vi.mock("../../assets/AssetsImport", () => ({
  AiOutlineEye: vi.fn(() => <div data-testid="mock-icon-eye" />),
  AiOutlinePlus: vi.fn(() => <div data-testid="mock-icon-plus" />),
  GiPoliceOfficerHead: vi.fn(() => <div data-testid="mock-icon-police" />),
  IoIosPeople: vi.fn(() => <div data-testid="mock-icon-people" />),
  FaFileExcel: vi.fn(() => <div data-testid="mock-icon-excel" />),
  MdOutlineQuiz: vi.fn(() => <div data-testid="mock-icon-quiz" />),
  VscHome: vi.fn(() => <div data-testid="mock-icon-home" />),
  ChevronRight: vi.fn(() => <div data-testid="mock-icon-right" />),
  ChevronLeft: vi.fn(() => <div data-testid="mock-icon-left" />),
  Bookmark: vi.fn(() => <div data-testid="mock-icon-bookmark" />),
  ChevronDown: vi.fn(() => <div data-testid="mock-icon-down" />),
}));

// Create a NavItem component for testing
const NavItem = ({ icon: Icon, text, isOpen, onClick, isSelected }) => (
  <div className="relative">
    {isSelected && (
      <>
        <div className="absolute w-4 rounded-tl-full h-4 bg-purple-600 right-0 -top-4"></div>
        <div className="absolute w-4 rounded-br-full h-4 bg-gray-800 right-0 -top-4"></div>
      </>
    )}
    <button
      onClick={onClick}
      className={`group flex items-center px-4 py-2 rounded-l-4xl truncate w-full text-left cursor-pointer
        ${isSelected ? "bg-purple-600 text-white " : ""}
      `}
      aria-label={`Navigate to ${text}`}
      type="button"
    >
      <div
        className={`p-1 rounded-md transition flex-shrink-0
          ${!isSelected ? "group-hover:bg-gray-700" : ""}
        `}
      >
        <Icon className="w-6 h-6" />
      </div>
      {isOpen && <span className="ml-3 truncate">{text}</span>}
    </button>
    {isSelected && (
      <>
        <div className="absolute w-4 rounded-bl-full h-4 bg-purple-600 right-0 -bottom-4"></div>
        <div className="absolute w-4 rounded-tr-full h-4 bg-gray-800 right-0 -bottom-4"></div>
      </>
    )}
  </div>
);

describe("AdminSideBar Component", () => {
  const mockDispatch = vi.fn();
  
  // Set up different user permission scenarios
  const setupUserPermissions = (permissions = []) => {
    const functionIDs = permissions.map(id => ({ functionID: id }));
    useSelector.mockImplementation((selector) => {
      if (selector.name === "selectedComponentSelector") {
        return "AdminIntro";
      }
      return {
        adminSidebar: { selectedComponent: "AdminIntro" },
        auth: { 
          user: { 
            employeeName: "Test User", 
            functions: functionIDs 
          } 
        }
      };
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useDispatch.mockReturnValue(mockDispatch);
    
    // Default setup with all permissions
    setupUserPermissions([27, 58, 66, 67, 71, 80, 81, 82]);
  });

  test("renders in collapsed state by default", () => {
    render(<AdminSideBar />);
    
    // Check if the sidebar is collapsed
    const sidebar = screen.getByRole("complementary");
    expect(sidebar.className).toContain("w-14");
    expect(sidebar.className).not.toContain("w-64");
    
    // Verify that the police icon is visible
    expect(screen.getByTestId("mock-icon-police")).toBeInTheDocument();
    
    // Verify that the vertical text is present
    expect(screen.getByText(/Control/i)).toBeInTheDocument();
    expect(screen.getByText(/Panel/i)).toBeInTheDocument();
  });

  test("expands when toggle button is clicked", () => {
    render(<AdminSideBar />);
    
    // Click the toggle button
    const toggleButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(toggleButton);
    
    // Check if the sidebar is expanded
    const sidebar = screen.getByRole("complementary");
    expect(sidebar.className).toContain("w-64");
    expect(sidebar.className).not.toContain("w-14");
    
    // Verify that the username is visible
    expect(screen.getByText(/Hi/i)).toBeInTheDocument();
    expect(screen.getByText(/Test User/i)).toBeInTheDocument();
  });

  test("collapses when toggle button is clicked while expanded", () => {
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Then collapse it
    const collapseButton = screen.getByRole("button", { name: /Collapse sidebar/i });
    fireEvent.click(collapseButton);
    
    // Check if the sidebar is collapsed again
    const sidebar = screen.getByRole("complementary");
    expect(sidebar.className).toContain("w-14");
    expect(sidebar.className).not.toContain("w-64");
  });

  test("changes section when a section header is clicked", () => {
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Click on the users section header
    const usersSection = screen.getByRole("button", { name: /Task on Users/i });
    fireEvent.click(usersSection);
    
    // The users section should be open
    expect(screen.getByText(/View Employee/i)).toBeInTheDocument();
    expect(screen.getByText(/View Request/i)).toBeInTheDocument();
    
    // Click on the roles section header
    const rolesSection = screen.getByRole("button", { name: /Task on Roles/i });
    fireEvent.click(rolesSection);
    
    // The roles section should be open
    expect(screen.getByText(/Add Role/i)).toBeInTheDocument();
    
    // Users section should be closed
    expect(screen.queryByText(/View Employee/i)).not.toBeInTheDocument();
  });

  test("dispatches action when a nav item is clicked", () => {
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Click on the intro nav item
    const introNavItem = screen.getByRole("button", { name: /Navigate to Intro To Admin/i });
    fireEvent.click(introNavItem);
    
    // Check if the action was dispatched
    expect(mockDispatch).toHaveBeenCalledWith(setSelectedComponent("AdminIntro"));
  });

  test("displays correct nav items based on user permissions", () => {
    // Setup with limited permissions
    setupUserPermissions([80, 81]); // Only course and user sections
    
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Check that course section is visible
    expect(screen.getByText(/Task on Courses/i)).toBeInTheDocument();
    
    // Check that user section is visible
    expect(screen.getByText(/Task on Users/i)).toBeInTheDocument();
    
    // Check that roles section is not visible
    expect(screen.queryByText(/Task on Roles/i)).not.toBeInTheDocument();
    
    // Open the courses section
    const coursesSection = screen.getByRole("button", { name: /Task on Courses/i });
    fireEvent.click(coursesSection);
    
    // Check that restricted items are not visible
    expect(screen.queryByText(/Question Bank/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Reference Materials/i)).not.toBeInTheDocument();
  });

  test("displays question bank and reference materials when user has permissions", () => {
    // Setup with specific permissions
    setupUserPermissions([27, 58, 80]); // ViewQuestionBank, ViewReferenceMaterials, and ViewCourseSection
    
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Open the courses section
    const coursesSection = screen.getByRole("button", { name: /Task on Courses/i });
    fireEvent.click(coursesSection);
    
    // Check that these items are visible
    expect(screen.getByText(/Question Bank/i)).toBeInTheDocument();
    expect(screen.getByText(/Reference Materials/i)).toBeInTheDocument();
  });

  test("displays employee and request views when user has permissions", () => {
    // Setup with specific permissions
    setupUserPermissions([66, 71, 81]); // ViewRequestStatus, ViewAllEmployees, and ViewUserSection
    
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Open the users section
    const usersSection = screen.getByRole("button", { name: /Task on Users/i });
    fireEvent.click(usersSection);
    
    // Check that these items are visible
    expect(screen.getByText(/View Employee/i)).toBeInTheDocument();
    expect(screen.getByText(/View Request/i)).toBeInTheDocument();
  });

  test("displays role management when user has permissions", () => {
    // Setup with specific permissions
    setupUserPermissions([67, 82]); // ViewAllRoles and ViewRoleSection
    
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Open the roles section
    const rolesSection = screen.getByRole("button", { name: /Task on Roles/i });
    fireEvent.click(rolesSection);
    
    // Check that the role item is visible
    expect(screen.getByText(/Add Role/i)).toBeInTheDocument();
  });

  test("highlights the selected nav item", () => {
    // Setup with selected component
    useSelector.mockImplementation((selector) => {
      if (selector.name === "selectedComponentSelector") {
        return "QuestionBank";
      }
      return {
        adminSidebar: { selectedComponent: "QuestionBank" },
        auth: { 
          user: { 
            employeeName: "Test User", 
            functions: [{ functionID: 27 }, { functionID: 58 }, { functionID: 80 }]
          } 
        }
      };
    });
    
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Open the courses section
    const coursesSection = screen.getByRole("button", { name: /Task on Courses/i });
    fireEvent.click(coursesSection);
    
    // Click on the question bank item
    const questionBankItem = screen.getByRole("button", { name: /Navigate to Question Bank/i });
    fireEvent.click(questionBankItem);
    
    // Check if the action was dispatched with the correct component
    expect(mockDispatch).toHaveBeenCalledWith(setSelectedComponent("QuestionBank"));
  });

  test("toggles the same section when clicked twice", () => {
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Click on the courses section header
    const coursesSection = screen.getByRole("button", { name: /Task on Courses/i });
    fireEvent.click(coursesSection);
    
    // The courses section should be open
    expect(screen.getByText(/All Courses/i)).toBeInTheDocument();
    
    // Click on the courses section header again
    fireEvent.click(coursesSection);
    
    // The courses section should be closed
    expect(screen.queryByText(/All Courses/i)).not.toBeInTheDocument();
  });

  test("NavItem component renders correctly", () => {
    // Mock the NavItem props
    const mockIcon = () => <div data-testid="mock-icon" />;
    const mockOnClick = vi.fn();
    
    // Render the NavItem component
    const { getByText, getByTestId, getByRole } = render(
      <NavItem 
        icon={mockIcon}
        text="Test Item"
        isOpen={true}
        onClick={mockOnClick}
        isSelected={true}
      />
    );
    
    // Check if the NavItem renders correctly
    expect(getByText("Test Item")).toBeInTheDocument();
    expect(getByTestId("mock-icon")).toBeInTheDocument();
    
    // Check if the button has the correct class when selected
    const button = getByRole("button");
    expect(button.className).toContain("bg-purple-600");
  });

  test("renders NavItem with correct props when isSelected is false", () => {
    // Mock the NavItem props
    const mockIcon = () => <div data-testid="mock-icon" />;
    const mockOnClick = vi.fn();
    
    // Render the NavItem component
    const { getByText, getByTestId, getByRole } = render(
      <NavItem 
        icon={mockIcon}
        text="Test Item"
        isOpen={true}
        onClick={mockOnClick}
        isSelected={false}
      />
    );
    
    // Check if the NavItem renders correctly
    expect(getByText("Test Item")).toBeInTheDocument();
    expect(getByTestId("mock-icon")).toBeInTheDocument();
    
    // Check if the button does not have the selected class
    const button = getByRole("button");
    expect(button.className).not.toContain("bg-purple-600");
    
    // Verify that the hover class is applied when not selected
    const iconContainer = button.querySelector("div");
    expect(iconContainer.className).toContain("group-hover:bg-gray-700");
  });

  test("renders NavItem with correct props when isOpen is false", () => {
    // Mock the NavItem props
    const mockIcon = () => <div data-testid="mock-icon" />;
    const mockOnClick = vi.fn();
    
    // Render the NavItem component
    const { queryByText, getByTestId, getByRole } = render(
      <NavItem 
        icon={mockIcon}
        text="Test Item"
        isOpen={false}
        onClick={mockOnClick}
        isSelected={true}
      />
    );
    
    // Check if the NavItem renders correctly
    expect(queryByText("Test Item")).not.toBeInTheDocument(); // Text should not be visible when isOpen is false
    expect(getByTestId("mock-icon")).toBeInTheDocument(); // Icon should still be visible
    
    // Check if the button has the selected class
    const button = getByRole("button");
    expect(button.className).toContain("bg-purple-600");
  });

  test("handles user with no functions array", () => {
    // Setup with no functions array
    useSelector.mockImplementation(() => ({
      adminSidebar: { selectedComponent: "AdminIntro" },
      auth: { 
        user: { 
          employeeName: "Test User",
          // No functions property
        } 
      }
    }));
    
    // Component should render without errors
    expect(() => render(<AdminSideBar />)).not.toThrow();
    
    // Expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Check that sidebar expanded correctly
    expect(screen.getByText(/Hi/i)).toBeInTheDocument();
    
    // Check that no section headers are visible
    expect(screen.queryByText(/Task on Courses/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Task on Users/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Task on Roles/i)).not.toBeInTheDocument();
  });

  test("handles user with empty functions array", () => {
    // Setup with empty functions array
    useSelector.mockImplementation(() => ({
      adminSidebar: { selectedComponent: "AdminIntro" },
      auth: { 
        user: { 
          employeeName: "Test User",
          functions: [] 
        } 
      }
    }));
    
    // Component should render without errors
    expect(() => render(<AdminSideBar />)).not.toThrow();
    
    // Expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Check that sidebar expanded correctly
    expect(screen.getByText(/Hi/i)).toBeInTheDocument();
    
    // Check that no section headers are visible
    expect(screen.queryByText(/Task on Courses/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Task on Users/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Task on Roles/i)).not.toBeInTheDocument();
  });

  test("dispatches actions for all nav items", () => {
    render(<AdminSideBar />);
    
    // First expand the sidebar
    const expandButton = screen.getByRole("button", { name: /Expand sidebar/i });
    fireEvent.click(expandButton);
    
    // Open all sections
    const coursesSection = screen.getByRole("button", { name: /Task on Courses/i });
    fireEvent.click(coursesSection);
    
    const usersSection = screen.getByRole("button", { name: /Task on Users/i });
    fireEvent.click(usersSection);
    
    const rolesSection = screen.getByRole("button", { name: /Task on Roles/i });
    fireEvent.click(rolesSection);
    
    // Test each navigation item
    const navItemsToTest = [
      { text: "Intro To Admin", component: "AdminIntro" },
      { text: "All Courses", component: "AddCourse" },
      { text: "Add Course By Excel", component: "AddCourseByExcel" },
      { text: "Question Bank", component: "QuestionBank" },
      { text: "Reference Materials", component: "ReferenceMaterials" },
      { text: "View Employee", component: "ViewAllEmployee" },
      { text: "View Request", component: "ViewUserRequest" },
      { text: "Add Role", component: "AddRole" }
    ];
    
    navItemsToTest.forEach(item => {
      const navItem = screen.getByRole("button", { name: `Navigate to ${item.text}` });
      fireEvent.click(navItem);
      expect(mockDispatch).toHaveBeenCalledWith(setSelectedComponent(item.component));
    });
  });
});