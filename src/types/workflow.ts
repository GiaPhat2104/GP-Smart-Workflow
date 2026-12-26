export type ViewTab = 'dashboard' | 'kanban' | 'pipeline' | 'reports';

export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type PipelineStage = 'lead' | 'proposal' | 'negotiation' | 'won';

export type TimeRange = '7d' | '30d' | 'quarter';

export interface WorkflowTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  dueDate: string;
  tags: string[];
  estimatedHours: number;
  createdAt: string;
  updatedAt?: string;
}

export interface TaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  dueDate?: string;
  tags?: string[];
  estimatedHours?: number;
}

export interface PipelineLead {
  id: string;
  company: string;
  contactName: string;
  contactInfo: string;
  service: string;
  value: number;
  stage: PipelineStage;
  probability: number;
  note?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PipelinePayload {
  company: string;
  contactName: string;
  contactInfo: string;
  service: string;
  value: number;
  stage?: PipelineStage;
  probability?: number;
  note?: string;
}

export interface DailyVelocityPoint {
  date: string;
  label: string;
  completed: number;
  revenue: number;
}

export interface ActivityEntry {
  id: string;
  type: 'task' | 'pipeline';
  title: string;
  detail: string;
  timestamp: string;
}

export interface DashboardSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  completionRate: number;
  totalLeads: number;
  pipelineValue: number;
  weightedForecast: number;
  wonValue: number;
  taskStatusCounts: Record<TaskStatus, number>;
  stageTotals: Record<PipelineStage, { count: number; value: number }>;
  dailyVelocity: DailyVelocityPoint[];
  recentActivity: ActivityEntry[];
  updatedAt: string;
}

export interface ReportData {
  generatedAt: string;
  speedMultiplier: string;
  summaryText: string;
  completionRate: number;
  avgCycleDays: number;
  totalTasks: number;
  completedTasks: number;
  urgentOpen: number;
  pipelineValue: number;
  weightedForecast: number;
  wonValue: number;
  conversionRate: number;
  highlights: string[];
}
