import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Check,
  Trash2,
  Flame,
  Zap,
  Trophy,
  BarChart3,
  Calendar as CalendarIcon,
  Target,
  Sun,
  Layout,
  Activity,
} from "lucide-react";
import type { Task, TaskType, EditorState, Stats } from "./types";
import { INITIAL_SCHEDULE, THEME } from "./constants";
import { ProgressBar } from "./components/ProgressBar";
import { StatBar } from "./components/StatBar";
import { SwipeableTaskItem } from "./components/SwipeableTaskItem";
import { TaskDetailModal } from "./components/TaskDetailModal";
import { PomodoroModal } from "./components/PomodoroModal";
import { TaskEditorModal } from "./components/TaskEditorModal";

export default function HumanOS() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("human-os-v5-data");
    return saved ? JSON.parse(saved) : INITIAL_SCHEDULE;
  });
  const [view, setView] = useState<TaskType | "stats">("day");
  const [editorState, setEditorState] = useState<EditorState>({
    isOpen: false,
    data: null,
    type: "day",
  });
  const [activePomodoro, setActivePomodoro] = useState<Task | null>(null);
  const [viewingTaskDetails, setViewingTaskDetails] = useState<Task | null>(
    null
  );
  useEffect(() => {
    localStorage.setItem("human-os-v5-data", JSON.stringify(tasks));
  }, [tasks]);
  const toggleTask = (id: string): void => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const newStreak = !t.completed
            ? t.streak + 1
            : Math.max(0, t.streak - 1);
          return { ...t, completed: !t.completed, streak: newStreak };
        }
        return t;
      })
    );
  };
  const handleSaveTask = (taskData: Partial<Task>): void => {
    if (taskData.id) {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskData.id ? { ...t, ...taskData } : t))
      );
    } else {
      setTasks((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          completed: false,
          streak: 0,
          usePomodoro: false,
          pomoTime: 25,
          ...taskData,
        } as Task,
      ]);
    }
  };
  const deleteTask = (id: string): void => {
    if (confirm("确认移除此指令？")) setTasks(tasks.filter((t) => t.id !== id));
  };
  const stats: Stats = useMemo(() => {
    const calcStreak = (cat: Task["category"]): number =>
      tasks.filter((t) => t.category === cat && t.completed).length;
    const getProgress = (type: TaskType): number => {
      const relevantTasks = tasks.filter((t) => t.type === type);
      if (relevantTasks.length === 0) return 0;
      return Math.round(
        (relevantTasks.filter((t) => t.completed).length /
          relevantTasks.length) *
          100
      );
    };
    return {
      english: calcStreak("english"),
      code: calcStreak("code"),
      fitness: calcStreak("fitness"),
      dayProgress: getProgress("day"),
      weekProgress: getProgress("week"),
      monthProgress: getProgress("month"),
    };
  }, [tasks]);
  const renderContent = (): React.JSX.Element => {
    if (view === "stats") {
      return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-gray-900 text-white p-8 rounded-3xl shadow-[8px_8px_0px_0px_#fbbf24] mb-8 relative overflow-hidden">
            <Zap className="absolute top-[-20px] right-[-20px] w-40 h-40 text-gray-800 rotate-12" />
            <h2 className="text-4xl font-black italic mb-2 relative z-10">
              DATA CENTER
            </h2>
            <p className="text-gray-400 font-mono relative z-10">
              Real-time Performance Metrics
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white border-4 border-gray-900 rounded-3xl p-6 shadow-[6px_6px_0px_0px_#000]">
              <h3 className="text-2xl font-black mb-6 flex items-center gap-2">
                <Flame className="text-orange-500" /> 真实连胜
              </h3>
              <div className="flex gap-4 h-48 items-end">
                <StatBar
                  label="英语"
                  value={stats.english}
                  max={Math.max(10, stats.english + 5)}
                  color="bg-yellow-400"
                />
                <StatBar
                  label="代码"
                  value={stats.code}
                  max={Math.max(10, stats.code + 5)}
                  color="bg-cyan-400"
                />
                <StatBar
                  label="健身"
                  value={stats.fitness}
                  max={Math.max(10, stats.fitness + 5)}
                  color="bg-pink-400"
                />
              </div>
            </div>
            <div className="bg-white border-4 border-gray-900 rounded-3xl p-6 shadow-[6px_6px_0px_0px_#000]">
              <h3 className="text-2xl font-black mb-6 flex items-center gap-2">
                <Activity className="text-green-500" /> 执行率
              </h3>
              <ProgressBar
                label="今日"
                percentage={stats.dayProgress}
                color="bg-green-400"
              />
              <ProgressBar
                label="本周"
                percentage={stats.weekProgress}
                color="bg-blue-400"
              />
              <ProgressBar
                label="本月"
                percentage={stats.monthProgress}
                color="bg-purple-400"
              />
            </div>
          </div>
        </div>
      );
    }
    const filteredTasks = tasks
      .filter((t) => t.type === view)
      .sort((a, b) => {
        if (view === "day") return a.time.localeCompare(b.time);
        return 0;
      });
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div
          className={`border-[3px] md:border-4 border-gray-900 rounded-2xl md:rounded-3xl p-4 md:p-8 shadow-[5px_5px_0px_0px_#000] md:shadow-[8px_8px_0px_0px_#000] bg-white relative min-h-[500px] md:min-h-[700px]`}
        >
          <div className="flex justify-between items-center mb-6 md:mb-10">
            <h3 className="text-xl md:text-3xl font-black flex items-center gap-1.5 md:gap-2 tracking-tight">
              {view === "day" ? (
                <Sun className="text-orange-500 w-6 h-6 md:w-8 md:h-8" strokeWidth={3} />
              ) : view === "week" ? (
                <Target className="text-blue-600 w-6 h-6 md:w-8 md:h-8" />
              ) : (
                <Trophy className="text-purple-600 w-6 h-6 md:w-8 md:h-8" />
              )}
              {view === "day"
                ? "今日钢铁作息"
                : view === "week"
                ? "本周核心目标"
                : "本月战略目标"}
            </h3>
            {view === "day" && (
              <span className="text-xs md:text-sm font-black bg-green-200 text-green-900 px-2.5 md:px-4 py-1 md:py-1.5 rounded-full border-[1.5px] md:border-2 border-gray-900 shadow-[1px_1px_0px_0px_#000] md:shadow-[2px_2px_0px_0px_#000]">
                RUNNING
              </span>
            )}
          </div>
          {view === "day" ? (
            <div className="space-y-0 relative ml-2 md:ml-0">
              <div className="absolute left-[17px] top-4 bottom-10 w-1 bg-gray-200 border-l-[3px] md:border-l-4 border-dotted border-gray-300 md:left-[8.5rem]"></div>
              {filteredTasks.map((task, index) => (
                <SwipeableTaskItem
                  key={task.id}
                  task={task}
                  index={index}
                  onToggle={toggleTask}
                  onDetail={setViewingTaskDetails}
                  onEdit={(t) =>
                    setEditorState({ isOpen: true, data: t, type: view })
                  }
                  onDelete={deleteTask}
                  onPomodoro={setActivePomodoro}
                />
              ))}
              <div className="relative md:flex group pt-4 md:pt-8">
                <div className="hidden md:block w-32 text-right pr-8"></div>
                <div className="absolute left-[9px] md:left-[8.25rem] w-4 h-4 md:w-5 md:h-5 rounded-full border-[3px] md:border-4 border-gray-400 bg-white z-10"></div>
                <div className="ml-8 md:ml-10 flex-1">
                  <button
                    onClick={() =>
                      setEditorState({ isOpen: true, data: null, type: "day" })
                    }
                    className="w-full py-3 md:py-5 border-[2.5px] md:border-4 border-dashed border-gray-300 rounded-xl md:rounded-2xl text-gray-400 font-black text-sm md:text-xl hover:border-gray-900 hover:text-gray-900 hover:bg-yellow-50 transition-all flex items-center justify-center gap-1.5 md:gap-2"
                  >
                    <Plus className="w-5 h-5 md:w-7 md:h-7" strokeWidth={3} /> 添加新课程 / 作息
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredTasks.map((task, index) => (
                <div
                  key={task.id}
                  className="relative group bg-white border-4 border-gray-900 rounded-2xl p-6 shadow-[6px_6px_0px_0px_#000] hover:-translate-y-1 transition-all"
                >
                  <div
                    className={`w-4 h-full absolute left-0 top-0 bottom-0 rounded-l-lg border-r-4 border-gray-900 ${THEME.getRandom(
                      index
                    )}`}
                  ></div>
                  <div className="flex items-start pl-8 gap-4">
                    <div
                      onClick={() => toggleTask(task.id)}
                      className={`flex-shrink-0 w-10 h-10 mt-1 border-4 border-gray-900 rounded-xl cursor-pointer flex items-center justify-center transition-colors shadow-[2px_2px_0px_0px_#000] ${
                        task.completed
                          ? "bg-black text-white"
                          : "bg-white hover:bg-gray-100"
                      }`}
                    >
                      <Check
                        size={24}
                        strokeWidth={4}
                        className={task.completed ? "block" : "hidden"}
                      />
                    </div>
                    <div className="flex-1">
                      <h4
                        className={`text-2xl font-black ${
                          task.completed ? "line-through text-gray-400" : ""
                        }`}
                      >
                        {task.title}
                      </h4>
                      <span className="text-sm font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded border border-gray-200">
                        {task.time}
                      </span>
                    </div>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="text-gray-300 hover:text-red-500"
                    >
                      <Trash2 size={24} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={() =>
                  setEditorState({ isOpen: true, data: null, type: view })
                }
                className="w-full py-4 mt-6 border-4 border-dashed border-gray-300 rounded-2xl text-gray-400 font-black text-lg hover:text-black hover:border-black transition-all"
              >
                + 添加目标
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-[#FFFDF5] text-gray-900 font-sans selection:bg-black selection:text-white pb-24 md:pb-32">
      <div className="max-w-6xl mx-auto p-3 md:p-8">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-10 gap-4 md:gap-6">
          <div>
            <h1 className="text-3xl md:text-6xl font-black italic tracking-tighter drop-shadow-[2px_2px_0px_#000] md:drop-shadow-[3px_3px_0px_#000]">
              HUMAN 3.0 <span className="text-[#FF6B6B] not-italic">OS</span>
            </h1>
            <p className="text-xs md:text-base font-bold text-gray-500 mt-1 md:mt-2 flex items-center gap-1.5 md:gap-2">
              <Zap
                className="w-3 h-3 md:w-4 md:h-4 text-[#FFD93D] fill-current stroke-black"
                strokeWidth={2}
              />
              SYSTEM VERSION 5.0
            </p>
          </div>
          <div className="flex bg-white border-[2.5px] md:border-4 border-gray-900 rounded-xl md:rounded-2xl p-1 md:p-1.5 shadow-[4px_4px_0px_0px_#000] md:shadow-[6px_6px_0px_0px_#000] overflow-x-auto max-w-full no-scrollbar">
            {[
              { id: "day", label: "今日作息", icon: Sun },
              { id: "week", label: "本周安排", icon: CalendarIcon },
              { id: "month", label: "月度战略", icon: Layout },
              { id: "stats", label: "战力分析", icon: BarChart3 },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id as TaskType | "stats")}
                className={`flex items-center gap-1 md:gap-2 px-3 md:px-6 py-2 md:py-3 rounded-lg md:rounded-xl font-black text-xs md:text-sm whitespace-nowrap transition-all ${
                  view === item.id
                    ? "bg-black text-white shadow-md"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                <item.icon className="w-3.5 h-3.5 md:w-[18px] md:h-[18px]" strokeWidth={3} /> {item.label}
              </button>
            ))}
          </div>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {view !== "stats" && (
            <aside className="lg:col-span-3 space-y-4 md:space-y-8">
              <div className="bg-white rounded-xl md:rounded-3xl border-[2.5px] md:border-4 border-gray-900 p-3 md:p-6 shadow-[4px_4px_0px_0px_#000] md:shadow-[8px_8px_0px_0px_#000]">
                <h3 className="font-black text-base md:text-xl mb-3 md:mb-6 flex items-center gap-1.5 md:gap-2">
                  <Trophy
                    className="text-[#FFD93D] w-5 h-5 md:w-6 md:h-6"
                    strokeWidth={3}
                  />{" "}
                  当前进度
                </h3>
                <ProgressBar
                  label="今日执行率"
                  percentage={stats.dayProgress}
                  color="bg-[#6BCB77]"
                />
                <div className="mt-3 md:mt-6 pt-3 md:pt-6 border-t-2 md:border-t-4 border-dotted border-gray-200 text-xs md:text-sm font-bold text-gray-400">
                  <p>
                    Code Streak:{" "}
                    <span className="text-black font-black text-sm md:text-lg">
                      {stats.code} Days
                    </span>{" "}
                  </p>
                </div>
              </div>
            </aside>
          )}
          <main
            className={`${
              view === "stats" ? "lg:col-span-12" : "lg:col-span-9"
            }`}
          >
            {renderContent()}
          </main>
        </div>
        <TaskEditorModal
          isOpen={editorState.isOpen}
          onClose={() => setEditorState({ ...editorState, isOpen: false })}
          onSave={handleSaveTask}
          initialData={editorState.data}
          type={editorState.type}
        />
        <TaskDetailModal
          task={viewingTaskDetails}
          onClose={() => setViewingTaskDetails(null)}
        />
        {activePomodoro && (
          <PomodoroModal
            task={activePomodoro}
            onClose={() => setActivePomodoro(null)}
            onComplete={() => {
              toggleTask(activePomodoro.id);
              setActivePomodoro(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
