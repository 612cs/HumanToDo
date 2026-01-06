import React from "react";
import type { ProgressBarProps } from "../types";
export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  percentage,
  color = "bg-gray-900",
}) => (
  <div className="mb-4">
    <div className="flex justify-between items-end mb-1">
      <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
        {label}
      </span>
      <span className="text-sm font-black font-mono">{percentage}%</span>
    </div>
    <div className="h-4 w-full bg-white rounded-full border-2 border-gray-900 p-0.5">
      <div
        className={`h-full rounded-full ${color} transition-all duration-700 ease-out border-r-2 border-gray-900`}
        style={{ width: `${percentage}%` }}
      ></div>
    </div>
  </div>
);
