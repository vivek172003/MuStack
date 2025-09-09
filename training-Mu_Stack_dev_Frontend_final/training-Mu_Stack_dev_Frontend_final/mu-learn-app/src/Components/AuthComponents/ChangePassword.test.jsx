import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import ChangePassword from "./ChangePassword";
import { useDispatch, useSelector } from "react-redux";
import { changePassword, clearPasswordChangeStatus } from "../../redux/authSlice";

// Mock dependencies
vi.mock("react-redux", async () => {
  const actual = await vi.importActual("react-redux");
  return {
    ...actual,
    useSelector: vi.fn(),
    useDispatch: vi.fn(),
  };
});

vi.mock("../../redux/authSlice", () => ({
  changePassword: vi.fn(),
  clearPasswordChangeStatus: vi.fn(),
}));

vi.mock("react-toastify", () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
}));

vi.mock("react-icons/md", () => ({
  MdVisibility: () => <span data-testid="visibility-icon" />,
  MdVisibilityOff: () => <span data-testid="visibility-off-icon" />,
}));

vi.mock("../../assets/AssetsImport", () => ({
  X: () => <span data-testid="x-icon" />,
}));

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
};
Object.defineProperty(window, "sessionStorage", {
  value: mockSessionStorage,
});

// Helper to render the component with Redux store
const renderWithStore = (initialState = {}) => {
  const store = configureStore({
    reducer: {
      auth: (state = initialState.auth || {
        loading: false,
        error: null,
        passwordChangeSuccess: false,
      }) => state,
    },
  });
  const closeModal = vi.fn();
  return {
    ...render(
      <Provider store={store}>
        <ChangePassword closeModal={closeModal} />
      </Provider>
    ),
    closeModal,
  };
};

describe("ChangePassword", () => {
  let mockDispatch;
  const user = userEvent.setup();

  beforeEach(() => {
    vi.clearAllMocks();
    mockDispatch = vi.fn();
    useDispatch.mockReturnValue(mockDispatch);
    useSelector.mockImplementation((selector) => selector({
      auth: {
        loading: false,
        error: null,
        passwordChangeSuccess: false,
      },
    }));
    mockSessionStorage.getItem.mockReturnValue(null); // Default to null
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("initializes email from sessionStorage", () => {
    mockSessionStorage.getItem.mockReturnValue(JSON.stringify({ email: "test@example.com" }));
    renderWithStore();

    expect(screen.getByLabelText("Email Address")).toHaveValue("test@example.com");
  });

  it("does not initialize email if sessionStorage is empty", () => {
    renderWithStore();

    expect(screen.getByLabelText("Email Address")).toHaveValue("");
  });

  it("updates form fields on input change", async () => {
    renderWithStore();

    await user.type(screen.getByLabelText("Email Address"), "test@example.com");
    await user.type(screen.getByLabelText("Current Password"), "OldPass123!");
    await user.type(screen.getByLabelText("New Password"), "NewPass123!");
    await user.type(screen.getByLabelText("Confirm New Password"), "NewPass123!");

    expect(screen.getByLabelText("Email Address")).toHaveValue("test@example.com");
    expect(screen.getByLabelText("Current Password")).toHaveValue("OldPass123!");
    expect(screen.getByLabelText("New Password")).toHaveValue("NewPass123!");
    expect(screen.getByLabelText("Confirm New Password")).toHaveValue("NewPass123!");
  });

  it("dispatches changePassword action with valid form data", async () => {
    renderWithStore();

    const emailInput = screen.getByLabelText("Email Address");
    const oldPasswordInput = screen.getByLabelText("Current Password");
    const newPasswordInput = screen.getByLabelText("New Password");
    const confirmPasswordInput = screen.getByLabelText("Confirm New Password");
    const submitButton = screen.getByRole("button", { name: /change password/i });

    await user.type(emailInput, "test@example.com");
    await user.type(oldPasswordInput, "OldPass123!");
    await user.type(newPasswordInput, "NewPass123!");
    await user.type(confirmPasswordInput, "NewPass123!");
    await user.click(submitButton);

    expect(mockDispatch).toHaveBeenCalledWith(
      changePassword({
        email: "test@example.com",
        oldPassword: "OldPass123!",
        newPassword: "NewPass123!",
      })
    );
  });

  it("disables inputs and shows loading state", async () => {
    useSelector.mockImplementation((selector) => selector({
      auth: {
        loading: true,
        error: null,
        passwordChangeSuccess: false,
      },
    }));
    renderWithStore();

    expect(screen.getByLabelText("Email Address")).toBeDisabled();
    expect(screen.getByLabelText("Current Password")).toBeDisabled();
    expect(screen.getByLabelText("New Password")).toBeDisabled();
    expect(screen.getByLabelText("Confirm New Password")).toBeDisabled();
    expect(screen.getByRole("button", { name: /processing/i })).toBeDisabled();
    expect(screen.getByTestId("x-icon").parentElement).toBeDisabled();
  });

  it("displays API error from Redux state", () => {
    useSelector.mockImplementation((selector) => selector({
      auth: {
        loading: false,
        error: "Invalid credentials",
        passwordChangeSuccess: false,
      },
    }));
    renderWithStore();

    expect(screen.getByText("Invalid credentials")).toBeInTheDocument();
  });

  it("closes modal on backdrop click", async () => {
    const { closeModal } = renderWithStore();

    await user.click(screen.getByLabelText("Close modal"));
    expect(closeModal).toHaveBeenCalled();
  });

  it("closes modal on close button click", async () => {
    const { closeModal } = renderWithStore();

    await user.click(screen.getByTestId("x-icon").parentElement);
    expect(closeModal).toHaveBeenCalled();
  });
});