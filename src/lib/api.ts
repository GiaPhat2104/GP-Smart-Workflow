import { PIPELINE_STAGE_META } from '../data/brand';
import { SEED_PIPELINE, SEED_TASKS, SEED_VELOCITY } from '../data/seed';
import type {
  ActivityEntry,
  DashboardSummary,
  PipelineLead,
  PipelinePayload,
  PipelineStage,
  ReportData,
  TaskPayload,
  TaskPriority,
  TaskStatus,
  WorkflowTask,
} from '../types/workflow';

const KEYS = {
  tasks: 'gp_workflow_tasks_v1',
  pipeline: 'gp_workflow_pipeline_v1',
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asStatus(value: unknown): TaskStatus {
  if (value === 'backlog' || value === 'in_progress' || value === 'review' || value === 'done') {
    return value;
  }
  return 'backlog';
}

function asPriority(value: unknown): TaskPriority {
  if (value === 'low' || value === 'medium' || value === 'high' || value === 'urgent') {
    return value;
  }
  return 'medium';
}

function asStage(value: unknown): PipelineStage {
  if (value === 'lead' || value === 'proposal' || value === 'negotiation' || value === 'won') {
    return value;
  }
  return 'lead';
}

function readLocal<T>(key: string, seed: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as T;
  } catch {
    return seed;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

async function fetchJson(path: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) throw new Error('Non-JSON');
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeTask(raw: unknown): WorkflowTask | null {
  if (!isRecord(raw)) return null;
  const tags = Array.isArray(raw.tags)
    ? raw.tags.filter((t): t is string => typeof t === 'string')
    : typeof raw.tag === 'string' && raw.tag.trim()
      ? [raw.tag.trim()]
      : [];
  return {
    id: asString(raw.id, `tsk-${Date.now()}`),
    title: asString(raw.title, 'Công việc mới'),
    description: asString(raw.description),
    status: asStatus(raw.status),
    priority: asPriority(raw.priority),
    assignee: asString(raw.assignee, 'Gia Phát'),
    dueDate: asString(raw.dueDate, new Date().toISOString().slice(0, 10)),
    tags,
    estimatedHours: asNumber(raw.estimatedHours, asNumber(raw.estimateHours, 4)),
    createdAt: asString(raw.createdAt, new Date().toISOString()),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

function normalizeLead(raw: unknown): PipelineLead | null {
  if (!isRecord(raw)) return null;
  const stage = asStage(raw.stage);
  return {
    id: asString(raw.id, `ppl-${Date.now()}`),
    company: asString(raw.company, asString(raw.name, 'Khách hàng mới')),
    contactName: asString(raw.contactName, asString(raw.name, asString(raw.contact, 'Liên hệ'))),
    contactInfo: asString(raw.contactInfo, asString(raw.contact, asString(raw.email, asString(raw.phone, '')))),
    service: asString(raw.service, 'Giải pháp số GP DIGITAL'),
    value: asNumber(raw.value, 0),
    stage,
    probability: asNumber(raw.probability, PIPELINE_STAGE_META[stage].defaultProb),
    note: typeof raw.note === 'string' ? raw.note : undefined,
    createdAt: asString(raw.createdAt, new Date().toISOString()),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

export function buildLocalSummary(tasks: WorkflowTask[], leads: PipelineLead[]): DashboardSummary {
  const taskStatusCounts: Record<TaskStatus, number> = {
    backlog: 0,
    in_progress: 0,
    review: 0,
    done: 0,
  };
  for (const task of tasks) {
    taskStatusCounts[task.status] += 1;
  }

  const stageTotals: Record<PipelineStage, { count: number; value: number }> = {
    lead: { count: 0, value: 0 },
    proposal: { count: 0, value: 0 },
    negotiation: { count: 0, value: 0 },
    won: { count: 0, value: 0 },
  };
  let pipelineValue = 0;
  let weightedForecast = 0;
  let wonValue = 0;

  for (const lead of leads) {
    stageTotals[lead.stage].count += 1;
    stageTotals[lead.stage].value += lead.value;
    pipelineValue += lead.value;
    weightedForecast += Math.round((lead.value * lead.probability) / 100);
    if (lead.stage === 'won') wonValue += lead.value;
  }

  const totalTasks = tasks.length;
  const completedTasks = taskStatusCounts.done;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const recentActivity: ActivityEntry[] = [
    ...tasks.slice(0, 4).map((t) => ({
      id: `act-${t.id}`,
      type: 'task' as const,
      title: t.title,
      detail: `${t.assignee} · ${t.dueDate}`,
      timestamp: t.updatedAt ?? t.createdAt,
    })),
    ...leads.slice(0, 4).map((l) => ({
      id: `act-${l.id}`,
      type: 'pipeline' as const,
      title: l.company,
      detail: `${l.contactName} · ${PIPELINE_STAGE_META[l.stage].label}`,
      timestamp: l.updatedAt ?? l.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return {
    totalTasks,
    completedTasks,
    inProgressTasks: taskStatusCounts.in_progress,
    completionRate,
    totalLeads: leads.length,
    pipelineValue,
    weightedForecast,
    wonValue,
    taskStatusCounts,
    stageTotals,
    dailyVelocity: SEED_VELOCITY,
    recentActivity,
    updatedAt: new Date().toISOString(),
  };
}

export function buildLocalReport(tasks: WorkflowTask[], leads: PipelineLead[]): ReportData {
  const summary = buildLocalSummary(tasks, leads);
  const urgentOpen = tasks.filter((t) => t.priority === 'urgent' && t.status !== 'done').length;
  const wonCount = summary.stageTotals.won.count;
  const conversionRate = leads.length > 0 ? Math.round((wonCount / leads.length) * 100) : 0;

  return {
    generatedAt: new Date().toISOString(),
    speedMultiplier: '3x',
    summaryText: `Hệ thống đang vận hành ${summary.totalTasks} hạng mục workflow (tỷ lệ hoàn tất ${summary.completionRate}%) và theo dõi ${summary.totalLeads} cơ hội CRM với tổng giá trị pipeline ${summary.pipelineValue.toLocaleString('vi-VN')}đ.`,
    completionRate: summary.completionRate,
    avgCycleDays: 2.4,
    totalTasks: summary.totalTasks,
    completedTasks: summary.completedTasks,
    urgentOpen,
    pipelineValue: summary.pipelineValue,
    weightedForecast: summary.weightedForecast,
    wonValue: summary.wonValue,
    conversionRate,
    highlights: [
      `Doanh thu đã chốt đạt ${summary.wonValue.toLocaleString('vi-VN')}đ (${wonCount} deal thành công).`,
      `Dự báo doanh thu theo xác suất đạt ${summary.weightedForecast.toLocaleString('vi-VN')}đ.`,
      `Có ${summary.inProgressTasks} task đang triển khai và ${urgentOpen} đầu việc khẩn cấp cần ưu tiên.`,
      `Tự động hóa báo cáo & phân loại giúp tăng tốc vận hành nhanh hơn 3x so với bảng tính thủ công.`,
    ],
  };
}

export async function fetchTasks(): Promise<WorkflowTask[]> {
  try {
    const raw = await fetchJson('/api/tasks');
    const list = Array.isArray(raw)
      ? raw
      : isRecord(raw) && Array.isArray(raw.tasks)
        ? raw.tasks
        : [];
    const normalized = list.map(normalizeTask).filter((t): t is WorkflowTask => t !== null);
    if (normalized.length > 0) return normalized;
    return readLocal<WorkflowTask[]>(KEYS.tasks, SEED_TASKS);
  } catch {
    return readLocal<WorkflowTask[]>(KEYS.tasks, SEED_TASKS);
  }
}

export async function createTask(payload: TaskPayload): Promise<WorkflowTask> {
  try {
    const raw = await fetchJson('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        tag: payload.tags?.[0] ?? 'Workflow',
        estimateHours: payload.estimatedHours ?? 4,
      }),
    });
    const candidate = isRecord(raw) && isRecord(raw.task) ? raw.task : raw;
    const normalized = normalizeTask(candidate);
    if (normalized) return normalized;
    throw new Error('Invalid task response');
  } catch {
    const tasks = readLocal<WorkflowTask[]>(KEYS.tasks, SEED_TASKS);
    const created: WorkflowTask = {
      id: `tsk-${Date.now()}`,
      title: payload.title.trim(),
      description: payload.description?.trim() ?? '',
      status: payload.status ?? 'backlog',
      priority: payload.priority ?? 'medium',
      assignee: payload.assignee?.trim() || 'Gia Phát',
      dueDate: payload.dueDate || new Date().toISOString().slice(0, 10),
      tags: payload.tags?.filter(Boolean) ?? ['Workflow'],
      estimatedHours: payload.estimatedHours ?? 4,
      createdAt: new Date().toISOString(),
    };
    writeLocal(KEYS.tasks, [created, ...tasks]);
    return created;
  }
}

export async function updateTask(id: string, patch: Partial<TaskPayload>): Promise<WorkflowTask> {
  try {
    const raw = await fetchJson(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    const candidate = isRecord(raw) && isRecord(raw.task) ? raw.task : raw;
    const normalized = normalizeTask(candidate);
    if (normalized) return normalized;
    throw new Error('Invalid update task response');
  } catch {
    const tasks = readLocal<WorkflowTask[]>(KEYS.tasks, SEED_TASKS);
    let updated: WorkflowTask | undefined;
    const next = tasks.map((task) => {
      if (task.id !== id) return task;
      updated = { ...task, ...patch, updatedAt: new Date().toISOString() };
      return updated;
    });
    writeLocal(KEYS.tasks, next);
    if (!updated) throw new Error(`Task ${id} not found`);
    return updated;
  }
}

export async function deleteTask(id: string): Promise<void> {
  try {
    await fetchJson(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    const tasks = readLocal<WorkflowTask[]>(KEYS.tasks, SEED_TASKS);
    writeLocal(KEYS.tasks, tasks.filter((t) => t.id !== id));
  }
}

export async function fetchPipeline(): Promise<PipelineLead[]> {
  try {
    const raw = await fetchJson('/api/pipeline');
    const list = Array.isArray(raw)
      ? raw
      : isRecord(raw) && Array.isArray(raw.leads)
        ? raw.leads
        : isRecord(raw) && Array.isArray(raw.pipeline)
          ? raw.pipeline
          : [];
    const normalized = list.map(normalizeLead).filter((l): l is PipelineLead => l !== null);
    if (normalized.length > 0) return normalized;
    return readLocal<PipelineLead[]>(KEYS.pipeline, SEED_PIPELINE);
  } catch {
    return readLocal<PipelineLead[]>(KEYS.pipeline, SEED_PIPELINE);
  }
}

export async function createPipelineLead(payload: PipelinePayload): Promise<PipelineLead> {
  try {
    const raw = await fetchJson('/api/pipeline', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        name: payload.contactName,
        contact: payload.contactInfo,
        email: payload.contactInfo.includes('@') ? payload.contactInfo : '',
      }),
    });
    const candidate = isRecord(raw) && isRecord(raw.lead) ? raw.lead : raw;
    const normalized = normalizeLead(candidate);
    if (normalized) return normalized;
    throw new Error('Invalid lead response');
  } catch {
    const stage = payload.stage ?? 'lead';
    const created: PipelineLead = {
      id: `ppl-${Date.now()}`,
      company: payload.company.trim(),
      contactName: payload.contactName.trim(),
      contactInfo: payload.contactInfo.trim(),
      service: payload.service.trim(),
      value: Math.max(0, Math.round(payload.value)),
      stage,
      probability: payload.probability ?? PIPELINE_STAGE_META[stage].defaultProb,
      note: payload.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    const leads = readLocal<PipelineLead[]>(KEYS.pipeline, SEED_PIPELINE);
    writeLocal(KEYS.pipeline, [created, ...leads]);
    return created;
  }
}

export async function updatePipelineLead(
  id: string,
  patch: Partial<PipelinePayload>,
): Promise<PipelineLead> {
  try {
    const raw = await fetchJson(`/api/pipeline/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    const candidate = isRecord(raw) && isRecord(raw.lead) ? raw.lead : raw;
    const normalized = normalizeLead(candidate);
    if (normalized) return normalized;
    throw new Error('Invalid lead update response');
  } catch {
    const leads = readLocal<PipelineLead[]>(KEYS.pipeline, SEED_PIPELINE);
    let updated: PipelineLead | undefined;
    const next = leads.map((lead) => {
      if (lead.id !== id) return lead;
      const nextStage = patch.stage ?? lead.stage;
      updated = {
        ...lead,
        ...patch,
        stage: nextStage,
        probability: patch.probability ?? (patch.stage ? PIPELINE_STAGE_META[nextStage].defaultProb : lead.probability),
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });
    writeLocal(KEYS.pipeline, next);
    if (!updated) throw new Error(`Lead ${id} not found`);
    return updated;
  }
}

export async function deletePipelineLead(id: string): Promise<void> {
  try {
    await fetchJson(`/api/pipeline/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    const leads = readLocal<PipelineLead[]>(KEYS.pipeline, SEED_PIPELINE);
    writeLocal(KEYS.pipeline, leads.filter((l) => l.id !== id));
  }
}
