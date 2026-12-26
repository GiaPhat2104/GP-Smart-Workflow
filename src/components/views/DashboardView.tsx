import { motion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  Clock,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { TASK_STATUS_META, TASK_STATUS_ORDER } from '../../data/brand';
import { formatDateVN, formatVND } from '../../lib/format';
import type { DashboardSummary, TimeRange } from '../../types/workflow';

export interface DashboardViewProps {
  summary: DashboardSummary;
}

const RANGE_OPTIONS: Array<{ id: TimeRange; label: string; factor: number }> = [
  { id: '7d', label: '7 ngày', factor: 1 },
  { id: '30d', label: '30 ngày', factor: 3.6 },
  { id: 'quarter', label: 'Quý này', factor: 9.8 },
];

export function DashboardView({ summary }: DashboardViewProps) {
  const [range, setRange] = useState<TimeRange>('7d');
  const activeRange = RANGE_OPTIONS.find((item) => item.id === range) ?? RANGE_OPTIONS[0];

  const scaledVelocity = summary.dailyVelocity.map((point) => ({
    ...point,
    completed: Math.max(1, Math.round(point.completed * activeRange.factor)),
    revenue: Math.round(point.revenue * activeRange.factor),
  }));

  const maxCompleted = Math.max(...scaledVelocity.map((p) => p.completed), 1);
  const maxRevenue = Math.max(...scaledVelocity.map((p) => p.revenue), 1);

  const kpis = [
    {
      label: 'Tỷ lệ hoàn tất Task',
      value: `${summary.completionRate}%`,
      sub: `${summary.completedTasks}/${summary.totalTasks} đầu việc xong`,
      trend: '+14%',
      icon: CheckCircle2,
      accent: 'text-emerald-300',
    },
    {
      label: 'Giá trị Pipeline CRM',
      value: formatVND(Math.round(summary.pipelineValue * (range === '7d' ? 1 : range === '30d' ? 1.35 : 2.1))),
      sub: `${summary.totalLeads} cơ hội đang theo dõi`,
      trend: '+22%',
      icon: Wallet,
      accent: 'text-[#00f0ff]',
    },
    {
      label: 'Dự báo doanh thu',
      value: formatVND(Math.round(summary.weightedForecast * (range === '7d' ? 1 : range === '30d' ? 1.25 : 1.9))),
      sub: 'Tính theo xác suất từng giai đoạn',
      trend: '+18%',
      icon: TrendingUp,
      accent: 'text-[#d9a466]',
    },
    {
      label: 'Đang triển khai',
      value: String(summary.inProgressTasks),
      sub: `Đã chốt ${formatVND(summary.wonValue)}`,
      trend: '3x tốc độ',
      icon: Clock,
      accent: 'text-indigo-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Time Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Tổng quan hiệu suất & dòng tiền</h2>
          <p className="text-xs text-slate-400">
            Theo dõi tốc độ hoàn thành công việc và giá trị cơ hội theo thời gian thực.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-white/[0.08] bg-[#080D22] p-1">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                range === opt.id
                  ? 'bg-[#00f0ff] text-[#030712]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <Icon className={`h-4.5 w-4.5 ${kpi.accent}`} />
              </div>
              <div className="mt-3 font-mono text-2xl font-extrabold text-white">{kpi.value}</div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-slate-400">{kpi.sub}</span>
                <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 font-semibold text-emerald-300">
                  {kpi.trend}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Velocity Multi-Bar Chart */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-5 lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Tốc độ hoàn thành Task & Doanh thu ({activeRange.label})
              </h3>
              <p className="text-xs text-slate-400">So sánh khối lượng bàn giao và giá trị ghi nhận</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#00f0ff]" /> Task xong
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#d9a466]" /> Doanh thu
              </span>
            </div>
          </div>

          <div className="grid h-56 grid-cols-7 items-end gap-2 sm:gap-4">
            {scaledVelocity.map((point) => {
              const taskPct = Math.max(10, Math.round((point.completed / maxCompleted) * 100));
              const revPct = Math.max(10, Math.round((point.revenue / maxRevenue) * 100));
              return (
                <div key={point.date} className="group flex h-full flex-col items-center justify-end gap-2">
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div
                      style={{ height: `${taskPct}%` }}
                      title={`${point.completed} task`}
                      className="w-2.5 rounded-t-md bg-gradient-to-t from-[#00f0ff]/40 to-[#00f0ff] transition-all duration-300 group-hover:brightness-125 sm:w-4"
                    />
                    <div
                      style={{ height: `${revPct}%` }}
                      title={formatVND(point.revenue)}
                      className="w-2.5 rounded-t-md bg-gradient-to-t from-[#d9a466]/40 to-[#d9a466] transition-all duration-300 group-hover:brightness-125 sm:w-4"
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-[11px] font-semibold text-slate-300">{point.label}</div>
                    <div className="hidden font-mono text-[10px] text-slate-500 sm:block">
                      {point.completed}t
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Task Distribution */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-5 lg:col-span-4">
          <h3 className="text-sm font-bold text-white">Phân bổ trạng thái Task</h3>
          <p className="mt-0.5 text-xs text-slate-400">Tổng cộng {summary.totalTasks} hạng mục</p>

          <div className="mt-5 space-y-4">
            {TASK_STATUS_ORDER.map((status) => {
              const count = summary.taskStatusCounts[status];
              const pct = summary.totalTasks > 0 ? Math.round((count / summary.totalTasks) * 100) : 0;
              const meta = TASK_STATUS_META[status];
              return (
                <div key={status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{meta.label}</span>
                    <span className="font-mono text-slate-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#030712]">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full ${meta.bar} transition-all duration-500`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#00f0ff]" />
          <h3 className="text-sm font-bold text-white">Hoạt động gần đây</h3>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {summary.recentActivity.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#030712]/60 px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      item.type === 'task'
                        ? 'bg-[#00f0ff]/12 text-[#00f0ff]'
                        : 'bg-[#d9a466]/12 text-[#d9a466]'
                    }`}
                  >
                    {item.type === 'task' ? 'Task' : 'CRM'}
                  </span>
                  <span className="truncate text-xs font-semibold text-white">{item.title}</span>
                </div>
                <div className="mt-1 truncate text-[11px] text-slate-400">{item.detail}</div>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-slate-500">
                {formatDateVN(item.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
