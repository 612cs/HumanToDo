import React, { useState, useEffect } from "react";
import { Play, Pause, X } from "lucide-react";
import type { PomodoroModalProps } from "../types";
export const PomodoroModal: React.FC<PomodoroModalProps> = ({
  task,
  onClose,
  onComplete,
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(
    task.pomoTime ? task.pomoTime * 60 : 25 * 60
  );
  const [isActive, setIsActive] = useState<boolean>(false);
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    } else if (timeLeft === 0) setIsActive(false);
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft]);
  const formatTime = (s: number): string =>
    `${Math.floor(s / 60)
      .toString()
      .padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/95 backdrop-blur-sm p-4 animate-in fade-in zoom-in duration-200">
      <div className="w-full max-w-md bg-[#FFFDF5] border-4 border-gray-900 rounded-3xl p-8 shadow-[12px_12px_0px_0px_#FFD93D] relative overflow-hidden text-center">
        <span className="inline-block px-4 py-1.5 bg-black text-white text-xs font-black rounded-full mb-8 border-2 border-white shadow-lg">
          DEEP WORK PROTOCOL
        </span>
        <h2 className="text-2xl font-black mb-4">{task.title}</h2>
        <div className="relative py-8">
          <div className="text-8xl font-black font-mono tracking-tighter text-gray-900 drop-shadow-sm">
            {formatTime(timeLeft)}
          </div>
        </div>
        <div className="flex justify-center gap-6 mt-4">
          <button
            onClick={() => setIsActive(!isActive)}
            className={`w-20 h-20 rounded-2xl border-4 border-gray-900 flex items-center justify-center shadow-[6px_6px_0px_0px_#000] hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_#000] active:shadow-none transition-all ${
              isActive ? "bg-[#FFD93D]" : "bg-[#6BCB77]"
            }`}
          >
            {isActive ? (
              <Pause size={32} strokeWidth={4} />
            ) : (
              <Play size={32} strokeWidth={4} className="ml-1" />
            )}
          </button>
          <button
            onClick={onClose}
            className="w-20 h-20 rounded-2xl border-4 border-gray-900 bg-white flex items-center justify-center shadow-[6px_6px_0px_0px_#000] hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_#000] active:shadow-none transition-all hover:bg-gray-100"
          >
            <X size={32} strokeWidth={4} />
          </button>
        </div>
        {timeLeft === 0 && (
          <button
            onClick={onComplete}
            className="mt-8 w-full py-4 bg-gray-900 text-white font-black text-xl rounded-xl animate-bounce border-4 border-transparent hover:border-green-400"
          >
            ✅ MISSION COMPLETE
          </button>
        )}
      </div>
    </div>
  );
};
