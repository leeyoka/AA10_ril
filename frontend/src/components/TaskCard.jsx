import React from "react";
import { motion } from "motion/react";
import { CheckCircle2, Circle, Trash2, Clock, Calendar, AlertTriangle } from "lucide-react";
import { TaskStatus, TaskPriority } from "../types.js";

export default function TaskCard({ task, onToggle, onDelete }) {
  const isCompleted = task.status === TaskStatus.COMPLETED;
  
  const isOverdue = task.deadline && !isCompleted && new Date(task.deadline) < new Date();

  const getPriorityColor = (priority) => {
    switch (priority) {
      case TaskPriority.HIGH: return "text-rose-400 bg-rose-400/10 border-rose-400/20";
      case TaskPriority.MEDIUM: return "text-amber-400 bg-amber-400/10 border-amber-400/20";
      case TaskPriority.LOW: return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      default: return "text-slate-400 bg-slate-400/10 border-slate-400/20";
    }
  };

  const formatDeadline = (deadline) => {
    const d = new Date(deadline);
    return d.toLocaleString([], { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`group relative flex items-start gap-4 rounded-[24px] border border-slate-800 bg-slate-900/50 p-5 transition-all hover:bg-slate-900 ${
        isCompleted ? "opacity-60" : "opacity-100"
      }`}
    >
      <button
        onClick={() => onToggle(task)}
        className={`mt-1 flex-shrink-0 transition-colors ${
          isCompleted ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"
        }`}
      >
        {isCompleted ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6" />}
      </button>

      <div className="flex-grow space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`font-medium transition-all ${
              isCompleted ? "text-slate-500 line-through" : "text-slate-100"
            }`}
          >
            {task.title}
          </h3>
          <span className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider ${getPriorityColor(task.priority)}`}>
            {task.priority}
          </span>
          {isOverdue && (
            <span className="flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/20 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-rose-400">
              <AlertTriangle className="h-2 w-2" />
              Overdue
            </span>
          )}
        </div>

        {task.description && (
          <p className={`text-sm leading-relaxed ${isCompleted ? "text-slate-600" : "text-slate-400"}`}>
            {task.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-y-2 gap-x-4 text-[9px] font-bold tracking-widest uppercase text-slate-600">
          <span className="flex items-center gap-1.5" title="Created on">
            <Clock className="h-3 w-3" />
            {new Date(task.createdAt?.seconds * 1000).toLocaleDateString()}
          </span>
          {task.deadline && (
            <span className={`flex items-center gap-1.5 ${isOverdue ? "text-rose-400" : ""}`} title="Deadline">
              <Calendar className="h-3 w-3" />
              {formatDeadline(task.deadline)}
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => onDelete(task.id)}
        className="opacity-40 transition-all hover:opacity-100 group-hover:opacity-70 hover:text-rose-500"
        title="Delete task"
      >
        < Trash2 className="h-5 w-5" />
      </button>
    </motion.div>
  );
}
