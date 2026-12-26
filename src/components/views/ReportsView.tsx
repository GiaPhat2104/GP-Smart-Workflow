import { CheckCircle2, Download, Printer, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { PIPELINE_STAGE_META, TASK_PRIORITY_META, TASK_STATUS_META } from '../../data/brand';
import { downloadCSV, formatDateVN, formatVND } from '../../lib/format';
import type { PipelineLead, ReportData, WorkflowTask } from '../../types/workflow';

export interface ReportsViewProps {
  report: ReportData;
  tasks: WorkflowTask[];
  leads: PipelineLead[];
}

export function ReportsView({ report, tasks, leads }: ReportsViewProps) {
  const handleExportAll = () => {
    downloadCSV(
      'gp-digital-workflow-report.csv',
      ['Loại', 'Tiêu đề / Doanh nghiệp', 'Trạng thái / Giai đoạn', 'Mức ưu tiên / Xác suất', 'Phụ trách / Liên hệ', 'Giá trị (VND)'],
      [
        ...tasks.map((t) => [
          'Task',
          t.title,
          TASK_STATUS_META[t.status].label,
          TASK_PRIORITY_META[t.priority].label,
          t.assignee,
          0,
        ]),
        ...leads.map((l) => [
          'CRM',
          l.company,
          PIPELINE_STAGE_META[l.stage].label,
          `${l.probability}%`,
          l.contactName,
          l.value,
        ]),
      ],
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg font-bold text-white">Báo cáo điều hành tự động</h2>
          <p className="text-xs text-slate-400">
            Cập nhật lúc {formatDateVN(report.generatedAt)} · Tổng hợp nhanh công việc & pipeline
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#080D22] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-[#00f0ff]/40 hover:text-[#00f0ff]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In báo cáo</span>
          </button>
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00f0ff] px-3.5 py-2 text-xs font-bold text-[#030712] hover:bg-[#5df6ff]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV tổng hợp</span>
          </button>
        </div>
      </div>

      {/* Executive Summary Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#00f0ff]/25 bg-gradient-to-br from-[#081533] via-[#080D22] to-[#171322] p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d9a466]/35 bg-[#d9a466]/10 px-3 py-1 text-[11px] font-semibold text-[#d9a466]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Executive Auto-Summary</span>
            </div>
            <h3 className="text-xl font-extrabold text-white sm:text-2xl">
              Tối ưu tốc độ vận hành & dự báo doanh thu
            </h3>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              {report.summaryText}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-[#00f0ff]/35 bg-[#030712]/70 px-6 py-4 text-center">
            <Zap className="h-5 w-5 text-[#00f0ff]" />
            <div className="mt-1 font-mono text-4xl font-black text-[#00f0ff]">
              {report.speedMultiplier}
            </div>
            <div className="text-[11px] font-semibold text-slate-400">Nhanh hơn thủ công</div>
          </div>
        </div>
      </div>

      {/* Metrics Breakdown */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Hoàn tất Task', value: `${report.completionRate}%`, sub: `${report.completedTasks}/${report.totalTasks} xong`, accent: 'text-emerald-300' },
          { label: 'Thời gian xử lý TB', value: `${report.avgCycleDays} ngày`, sub: `${report.urgentOpen} việc khẩn cấp mở`, accent: 'text-[#00f0ff]' },
          { label: 'Tỷ lệ chốt deal', value: `${report.conversionRate}%`, sub: `Đã chốt ${formatVND(report.wonValue)}`, accent: 'text-[#d9a466]' },
          { label: 'Dự báo weighted', value: formatVND(report.weightedForecast), sub: `Tổng ${formatVND(report.pipelineValue)}`, accent: 'text-indigo-300' },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-5">
            <div className="text-xs text-slate-400">{item.label}</div>
            <div className={`mt-2 font-mono text-2xl font-extrabold ${item.accent}`}>
              {item.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">{item.sub}</div>
          </div>
        ))}
      </div>

      {/* Highlights */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-6">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#d9a466]" />
          <h3 className="text-sm font-bold text-white">Điểm nổi bật & khuyến nghị</h3>
        </div>
        <ul className="space-y-2.5">
          {report.highlights.map((line, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
