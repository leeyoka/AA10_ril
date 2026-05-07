import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Layout, CheckCircle, ListTodo, Loader2, RefreshCw } from "lucide-react";

import { TaskStatus } from "./types.js";
import TaskCard from "./components/TaskCard.jsx";
import TaskForm from "./components/TaskForm.jsx";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [error, setError] = useState(null);

  const fetchTasks = async () => {
    setLoadingTasks(true);
    try {
      const response = await fetch("/api/tasks", {
        headers: {
          "Accept": "application/json"
        }
      });
      
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Received non-JSON response:", text.substring(0, 200));
        throw new Error("Backend returned an invalid response (not JSON). Is the server running?");
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Failed to fetch tasks");
      }
      const data = await response.json();
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect to the backend.");
      console.error(err);
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const addTask = async (title, description, priority, deadline) => {
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ title, description, status: TaskStatus.PENDING, priority, deadline }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to create task");
      }
      await fetchTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task.");
    }
  };

  const toggleTask = async (task) => {
    try {
      const newStatus = task.status === TaskStatus.PENDING ? TaskStatus.COMPLETED : TaskStatus.PENDING;
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to update task");
      }
      setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task.");
    }
  };

  const deleteTask = async (id) => {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers: {
          "Accept": "application/json"
        }
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to delete task");
      }
      setTasks(tasks.filter(t => t.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
    }
  };

  const completedCount = tasks.filter((t) => t.status === TaskStatus.COMPLETED).length;

  return (
    <div className="relative min-h-screen bg-slate-950 overflow-hidden font-sans">
      <main className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col bg-transparent px-4 py-8 pb-32">
        {/* Header */}
        <header className="mb-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg">
              <Layout className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">YoyoTasks</h1>
              <p className="text-xs text-blue-400 font-medium text-nowrap">"One step at a time, you've got this!"</p>
            </div>
          </div>
          <button 
            onClick={fetchTasks}
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300"
          >
            <RefreshCw className={`h-5 w-5 ${loadingTasks ? 'animate-spin' : ''}`} />
          </button>
        </header>

        {/* Stats */}
        <div className="mb-8 grid grid-cols-2 gap-4 text-white">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <ListTodo className="h-3 w-3" />
              Tasks
            </div>
            <div className="font-display text-3xl font-bold">{tasks.length}</div>
          </div>
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <CheckCircle className="h-3 w-3 text-emerald-400" />
              Completed
            </div>
            <div className="font-display text-3xl font-bold">{completedCount}</div>
          </div>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="glass mb-6 overflow-hidden rounded-2xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-400 border-rose-500/20"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Task List */}
        <div className="space-y-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {loadingTasks && tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 opacity-20">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            ) : tasks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-20 text-center"
              >
                <div className="mb-4 rounded-full bg-slate-900 border border-slate-800 p-4">
                  <ListTodo className="h-8 w-8 text-blue-500" />
                </div>
                <h3 className="font-medium text-slate-300 text-lg">Your board is clear!</h3>
                <p className="text-sm text-slate-500 max-w-xs mx-auto">What exciting new thing will you tackle today? Add your first task below.</p>
              </motion.div>
            ) : (
              tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Floating Action Button */}
        <div className="fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
          <div className="w-full max-w-sm">
            <TaskForm onAdd={addTask} />
          </div>
        </div>
      </main>
    </div>
  );
}
