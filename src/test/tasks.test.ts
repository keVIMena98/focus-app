import { describe, it, expect } from "vitest";
import {
  createTask,
  toggleTask,
  deleteTask,
  sortTasks,
  type Task,
} from "@/lib/tasks";

describe("createTask", () => {
  it("creates a task with trimmed title and default medium priority", () => {
    const task = createTask("  Hello  ");
    expect(task.title).toBe("Hello");
    expect(task.priority).toBe("medium");
    expect(task.completed).toBe(false);
    expect(typeof task.id).toBe("string");
    expect(task.id.length).toBeGreaterThan(0);
  });

  it("respects the priority argument", () => {
    const task = createTask("urgent thing", "high");
    expect(task.priority).toBe("high");
  });
});

describe("toggleTask", () => {
  it("marks an incomplete task complete", () => {
    const tasks = [createTask("task 1")];
    const result = toggleTask(tasks, tasks[0].id);
    expect(result[0].completed).toBe(true);
  });

  it("marks a complete task incomplete", () => {
    const tasks = [{ ...createTask("task 1"), completed: true }];
    const result = toggleTask(tasks, tasks[0].id);
    expect(result[0].completed).toBe(false);
  });

  it("does not mutate the original array", () => {
    const tasks = [createTask("task 1")];
    const result = toggleTask(tasks, tasks[0].id);
    expect(tasks[0].completed).toBe(false);
    expect(result[0].completed).toBe(true);
  });

  it("leaves other tasks unchanged", () => {
    const tasks = [createTask("task 1"), createTask("task 2")];
    const result = toggleTask(tasks, tasks[0].id);
    expect(result[1].completed).toBe(false);
  });
});

describe("deleteTask", () => {
  it("removes the task with the given id", () => {
    const tasks = [createTask("task 1"), createTask("task 2")];
    const result = deleteTask(tasks, tasks[0].id);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("task 2");
  });

  it("does not mutate the original array", () => {
    const tasks = [createTask("task 1")];
    deleteTask(tasks, tasks[0].id);
    expect(tasks).toHaveLength(1);
  });
});

describe("sortTasks", () => {
  it("puts active tasks before completed ones", () => {
    const tasks: Task[] = [
      { ...createTask("done"), completed: true },
      { ...createTask("active"), completed: false },
    ];
    const sorted = sortTasks(tasks);
    expect(sorted[0].completed).toBe(false);
    expect(sorted[1].completed).toBe(true);
  });

  it("sorts active tasks by priority (high before medium before low)", () => {
    const tasks: Task[] = [
      { ...createTask("low", "low"), createdAt: 1 },
      { ...createTask("high", "high"), createdAt: 2 },
      { ...createTask("medium", "medium"), createdAt: 3 },
    ];
    const sorted = sortTasks(tasks);
    expect(sorted[0].priority).toBe("high");
    expect(sorted[1].priority).toBe("medium");
    expect(sorted[2].priority).toBe("low");
  });

  it("sorts same-priority tasks by newest first", () => {
    const tasks: Task[] = [
      { ...createTask("older"), createdAt: 100 },
      { ...createTask("newer"), createdAt: 200 },
    ];
    const sorted = sortTasks(tasks);
    expect(sorted[0].createdAt).toBe(200);
  });

  it("does not mutate the original array", () => {
    const tasks = [createTask("a"), createTask("b")];
    const original = [...tasks];
    sortTasks(tasks);
    expect(tasks[0].id).toBe(original[0].id);
  });
});
