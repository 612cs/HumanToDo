import React from "react";
import type { StatBarProps } from "../types";
export const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  max,
  color,
}) => {
  const height = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex flex-col items-center gap-2 group cursor-pointer flex-1">
      <div className="relative w-full h-32 bg-white rounded-xl border-2 border-gray-900 flex items-end justify-center overflow-hidden p-1 shadow-[4px_4px_0px_0px_#000]">
        <div
          className={`w-full rounded-lg transition-all duration-700 ${color} group-hover:brightness-110 border-t-2 border-gray-900`}
          style={{ height: `${height}%` }}
        ></div>
        <div className="absolute top-2 w-full text-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <span className="text-xs font-bold bg-black text-white px-2 py-1 rounded-md">
            {value} 天
          </span>
        </div>
      </div>
      <span className="text-xs font-black text-gray-900">{label}</span>
    </div>
  );
};
