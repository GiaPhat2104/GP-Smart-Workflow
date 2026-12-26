import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createPipelineLead,
  createTask,
  deletePipelineLead,
  deleteTask,
  generateReport,
  getDashboardSummary,
  getHealth,
  listPipeline,
  listTasks,
  updatePipelineLead,
  updateTask,
} from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3003;
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function setCommonHeaders(res, isApi = false) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  if (isApi) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
}

function sendJson(res, statusCode, payload) {
  setCommonHeaders(res, true);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(res, urlPath) {
  if (!fs.existsSync(DIST_DIR)) {
    setCommonHeaders(res, false);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('GP Smart Workflow API is running. Run `npm run build` to serve the UI.');
    return;
  }

  let decodedPath = '/';
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (decodedPath.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const relative = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  let targetPath = path.resolve(DIST_DIR, relative);

  if (targetPath !== DIST_DIR && !targetPath.startsWith(`${DIST_DIR}${path.sep}`)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
    const ext = path.extname(relative);
    if (ext && ext !== '.html') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    targetPath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl =
    ext === '.html'
      ? 'no-cache'
      : relative.startsWith('assets/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600';

  setCommonHeaders(res, false);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });
  fs.createReadStream(targetPath).pipe(res);
}

async function handleApiRequest(req, res, pathname, searchParams) {
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    setCommonHeaders(res, true);
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, getHealth());
    return;
  }

  // /api/tasks
  if (pathname === '/api/tasks' && method === 'GET') {
    const tasks = listTasks(searchParams.get('status') || undefined);
    sendJson(res, 200, { tasks, total: tasks.length });
    return;
  }
  if (pathname === '/api/tasks' && method === 'POST') {
    const body = await parseJsonBody(req);
    const task = createTask(body);
    sendJson(res, 201, { task });
    return;
  }
  if (method === 'PATCH' && (pathname === '/api/tasks' || pathname.startsWith('/api/tasks/'))) {
    const body = await parseJsonBody(req);
    const id =
      pathname === '/api/tasks'
        ? String(body?.id || searchParams.get('id') || '')
        : decodeURIComponent(pathname.slice('/api/tasks/'.length));
    const outcome = updateTask(id, body);
    if (!outcome.updated) {
      sendJson(res, outcome.status || 400, { error: outcome.error });
      return;
    }
    sendJson(res, 200, { task: outcome.task });
    return;
  }
  if (method === 'DELETE' && (pathname === '/api/tasks' || pathname.startsWith('/api/tasks/'))) {
    const id =
      pathname === '/api/tasks'
        ? searchParams.get('id') || ''
        : decodeURIComponent(pathname.slice('/api/tasks/'.length));
    const outcome = deleteTask(id);
    if (!outcome.deleted) {
      sendJson(res, outcome.status || 400, { error: outcome.error });
      return;
    }
    sendJson(res, 200, { deleted: true, id: outcome.id });
    return;
  }

  // /api/pipeline
  if (pathname === '/api/pipeline' && method === 'GET') {
    const leads = listPipeline(searchParams.get('stage') || undefined);
    sendJson(res, 200, { leads, total: leads.length });
    return;
  }
  if (pathname === '/api/pipeline' && method === 'POST') {
    const body = await parseJsonBody(req);
    const lead = createPipelineLead(body);
    sendJson(res, 201, { lead });
    return;
  }
  if (method === 'PATCH' && (pathname === '/api/pipeline' || pathname.startsWith('/api/pipeline/'))) {
    const body = await parseJsonBody(req);
    const id =
      pathname === '/api/pipeline'
        ? String(body?.id || searchParams.get('id') || '')
        : decodeURIComponent(pathname.slice('/api/pipeline/'.length));
    const outcome = updatePipelineLead(id, body);
    if (!outcome.updated) {
      sendJson(res, outcome.status || 400, { error: outcome.error });
      return;
    }
    sendJson(res, 200, { lead: outcome.lead });
    return;
  }
  if (method === 'DELETE' && (pathname === '/api/pipeline' || pathname.startsWith('/api/pipeline/'))) {
    const id =
      pathname === '/api/pipeline'
        ? searchParams.get('id') || ''
        : decodeURIComponent(pathname.slice('/api/pipeline/'.length));
    const outcome = deletePipelineLead(id);
    if (!outcome.deleted) {
      sendJson(res, outcome.status || 400, { error: outcome.error });
      return;
    }
    sendJson(res, 200, { deleted: true, id: outcome.id });
    return;
  }

  // /api/dashboard
  if (pathname === '/api/dashboard' && method === 'GET') {
    const range = searchParams.get('range') || '7d';
    sendJson(res, 200, getDashboardSummary(range));
    return;
  }

  // /api/reports
  if (pathname === '/api/reports' && method === 'GET') {
    sendJson(res, 200, generateReport());
    return;
  }

  sendJson(res, 404, { error: 'API route not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const { pathname, searchParams } = parsedUrl;

    if (pathname.startsWith('/api/')) {
      await handleApiRequest(req, res, pathname, searchParams);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    serveStaticFile(res, pathname);
  } catch (err) {
    const statusCode = Number(err?.statusCode) || (err?.message ? 400 : 500);
    const message =
      statusCode >= 500 ? 'Internal server error' : err?.message || 'Bad request';
    sendJson(res, statusCode, { error: message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const health = getHealth();
  console.log(
    `GP Smart Workflow server listening on http://localhost:${PORT} (tasks: ${health.tasksCount}, pipeline: ${health.pipelineCount})`,
  );
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      process.exit(0);
    });
  });
}
