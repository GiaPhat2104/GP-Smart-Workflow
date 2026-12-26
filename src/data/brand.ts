import type { PipelineStage, TaskPriority, TaskStatus } from '../types/workflow';

export const BRAND = {
  name: 'GP DIGITAL',
  productName: 'Smart Workflow & Dashboard',
  founder: 'Nguyễn Phan Gia Phát',
  phoneDisplay: '0915 478 788',
  phoneHref: 'tel:0915478788',
  zaloUrl: 'https://zalo.me/0915478788',
  email: 'phatgia210406@gmail.com',
  emailHref: 'mailto:phatgia210406@gmail.com',
  facebookUrl: 'https://www.facebook.com/share/1Fe2fcXYem/?mibextid=wwXIfr',
  linkedinUrl: 'https://www.linkedin.com/in/gia-ph%C3%A1t-212229449/',
  assets: {
    logoFull: '/images/logo-full.png',
    logoMark: '/images/logo-mark.png',
    logoIcon: '/images/logo-icon.png',
    aiAvatar: '/images/ai-avatar.png',
    aiBanner: '/images/ai-banner.png',
  },
} as const;

export const TASK_STATUS_META: Record<TaskStatus, { label: string; badge: string; bar: string }> = {
  backlog: {
    label: 'Cần làm',
    badge: 'border-slate-400/30 bg-slate-400/10 text-slate-300',
    bar: 'bg-slate-400',
  },
  in_progress: {
    label: 'Đang làm',
    badge: 'border-[#00f0ff]/35 bg-[#00f0ff]/10 text-[#00f0ff]',
    bar: 'bg-[#00f0ff]',
  },
  review: {
    label: 'Review',
    badge: 'border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]',
    bar: 'bg-[#d9a466]',
  },
  done: {
    label: 'Hoàn tất',
    badge: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
    bar: 'bg-emerald-400',
  },
};

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; className: string }> = {
  low: { label: 'Thấp', className: 'border-slate-500/30 bg-slate-500/10 text-slate-300' },
  medium: { label: 'Trung bình', className: 'border-[#00f0ff]/30 bg-[#00f0ff]/10 text-[#00f0ff]' },
  high: { label: 'Cao', className: 'border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]' },
  urgent: { label: 'Khẩn cấp', className: 'border-rose-400/40 bg-rose-500/15 text-rose-300' },
};

export const PIPELINE_STAGE_META: Record<PipelineStage, { label: string; badge: string; defaultProb: number }> = {
  lead: {
    label: 'Tiềm năng',
    badge: 'border-slate-400/30 bg-slate-400/10 text-slate-300',
    defaultProb: 25,
  },
  proposal: {
    label: 'Đã báo giá',
    badge: 'border-[#00f0ff]/35 bg-[#00f0ff]/10 text-[#00f0ff]',
    defaultProb: 50,
  },
  negotiation: {
    label: 'Đàm phán',
    badge: 'border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]',
    defaultProb: 75,
  },
  won: {
    label: 'Chốt deal',
    badge: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
    defaultProb: 100,
  },
};

export const TASK_STATUS_ORDER: TaskStatus[] = ['backlog', 'in_progress', 'review', 'done'];
export const PIPELINE_STAGE_ORDER: PipelineStage[] = ['lead', 'proposal', 'negotiation', 'won'];
