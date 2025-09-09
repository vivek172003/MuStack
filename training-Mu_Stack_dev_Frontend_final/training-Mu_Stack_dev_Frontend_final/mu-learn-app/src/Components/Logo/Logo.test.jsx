import React from 'react';
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { toBeInTheDocument } from "@testing-library/jest-dom/matchers";
import Logo from "./Logo";

// Add the custom jest-dom matchers to Vitest
expect.extend({ toBeInTheDocument });

describe("Logo component", () => {
  it("renders Mu-Stack text", () => {
    render(<Logo />);
    const textElement = screen.getByText(/mu-stack/i, { selector: "span" });
    expect(textElement).toBeInTheDocument();
  });

  it("renders the spinning PiCodesandboxLogo icon", () => {
    const { container } = render(<Logo />);
    // Fix the selector to target the element with the animation class properly
    const icon = container.querySelector("div[class*='animate-']");
    expect(icon).not.toBeNull();
    expect(icon.classList.contains("text-purple-400")).toBe(true);
  });

  it("has correct text styling for Mu-Stack", () => {
    const { container } = render(<Logo />);
    // Use querySelector to get the first instance to avoid the multiple elements error
    const text = container.querySelector("span.text-2xl");
    expect(text).not.toBeNull();
    expect(text.textContent).toMatch(/mu-stack/i);
    expect(text.classList.contains("text-2xl")).toBe(true);
    expect(text.classList.contains("font-bold")).toBe(true);
    expect(text.classList.contains("text-white")).toBe(true);
  });
});