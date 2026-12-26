import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'gp-workflow-data')
  : path.join(ROOT, 'data');

const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const PIPELINE_FILE = path.join(DATA_DIR, 'pipeline.json');

const VALID_TASK_STATUSES = new Set(['backlog', 'in_progress', 'review', 'done']);
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
const VALID_STAGES = new Set(['lead', 'proposal', 'negotiation', 'won']);

const STAGE_PROBABILITY = {
  lead: 0.2,
  proposal: 0.45,
  negotiation: 0.75,
  won: 1.0,
};

const SEED_TASKS = [
  {
    id: 'task_01',
    title: 'Thiết kế hệ thống RAG cho khách hàng nha khoa',
    description: 'Chuẩn hóa 15 tài liệu Markdown bảng giá & FAQ nạp vào Qdrant Cloud.',
    status: 'in_progress',
    priority: 'urgent',
    assignee: 'Gia Phát',
    tag: 'AI / RAG',
    dueDate: '2026-12-28',
    estimateHours: 8,
    createdAt: '2026-12-21T08:00:00.000Z',
    updatedAt: '2026-12-26T09:15:00.000Z',
  },
  {
    id: 'task_02',
    title: 'Tối ưu Core Web Vitals cho landing page Lumen Studio',
    description: 'Nén ảnh WebP, lazy load section dưới fold và tinh chỉnh font preload.',
    status: 'review',
    priority: 'high',
    assignee: 'Gia Phát',
    tag: 'Performance',
    dueDate: '2026-12-29',
    estimateHours: 5,
    createdAt: '2026-12-22T10:30:00.000Z',
    updatedAt: '2026-12-26T14:20:00.000Z',
  },
  {
    id: 'task_03',
    title: 'Hoàn thiện API đặt lịch & mã giảm giá GP Commerce',
    description: 'Kiểm thử authoritative server-side pricing và rewrites Vercel.',
    status: 'done',
    priority: 'high',
    assignee: 'Gia Phát',
    tag: 'Backend',
    dueDate: '2026-12-25',
    estimateHours: 10,
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '2026-12-25T16:40:00.000Z',
  },
  {
    id: 'task_04',
    title: 'Xây dựng module xuất báo cáo CSV chuẩn UTF-8 BOM',
    description: 'Đảm bảo tiếng Việt hiển thị chuẩn khi mở trực tiếp bằng Microsoft Excel.',
    status: 'done',
    priority: 'medium',
    assignee: 'Minh Anh',
    tag: 'Frontend',
    dueDate: '2026-12-24',
    estimateHours: 4,
    createdAt: '2026-12-19T11:00:00.000Z',
    updatedAt: '2026-12-24T13:10:00.000Z',
  },
  {
    id: 'task_05',
    title: 'Viết script Python tổng hợp KPI & dự báo doanh thu',
    description: 'Tính velocity, tỷ lệ hoàn thành và pipeline forecast không cần thư viện ngoài.',
    status: 'in_progress',
    priority: 'high',
    assignee: 'Gia Phát',
    tag: 'Python',
    dueDate: '2026-12-30',
    estimateHours: 6,
    createdAt: '2026-12-23T08:45:00.000Z',
    updatedAt: '2026-12-26T11:00:00.000Z',
  },
  {
    id: 'task_06',
    title: 'Phác thảo wireframe Dashboard CRM cho VietLogistics',
    description: 'Theo dõi KPI đội kinh doanh 3 chi nhánh và cảnh báo deal quá hạn.',
    status: 'backlog',
    priority: 'medium',
    assignee: 'Quốc Huy',
    tag: 'UI/UX',
    dueDate: '2027-01-03',
    estimateHours: 7,
    createdAt: '2026-12-24T09:20:00.000Z',
    updatedAt: '2026-12-24T09:20:00.000Z',
  },
  {
    id: 'task_07',
    title: 'Đóng gói Docker Compose kèm PostgreSQL & healthcheck',
    description: 'Viết Dockerfile multi-stage Node 22 gọn nhẹ dưới 200MB.',
    status: 'done',
    priority: 'medium',
    assignee: 'Gia Phát',
    tag: 'DevOps',
    dueDate: '2026-12-23',
    estimateHours: 5,
    createdAt: '2026-12-17T14:00:00.000Z',
    updatedAt: '2026-12-23T17:30:00.000Z',
  },
  {
    id: 'task_08',
    title: 'Kiểm thử responsive trên Safari iOS & Android Chrome',
    description: 'Kiểm tra sidebar drawer, modal và bảng scroll ngang trên màn hình 390px.',
    status: 'review',
    priority: 'medium',
    assignee: 'Minh Anh',
    tag: 'QA',
    dueDate: '2026-12-28',
    estimateHours: 3,
    createdAt: '2026-12-23T16:10:00.000Z',
    updatedAt: '2026-12-26T15:00:00.000Z',
  },
  {
    id: 'task_09',
    title: 'Soạn proposal triển khai Chatbot Zalo cho FitCore',
    description: 'Chi tiết phạm vi dữ liệu, timeline 3 tuần và báo giá minh bạch.',
    status: 'backlog',
    priority: 'low',
    assignee: 'Gia Phát',
    tag: 'Sales',
    dueDate: '2027-01-05',
    estimateHours: 4,
    createdAt: '2026-12-25T07:50:00.000Z',
    updatedAt: '2026-12-25T07:50:00.000Z',
  },
  {
    id: 'task_10',
    title: 'Thiết lập SEO metadata & OpenGraph cho showcase 2026',
    description: 'Đồng bộ ảnh preview, canonical URL và schema JSON-LD thương hiệu GP DIGITAL.',
    status: 'done',
    priority: 'low',
    assignee: 'Quốc Huy',
    tag: 'SEO',
    dueDate: '2026-12-22',
    estimateHours: 3,
    createdAt: '2026-12-16T08:15:00.000Z',
    updatedAt: '2026-12-22T12:00:00.000Z',
  },
];

const SEED_PIPELINE = [
  {
    id: 'lead_01',
    name: 'Nguyễn Mỹ Linh',
    company: 'Aurora Dental Clinic',
    contact: '0933 456 789',
    email: 'linh.nguyen@aurora-clinic.vn',
    service: 'Trợ lý AI Qdrant RAG',
    value: 9900000,
    stage: 'won',
    source: 'Zalo',
    note: 'Đã chốt phạm vi, đang nạp tài liệu Markdown dịch vụ.',
    createdAt: '2026-12-14T08:30:00.000Z',
    updatedAt: '2026-12-21T10:00:00.000Z',
  },
  {
    id: 'lead_02',
    name: 'Phạm Hoàng Nam',
    company: 'VietLogistics JSC',
    contact: '0912 888 999',
    email: 'nam.pham@vietlogistics.vn',
    service: 'Dashboard KPI & CRM',
    value: 14500000,
    stage: 'negotiation',
    source: 'LinkedIn',
    note: 'Đang rà soát điều khoản bảo hành và deploy Docker VPS.',
    createdAt: '2026-12-17T09:15:00.000Z',
    updatedAt: '2026-12-25T15:20:00.000Z',
  },
  {
    id: 'lead_03',
    name: 'Đặng Thảo Vy',
    company: 'Lumen Architecture Studio',
    contact: '0909 654 321',
    email: 'vy.dang@lumenstudio.vn',
    service: 'Website Commerce & Booking',
    value: 12900000,
    stage: 'proposal',
    source: 'Website',
    note: 'Đã gửi báo giá & lộ trình 3 tuần, chờ phản hồi buổi họp thứ 2.',
    createdAt: '2026-12-19T14:00:00.000Z',
    updatedAt: '2026-12-24T11:30:00.000Z',
  },
  {
    id: 'lead_04',
    name: 'Trần Quốc Bảo',
    company: 'Nova Agency',
    contact: '0908 123 456',
    email: 'bao.tran@nova-agency.vn',
    service: 'Website Thương hiệu Dark UI',
    value: 6500000,
    stage: 'won',
    source: 'Zalo',
    note: 'Đã bàn giao production và đạt 98/100 Lighthouse.',
    createdAt: '2026-12-10T07:45:00.000Z',
    updatedAt: '2026-12-20T16:10:00.000Z',
  },
  {
    id: 'lead_05',
    name: 'Bùi Anh Tuấn',
    company: 'MedCare Việt Nam',
    contact: '0988 777 666',
    email: 'tuan.bui@medcare-vn.com',
    service: 'Gói Tự động hóa AI Lead',
    value: 8200000,
    stage: 'proposal',
    source: 'Email',
    note: 'Quan tâm demo thực tế luồng tóm tắt nhu cầu khách bằng Gemini.',
    createdAt: '2026-12-22T13:20:00.000Z',
    updatedAt: '2026-12-25T09:45:00.000Z',
  },
  {
    id: 'lead_06',
    name: 'Lê Minh Khang',
    company: 'FitCore Gym Chain',
    contact: '0916 444 555',
    email: 'khang.le@fitcore.vn',
    service: 'Hệ thống Quản lý Lịch hẹn',
    value: 11200000,
    stage: 'lead',
    source: 'Facebook',
    note: 'Hẹn gọi tư vấn ngắn về bài toán quản lý 3 chi nhánh.',
    createdAt: '2026-12-25T06:00:00.000Z',
    updatedAt: '2026-12-25T06:00:00.000Z',
  },
];

const BASE_DAILY_METRICS = [
  { offset: 6, completed: 2, created: 3, revenueM: 2.4 },
  { offset: 5, completed: 3, created: 2, revenueM: 3.1 },
  { offset: 4, completed: 1, created: 2, revenueM: 1.8 },
  { offset: 3, completed: 4, created: 3, revenueM: 4.5 },
  { offset: 2, completed: 3, created: 2, revenueM: 3.6 },
  { offset: 1, completed: 5, created: 4, revenueM: 6.2 },
  { offset: 0, completed: 2, created: 1, revenueM: 2.9 },
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return structuredClone(fallback);
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function writeJson(filePath, data) {
  ensureDataDir();
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, payload, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    fs.writeFileSync(filePath, payload, 'utf8');
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error
    }
  }
}

export function getHealth() {
  const tasks = listTasks();
  const pipeline = listPipeline();
  return {
    ok: true,
    status: 'ok',
    service: 'gp-smart-workflow',
    tasksCount: tasks.length,
    pipelineCount: pipeline.length,
    pythonEngine: 'python/analytics_engine.py',
    timestamp: new Date().toISOString(),
  };
}

export function listTasks(status) {
  const tasks = readJson(TASKS_FILE, SEED_TASKS);
  if (status && status !== 'all' && VALID_TASK_STATUSES.has(status)) {
    return tasks.filter((t) => t.status === status);
  }
  return tasks;
}

export function createTask(payload = {}) {
  const title = String(payload.title || '').trim();
  if (!title) throw new Error('Task title is required');

  const rawStatus = String(payload.status || 'backlog').trim().toLowerCase();
  const status = VALID_TASK_STATUSES.has(rawStatus) ? rawStatus : 'backlog';
  const rawPriority = String(payload.priority || 'medium').trim().toLowerCase();
  const priority = VALID_PRIORITIES.has(rawPriority) ? rawPriority : 'medium';
  const now = new Date().toISOString();

  const task = {
    id: `task_${crypto.randomBytes(5).toString('hex')}`,
    title: title.slice(0, 160),
    description: String(payload.description || '').trim().slice(0, 1000),
    status,
    priority,
    assignee: String(payload.assignee || 'Gia Phát').trim().slice(0, 80),
    tag: String(payload.tag || 'General').trim().slice(0, 40),
    dueDate: String(payload.dueDate || now.slice(0, 10)).trim().slice(0, 20),
    estimateHours: Math.max(0.5, Math.min(200, Number(payload.estimateHours) || 4)),
    createdAt: now,
    updatedAt: now,
  };

  const tasks = listTasks();
  tasks.unshift(task);
  writeJson(TASKS_FILE, tasks);
  return task;
}

export function updateTask(id, patch = {}) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return { updated: false, status: 400, error: 'Missing task id' };

  const tasks = listTasks();
  const idx = tasks.findIndex((t) => t.id === cleanId);
  if (idx === -1) return { updated: false, status: 404, error: 'Task not found' };

  const next = { ...tasks[idx] };
  if (patch.title !== undefined) {
    const val = String(patch.title).trim();
    if (!val) return { updated: false, status: 400, error: 'Task title cannot be empty' };
    next.title = val.slice(0, 160);
  }
  if (patch.description !== undefined) {
    next.description = String(patch.description).trim().slice(0, 1000);
  }
  if (patch.status !== undefined) {
    const s = String(patch.status).trim().toLowerCase();
    if (!VALID_TASK_STATUSES.has(s)) {
      return { updated: false, status: 400, error: 'Invalid task status' };
    }
    next.status = s;
  }
  if (patch.priority !== undefined) {
    const p = String(patch.priority).trim().toLowerCase();
    if (!VALID_PRIORITIES.has(p)) {
      return { updated: false, status: 400, error: 'Invalid task priority' };
    }
    next.priority = p;
  }
  if (patch.assignee !== undefined) next.assignee = String(patch.assignee).trim().slice(0, 80);
  if (patch.tag !== undefined) next.tag = String(patch.tag).trim().slice(0, 40);
  if (patch.dueDate !== undefined) next.dueDate = String(patch.dueDate).trim().slice(0, 20);
  if (patch.estimateHours !== undefined) {
    next.estimateHours = Math.max(0.5, Math.min(200, Number(patch.estimateHours) || next.estimateHours));
  }

  next.updatedAt = new Date().toISOString();
  tasks[idx] = next;
  writeJson(TASKS_FILE, tasks);
  return { updated: true, task: next };
}

export function deleteTask(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return { deleted: false, status: 400, error: 'Missing task id' };

  const tasks = listTasks();
  const next = tasks.filter((t) => t.id !== cleanId);
  if (next.length === tasks.length) {
    return { deleted: false, status: 404, error: 'Task not found' };
  }
  writeJson(TASKS_FILE, next);
  return { deleted: true, id: cleanId };
}

export function listPipeline(stage) {
  const leads = readJson(PIPELINE_FILE, SEED_PIPELINE);
  if (stage && stage !== 'all' && VALID_STAGES.has(stage)) {
    return leads.filter((l) => l.stage === stage);
  }
  return leads;
}

export function createPipelineLead(payload = {}) {
  const name = String(payload.name || '').trim();
  const company = String(payload.company || '').trim();
  if (!name) throw new Error('Lead name is required');

  const rawStage = String(payload.stage || 'lead').trim().toLowerCase();
  const stage = VALID_STAGES.has(rawStage) ? rawStage : 'lead';
  const value = Math.max(0, Math.round(Number(payload.value) || 0));
  const now = new Date().toISOString();

  const lead = {
    id: `lead_${crypto.randomBytes(5).toString('hex')}`,
    name: name.slice(0, 120),
    company: (company || 'Khách hàng cá nhân').slice(0, 120),
    contact: String(payload.contact || '').trim().slice(0, 60),
    email: String(payload.email || '').trim().slice(0, 160),
    service: String(payload.service || 'Tư vấn giải pháp số').trim().slice(0, 120),
    value,
    stage,
    source: String(payload.source || 'Zalo').trim().slice(0, 40),
    note: String(payload.note || '').trim().slice(0, 1000),
    createdAt: now,
    updatedAt: now,
  };

  const leads = listPipeline();
  leads.unshift(lead);
  writeJson(PIPELINE_FILE, leads);
  return lead;
}

export function updatePipelineLead(id, patch = {}) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return { updated: false, status: 400, error: 'Missing lead id' };

  const leads = listPipeline();
  const idx = leads.findIndex((l) => l.id === cleanId);
  if (idx === -1) return { updated: false, status: 404, error: 'Lead not found' };

  const next = { ...leads[idx] };
  if (patch.name !== undefined) {
    const val = String(patch.name).trim();
    if (!val) return { updated: false, status: 400, error: 'Lead name cannot be empty' };
    next.name = val.slice(0, 120);
  }
  if (patch.company !== undefined) next.company = String(patch.company).trim().slice(0, 120);
  if (patch.contact !== undefined) next.contact = String(patch.contact).trim().slice(0, 60);
  if (patch.email !== undefined) next.email = String(patch.email).trim().slice(0, 160);
  if (patch.service !== undefined) next.service = String(patch.service).trim().slice(0, 120);
  if (patch.source !== undefined) next.source = String(patch.source).trim().slice(0, 40);
  if (patch.note !== undefined) next.note = String(patch.note).trim().slice(0, 1000);
  if (patch.value !== undefined) {
    next.value = Math.max(0, Math.round(Number(patch.value) || 0));
  }
  if (patch.stage !== undefined) {
    const s = String(patch.stage).trim().toLowerCase();
    if (!VALID_STAGES.has(s)) {
      return { updated: false, status: 400, error: 'Invalid pipeline stage' };
    }
    next.stage = s;
  }

  next.updatedAt = new Date().toISOString();
  leads[idx] = next;
  writeJson(PIPELINE_FILE, leads);
  return { updated: true, lead: next };
}

export function deletePipelineLead(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return { deleted: false, status: 400, error: 'Missing lead id' };

  const leads = listPipeline();
  const next = leads.filter((l) => l.id !== cleanId);
  if (next.length === leads.length) {
    return { deleted: false, status: 404, error: 'Lead not found' };
  }
  writeJson(PIPELINE_FILE, next);
  return { deleted: true, id: cleanId };
}

export function getDashboardSummary(range = '7d') {
  const tasks = listTasks();
  const leads = listPipeline();
  const cleanRange = range === '30d' || range === 'quarter' ? range : '7d';

  const statusCounts = { backlog: 0, in_progress: 0, review: 0, done: 0 };
  for (const t of tasks) {
    if (statusCounts[t.status] !== undefined) statusCounts[t.status] += 1;
  }

  const stageCounts = { lead: 0, proposal: 0, negotiation: 0, won: 0 };
  const stageValues = { lead: 0, proposal: 0, negotiation: 0, won: 0 };
  let totalPipelineValue = 0;
  let weightedForecast = 0;

  for (const l of leads) {
    if (stageCounts[l.stage] !== undefined) {
      stageCounts[l.stage] += 1;
      stageValues[l.stage] += l.value || 0;
    }
    totalPipelineValue += l.value || 0;
    weightedForecast += (l.value || 0) * (STAGE_PROBABILITY[l.stage] || 0);
  }

  const completionRate =
    tasks.length > 0 ? Math.round((statusCounts.done / tasks.length) * 100) : 0;

  const multiplier = cleanRange === 'quarter' ? 4.5 : cleanRange === '30d' ? 2.4 : 1;
  const now = new Date();
  const dailyMetrics = BASE_DAILY_METRICS.map((item) => {
    const d = new Date(now);
    d.setDate(now.getDate() - item.offset);
    return {
      date: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      completed: Math.round(item.completed * multiplier),
      created: Math.round(item.created * multiplier),
      revenue: Math.round(item.revenueM * multiplier * 1000000),
    };
  });

  const recentActivity = [
    ...tasks.slice(0, 4).map((t) => ({
      id: t.id,
      type: 'task',
      title: t.title,
      meta: `${t.assignee} • ${t.tag}`,
      status: t.status,
      timestamp: t.updatedAt || t.createdAt,
    })),
    ...leads.slice(0, 3).map((l) => ({
      id: l.id,
      type: 'lead',
      title: `${l.company} — ${l.service}`,
      meta: `${l.name} • ${l.source}`,
      status: l.stage,
      timestamp: l.updatedAt || l.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return {
    range: cleanRange,
    kpis: {
      totalTasks: tasks.length,
      completedTasks: statusCounts.done,
      inProgressTasks: statusCounts.in_progress,
      completionRate,
      pipelineValue: totalPipelineValue,
      weightedForecast: Math.round(weightedForecast),
      wonValue: stageValues.won,
      reportingSpeedMultiplier: 3,
      activeLeads: leads.length,
    },
    statusCounts,
    stageCounts,
    stageValues,
    dailyMetrics,
    recentActivity,
    updatedAt: new Date().toISOString(),
  };
}

export function generateReport() {
  const summary = getDashboardSummary('30d');
  const tasks = listTasks();
  const leads = listPipeline();
  const totalEstimatedHours = tasks.reduce((sum, t) => sum + (t.estimateHours || 0), 0);
  const completedHours = tasks
    .filter((t) => t.status === 'done')
    .reduce((sum, t) => sum + (t.estimateHours || 0), 0);

  return {
    generatedAt: new Date().toISOString(),
    title: 'Báo cáo hiệu suất điều hành GP DIGITAL',
    speedHighlight: 'Tăng tốc quy trình báo cáo gấp 3x',
    highlights: [
      `Tỷ lệ hoàn thành công việc đạt ${summary.kpis.completionRate}% (${summary.kpis.completedTasks}/${summary.kpis.totalTasks} đầu việc).`,
      `Tổng giá trị CRM Pipeline đạt ${summary.kpis.pipelineValue.toLocaleString('vi-VN')}đ (dự báo có trọng số: ${summary.kpis.weightedForecast.toLocaleString('vi-VN')}đ).`,
      `Doanh thu đã chốt (Won): ${summary.kpis.wonValue.toLocaleString('vi-VN')}đ trên ${summary.stageCounts.won} hợp đồng.`,
      `Đã hoàn tất ${completedHours}/${totalEstimatedHours} giờ công ước tính trong chu kỳ hiện tại.`,
    ],
    summary,
    metrics: {
      totalEstimatedHours,
      completedHours,
      velocityTasksPerDay:
        Math.round(
          (summary.dailyMetrics.reduce((s, d) => s + d.completed, 0) /
            Math.max(1, summary.dailyMetrics.length)) *
            10,
        ) / 10,
      avgDealValue:
        leads.length > 0 ? Math.round(summary.kpis.pipelineValue / leads.length) : 0,
    },
    tasksCount: tasks.length,
    pipelineCount: leads.length,
  };
}
