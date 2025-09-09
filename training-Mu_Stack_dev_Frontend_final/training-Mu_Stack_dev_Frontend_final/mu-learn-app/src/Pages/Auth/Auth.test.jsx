/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import Auth from "./Auth";

// Mock the imported components
vi.mock("../../Components/Logo/Logo", () => ({
  default: () => <div data-testid="logo">Logo Component</div>,
}));

vi.mock("../../assets/AssetsImport", () => ({
  MdOutlineKeyboardArrowLeft: () => <div>Left Arrow</div>,
  MdOutlineKeyboardArrowRight: () => <div>Right Arrow</div>,
}));

vi.mock("../../Components", () => ({
  Login: ({ handleForgotPassword }) => (
    <div data-testid="login-component">
      <button data-testid="forgot-password-btn" onClick={handleForgotPassword}>
        Forgot Password
      </button>
      <button data-testid="login-btn">Login</button>
    </div>
  ),
  RequestAccess: ({ handleToggleForm }) => (
    <div data-testid="request-access-component">
      <button
        data-testid="toggle-form-btn"
        onClick={() => handleToggleForm(true)}
      >
        Toggle Form
      </button>
      <button data-testid="login-link" onClick={() => handleToggleForm(true)}>
        Login
      </button>
    </div>
  ),
  ChangePassword: ({ closeModal }) => (
    <div data-testid="change-password-component">
      <button data-testid="close-modal-btn" onClick={closeModal}>
        Close Modal
      </button>
    </div>
  ),
}));

// Mock Redux - this is the key change
const mockClearAuthError = vi.fn(() => ({ type: "auth/clearAuthError" }));
vi.mock("../../redux/authSlice", () => ({
  clearAuthError: () => mockClearAuthError(),
}));

// Create a mock store
const createMockStore = () => {
  return configureStore({
    reducer: {
      auth: (state = { error: null }, action) => {
        switch (action.type) {
          case "auth/clearAuthError":
            return { ...state, error: null };
          default:
            return state;
        }
      },
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware(),
  });
};

describe("Auth Component", () => {
  let store;

  beforeEach(() => {
    store = createMockStore();
    mockClearAuthError.mockClear();
  });

  it("renders the component with login form by default", () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // Check if logo is rendered
    expect(getByTestId("logo")).toBeDefined();
    // Check if login component is rendered
    expect(getByTestId("login-component")).toBeDefined();
  });

  it("toggles to request access form on button click", () => {
    const { getAllByText, getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // First check that login is visible
    expect(getByTestId("login-component")).toBeDefined();

    // Click the toggle button (use the first "Request Access" button)
    const requestAccessButtons = getAllByText("Request Access");
    fireEvent.click(requestAccessButtons[0]);

    // Check if request access component is now visible
    expect(getByTestId("request-access-component")).toBeDefined();
    // Verify clearAuthError was called
    expect(mockClearAuthError).toHaveBeenCalled();
  });

  it("toggles back to login form from request access", () => {
    const { getAllByText, getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // First switch to request access
    const requestAccessButtons = getAllByText("Request Access");
    fireEvent.click(requestAccessButtons[0]);

    // Then switch back to login using the data-testid
    fireEvent.click(getByTestId("login-link"));

    // Verify login is visible again
    expect(getByTestId("login-component")).toBeDefined();
    // Verify clearAuthError was called twice (once for each toggle)
    expect(mockClearAuthError).toHaveBeenCalledTimes(2);
  });

  it("shows forgot password modal when forgot password button is clicked", () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // Click forgot password button inside login component
    fireEvent.click(getByTestId("forgot-password-btn"));

    // Check if change password component (modal) is rendered
    expect(getByTestId("change-password-component")).toBeDefined();
  });

  it("closes forgot password modal when close button is clicked", () => {
    const { getByTestId, queryByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // Open modal
    fireEvent.click(getByTestId("forgot-password-btn"));

    // Close modal
    fireEvent.click(getByTestId("close-modal-btn"));

    // Check modal is closed
    expect(queryByTestId("change-password-component")).toBeNull();
  });

  it("toggles to login form when button in request access is clicked", () => {
    const { getAllByText, getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // First switch to request access
    const requestAccessButtons = getAllByText("Request Access");
    fireEvent.click(requestAccessButtons[0]);

    // Click the toggle form button inside request access
    fireEvent.click(getByTestId("toggle-form-btn"));

    // Verify login is visible again
    expect(getByTestId("login-component")).toBeDefined();
  });

  it("toggles to request access on mobile with arrow button", () => {
    const { container, getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // Find the mobile arrow button inside the login section
    const mobileArrowButton = container.querySelector(
      ".md\\:hidden.bg-indigo-900"
    );
    expect(mobileArrowButton).toBeDefined();

    // Click the mobile arrow button
    fireEvent.click(mobileArrowButton);

    // Check if request access is now visible
    expect(getByTestId("request-access-component")).toBeDefined();
  });

  it("has proper class names for initial render", () => {
    const { container } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // Check for background section class when login is true
    const bgSection = container.querySelector(".bg-gradient-to-r");
    expect(bgSection.classList.contains("left-full")).toBe(true);
    expect(bgSection.classList.contains("md:left-1/2")).toBe(true);
    expect(bgSection.classList.contains("rounded-l-[35%]")).toBe(true);

    // Check for login section class when login is true
    const loginSection = container.querySelector(
      ".flex.flex-col.items-center.justify-center.p-2"
    );
    expect(loginSection.classList.contains("left-0")).toBe(true);
    expect(loginSection.classList.contains("opacity-100")).toBe(true);

    // Use a more precise selector for the register section
    const registerSection = container.querySelector(
      ".flex.flex-col.items-center.justify-center.p-6"
    );
    expect(registerSection).not.toBeNull();

    // Check if the right classes exist somewhere in the class list
    const classListArray = Array.from(registerSection.classList);
    expect(classListArray.some((cls) => cls.includes("right-full"))).toBe(
      false
    );
    expect(classListArray.some((cls) => cls.includes("opacity-0"))).toBe(false);
  });

  it("has proper class names after toggle to request access", () => {
    const { container, getAllByText } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // Switch to request access
    const requestAccessButtons = getAllByText("Request Access");
    fireEvent.click(requestAccessButtons[0]);

    // Check for background section class when login is false
    const bgSection = container.querySelector(".bg-gradient-to-r");
    expect(bgSection.classList.contains("md:left-0")).toBe(true);
    expect(bgSection.classList.contains("left-full")).toBe(true);
    expect(bgSection.classList.contains("rounded-r-[35%]")).toBe(true);

    // Check for login section class when login is false
    const loginSection = container.querySelector(
      ".flex.flex-col.items-center.justify-center.p-2"
    );
    expect(loginSection.classList.contains("-left-full")).toBe(true);
    expect(loginSection.classList.contains("opacity-0")).toBe(true);

    // Use a more precise selector for the register section and directly check the classlist
    const registerSection = container
      .querySelector('[data-testid="request-access-component"]')
      .closest(".flex.flex-col");
    expect(registerSection).not.toBeNull();

    // Check the actual classes on the element
    expect(registerSection.classList.contains("right-0")).toBe(true);
    expect(registerSection.classList.contains("opacity-100")).toBe(true);
  });

  it("toggles back to login with mobile arrow when in request access view", () => {
    const { container, getAllByText, getByTestId } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    // First switch to request access - use the first "Request Access" button
    // (the one in the toggle background section)
    const requestAccessButtons = getAllByText("Request Access");
    fireEvent.click(requestAccessButtons[0]);

    // Find the mobile arrow button inside the request access section
    const mobileArrowButton = container.querySelector(
      ".cursor-pointer.-bottom-30"
    );
    expect(mobileArrowButton).toBeDefined();

    // Click the mobile arrow button
    fireEvent.click(mobileArrowButton);

    // Verify login is visible again
    expect(getByTestId("login-component")).toBeDefined();
  });

  it("contains the main wrapper with proper styling", () => {
    const { container } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    const mainWrapper = container.firstChild;
    expect(mainWrapper.classList.contains("flex")).toBe(true);
    expect(mainWrapper.classList.contains("items-center")).toBe(true);
    expect(mainWrapper.classList.contains("justify-center")).toBe(true);
    expect(mainWrapper.classList.contains("min-h-screen")).toBe(true);
    expect(mainWrapper.classList.contains("bg-gradient-to-l")).toBe(true);
    expect(mainWrapper.classList.contains("p-4")).toBe(true);
  });

  it("contains the form container with proper styling", () => {
    const { container } = render(
      <Provider store={store}>
        <Auth />
      </Provider>
    );

    const formContainer = container.querySelector(".relative.w-full.max-w-3xl");
    expect(formContainer.classList.contains("bg-white")).toBe(true);
    expect(formContainer.classList.contains("rounded-2xl")).toBe(true);
    expect(formContainer.classList.contains("shadow-lg")).toBe(true);
    expect(formContainer.classList.contains("overflow-hidden")).toBe(true);
    expect(formContainer.classList.contains("transition-all")).toBe(true);
    expect(formContainer.classList.contains("duration-500")).toBe(true);
  });
});
