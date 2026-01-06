export type TaskType = "day" | "week" | "month";
export type TaskCategory =
  | "code"
  | "english"
  | "fitness"
  | "body"
  | "spirit"
  | "life"
  | "study";
export interface Task {
  id: string;
  title: string;
  time: string;
  endTime: string;
  type: TaskType;
  category: TaskCategory;
  usePomodoro: boolean;
  pomoTime?: number;
  streak: number;
  completed: boolean;
  details: string;
}
export interface ProgressBarProps {
  label: string;
  percentage: number;
  color?: string;
}
export interface StatBarProps {
  label: string;
  value: number;
  max: number;
  color: string;
}
export interface SwipeableTaskItemProps {
  task: Task;
  index: number;
  onToggle: (id: string) => void;
  onDetail: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onPomodoro: (task: Task) => void;
}
export interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
}
export interface PomodoroModalProps {
  task: Task;
  onClose: () => void;
  onComplete: () => void;
}
export interface TaskEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: Partial<Task>) => void;
  initialData: Task | null;
  type: TaskType;
}
export interface EditorState {
  isOpen: boolean;
  data: Task | null;
  type: TaskType;
}
export interface Stats {
  english: number;
  code: number;
  fitness: number;
  dayProgress: number;
  weekProgress: number;
  monthProgress: number;
}
export interface ViewItem {
  id: TaskType | "stats";
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}
