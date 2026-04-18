"use client";

import { useState, useEffect, useRef } from "react";
import {
  type Task,
  type Priority,
  createTask,
  toggleTask,
  deleteTask,
  sortTasks,
  PRIORITY_LABELS,
  PRIORITY_COLORS,
} from "@/lib/tasks";

const STORAGE_KEY = "focus:tasks";

function loadTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Task[]) : [];
  } catch {
    return [];
  }
}

function saveTasks(tasks: Task[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

export default function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [filter, setFilter] = useState<"all" | "active" | "done">("all");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTasks(loadTasks());
  }, []);

  function update(next: Task[]) {
    setTasks(next);
    saveTasks(next);
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    update([...tasks, createTask(input, priority)]);
    setInput("");
    inputRef.current?.focus();
  }

  function handleToggle(id: string) {
    update(toggleTask(tasks, id));
  }

  function handleDelete(id: string) {
    update(deleteTask(tasks, id));
  }

  function handleClearDone() {
    update(tasks.filter((t) => !t.completed));
  }

  const sorted = sortTasks(tasks);
  const visible = sorted.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "done") return t.completed;
    return true;
  });

  const activeCount = tasks.filter((t) => !t.completed).length;
  const doneCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="flex flex-col gap-6 w-full max-w-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Focus
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {activeCount} task{activeCount !== 1 ? "s" : ""} remaining
        </p>
      </div>

      {/* Add task */}
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add a task…"
          className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-50"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
          className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-2 text-sm text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-50"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 transition-colors hover:bg-zinc-700 dark:hover:bg-zinc-200 disabled:opacity-40"
          disabled={!input.trim()}
        >
          Add
        </button>
      </form>

      {/* Filters */}
      <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 p-1 bg-zinc-50 dark:bg-zinc-900 w-fit">
        {(["all", "active", "done"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
              filter === f
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-sm"
                : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Task list */}
      <div className="flex flex-col gap-2">
        {visible.length === 0 && (
          <p className="py-8 text-center text-sm text-zinc-400 dark:text-zinc-600">
            {filter === "done"
              ? "No completed tasks yet."
              : filter === "active"
                ? "Nothing left to do!"
                : "Add your first task above."}
          </p>
        )}
        {visible.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
        ))}
      </div>

      {/* Footer */}
      {doneCount > 0 && (
        <div className="flex justify-end">
          <button
            onClick={handleClearDone}
            className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
          >
            Clear {doneCount} completed
          </button>
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task,
  onToggle,
  onDelete,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${
        task.completed
          ? "border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
          : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
      }`}
    >
      <button
        onClick={() => onToggle(task.id)}
        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
        className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.completed
            ? "border-zinc-400 bg-zinc-400 dark:border-zinc-500 dark:bg-zinc-500"
            : "border-zinc-300 dark:border-zinc-600 hover:border-zinc-500"
        }`}
      >
        {task.completed && (
          <svg
            className="h-3 w-3 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
        )}
      </button>

      <span
        className={`flex-1 text-sm ${
          task.completed
            ? "line-through text-zinc-400 dark:text-zinc-600"
            : "text-zinc-800 dark:text-zinc-100"
        }`}
      >
        {task.title}
      </span>

      <span
        className={`text-xs font-medium ${PRIORITY_COLORS[task.priority]} opacity-70`}
      >
        {PRIORITY_LABELS[task.priority]}
      </span>

      <button
        onClick={() => onDelete(task.id)}
        aria-label="Delete task"
        className="text-zinc-300 hover:text-red-400 dark:text-zinc-700 dark:hover:text-red-400 transition-colors"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}
