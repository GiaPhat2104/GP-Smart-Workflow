import { AnimatePresence, motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { DashboardView } from './components/views/DashboardView';
import { KanbanView } from './components/views/KanbanView';
import { PipelineView } from './components/views/PipelineView';
import { ReportsView } from './components/views/ReportsView';
import { BRAND } from './data/brand';
import {
  buildLocalReport,
  buildLocalSummary,
  createPipelineLead,
  createTask,
  deletePipelineLead,
  deleteTask,
  fetchPipeline,
  fetchTasks,
  updatePipelineLead,
  updateTask,
} from './lib/api';
import type {
  PipelineLead,
  PipelinePayload,
  PipelineStage,
  TaskPayload,
  TaskStatus,
  ViewTab,
  WorkflowTask,
} from './types/workflow';

const TAB_TITLES: Record<ViewTab, { title: string; subtitle: string }> = {
  dashboard: { title: 'Tổng quan Workflow', subtitle: 'KPI vận hành, velocity & dự báo pipeline' },
  kanban: { title: 'Kanban Board', subtitle: 'Quản lý tiến độ công việc 4 cột linh hoạt' },
  pipeline: { title: 'Pipeline CRM', subtitle: 'Theo dõi khách hàng tiềm năng & xuất CSV' },
  reports: { title: 'Báo cáo tự động', subtitle: 'Tổng hợp điều hành, in ấn & xuất dữ liệu' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [leads, setLeads] = useState<PipelineLead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void Promise.all([fetchTasks(), fetchPipeline()]).then(([loadedTasks, loadedLeads]) => {
      if (!mounted) return;
      setTasks(loadedTasks);
      setLeads(loadedLeads);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const summary = useMemo(() => buildLocalSummary(tasks, leads), [tasks, leads]);
  const report = useMemo(() => buildLocalReport(tasks, leads), [tasks, leads]);

  const handleCreateTask = async (payload: TaskPayload) => {
    const created = await createTask(payload);
    setTasks((prev) => [created, ...prev]);
  };

  const handleMoveTask = async (id: string, status: TaskStatus) => {
    const updated = await updateTask(id, { status });
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const handleDeleteTask = async (id: string) => {
    await deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleCreateLead = async (payload: PipelinePayload) => {
    const created = await createPipelineLead(payload);
    setLeads((prev) => [created, ...prev]);
  };

  const handleUpdateStage = async (id: string, stage: PipelineStage) => {
    const updated = await updatePipelineLead(id, { stage });
    setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
  };

  const handleDeleteLead = async (id: string) => {
    await deletePipelineLead(id);
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const meta = TAB_TITLES[activeTab];

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen bg-[#030712] text-slate-100">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((p) => !p)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#030712]/85 px-4 backdrop-blur-xl sm:px-6 print:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-200 lg:hidden"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-white sm:text-lg">{meta.title}</h1>
                <p className="truncate text-xs text-slate-400">{meta.subtitle}</p>
              </div>
            </div>

            <span className="hidden rounded-full border border-[#d9a466]/35 bg-[#d9a466]/10 px-3 py-1 text-[11px] font-semibold text-[#d9a466] sm:inline-flex">
              {BRAND.name} · {BRAND.founder}
            </span>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-32 animate-pulse rounded-2xl border border-white/[0.08] bg-[#080D22]"
                  />
                ))}
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeTab === 'dashboard' && <DashboardView summary={summary} />}
                  {activeTab === 'kanban' && (
                    <KanbanView
                      tasks={tasks}
                      onCreateTask={handleCreateTask}
                      onMoveTask={handleMoveTask}
                      onDeleteTask={handleDeleteTask}
                    />
                  )}
                  {activeTab === 'pipeline' && (
                    <PipelineView
                      leads={leads}
                      onCreateLead={handleCreateLead}
                      onUpdateStage={handleUpdateStage}
                      onDeleteLead={handleDeleteLead}
                    />
                  )}
                  {activeTab === 'reports' && (
                    <ReportsView report={report} tasks={tasks} leads={leads} />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
