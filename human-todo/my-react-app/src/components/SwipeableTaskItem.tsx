import React, { useRef } from "react";
import {
  Code,
  Globe,
  Dumbbell,
  Coffee,
  Flame,
  Brain,
  Target,
  Clock,
  Info,
  Play,
  Edit3,
  Trash2,
  ChevronRight,
} from "lucide-react";
import type { SwipeableTaskItemProps } from "../types";
import { THEME } from "../constants";
export const SwipeableTaskItem: React.FC<SwipeableTaskItemProps> = ({
  task,
  index,
  onToggle,
  onDetail,
  onEdit,
  onDelete,
  onPomodoro,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bgClass = THEME.getRandom(index);
  const resetSwipe = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };
  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "code":
        return <Code className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
      case "english":
        return <Globe className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
      case "fitness":
        return <Dumbbell className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
      case "body":
        return <Coffee className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
      case "spirit":
        return <Flame className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
      case "study":
        return <Brain className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
      default:
        return <Target className="w-3 h-3 md:w-3.5 md:h-3.5" strokeWidth={3} />;
    }
  };
  const getCategoryStyle = (cat: string) => {
    return "bg-white text-black border-2 border-black";
  };
  return (
    <div className="relative md:flex group mb-4 md:mb-8">
      <div className="hidden md:block w-32 text-right pr-8 pt-6 flex-shrink-0">
        <div className="text-2xl font-black font-mono text-gray-900 tracking-tighter">
          {task.time}
        </div>
        <div className="text-xs font-bold text-gray-400 mt-1">
          {task.endTime} 结束
        </div>
      </div>
      <div
        className={`absolute left-[10px] md:left-[8.25rem] top-5 md:top-8 w-4 h-4 md:w-5 md:h-5 rounded-full border-[3px] md:border-4 border-gray-900 z-10 bg-white ${
          task.completed ? "bg-black" : ""
        }`}
      ></div>
      <div
        className={`ml-8 md:ml-10 flex-1 min-w-0 overflow-hidden rounded-xl md:rounded-2xl border-[3px] md:border-4 border-gray-900 shadow-[4px_4px_0px_0px_#000] md:shadow-[6px_6px_0px_0px_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#000] md:hover:shadow-[8px_8px_0px_0px_#000] transition-all duration-300 ${
          task.completed ? "bg-gray-200" : bgClass
        }`}
      >
        <div
          ref={scrollRef}
          className="w-full overflow-x-auto snap-x snap-mandatory flex no-scrollbar"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <div
            className={`min-w-full snap-start flex relative ${
              task.completed ? "grayscale opacity-70" : ""
            }`}
          >
            <div
              onClick={() => onToggle(task.id)}
              className="flex-1 p-3 md:p-6 cursor-pointer"
            >
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 min-w-0">
                  <div className="md:hidden text-[10px] font-black opacity-50 mb-0.5">
                    {task.time} - {task.endTime}
                  </div>
                  <h4
                    className={`text-sm md:text-xl font-black leading-tight mb-2 md:mb-3 text-gray-900 ${
                      task.completed
                        ? "line-through decoration-2 md:decoration-4 decoration-gray-900 opacity-50"
                        : ""
                    }`}
                  >
                    {task.title}
                  </h4>
                  <div className="flex flex-wrap gap-1.5 md:gap-2">
                    <span
                      className={`text-[10px] md:text-xs font-black px-2 md:px-3 py-0.5 md:py-1 rounded-full flex items-center gap-0.5 md:gap-1 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] md:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${getCategoryStyle(
                        task.category
                      )}`}
                    >
                      {getCategoryIcon(task.category)}{" "}
                      {task.category.toUpperCase()}
                    </span>
                    {task.usePomodoro && (
                      <span className="text-[10px] md:text-xs font-black bg-orange-400 text-white border-[1.5px] md:border-2 border-black px-2 md:px-3 py-0.5 md:py-1 rounded-full flex items-center gap-0.5 md:gap-1 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] md:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                        <Clock className="w-2.5 h-2.5 md:w-3 md:h-3" strokeWidth={3} /> {task.pomoTime}m
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 md:gap-3 flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDetail(task);
                    }}
                    className="w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl border-[2.5px] md:border-4 border-gray-900 bg-white hover:bg-cyan-100 flex items-center justify-center transition-transform active:scale-95 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] md:shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                    title="查看手册"
                  >
                    <Info className="w-4 h-4 md:w-6 md:h-6 text-gray-900" strokeWidth={3} />
                  </button>
                  {task.usePomodoro && !task.completed && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPomodoro(task);
                      }}
                      className="w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl border-[2.5px] md:border-4 border-gray-900 bg-orange-500 text-white flex items-center justify-center hover:bg-orange-400 animate-pulse shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] md:shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                    >
                      <Play className="w-4 h-4 md:w-6 md:h-6" fill="currentColor" strokeWidth={3} />
                    </button>
                  )}
                </div>
              </div>
              {!task.completed && (
                <div className="md:hidden absolute bottom-1 right-1/2 translate-x-1/2 text-[9px] font-black opacity-40 flex items-center gap-0.5">
                  <ChevronRight size={10} /> 左滑编辑
                </div>
              )}
            </div>
          </div>
          <div className="min-w-[140px] md:min-w-[180px] snap-end flex border-l-[3px] md:border-l-4 border-gray-900 h-auto">
            <button
              onClick={() => {
                resetSwipe();
                onEdit(task);
              }}
              className="flex-1 bg-[#4D96FF] text-white flex flex-col items-center justify-center gap-0.5 md:gap-1 hover:brightness-110 active:brightness-90 transition-all font-black border-r-[3px] md:border-r-4 border-gray-900 text-xs md:text-sm group"
            >
              <Edit3
                className="w-5 h-5 md:w-6 md:h-6 group-hover:scale-110 transition-transform"
                strokeWidth={3}
              />
              EDIT
            </button>
            <button
              onClick={() => {
                resetSwipe();
                onDelete(task.id);
              }}
              className="flex-1 bg-[#FF6B6B] text-white flex flex-col items-center justify-center gap-0.5 md:gap-1 hover:brightness-110 active:brightness-90 transition-all font-black text-xs md:text-sm group"
            >
              <Trash2
                className="w-5 h-5 md:w-6 md:h-6 group-hover:rotate-12 transition-transform"
                strokeWidth={3}
              />
              DEL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
