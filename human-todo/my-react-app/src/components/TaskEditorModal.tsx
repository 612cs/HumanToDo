import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  Edit3,
  Code,
  Globe,
  Dumbbell,
  Coffee,
  Flame,
  Home,
  Brain,
  ChevronDown,
} from "lucide-react";
import type { TaskEditorModalProps, Task } from "../types";

const CATEGORY_OPTIONS = [
  { value: "code", label: "Code (代码)", icon: Code },
  { value: "english", label: "English (英语)", icon: Globe },
  { value: "fitness", label: "Fitness (健身)", icon: Dumbbell },
  { value: "body", label: "Body (身体)", icon: Coffee },
  { value: "spirit", label: "Spirit (精神)", icon: Flame },
  { value: "life", label: "Life (生活)", icon: Home },
  { value: "study", label: "Study (学习)", icon: Brain },
] as const;
export const TaskEditorModal: React.FC<TaskEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  type,
}) => {
  if (!isOpen) return null;
  const [formData, setFormData] = useState<Partial<Task>>({
    title: "",
    time: "",
    endTime: "",
    details: "",
    category: "code",
    ...initialData,
  });
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryRef.current && !categoryRef.current.contains(e.target as Node)) {
        setIsCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  useEffect(() => {
    if (initialData) setFormData({ ...initialData });
    else setFormData((prev) => ({ ...prev, type, time: "", endTime: "" }));
  }, [initialData, type]);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...formData, type: formData.type || type });
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl border-4 border-gray-900 shadow-[12px_12px_0px_0px_#000] p-6 animate-in slide-in-from-bottom-10">
        <h3 className="text-3xl font-black mb-8 flex items-center gap-3 border-b-4 border-gray-900 pb-4">
          {initialData ? (
            <Edit3 className="w-8 h-8" strokeWidth={3} />
          ) : (
            <Plus className="w-8 h-8" strokeWidth={3} />
          )}
          {initialData ? "编辑指令" : "新增课程"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-black text-gray-900 mb-2 uppercase tracking-wide">
              名称
            </label>
            <input
              value={formData.title || ""}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full font-bold text-lg border-4 border-gray-900 rounded-xl px-4 py-3 focus:bg-yellow-50 focus:ring-0 outline-none shadow-[4px_4px_0px_0px_#ccc] transition-all focus:shadow-[2px_2px_0px_0px_#000]"
              placeholder="课程或任务名称..."
              autoFocus
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-black text-gray-900 mb-2 uppercase">
                开始
              </label>
              <input
                type="time"
                value={formData.time || ""}
                onChange={(e) =>
                  setFormData({ ...formData, time: e.target.value })
                }
                className="w-full font-bold border-4 border-gray-900 rounded-xl px-4 py-2 outline-none shadow-[4px_4px_0px_0px_#ccc]"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-black text-gray-900 mb-2 uppercase">
                结束
              </label>
              <input
                type="time"
                value={formData.endTime || ""}
                onChange={(e) =>
                  setFormData({ ...formData, endTime: e.target.value })
                }
                className="w-full font-bold border-4 border-gray-900 rounded-xl px-4 py-2 outline-none shadow-[4px_4px_0px_0px_#ccc]"
              />
            </div>
          </div>
          <div ref={categoryRef} className="relative">
            <label className="block text-xs font-black text-gray-900 mb-2 uppercase">
              分类
            </label>
            <button
              type="button"
              onClick={() => setIsCategoryOpen(!isCategoryOpen)}
              className="w-full font-bold border-4 border-gray-900 rounded-xl px-4 py-3 outline-none bg-white shadow-[4px_4px_0px_0px_#ccc] flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2">
                {(() => {
                  const selected = CATEGORY_OPTIONS.find(
                    (opt) => opt.value === formData.category
                  );
                  if (selected) {
                    const IconComponent = selected.icon;
                    return (
                      <>
                        <IconComponent size={18} strokeWidth={2.5} />
                        {selected.label}
                      </>
                    );
                  }
                  return "选择分类";
                })()}
              </span>
              <ChevronDown
                size={20}
                className={`transition-transform ${isCategoryOpen ? "rotate-180" : ""}`}
              />
            </button>
            {isCategoryOpen && (
              <div className="absolute z-10 w-full mt-2 bg-white border-4 border-gray-900 rounded-xl shadow-[4px_4px_0px_0px_#000] overflow-hidden">
                {CATEGORY_OPTIONS.map((opt) => {
                  const IconComponent = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          category: opt.value as Task["category"],
                        });
                        setIsCategoryOpen(false);
                      }}
                      className={`w-full px-4 py-2.5 flex items-center gap-2 font-bold hover:bg-yellow-100 transition-colors ${
                        formData.category === opt.value
                          ? "bg-gray-900 text-white hover:bg-gray-800"
                          : ""
                      }`}
                    >
                      <IconComponent size={18} strokeWidth={2.5} />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-black text-gray-900 mb-2 uppercase">
              手册 (Details)
            </label>
            <textarea
              value={formData.details || ""}
              onChange={(e) =>
                setFormData({ ...formData, details: e.target.value })
              }
              className="w-full h-32 font-bold border-4 border-gray-900 rounded-xl px-4 py-3 focus:bg-yellow-50 outline-none resize-none shadow-[4px_4px_0px_0px_#ccc]"
              placeholder="详细步骤..."
            />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 font-black text-gray-500 hover:text-black transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-8 py-3 bg-gray-900 text-white rounded-xl font-black shadow-[4px_4px_0px_0px_#6BCB77] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#6BCB77] transition-all border-2 border-transparent"
            >
              保存设定
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
