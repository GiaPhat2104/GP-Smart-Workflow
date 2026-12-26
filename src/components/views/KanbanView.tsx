import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from '../../data/brand';
import type { TaskPayload, TaskPriority, TaskStatus, WorkflowTask } from '../../types/workflow';

export interface KanbanViewProps {
  tasks: WorkflowTask[];
  onCreateTask: (payload: TaskPayload) => Promise<void>;
  onMoveTask: (id: string, status: TaskStatus) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
}

export function KanbanView({ tasks, onCreateTask, onMoveTask, onDeleteTask }: KanbanViewProps) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'backlog' as TaskStatus,
    priority: 'medium' as TaskPriority,
    assignee: 'Gia Phát',
    dueDate: new Date().toISOString().slice(0, 10),
    tags: 'Workflow',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q)
      );
    });
  }, [tasks, search, priorityFilter]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || saving) return;
    setSaving(true);
    try {
      await onCreateTask({
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        assignee: form.assignee.trim() || 'Gia Phát',
        dueDate: form.dueDate,
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      });
      setForm({
        title: '',
        description: '',
        status: 'backlog',
        priority: 'medium',
        assignee: 'Gia Phát',
        dueDate: new Date().toISOString().slice(0, 10),
        tags: 'Workflow',
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm task, người phụ trách…"
              className="w-full rounded-xl border border-white/[0.08] bg-[#080D22] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00f0ff]/50 focus:outline-none"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            className="rounded-xl border border-white/[0.08] bg-[#080D22] px-3 py-2 text-xs text-slate-200 focus:border-[#00f0ff]/50 focus:outline-none"
          >
            <option value="all">Mọi độ ưu tiên</option>
            <option value="urgent">Khẩn cấp</option>
            <option value="high">Cao</option>
            <option value="medium">Trung bình</option>
            <option value="low">Thấp</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-bold text-[#030712] transition hover:bg-[#5df6ff]"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm Task</span>
        </button>
      </div>

      {/* 4-Column Board */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUS_ORDER.map((status, colIdx) => {
          const colTasks = filtered.filter((t) => t.status === status);
          const meta = TASK_STATUS_META[status];
          return (
            <div
              key={status}
              className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#060B1D] p-3"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${meta.bar}`} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    {meta.label}
                  </h3>
                </div>
                <span className="rounded-full border border-white/[0.08] bg-[#080D22] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {colTasks.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5">
                {colTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.08] p-6 text-center text-[11px] text-slate-500">
                    Chưa có công việc
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const pMeta = TASK_PRIORITY_META[task.priority];
                    const prevStatus = colIdx > 0 ? TASK_STATUS_ORDER[colIdx - 1] : null;
                    const nextStatus =
                      colIdx < TASK_STATUS_ORDER.length - 1 ? TASK_STATUS_ORDER[colIdx + 1] : null;
                    return (
                      <motion.div
                        key={task.id}
                        layout
                        className="rounded-xl border border-white/[0.08] bg-[#080D22] p-3.5 transition hover:border-[#00f0ff]/30"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${pMeta.className}`}
                          >
                            {pMeta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => void onDeleteTask(task.id)}
                            aria-label="Xóa task"
                            className="rounded p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <h4 className="mt-2 text-xs font-bold leading-snug text-white">
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                          <span className="font-medium text-slate-300">{task.assignee}</span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Calendar className="h-3 w-3 text-[#00f0ff]" />
                            {task.dueDate}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-white/[0.06] pt-2.5">
                          <button
                            type="button"
                            disabled={!prevStatus}
                            onClick={() => prevStatus && void onMoveTask(task.id, prevStatus)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:border-[#00f0ff]/40 hover:text-[#00f0ff] disabled:opacity-25"
                          >
                            <ArrowLeft className="h-3 w-3" />
                            <span>Lùi</span>
                          </button>
                          <button
                            type="button"
                            disabled={!nextStatus}
                            onClick={() => nextStatus && void onMoveTask(task.id, nextStatus)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#00f0ff]/35 bg-[#00f0ff]/10 px-2 py-1 text-[10px] font-semibold text-[#00f0ff] transition hover:bg-[#00f0ff]/20 disabled:opacity-25"
                          >
                            <span>Tiếp</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#080D22] p-5 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Thêm công việc mới</h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-white/[0.08] p-1 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Tiêu đề công việc *"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-sm text-white focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Mô tả ngắn…"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as TaskStatus }))}
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  >
                    {TASK_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {TASK_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value as TaskPriority }))}
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  >
                    <option value="low">Thấp</option>
                    <option value="medium">Trung bình</option>
                    <option value="high">Cao</option>
                    <option value="urgent">Khẩn cấp</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={form.assignee}
                    onChange={(e) => setForm((p) => ({ ...p, assignee: e.target.value }))}
                    placeholder="Phụ trách"
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
                  placeholder="Tags (phân cách bởi dấu phẩy)"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-white/[0.08] px-4 py-2 text-xs font-semibold text-slate-300"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-bold text-[#030712] disabled:opacity-50"
                  >
                    {saving ? 'Đang lưu…' : 'Tạo Task'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
