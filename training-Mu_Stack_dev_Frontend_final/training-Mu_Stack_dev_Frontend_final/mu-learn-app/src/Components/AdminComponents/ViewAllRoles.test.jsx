import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ViewRoles from "./ViewAllRoles";
import { toast } from "react-toastify";

// Mock Loader component
vi.mock("../Loader/Loader", () => ({
  default: () => <div>Loading...</div>,
}));

// Mock react-toastify
vi.mock("react-toastify", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  ToastContainer: () => <div>ToastContainer</div>,
}));

// Mock fetch
const mockFetch = vi.spyOn(global, "fetch");

describe("ViewRoles Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default fetch mock for successful GET request
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          pk_role_id: 1,
          role_name: "Admin",
          isActive: true,
          createdDate: "2023-10-01T10:00:00Z",
        },
        {
          pk_role_id: 2,
          role_name: "User",
          isActive: false,
          createdDate: "2023-10-02T12:00:00Z",
        },
      ],
    });
  });

  it("renders loading state initially", () => {
    render(<ViewRoles />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("renders error state when fetch fails", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network error"));
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByText("Error: Network error")).toBeInTheDocument();
      expect(toast.error).toHaveBeenCalledWith("Error fetching roles: Network error");
    });
  });

  it("renders empty state when no roles are found", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    });
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByText("No roles found.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /add new role/i })).toBeInTheDocument();
      expect(screen.getByText("Existing Roles")).toBeInTheDocument();
    });
  });

  it("renders roles table with data", async () => {
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByText("Role ID")).toBeInTheDocument();
      expect(screen.getByText("Role Name")).toBeInTheDocument();
      expect(screen.getByText("Status")).toBeInTheDocument();
      expect(screen.getByText("Created Date")).toBeInTheDocument();
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText("Admin")).toBeInTheDocument();
      expect(screen.getByText("Active")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("User")).toBeInTheDocument();
      expect(screen.getByText("Inactive")).toBeInTheDocument();
      expect(screen.getByText("10/1/2023")).toBeInTheDocument();
      expect(screen.getByText("10/2/2023")).toBeInTheDocument();
    });
  });

  it("handles non-array response gracefully", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ message: "Invalid data" }),
    });
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByText("No roles found.")).toBeInTheDocument();
    });
  });

  it("handles invalid createdDate in roles", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        {
          pk_role_id: 1,
          role_name: "Admin",
          isActive: true,
          createdDate: "invalid-date",
        },
      ],
    });
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByText("N/A")).toBeInTheDocument();
    });
  });

  it("opens add role modal on button click", async () => {
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /add new role/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    expect(screen.getByRole("heading", { name: /add new role/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/role name/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add role/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });

  it("closes add role modal on cancel", async () => {
    render(<ViewRoles />);
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    });
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByRole("heading", { name: /add new role/i })).not.toBeInTheDocument();
  });

  it("shows error toast for empty role name", async () => {
    render(<ViewRoles />);
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    });
    fireEvent.click(screen.getByRole("button", { name: /add role/i }));
    expect(toast.error).toHaveBeenCalledWith("Role name cannot be empty");
    expect(screen.getByRole("heading", { name: /add new role/i })).toBeInTheDocument(); // Modal stays open
  });

  it("adds new role successfully and refreshes list", async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          pk_role_id: 3,
          role_name: "Manager",
          isActive: true,
          createdDate: "2023-10-03T14:00:00Z",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [
          {
            pk_role_id: 1,
            role_name: "Admin",
            isActive: true,
            createdDate: "2023-10-01T10:00:00Z",
          },
          {
            pk_role_id: 3,
            role_name: "Manager",
            isActive: true,
            createdDate: "2023-10-03T14:00:00Z",
          },
        ],
      });

    render(<ViewRoles />);
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    });
    const roleInput = screen.getByLabelText(/role name/i);
    fireEvent.change(roleInput, { target: { value: "Manager" } });
    fireEvent.click(screen.getByRole("button", { name: /add role/i }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Role "Manager" added successfully!');
      expect(screen.queryByRole("heading", { name: /add new role/i })).not.toBeInTheDocument();
      expect(screen.getByText("Manager")).toBeInTheDocument();
      expect(screen.getByText("10/3/2023")).toBeInTheDocument();
    });
  });

  it("handles API error when adding role", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Failed to add role: 400"));
    render(<ViewRoles />);
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    });
    const roleInput = screen.getByLabelText(/role name/i);
    fireEvent.change(roleInput, { target: { value: "Manager" } });
    fireEvent.click(screen.getByRole("button", { name: /add role/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Error adding role: Failed to add role: 400");
      expect(screen.getByRole("heading", { name: /add new role/i })).toBeInTheDocument(); // Modal stays open
    });
  });

  it("handles long role names", async () => {
    const longRoleName = "A".repeat(100);
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          pk_role_id: 3,
          role_name: longRoleName,
          isActive: true,
          createdDate: "2023-10-03T14:00:00Z",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [
          {
            pk_role_id: 3,
            role_name: longRoleName,
            isActive: true,
            createdDate: "2023-10-03T14:00:00Z",
          },
        ],
      });

    render(<ViewRoles />);
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    });
    const roleInput = screen.getByLabelText(/role name/i);
    fireEvent.change(roleInput, { target: { value: longRoleName } });
    fireEvent.click(screen.getByRole("button", { name: /add role/i }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(`Role "${longRoleName}" added successfully!`);
      expect(screen.getByText(longRoleName)).toBeInTheDocument();
    });
  });

  it("handles special characters in role names", async () => {
    const specialRoleName = "Role@#$%";
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          pk_role_id: 3,
          role_name: specialRoleName,
          isActive: true,
          createdDate: "2023-10-03T14:00:00Z",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [
          {
            pk_role_id: 3,
            role_name: specialRoleName,
            isActive: true,
            createdDate: "2023-10-03T14:00:00Z",
          },
        ],
      });

    render(<ViewRoles />);
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /add new role/i }));
    });
    const roleInput = screen.getByLabelText(/role name/i);
    fireEvent.change(roleInput, { target: { value: specialRoleName } });
    fireEvent.click(screen.getByRole("button", { name: /add role/i }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(`Role "${specialRoleName}" added successfully!`);
      expect(screen.getByText(specialRoleName)).toBeInTheDocument();
    });
  });

  it("renders ToastContainer", async () => {
    render(<ViewRoles />);
    await waitFor(() => {
      expect(screen.getByText("ToastContainer")).toBeInTheDocument();
    });
  });
});