import React from "react";
import { X, Clock, Info } from "lucide-react";
import type { TaskDetailModalProps } from "../types";
export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  onClose,
}) => {
  if (!task) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in zoom-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border-4 border-gray-900 rounded-3xl p-6 shadow-[12px_12px_0px_0px_#000] relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`absolute top-0 left-0 right-0 h-4 border-b-4 border-gray-900 ${
            task.category === "code"
              ? "bg-cyan-400"
              : task.category === "fitness"
              ? "bg-pink-400"
              : "bg-yellow-400"
          }`}
        ></div>
        <div className="flex justify-between items-start mb-6 mt-4">
          <h2 className="text-3xl font-black pr-8 text-gray-900">
            {task.title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-100 rounded-xl border-2 border-transparent hover:border-gray-900 transition-all"
          >
            <X size={28} strokeWidth={3} />
          </button>
        </div>
        <div className="bg-[#FFFDF5] rounded-xl p-5 border-4 border-gray-900 mb-6 shadow-[4px_4px_0px_0px_#ccc]">
          <div className="flex items-center gap-2 text-sm font-black text-gray-500 mb-2 uppercase tracking-wider">
            <Clock size={16} strokeWidth={3} /> Timeline
          </div>
          <p className="text-2xl font-mono font-black text-gray-900 tracking-tight">
            {task.time}{" "}
            <span className="text-gray-400 text-lg">
              - {task.endTime || "END"}
            </span>
          </p>
        </div>
        <div className="space-y-3">
          <h4 className="font-black text-gray-900 text-lg flex items-center gap-2">
            <Info size={20} strokeWidth={3} className="text-blue-500" /> Action
            Guide
          </h4>
          <div className="text-gray-900 text-lg leading-relaxed whitespace-pre-wrap font-bold bg-gray-100 p-4 rounded-xl border-2 border-gray-900">
            {task.details || "Just do it. No excuses."}
          </div>
        </div>
        <div className="mt-8 flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-gray-900 text-white font-black text-lg rounded-xl shadow-[4px_4px_0px_0px_#4D96FF] hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_#4D96FF] border-2 border-transparent hover:border-white transition-all"
          >
            GOT IT!
          </button>
        </div>
      </div>
    </div>
  );
};
