import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TaskManager from "@/components/TaskManager";

// localStorage is not available in jsdom by default; stub it.
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    clear: () => { store = {}; },
    removeItem: (key: string) => { delete store[key]; },
  };
})();
Object.defineProperty(globalThis, "localStorage", { value: localStorageMock });

beforeEach(() => {
  localStorageMock.clear();
});

describe("TaskManager — empty state", () => {
  it("renders the heading and empty-state copy", () => {
    render(<TaskManager />);
    expect(screen.getByRole("heading", { name: /focus/i })).toBeInTheDocument();
    expect(screen.getByText(/add your first task above/i)).toBeInTheDocument();
  });

  it("shows 0 tasks remaining", () => {
    render(<TaskManager />);
    expect(screen.getByText(/0 tasks remaining/i)).toBeInTheDocument();
  });
});

describe("TaskManager — adding tasks", () => {
  it("adds a task and shows it in the list", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);

    await user.type(screen.getByPlaceholderText(/add a task/i), "Buy milk");
    await user.click(screen.getByRole("button", { name: /^add$/i }));

    expect(screen.getByText("Buy milk")).toBeInTheDocument();
    expect(screen.getByText(/1 task remaining/i)).toBeInTheDocument();
  });

  it("clears the input after adding", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);
    const input = screen.getByPlaceholderText(/add a task/i);

    await user.type(input, "Write tests");
    await user.click(screen.getByRole("button", { name: /^add$/i }));

    expect(input).toHaveValue("");
  });

  it("does not add a blank task", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);
    const btn = screen.getByRole("button", { name: /^add$/i });

    expect(btn).toBeDisabled();
    await user.click(btn);

    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
    expect(screen.getByText(/add your first task above/i)).toBeInTheDocument();
  });

  it("persists tasks to localStorage", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);

    await user.type(screen.getByPlaceholderText(/add a task/i), "Persist me");
    await user.click(screen.getByRole("button", { name: /^add$/i }));

    const stored = JSON.parse(localStorageMock.getItem("focus:tasks") ?? "[]");
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe("Persist me");
  });
});

describe("TaskManager — toggling tasks", () => {
  it("marks a task complete when toggled", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);

    await user.type(screen.getByPlaceholderText(/add a task/i), "Do laundry");
    await user.click(screen.getByRole("button", { name: /^add$/i }));

    await user.click(screen.getByRole("button", { name: /mark complete/i }));

    expect(screen.getByText(/0 tasks remaining/i)).toBeInTheDocument();
  });

  it("marks a complete task incomplete when toggled again", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);

    await user.type(screen.getByPlaceholderText(/add a task/i), "Do laundry");
    await user.click(screen.getByRole("button", { name: /^add$/i }));
    await user.click(screen.getByRole("button", { name: /mark complete/i }));
    await user.click(screen.getByRole("button", { name: /mark incomplete/i }));

    expect(screen.getByText(/1 task remaining/i)).toBeInTheDocument();
  });
});

describe("TaskManager — deleting tasks", () => {
  it("removes a task when delete is clicked", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);

    await user.type(screen.getByPlaceholderText(/add a task/i), "Delete me");
    await user.click(screen.getByRole("button", { name: /^add$/i }));
    await user.click(screen.getByRole("button", { name: /delete task/i }));

    expect(screen.queryByText("Delete me")).not.toBeInTheDocument();
    expect(screen.getByText(/add your first task above/i)).toBeInTheDocument();
  });
});

describe("TaskManager — filtering", () => {
  async function addTasks(user: ReturnType<typeof userEvent.setup>) {
    render(<TaskManager />);
    const input = screen.getByPlaceholderText(/add a task/i);
    const addBtn = screen.getByRole("button", { name: /^add$/i });

    await user.type(input, "Active task");
    await user.click(addBtn);
    await user.type(input, "Done task");
    await user.click(addBtn);

    // sortTasks puts newest first, so "Done task" (added second) is at index 0
    await user.click(screen.getAllByRole("button", { name: /mark complete/i })[0]);
  }

  it("shows all tasks by default", async () => {
    const user = userEvent.setup();
    await addTasks(user);
    expect(screen.getByText("Active task")).toBeInTheDocument();
    expect(screen.getByText("Done task")).toBeInTheDocument();
  });

  it("active filter shows only incomplete tasks", async () => {
    const user = userEvent.setup();
    await addTasks(user);
    await user.click(screen.getByRole("button", { name: /^active$/i }));
    expect(screen.getByText("Active task")).toBeInTheDocument();
    expect(screen.queryByText("Done task")).not.toBeInTheDocument();
  });

  it("done filter shows only completed tasks", async () => {
    const user = userEvent.setup();
    await addTasks(user);
    await user.click(screen.getByRole("button", { name: /^done$/i }));
    expect(screen.queryByText("Active task")).not.toBeInTheDocument();
    expect(screen.getByText("Done task")).toBeInTheDocument();
  });

  it("shows empty copy when active filter has no matches", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);
    await user.type(screen.getByPlaceholderText(/add a task/i), "Only task");
    await user.click(screen.getByRole("button", { name: /^add$/i }));
    await user.click(screen.getByRole("button", { name: /mark complete/i }));
    await user.click(screen.getByRole("button", { name: /^active$/i }));
    expect(screen.getByText(/nothing left to do/i)).toBeInTheDocument();
  });

  it("shows empty copy when done filter has no matches", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);
    await user.type(screen.getByPlaceholderText(/add a task/i), "Active only");
    await user.click(screen.getByRole("button", { name: /^add$/i }));
    await user.click(screen.getByRole("button", { name: /^done$/i }));
    expect(screen.getByText(/no completed tasks yet/i)).toBeInTheDocument();
  });
});

describe("TaskManager — clear completed", () => {
  it("removes all completed tasks when cleared", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);
    const input = screen.getByPlaceholderText(/add a task/i);
    const addBtn = screen.getByRole("button", { name: /^add$/i });

    await user.type(input, "Keep me");
    await user.click(addBtn);
    await user.type(input, "Remove me");
    await user.click(addBtn);

    // complete the second task (topmost in sorted list, but both are medium priority — newest first)
    await user.click(screen.getAllByRole("button", { name: /mark complete/i })[0]);

    await user.click(screen.getByRole("button", { name: /clear \d+ completed/i }));

    expect(screen.queryByText("Remove me")).not.toBeInTheDocument();
    expect(screen.getByText("Keep me")).toBeInTheDocument();
  });

  it("hides the clear button when there are no completed tasks", async () => {
    const user = userEvent.setup();
    render(<TaskManager />);
    await user.type(screen.getByPlaceholderText(/add a task/i), "Active");
    await user.click(screen.getByRole("button", { name: /^add$/i }));
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument();
  });
});
