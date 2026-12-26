import { AnimatePresence, motion } from 'framer-motion';
import { Download, Plus, Trash2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { PIPELINE_STAGE_META, PIPELINE_STAGE_ORDER } from '../../data/brand';
import { downloadCSV, formatVND } from '../../lib/format';
import type { PipelineLead, PipelinePayload, PipelineStage } from '../../types/workflow';

export interface PipelineViewProps {
  leads: PipelineLead[];
  onCreateLead: (payload: PipelinePayload) => Promise<void>;
  onUpdateStage: (id: string, stage: PipelineStage) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
}

export function PipelineView({
  leads,
  onCreateLead,
  onUpdateStage,
  onDeleteLead,
}: PipelineViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    company: '',
    contactName: '',
    contactInfo: '',
    service: 'Website + AI Chatbot',
    value: '8900000',
    stage: 'lead' as PipelineStage,
    note: '',
  });

  const handleExport = () => {
    downloadCSV(
      'gp-digital-pipeline.csv',
      ['Công ty', 'Người liên hệ', 'Thông tin', 'Dịch vụ', 'Giá trị (VND)', 'Giai đoạn', 'Xác suất (%)', 'Ghi chú'],
      leads.map((lead) => [
        lead.company,
        lead.contactName,
        lead.contactInfo,
        lead.service,
        lead.value,
        PIPELINE_STAGE_META[lead.stage].label,
        lead.probability,
        lead.note ?? '',
      ]),
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.contactName.trim() || saving) return;
    setSaving(true);
    try {
      await onCreateLead({
        company: form.company.trim(),
        contactName: form.contactName.trim(),
        contactInfo: form.contactInfo.trim(),
        service: form.service.trim(),
        value: Number(form.value) || 0,
        stage: form.stage,
        note: form.note.trim() || undefined,
      });
      setForm({
        company: '',
        contactName: '',
        contactInfo: '',
        service: 'Website + AI Chatbot',
        value: '8900000',
        stage: 'lead',
        note: '',
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Stage Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {PIPELINE_STAGE_ORDER.map((stage) => {
          const items = leads.filter((l) => l.stage === stage);
          const sum = items.reduce((acc, item) => acc + item.value, 0);
          const meta = PIPELINE_STAGE_META[stage];
          return (
            <div
              key={stage}
              className="rounded-2xl border border-white/[0.08] bg-[#080D22] p-4"
            >
              <div className="flex items-center justify-between">
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                  {meta.label}
                </span>
                <span className="font-mono text-xs text-slate-400">{items.length} deal</span>
              </div>
              <div className="mt-3 font-mono text-xl font-extrabold text-white">
                {formatVND(sum)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-white">Danh sách cơ hội CRM ({leads.length})</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#080D22] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-[#d9a466]/40 hover:text-[#d9a466]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00f0ff] px-3.5 py-2 text-xs font-bold text-[#030712] hover:bg-[#5df6ff]"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm Lead</span>
          </button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080D22]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#060B1D] text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Doanh nghiệp</th>
                <th className="px-4 py-3">Người liên hệ</th>
                <th className="px-4 py-3">Gói dịch vụ</th>
                <th className="px-4 py-3 text-right">Giá trị</th>
                <th className="px-4 py-3">Giai đoạn</th>
                <th className="px-4 py-3 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {leads.map((lead) => (
                <tr key={lead.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-white">{lead.company}</div>
                    {lead.note && (
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                        {lead.note}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-200">{lead.contactName}</div>
                    <div className="text-[11px] text-slate-500">{lead.contactInfo}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{lead.service}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[#d9a466]">
                    {formatVND(lead.value)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={lead.stage}
                      onChange={(e) => void onUpdateStage(lead.id, e.target.value as PipelineStage)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${PIPELINE_STAGE_META[lead.stage].badge}`}
                    >
                      {PIPELINE_STAGE_ORDER.map((stage) => (
                        <option key={stage} value={stage} className="bg-[#080D22] text-white">
                          {PIPELINE_STAGE_META[stage].label} ({PIPELINE_STAGE_META[stage].defaultProb}%)
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void onDeleteLead(lead.id)}
                      aria-label="Xóa lead"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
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
                <h3 className="text-base font-bold text-white">Thêm cơ hội CRM</h3>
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
                  value={form.company}
                  onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
                  placeholder="Tên công ty / khách hàng *"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={form.contactName}
                    onChange={(e) => setForm((p) => ({ ...p, contactName: e.target.value }))}
                    placeholder="Người liên hệ *"
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={form.contactInfo}
                    onChange={(e) => setForm((p) => ({ ...p, contactInfo: e.target.value }))}
                    placeholder="SĐT / Email *"
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={form.service}
                  onChange={(e) => setForm((p) => ({ ...p, service: e.target.value }))}
                  placeholder="Gói dịch vụ quan tâm"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    min={0}
                    value={form.value}
                    onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
                    placeholder="Giá trị dự kiến (VND)"
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 font-mono text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                  <select
                    value={form.stage}
                    onChange={(e) => setForm((p) => ({ ...p, stage: e.target.value as PipelineStage }))}
                    className="rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-xs text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  >
                    {PIPELINE_STAGE_ORDER.map((stage) => (
                      <option key={stage} value={stage}>
                        {PIPELINE_STAGE_META[stage].label}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="Ghi chú…"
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
                    {saving ? 'Đang lưu…' : 'Lưu Lead'}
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
