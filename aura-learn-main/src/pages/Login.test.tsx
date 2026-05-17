import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import Login from "./Login";

vi.mock("@/components/AuthProvider", () => ({
  useAuth: () => ({ login: vi.fn() }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("Login", () => {
  it("does not show self-service forgot-password link", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
    expect(screen.queryByText(/забыли пароль/i)).not.toBeInTheDocument();
  });
});
