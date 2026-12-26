import { createTask, deleteTask, listTasks, updateTask } from '../server/store.mjs';

interface TaskBody {
  id?: string;
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  tag?: string;
  dueDate?: string;
  estimateHours?: number;
}

interface VercelRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: TaskBody | string;
}

interface VercelResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => {
    json: (body: unknown) => void;
    end: () => void;
  };
}

function parseBody(raw: TaskBody | string | undefined): TaskBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as TaskBody;
    } catch {
      return {};
    }
  }
  return raw;
}

function firstQuery(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] ?? '' : val ?? '';
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  try {
    if (req.method === 'GET') {
      const status = firstQuery(req.query?.status) || undefined;
      const tasks = listTasks(status);
      res.status(200).json({ tasks, total: tasks.length });
      return;
    }

    if (req.method === 'POST') {
      const task = createTask(parseBody(req.body));
      res.status(201).json({ task });
      return;
    }

    if (req.method === 'PATCH') {
      const body = parseBody(req.body);
      const id = firstQuery(req.query?.id) || body.id || '';
      const outcome = updateTask(id, body);
      if (!outcome.updated) {
        res.status(outcome.status ?? 400).json({ error: outcome.error });
        return;
      }
      res.status(200).json({ task: outcome.task });
      return;
    }

    if (req.method === 'DELETE') {
      const body = parseBody(req.body);
      const id = firstQuery(req.query?.id) || body.id || '';
      const outcome = deleteTask(id);
      if (!outcome.deleted) {
        res.status(outcome.status ?? 400).json({ error: outcome.error });
        return;
      }
      res.status(200).json({ deleted: true, id: outcome.id });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bad request';
    res.status(400).json({ error: message });
  }
}
