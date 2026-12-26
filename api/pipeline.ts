import {
  createPipelineLead,
  deletePipelineLead,
  listPipeline,
  updatePipelineLead,
} from '../server/store.mjs';

interface PipelineBody {
  id?: string;
  name?: string;
  company?: string;
  contact?: string;
  email?: string;
  service?: string;
  value?: number;
  stage?: string;
  source?: string;
  note?: string;
}

interface VercelRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: PipelineBody | string;
}

interface VercelResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => {
    json: (body: unknown) => void;
    end: () => void;
  };
}

function parseBody(raw: PipelineBody | string | undefined): PipelineBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as PipelineBody;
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
      const stage = firstQuery(req.query?.stage) || undefined;
      const leads = listPipeline(stage);
      res.status(200).json({ leads, total: leads.length });
      return;
    }

    if (req.method === 'POST') {
      const lead = createPipelineLead(parseBody(req.body));
      res.status(201).json({ lead });
      return;
    }

    if (req.method === 'PATCH') {
      const body = parseBody(req.body);
      const id = firstQuery(req.query?.id) || body.id || '';
      const outcome = updatePipelineLead(id, body);
      if (!outcome.updated) {
        res.status(outcome.status ?? 400).json({ error: outcome.error });
        return;
      }
      res.status(200).json({ lead: outcome.lead });
      return;
    }

    if (req.method === 'DELETE') {
      const body = parseBody(req.body);
      const id = firstQuery(req.query?.id) || body.id || '';
      const outcome = deletePipelineLead(id);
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
