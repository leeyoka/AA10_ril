import React, { useState } from "react";
import { Plus, X, Calendar, Clock, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { TaskPriority } from "../types.js";

export default function TaskForm({ onAdd }) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState(TaskPriority.MEDIUM);
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineTime, setDeadlineTime] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      let deadlineIso;
      if (deadlineDate) {
        const date = new Date(deadlineDate);
        if (deadlineTime) {
          const [hours, minutes] = deadlineTime.split(':');
          date.setHours(parseInt(hours), parseInt(minutes));
        } else {
          date.setHours(23, 59, 59);
        }
        deadlineIso = date.toISOString();
      }

      await onAdd(title, description, priority, deadlineIso);
      setTitle("");
      setDescription("");
      setPriority(TaskPriority.MEDIUM);
      setDeadlineDate("");
      setDeadlineTime("");
      setIsOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-[24px] bg-blue-600 px-6 py-4 font-semibold text-white shadow-lg transition-all hover:bg-blue-500 active:scale-95"
      >
        <Plus className="h-5 w-5" />
        New Task
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-40 bg-black/60"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-x-4 top-[10%] z-50 mx-auto max-w-lg rounded-[32px] border border-slate-800 bg-slate-900 p-8 shadow-2xl md:top-[15%]"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-white">Add New Task</h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="rounded-full p-2 hover:bg-slate-800 transition-colors"
                >
                  <X className="h-5 w-5 text-slate-500 hover:text-slate-300" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    What needs to be done?
                  </label>
                  <input
                    autoFocus
                    type="text"
                    required
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter task title..."
                    className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-white outline-none transition-all focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-white outline-none transition-all focus:border-blue-500 appearance-none"
                    >
                      <option value={TaskPriority.LOW}>Low</option>
                      <option value={TaskPriority.MEDIUM}>Medium</option>
                      <option value={TaskPriority.HIGH}>High</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      Deadline Date
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="date"
                        value={deadlineDate}
                        onChange={(e) => setDeadlineDate(e.target.value)}
                        className="w-full rounded-2xl border border-slate-800 bg-slate-950 pl-11 pr-4 py-3 text-white outline-none transition-all focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Deadline Time (Optional)
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="time"
                      value={deadlineTime}
                      onChange={(e) => setDeadlineTime(e.target.value)}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-950 pl-11 pr-4 py-3 text-white outline-none transition-all focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Details (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add some notes..."
                    className="w-full resize-none rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-white outline-none transition-all focus:border-blue-500"
                  />
                </div>

                <button
                  disabled={loading || !title.trim()}
                  className="w-full rounded-2xl bg-blue-600 py-4 font-bold text-white transition-all hover:bg-blue-500 disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Add to YoyoTasks"}
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
