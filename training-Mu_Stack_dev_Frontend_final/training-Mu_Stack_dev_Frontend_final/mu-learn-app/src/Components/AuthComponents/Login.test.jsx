import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider, useDispatch, useSelector } from "react-redux";
import configureStore from "redux-mock-store";
import Login from "./Login";
import { loginUser, clearAuthError } from "../../redux/authSlice";
import { validateEmail } from "../../inputvalidation";
import { MdVisibility, MdVisibilityOff } from "../../assets/AssetsImport";
import { useNavigate } from "react-router-dom";

// Mock dependencies
vi.mock("react-redux", () => ({
  Provider: vi.fn(({ children }) => children),
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("../../redux/authSlice", () => ({
  loginUser: vi.fn(),
  clearAuthError: vi.fn(),
}));

vi.mock("../../inputvalidation", () => ({
  validateEmail: vi.fn(),
}));

vi.mock("../../assets/AssetsImport", () => ({
  MdVisibility: vi.fn(() => <span>VisibilityIcon</span>),
  MdVisibilityOff: vi.fn(() => <span>VisibilityOffIcon</span>),
}));

// Create mock store
const mockStore = configureStore([]);

describe("Login Component", () => {
  let store;
  let mockDispatch;
  let mockNavigate;
  let mockHandleForgotPassword;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();

    // Set up mock store
    store = mockStore({
      auth: { error: null },
    });

    // Mock dispatch
    mockDispatch = vi.fn();
    vi.mocked(useDispatch).mockReturnValue(mockDispatch);

    // Mock navigate
    mockNavigate = vi.fn();
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);

    // Mock handleForgotPassword
    mockHandleForgotPassword = vi.fn();

    // Mock useSelector
    vi.mocked(useSelector).mockImplementation((selector) =>
      selector({ auth: { error: null } })
    );

    // Mock validateEmail default behavior
    vi.mocked(validateEmail).mockImplementation((email) => {
      if (!email) {
        return { valid: false, message: "Email is required" };
      }
      if (!email.includes("@")) {
        return { valid: false, message: "Please enter a valid email address" };
      }
      return { valid: true, message: "" };
    });

    // Mock loginUser to simulate async thunk
    vi.mocked(loginUser).mockImplementation(() =>
      Promise.resolve({ data: "success" })
    );
    vi.mocked(mockDispatch).mockImplementation((action) => {
      if (typeof action === "function") {
        return action(mockDispatch, () => ({ auth: { error: null } }));
      }
      return action;
    });

    // Mock clearAuthError
    vi.mocked(clearAuthError).mockReturnValue({ type: "auth/clearAuthError" });
  });

  const renderComponent = (props = {}) => {
    return render(
      <Provider store={store}>
        <Login handleForgotPassword={mockHandleForgotPassword} {...props} />
      </Provider>
    );
  };

  // Rendering Tests
  it("renders login form correctly", () => {
    renderComponent();
    expect(screen.getByRole("heading", { name: /log in/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByText("Change Password?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
  });

  it("renders password visibility toggle button", () => {
    renderComponent();
    expect(screen.getByText("VisibilityIcon")).toBeInTheDocument();
  });

  // Username Input Tests
  it("updates username on input change", () => {
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    fireEvent.change(usernameInput, { target: { value: "test@example.com" } });
    expect(usernameInput.value).toBe("test@example.com");
  });

  it("shows error for empty username", () => {
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    const loginButton = screen.getByRole("button", { name: /log in/i });
    fireEvent.change(usernameInput, { target: { value: "" } });
    fireEvent.click(loginButton);
    expect(screen.getByText("Email is required")).toBeInTheDocument();
  });

  it("shows error for username with leading space", () => {
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    fireEvent.change(usernameInput, { target: { value: " test@example.com" } });
    expect(screen.getByText("Email cannot start with a space")).toBeInTheDocument();
  });

  it("shows error for username with spaces", () => {
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    fireEvent.change(usernameInput, { target: { value: "test example.com" } });
    expect(screen.getByText("Email cannot contain spaces")).toBeInTheDocument();
  });

  it("shows error for invalid email", () => {
    vi.mocked(validateEmail).mockReturnValueOnce({
      valid: false,
      message: "Please enter a valid email address",
    });
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    fireEvent.change(usernameInput, { target: { value: "invalid-email" } });
    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
  });

  it("clears username error for valid email", () => {
    vi.mocked(validateEmail).mockReturnValueOnce({
      valid: true,
      message: "",
    });
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    fireEvent.change(usernameInput, { target: { value: "test@example.com" } });
    expect(screen.queryByText("Please enter a valid email address")).not.toBeInTheDocument();
  });

  // Password Input Tests
  it("updates password on input change", () => {
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(passwordInput, { target: { value: "Password123!" } });
    expect(passwordInput.value).toBe("Password123!");
  });

  it("shows error for empty password", () => {
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    const loginButton = screen.getByRole("button", { name: /log in/i });
    fireEvent.change(passwordInput, { target: { value: "" } });
    fireEvent.click(loginButton);
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("shows error for password with leading space", () => {
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(passwordInput, { target: { value: " Password123!" } });
    expect(screen.getByText("Password cannot start with a space")).toBeInTheDocument();
  });

  it("shows error for invalid password", () => {
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(passwordInput, { target: { value: "short" } });
    expect(
      screen.getByText(
        "Password must be at least 9 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character"
      )
    ).toBeInTheDocument();
  });

  it("clears password error for valid password", () => {
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(passwordInput, { target: { value: "Password123!" } });
    expect(
      screen.queryByText(
        "Password must be at least 9 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character"
      )
    ).not.toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    const toggleButton = screen.getByText("VisibilityIcon");

    expect(passwordInput).toHaveAttribute("type", "password");
    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByText("VisibilityOffIcon")).toBeInTheDocument();

    fireEvent.click(screen.getByText("VisibilityOffIcon"));
    expect(passwordInput).toHaveAttribute("type", "password");
    expect(screen.getByText("VisibilityIcon")).toBeInTheDocument();
  });

  // Form Submission Tests
  it("prevents login with invalid form", () => {
    renderComponent();
    const loginButton = screen.getByRole("button", { name: /log in/i });
    fireEvent.click(loginButton);
    expect(loginUser).not.toHaveBeenCalled();
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("submits login with valid form and navigates on success", async () => {
    vi.mocked(validateEmail).mockReturnValue({ valid: true, message: "" });
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    const passwordInput = screen.getByLabelText("Password");
    const loginButton = screen.getByRole("button", { name: /log in/i });

    fireEvent.change(usernameInput, { target: { value: "test@example.com" } });
    fireEvent.change(passwordInput, { target: { value: "Password123!" } });
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: {
            username: "test@example.com",
            password: "Password123!",
          },
        })
      );
      expect(mockNavigate).toHaveBeenCalledWith("/", { state: { fromLoginPage: true } });
      expect(usernameInput.value).toBe("");
      expect(passwordInput.value).toBe("");
    });
  });

  it("handles server-side error on login failure", async () => {
    vi.mocked(validateEmail).mockReturnValue({ valid: true, message: "" });
    vi.mocked(loginUser).mockImplementation(() =>
      Promise.reject(new Error("Invalid email ID or password"))
    );

    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    const passwordInput = screen.getByLabelText("Password");
    const loginButton = screen.getByRole("button", { name: /log in/i });

    fireEvent.change(usernameInput, { target: { name: "username", value: "test@example.com" } });
    fireEvent.change(passwordInput, { target: { name: "password", value: "Password123!" } });
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
      expect(screen.getByText("Invalid email ID or password")).toBeInTheDocument();
    });
  });

  // Redux Error Handling Tests
  it("displays and clears Redux error", async () => {
    vi.mocked(useSelector).mockImplementation((selector) =>
      selector({ auth: { error: "Authentication failed" } })
    );

    renderComponent();
    await waitFor(() => {
      expect(screen.getByText("Invalid email ID or password")).toBeInTheDocument();
      expect(mockDispatch).toHaveBeenCalledWith(clearAuthError());
    });
  });

  it("handles generic server error from Redux", async () => {
    vi.mocked(useSelector).mockImplementation((selector) =>
      selector({ auth: { error: "Server error" } })
    );

    renderComponent();
    await waitFor(() => {
      expect(screen.getByText("Invalid email ID or password")).toBeInTheDocument();
      expect(mockDispatch).toHaveBeenCalledWith(clearAuthError());
    });
  });

  it("handles non-string Redux error", async () => {
    vi.mocked(useSelector).mockImplementation((selector) =>
      selector({ auth: { error: { message: "Custom error" } } })
    );

    renderComponent();
    await waitFor(() => {
      expect(screen.getByText("Custom error")).toBeInTheDocument();
      expect(mockDispatch).toHaveBeenCalledWith(clearAuthError());
    });
  });

  // Forgot Password Test
  it("calls handleForgotPassword on Change Password click", () => {
    renderComponent();
    const forgotPasswordLink = screen.getByText("Change Password?");
    fireEvent.click(forgotPasswordLink);
    expect(mockHandleForgotPassword).toHaveBeenCalled();
  });

  // Edge Case Tests
  it("handles long email input", () => {
    const longEmail = "a".repeat(100) + "@example.com";
    vi.mocked(validateEmail).mockReturnValue({ valid: true, message: "" });
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    fireEvent.change(usernameInput, { target: { value: longEmail } });
    expect(usernameInput.value).toBe(longEmail);
    expect(screen.queryByText("Email cannot start with a space")).not.toBeInTheDocument();
  });

  it("handles long password input", () => {
    const longPassword = "A1!" + "a".repeat(100);
    renderComponent();
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(passwordInput, { target: { value: longPassword } });
    expect(passwordInput.value).toBe(longPassword);
    expect(
      screen.queryByText(
        "Password must be at least 9 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character"
      )
    ).not.toBeInTheDocument();
  });

  it("handles special characters in email and password", () => {
    vi.mocked(validateEmail).mockReturnValue({ valid: true, message: "" });
    renderComponent();
    const usernameInput = screen.getByLabelText("Email");
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(usernameInput, { target: { value: "test+special@example.com" } });
    fireEvent.change(passwordInput, { target: { value: "Pass@#$%^&*123" } });
    expect(usernameInput.value).toBe("test+special@example.com");
    expect(passwordInput.value).toBe("Pass@#$%^&*123");
    expect(screen.queryByText("Email cannot contain spaces")).not.toBeInTheDocument();
    expect(screen.queryByText("Password cannot start with a space")).not.toBeInTheDocument();
  });
});