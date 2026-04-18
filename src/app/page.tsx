import TaskManager from "@/components/TaskManager";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-start px-4 pt-20 pb-16">
      <TaskManager />
    </main>
  );
}
